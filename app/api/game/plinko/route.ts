import { NextRequest } from 'next/server'
import { getAuthedUser, json, error } from '../_helpers'

type Risk = 'low' | 'medium' | 'high'

const PLINKO_MULTIPLIERS: Record<Risk, Record<number, number[]>> = {
  low: {
    8: [5.6, 2.1, 1.1, 1, 0.5, 1, 1.1, 2.1, 5.6],
    12: [8.9, 3, 1.4, 1.1, 1, 0.5, 1, 1.1, 1.4, 3, 8.9],
    16: [16, 5.6, 2.1, 1.4, 1.1, 1, 0.5, 1, 1.1, 1.4, 2.1, 5.6, 16],
  },
  medium: {
    8: [13, 3, 1.3, 0.7, 0.4, 0.7, 1.3, 3, 13],
    12: [24, 6, 2, 1.4, 0.6, 0.4, 0.6, 1.4, 2, 6, 24],
    16: [33, 11, 4, 2, 1.1, 0.6, 0.3, 0.6, 1.1, 2, 4, 11, 33],
  },
  high: {
    8: [29, 4, 1.5, 0.3, 0.2, 0.3, 1.5, 4, 29],
    12: [141, 24, 5.2, 1.4, 0.4, 0.2, 0.4, 1.4, 5.2, 24, 141],
    16: [999, 130, 26, 8.1, 2, 0.7, 0.2, 0.7, 2, 8.1, 26, 130, 999],
  },
}

function simulatePlinko(rows: number): { path: ('L' | 'R')[]; bucket: number } {
  const path: ('L' | 'R')[] = []
  let pos = 0
  for (let i = 0; i < rows; i++) {
    const dir = Math.random() < 0.5 ? 'L' : 'R'
    path.push(dir)
    if (dir === 'R') pos++
  }
  return { path, bucket: pos }
}

export async function POST(request: NextRequest) {
  const { user, supabase } = await getAuthedUser()
  if (!user) return error('Unauthorized', 401)

  const { bet, rows, risk } = await request.json() as { bet: number; rows: 8 | 12 | 16; risk: Risk }

  if (!bet || bet < 100) return error('Minimum bet is 100 VC')
  if (![8, 12, 16].includes(rows)) return error('Invalid rows')
  if (!['low', 'medium', 'high'].includes(risk)) return error('Invalid risk')

  const { data: profile } = await supabase
    .from('profiles')
    .select('balance')
    .eq('id', user.id)
    .single()

  if (!profile || profile.balance < bet) return error('Insufficient balance')

  const { path, bucket } = simulatePlinko(rows)
  const multiplierTable = PLINKO_MULTIPLIERS[risk][rows]
  const multiplier = multiplierTable[bucket]
  const payout = Math.floor(bet * multiplier)
  const delta = payout - bet

  await supabase.rpc('update_balance', { p_user_id: user.id, p_delta: delta })

  const result = delta >= 0 ? 'win' : 'loss'
  await supabase.from('transactions').insert({
    user_id: user.id,
    game: 'plinko',
    amount: Math.abs(delta),
    result,
  })

  if (delta > 0) {
    const { data: p } = await supabase.from('profiles').select('biggest_win').eq('id', user.id).single()
    if (p && delta > p.biggest_win) {
      await supabase.from('profiles').update({ biggest_win: delta }).eq('id', user.id)
    }
  }

  const { data: updated } = await supabase.from('profiles').select('balance').eq('id', user.id).single()

  return json({
    path,
    bucket,
    multiplier,
    payout,
    delta,
    newBalance: updated?.balance,
  })
}
