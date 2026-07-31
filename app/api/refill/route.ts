import { NextRequest } from 'next/server'
import { getAuthedUser, json, error } from '../game/_helpers'

export async function POST(request: NextRequest) {
  const { user, supabase } = await getAuthedUser()
  if (!user) return error('Unauthorized', 401)

  const { data: profile } = await supabase
    .from('profiles')
    .select('balance')
    .eq('id', user.id)
    .single()

  if (!profile) return error('Profile not found')

  if (profile.balance >= 100) {
    return error('Balance is sufficient. Refill is only available when balance < 100 VC.')
  }

  const refillAmount = 1000
  await supabase.rpc('update_balance', { p_user_id: user.id, p_delta: refillAmount })

  const { data: updated } = await supabase.from('profiles').select('balance').eq('id', user.id).single()

  return json({ refillAmount, newBalance: updated?.balance })
}
