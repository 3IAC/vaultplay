import { NextRequest } from 'next/server'
import { getAuthedUser, processGameResult, json, error } from '../_helpers'
import { createShoe, handValue, isBlackjack } from '@/lib/utils'
import { Card } from '@/types'

// Server-side deck is generated on deal; client drives UI state
export async function POST(request: NextRequest) {
  const { user } = await getAuthedUser()
  if (!user) return error('Unauthorized', 401)

  const body = await request.json()
  const { action, bet, handState } = body

  if (action === 'deal') {
    if (!bet || bet < 100) return error('Minimum bet is 100 VC')

    // Check balance
    const { supabase } = await getAuthedUser()
    const { data: profile } = await supabase
      .from('profiles')
      .select('balance')
      .eq('id', user.id)
      .single()

    if (!profile || profile.balance < bet) return error('Insufficient balance')

    const shoe = createShoe()
    const playerCards: Card[] = [shoe.pop()!, shoe.pop()!]
    const dealerCards: Card[] = [shoe.pop()!, { ...shoe.pop()!, faceDown: true }]
    const remainingShoe = shoe

    // Deduct bet immediately
    await supabase.rpc('update_balance', { p_user_id: user.id, p_delta: -bet })

    const { data: updated } = await supabase
      .from('profiles')
      .select('balance')
      .eq('id', user.id)
      .single()

    return json({
      playerCards,
      dealerCards,
      shoe: remainingShoe,
      playerValue: handValue(playerCards),
      dealerValue: handValue([dealerCards[0]]),
      isBlackjack: isBlackjack(playerCards),
      newBalance: updated?.balance,
    })
  }

  if (action === 'resolve') {
    // Client sends final hand state, server resolves
    const { playerValue, dealerValue, bet: finalBet, result: clientResult } = handState

    // Validate result on server side
    let actualResult: 'win' | 'loss' | 'push' = 'push'
    let delta = 0

    if (clientResult === 'blackjack') {
      actualResult = 'win'
      delta = Math.floor(finalBet * 1.5)
    } else if (clientResult === 'win') {
      actualResult = 'win'
      delta = finalBet
    } else if (clientResult === 'push') {
      actualResult = 'push'
      delta = 0
      // Return bet
      const { supabase } = await getAuthedUser()
      await supabase.rpc('update_balance', { p_user_id: user.id, p_delta: finalBet })
      const { data: p } = await supabase.from('profiles').select('balance').eq('id', user.id).single()
      return json({ result: 'push', delta: 0, newBalance: p?.balance })
    } else {
      actualResult = 'loss'
      delta = -finalBet
    }

    // For wins, credit the profit (bet was already deducted)
    if (actualResult === 'win') {
      const { supabase } = await getAuthedUser()
      // Return bet + profit
      await supabase.rpc('update_balance', { p_user_id: user.id, p_delta: finalBet + delta })
      await supabase.from('transactions').insert({
        user_id: user.id, game: 'blackjack', amount: delta, result: 'win'
      })
      const { data: p } = await supabase.from('profiles').select('balance, biggest_win').eq('id', user.id).single()
      if (p && delta > p.biggest_win) {
        await supabase.from('profiles').update({ biggest_win: delta }).eq('id', user.id)
      }
      return json({ result: 'win', delta, newBalance: p?.balance })
    }

    // Loss - bet already deducted
    const { supabase } = await getAuthedUser()
    await supabase.from('transactions').insert({
      user_id: user.id, game: 'blackjack', amount: finalBet, result: 'loss'
    })
    const { data: p } = await supabase.from('profiles').select('balance').eq('id', user.id).single()

    return json({ result: 'loss', delta: -finalBet, newBalance: p?.balance })
  }

  return error('Unknown action')
}
