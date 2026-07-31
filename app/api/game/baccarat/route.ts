import { NextRequest } from 'next/server'
import { getAuthedUser, json, error } from '../_helpers'
import { createShoe, handValue } from '@/lib/utils'
import { Card } from '@/types'

function baccaratHandValue(cards: Card[]): number {
  return handValue(cards) % 10
}

export async function POST(request: NextRequest) {
  const { user, supabase } = await getAuthedUser()
  if (!user) return error('Unauthorized', 401)

  const { bet, betOn } = await request.json() as {
    bet: number
    betOn: 'player' | 'banker' | 'tie'
  }

  if (!bet || bet < 100) return error('Minimum bet is 100 VC')
  if (!['player', 'banker', 'tie'].includes(betOn)) return error('Invalid bet')

  const { data: profile } = await supabase
    .from('profiles')
    .select('balance')
    .eq('id', user.id)
    .single()

  if (!profile || profile.balance < bet) return error('Insufficient balance')

  const shoe = createShoe()
  const playerCards: Card[] = [shoe.pop()!, shoe.pop()!]
  const bankerCards: Card[] = [shoe.pop()!, shoe.pop()!]

  let pTotal = baccaratHandValue(playerCards)
  let bTotal = baccaratHandValue(bankerCards)

  // Natural - no more cards
  const isNatural = pTotal >= 8 || bTotal >= 8

  let playerThird: Card | null = null
  let bankerThird: Card | null = null

  if (!isNatural) {
    // Player draw rule
    if (pTotal <= 5) {
      playerThird = shoe.pop()!
      playerCards.push(playerThird)
      pTotal = baccaratHandValue(playerCards)
    }

    // Banker draw rule
    if (playerThird) {
      const pThirdValue = baccaratHandValue([playerThird])
      if (bTotal <= 2) {
        bankerThird = shoe.pop()!
        bankerCards.push(bankerThird)
      } else if (bTotal === 3 && pThirdValue !== 8) {
        bankerThird = shoe.pop()!
        bankerCards.push(bankerThird)
      } else if (bTotal === 4 && [2,3,4,5,6,7].includes(pThirdValue)) {
        bankerThird = shoe.pop()!
        bankerCards.push(bankerThird)
      } else if (bTotal === 5 && [4,5,6,7].includes(pThirdValue)) {
        bankerThird = shoe.pop()!
        bankerCards.push(bankerThird)
      } else if (bTotal === 6 && [6,7].includes(pThirdValue)) {
        bankerThird = shoe.pop()!
        bankerCards.push(bankerThird)
      }
    } else {
      if (bTotal <= 5) {
        bankerThird = shoe.pop()!
        bankerCards.push(bankerThird)
      }
    }

    bTotal = baccaratHandValue(bankerCards)
  }

  let outcome: 'player' | 'banker' | 'tie'
  if (pTotal > bTotal) outcome = 'player'
  else if (bTotal > pTotal) outcome = 'banker'
  else outcome = 'tie'

  let payout = 0
  if (betOn === outcome) {
    if (betOn === 'player') payout = bet * 2
    else if (betOn === 'banker') payout = Math.floor(bet * 1.95)
    else if (betOn === 'tie') payout = bet * 9
  }

  const delta = payout - bet
  await supabase.rpc('update_balance', { p_user_id: user.id, p_delta: delta })

  const result = delta >= 0 ? 'win' : 'loss'
  await supabase.from('transactions').insert({
    user_id: user.id, game: 'baccarat', amount: Math.abs(delta), result
  })

  if (delta > 0) {
    const { data: p } = await supabase.from('profiles').select('biggest_win').eq('id', user.id).single()
    if (p && delta > p.biggest_win) {
      await supabase.from('profiles').update({ biggest_win: delta }).eq('id', user.id)
    }
  }

  const { data: updated } = await supabase.from('profiles').select('balance').eq('id', user.id).single()

  return json({
    playerCards, bankerCards, pTotal, bTotal,
    outcome, betOn, payout, delta,
    newBalance: updated?.balance,
  })
}
