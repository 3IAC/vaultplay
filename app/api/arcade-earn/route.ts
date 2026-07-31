import { NextRequest } from 'next/server'
import { getAuthedUser, json, error } from '../game/_helpers'

const CAPS: Record<string, number> = {
  'vault-runner': 500,
  'vault-hop': 300,
}

export async function POST(request: NextRequest) {
  const { user, supabase } = await getAuthedUser()
  if (!user) return error('Unauthorized', 401)

  const { game, score } = await request.json() as { game: string; score: number }

  if (!CAPS[game]) return error('Invalid arcade game')
  if (!score || score <= 0) return error('Invalid score')

  const today = new Date().toISOString().split('T')[0]

  // Check today's earnings for this game
  const { data: todayTx } = await supabase
    .from('transactions')
    .select('amount')
    .eq('user_id', user.id)
    .eq('game', `arcade-${game}`)
    .gte('created_at', `${today}T00:00:00.000Z`)

  const earnedToday = todayTx?.reduce((sum, t) => sum + t.amount, 0) || 0
  const cap = CAPS[game]
  const remaining = cap - earnedToday

  if (remaining <= 0) {
    return json({ earned: 0, message: `Daily cap of ${cap} VC reached for today`, newBalance: null })
  }

  let earned = 0
  if (game === 'vault-runner') earned = Math.min(score, remaining)
  if (game === 'vault-hop') earned = Math.min(score * 2, remaining)

  if (earned > 0) {
    await supabase.rpc('update_balance', { p_user_id: user.id, p_delta: earned })
    await supabase.from('transactions').insert({
      user_id: user.id,
      game: `arcade-${game}`,
      amount: earned,
      result: 'win',
    })
  }

  // Update high scores
  const hsField = game === 'vault-runner' ? 'runner_high_score' : 'hop_high_score'
  const { data: profile } = await supabase.from('profiles').select(hsField).eq('id', user.id).single()
  if (profile && score > (profile[hsField as keyof typeof profile] as number || 0)) {
    await supabase.from('profiles').update({ [hsField]: score }).eq('id', user.id)
  }

  const { data: updated } = await supabase.from('profiles').select('balance').eq('id', user.id).single()

  return json({ earned, newBalance: updated?.balance })
}
