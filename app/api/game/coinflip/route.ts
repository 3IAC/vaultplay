import { NextRequest } from 'next/server'
import { getAuthedUser, json, error } from '../_helpers'

export async function POST(request: NextRequest) {
  const { user, supabase } = await getAuthedUser()
  if (!user) return error('Unauthorized', 401)

  const { bet, choice } = await request.json() as { bet: number; choice: 'heads' | 'tails' }

  if (!bet || bet < 100) return error('Minimum bet is 100 VC')
  if (!['heads', 'tails'].includes(choice)) return error('Invalid choice')

  const { data: profile } = await supabase
    .from('profiles')
    .select('balance')
    .eq('id', user.id)
    .single()

  if (!profile || profile.balance < bet) return error('Insufficient balance')

  // 49.5% chance of winning (1% house edge)
  const r = Math.random()
  const result: 'heads' | 'tails' = r < 0.5 ? 'heads' : 'tails'
  const won = result === choice

  const delta = won ? bet : -bet

  await supabase.rpc('update_balance', { p_user_id: user.id, p_delta: delta })
  await supabase.from('transactions').insert({
    user_id: user.id,
    game: 'coinflip',
    amount: Math.abs(delta),
    result: won ? 'win' : 'loss',
  })

  if (won && delta > 0) {
    const { data: p } = await supabase.from('profiles').select('biggest_win').eq('id', user.id).single()
    if (p && delta > p.biggest_win) {
      await supabase.from('profiles').update({ biggest_win: delta }).eq('id', user.id)
    }
  }

  const { data: updated } = await supabase.from('profiles').select('balance').eq('id', user.id).single()

  return json({ result, won, delta, newBalance: updated?.balance })
}
