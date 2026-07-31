import { NextRequest } from 'next/server'
import { getAuthedUser, json, error } from '../_helpers'
import { createShoe, evaluatePokerHand } from '@/lib/utils'
import { Card } from '@/types'

export async function POST(request: NextRequest) {
  const { user, supabase } = await getAuthedUser()
  if (!user) return error('Unauthorized', 401)

  const body = await request.json()
  const { action } = body

  if (action === 'deal') {
    const { bet } = body
    if (!bet || bet < 100) return error('Minimum bet is 100 VC')

    const { data: profile } = await supabase
      .from('profiles')
      .select('balance')
      .eq('id', user.id)
      .single()

    if (!profile || profile.balance < bet) return error('Insufficient balance')

    const shoe = createShoe()
    const cards: Card[] = [shoe.pop()!, shoe.pop()!, shoe.pop()!, shoe.pop()!, shoe.pop()!]
    const remaining = shoe

    await supabase.rpc('update_balance', { p_user_id: user.id, p_delta: -bet })

    await supabase.from('active_videopoker_game').upsert({
      user_id: user.id,
      cards: JSON.stringify(cards),
      remaining_shoe: JSON.stringify(remaining),
      bet,
    })

    const { data: updated } = await supabase.from('profiles').select('balance').eq('id', user.id).single()

    return json({ cards, newBalance: updated?.balance })
  }

  if (action === 'draw') {
    const { held } = body as { held: boolean[] }

    const { data: game } = await supabase
      .from('active_videopoker_game')
      .select('*')
      .eq('user_id', user.id)
      .single()

    if (!game) return error('No active game')

    const cards: Card[] = JSON.parse(game.cards)
    const shoe: Card[] = JSON.parse(game.remaining_shoe)
    const bet: number = game.bet

    // Replace non-held cards
    const finalCards = cards.map((card, i) => {
      if (held[i]) return card
      return shoe.pop()!
    })

    const evaluation = evaluatePokerHand(finalCards)
    const payout = Math.floor(bet * evaluation.multiplier)
    const delta = evaluation.multiplier > 0 ? payout - bet : -bet

    if (evaluation.multiplier > 0) {
      await supabase.rpc('update_balance', { p_user_id: user.id, p_delta: payout })
    }

    await supabase.from('active_videopoker_game').delete().eq('user_id', user.id)

    const result = delta >= 0 ? 'win' : 'loss'
    await supabase.from('transactions').insert({
      user_id: user.id, game: 'videopoker', amount: Math.abs(delta), result
    })

    if (delta > 0) {
      const { data: p } = await supabase.from('profiles').select('biggest_win').eq('id', user.id).single()
      if (p && delta > p.biggest_win) {
        await supabase.from('profiles').update({ biggest_win: delta }).eq('id', user.id)
      }
    }

    const { data: updated } = await supabase.from('profiles').select('balance').eq('id', user.id).single()

    return json({
      finalCards,
      hand: evaluation.name,
      multiplier: evaluation.multiplier,
      payout,
      delta,
      newBalance: updated?.balance,
    })
  }

  return error('Unknown action')
}
