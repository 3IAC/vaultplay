import { NextRequest } from 'next/server'
import { getAuthedUser, json, error } from '../_helpers'
import { createShoe, cardValue } from '@/lib/utils'
import { Card } from '@/types'

export async function POST(request: NextRequest) {
  const { user, supabase } = await getAuthedUser()
  if (!user) return error('Unauthorized', 401)

  const body = await request.json()
  const { action } = body

  if (action === 'start') {
    const { bet } = body
    if (!bet || bet < 100) return error('Minimum bet is 100 VC')

    const { data: profile } = await supabase
      .from('profiles')
      .select('balance')
      .eq('id', user.id)
      .single()

    if (!profile || profile.balance < bet) return error('Insufficient balance')

    const shoe = createShoe()
    const currentCard = shoe.pop()!

    await supabase.rpc('update_balance', { p_user_id: user.id, p_delta: -bet })

    await supabase.from('active_hilo_game').upsert({
      user_id: user.id,
      shoe: JSON.stringify(shoe),
      current_card: JSON.stringify(currentCard),
      bet,
      multiplier: 1.0,
      chain: 0,
    })

    const { data: updated } = await supabase.from('profiles').select('balance').eq('id', user.id).single()

    return json({ currentCard, newBalance: updated?.balance })
  }

  if (action === 'guess') {
    const { direction } = body as { direction: 'higher' | 'lower' }

    const { data: game } = await supabase
      .from('active_hilo_game')
      .select('*')
      .eq('user_id', user.id)
      .single()

    if (!game) return error('No active game')

    const shoe: Card[] = JSON.parse(game.shoe)
    const currentCard: Card = JSON.parse(game.current_card)
    const bet: number = game.bet
    const currentMult: number = game.multiplier
    const chain: number = game.chain

    const nextCard = shoe.pop()!
    const currVal = cardValue(currentCard.rank)
    const nextVal = cardValue(nextCard.rank)

    let correct = false
    if (direction === 'higher') correct = nextVal > currVal
    else correct = nextVal < currVal

    // Tie = loss
    if (nextVal === currVal) {
      await supabase.from('active_hilo_game').delete().eq('user_id', user.id)
      await supabase.from('transactions').insert({
        user_id: user.id, game: 'hilo', amount: bet, result: 'loss'
      })
      const { data: p } = await supabase.from('profiles').select('balance').eq('id', user.id).single()
      return json({ correct: false, nextCard, currentCard, isTie: true, newBalance: p?.balance })
    }

    if (!correct) {
      await supabase.from('active_hilo_game').delete().eq('user_id', user.id)
      await supabase.from('transactions').insert({
        user_id: user.id, game: 'hilo', amount: bet, result: 'loss'
      })
      const { data: p } = await supabase.from('profiles').select('balance').eq('id', user.id).single()
      return json({ correct: false, nextCard, currentCard, newBalance: p?.balance })
    }

    // Calculate new multiplier
    const newMult = Math.round(currentMult * 1.35 * 100) / 100
    const newChain = chain + 1

    await supabase.from('active_hilo_game').update({
      shoe: JSON.stringify(shoe),
      current_card: JSON.stringify(nextCard),
      multiplier: newMult,
      chain: newChain,
    }).eq('user_id', user.id)

    const cashoutValue = Math.floor(bet * newMult)

    return json({ correct: true, nextCard, currentCard, multiplier: newMult, chain: newChain, cashoutValue })
  }

  if (action === 'cashout') {
    const { data: game } = await supabase
      .from('active_hilo_game')
      .select('*')
      .eq('user_id', user.id)
      .single()

    if (!game) return error('No active game')

    const payout = Math.floor(game.bet * game.multiplier)
    const profit = payout - game.bet

    await supabase.rpc('update_balance', { p_user_id: user.id, p_delta: payout })
    await supabase.from('active_hilo_game').delete().eq('user_id', user.id)
    await supabase.from('transactions').insert({
      user_id: user.id, game: 'hilo', amount: profit, result: 'win'
    })

    if (profit > 0) {
      const { data: p } = await supabase.from('profiles').select('biggest_win').eq('id', user.id).single()
      if (p && profit > p.biggest_win) {
        await supabase.from('profiles').update({ biggest_win: profit }).eq('id', user.id)
      }
    }

    const { data: updated } = await supabase.from('profiles').select('balance').eq('id', user.id).single()
    return json({ payout, profit, multiplier: game.multiplier, newBalance: updated?.balance })
  }

  return error('Unknown action')
}
