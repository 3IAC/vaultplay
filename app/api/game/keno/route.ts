import { NextRequest } from 'next/server'
import { getAuthedUser, json, error } from '../_helpers'
import { shuffle, kenoPayout } from '@/lib/utils'

export async function POST(request: NextRequest) {
  const { user, supabase } = await getAuthedUser()
  if (!user) return error('Unauthorized', 401)

  const { bet, picks } = await request.json() as { bet: number; picks: number[] }

  if (!bet || bet < 100) return error('Minimum bet is 100 VC')
  if (!picks || picks.length < 1 || picks.length > 20) return error('Pick 1-20 numbers')

  const { data: profile } = await supabase
    .from('profiles')
    .select('balance')
    .eq('id', user.id)
    .single()

  if (!profile || profile.balance < bet) return error('Insufficient balance')

  // Draw 20 numbers from 1-80
  const all = Array.from({ length: 80 }, (_, i) => i + 1)
  const drawn = shuffle(all).slice(0, 20)

  const matches = picks.filter(n => drawn.includes(n))
  const matchCount = matches.length
  const payoutMultiplier = kenoPayout(picks.length, matchCount)
  const payout = Math.floor(bet * payoutMultiplier)
  const delta = payout - bet

  await supabase.rpc('update_balance', { p_user_id: user.id, p_delta: delta })

  const result = delta >= 0 ? 'win' : 'loss'
  await supabase.from('transactions').insert({
    user_id: user.id, game: 'keno', amount: Math.abs(delta), result
  })

  if (delta > 0) {
    const { data: p } = await supabase.from('profiles').select('biggest_win').eq('id', user.id).single()
    if (p && delta > p.biggest_win) {
      await supabase.from('profiles').update({ biggest_win: delta }).eq('id', user.id)
    }
  }

  const { data: updated } = await supabase.from('profiles').select('balance').eq('id', user.id).single()

  return json({
    drawn,
    matches,
    matchCount,
    payoutMultiplier,
    payout,
    delta,
    newBalance: updated?.balance,
  })
}
