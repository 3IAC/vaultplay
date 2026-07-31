import { NextRequest } from 'next/server'
import { getAuthedUser, json, error } from '../_helpers'

export async function POST(request: NextRequest) {
  const { user, supabase } = await getAuthedUser()
  if (!user) return error('Unauthorized', 401)

  const body = await request.json()
  const { bet, target, direction, winChance } = body as {
    bet: number
    target: number
    direction: 'over' | 'under'
    winChance: number
  }

  if (!bet || bet < 100) return error('Minimum bet is 100 VC')
  if (winChance < 1 || winChance > 95) return error('Win chance must be 1-95%')

  const { data: profile } = await supabase
    .from('profiles')
    .select('balance')
    .eq('id', user.id)
    .single()

  if (!profile || profile.balance < bet) return error('Insufficient balance')

  const roll = Math.random() * 100

  let won = false
  if (direction === 'over') {
    won = roll > target
  } else {
    won = roll < target
  }

  const multiplier = (99 / winChance)
  const delta = won ? Math.floor(bet * multiplier - bet) : -bet

  await supabase.rpc('update_balance', { p_user_id: user.id, p_delta: delta })

  const result = won ? 'win' : 'loss'
  await supabase.from('transactions').insert({
    user_id: user.id,
    game: 'dice',
    amount: Math.abs(delta),
    result,
  })

  if (won && delta > 0) {
    const { data: p } = await supabase.from('profiles').select('biggest_win').eq('id', user.id).single()
    if (p && delta > p.biggest_win) {
      await supabase.from('profiles').update({ biggest_win: delta }).eq('id', user.id)
    }
  }

  const { data: updated } = await supabase.from('profiles').select('balance').eq('id', user.id).single()

  return json({
    roll: Math.round(roll * 100) / 100,
    won,
    multiplier: Math.round(multiplier * 100) / 100,
    delta,
    newBalance: updated?.balance,
  })
}
