import { NextRequest } from 'next/server'
import { getAuthedUser, json, error } from '../_helpers'
import { rouletteColor, RED_NUMBERS } from '@/lib/utils'

type BetType = {
  type: string
  value: number | number[] | string
  amount: number
}

function calculateRoulettePayout(spinResult: number, bets: BetType[]): number {
  let total = 0
  for (const bet of bets) {
    const color = rouletteColor(spinResult)
    switch (bet.type) {
      case 'straight':
        if (bet.value === spinResult) total += bet.amount * 36
        break
      case 'split': {
        const nums = bet.value as number[]
        if (nums.includes(spinResult)) total += bet.amount * 18
        break
      }
      case 'street': {
        const nums = bet.value as number[]
        if (nums.includes(spinResult)) total += bet.amount * 12
        break
      }
      case 'corner': {
        const nums = bet.value as number[]
        if (nums.includes(spinResult)) total += bet.amount * 9
        break
      }
      case 'sixline': {
        const nums = bet.value as number[]
        if (nums.includes(spinResult)) total += bet.amount * 6
        break
      }
      case 'dozen':
        if (bet.value === 1 && spinResult >= 1 && spinResult <= 12) total += bet.amount * 3
        else if (bet.value === 2 && spinResult >= 13 && spinResult <= 24) total += bet.amount * 3
        else if (bet.value === 3 && spinResult >= 25 && spinResult <= 36) total += bet.amount * 3
        break
      case 'column':
        if (bet.value === 1 && spinResult % 3 === 1) total += bet.amount * 3
        else if (bet.value === 2 && spinResult % 3 === 2) total += bet.amount * 3
        else if (bet.value === 3 && spinResult % 3 === 0 && spinResult !== 0) total += bet.amount * 3
        break
      case 'red':
        if (color === 'red') total += bet.amount * 2
        break
      case 'black':
        if (color === 'black') total += bet.amount * 2
        break
      case 'odd':
        if (spinResult !== 0 && spinResult % 2 === 1) total += bet.amount * 2
        break
      case 'even':
        if (spinResult !== 0 && spinResult % 2 === 0) total += bet.amount * 2
        break
      case 'low':
        if (spinResult >= 1 && spinResult <= 18) total += bet.amount * 2
        break
      case 'high':
        if (spinResult >= 19 && spinResult <= 36) total += bet.amount * 2
        break
    }
  }
  return total
}

export async function POST(request: NextRequest) {
  const { user, supabase } = await getAuthedUser()
  if (!user) return error('Unauthorized', 401)

  const body = await request.json()
  const { bets, american } = body as { bets: BetType[]; american: boolean }

  if (!bets || bets.length === 0) return error('No bets placed')

  const totalBet = bets.reduce((sum: number, b: BetType) => sum + b.amount, 0)

  const { data: profile } = await supabase
    .from('profiles')
    .select('balance')
    .eq('id', user.id)
    .single()

  if (!profile || profile.balance < totalBet) return error('Insufficient balance')

  // Spin the wheel server-side
  const max = american ? 37 : 36 // 37 = 00 for American
  const spinResult = Math.floor(Math.random() * (max + 1))

  const payout = calculateRoulettePayout(spinResult, bets)
  const delta = payout - totalBet

  // Atomic balance update
  await supabase.rpc('update_balance', { p_user_id: user.id, p_delta: delta })

  const result = delta >= 0 ? 'win' : 'loss'
  await supabase.from('transactions').insert({
    user_id: user.id,
    game: 'roulette',
    amount: Math.abs(delta),
    result,
  })

  if (delta > 0) {
    const { data: p } = await supabase.from('profiles').select('biggest_win').eq('id', user.id).single()
    if (p && delta > p.biggest_win) {
      await supabase.from('profiles').update({ biggest_win: delta }).eq('id', user.id)
    }
  }

  const { data: updated } = await supabase
    .from('profiles')
    .select('balance')
    .eq('id', user.id)
    .single()

  return json({
    spinResult,
    color: rouletteColor(spinResult),
    payout,
    delta,
    newBalance: updated?.balance,
  })
}
