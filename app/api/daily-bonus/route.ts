import { NextRequest } from 'next/server'
import { getAuthedUser, json, error } from '../game/_helpers'

const DAILY_BONUS = 500
const COOLDOWN_HOURS = 24

export async function POST(request: NextRequest) {
  const { user, supabase } = await getAuthedUser()
  if (!user) return error('Unauthorized', 401)

  const { data: profile } = await supabase
    .from('profiles')
    .select('last_login, balance')
    .eq('id', user.id)
    .single()

  if (!profile) return error('Profile not found')

  const now = new Date()
  const lastLogin = profile.last_login ? new Date(profile.last_login) : null

  if (lastLogin) {
    const hoursSince = (now.getTime() - lastLogin.getTime()) / (1000 * 60 * 60)
    if (hoursSince < COOLDOWN_HOURS) {
      const nextBonus = new Date(lastLogin.getTime() + COOLDOWN_HOURS * 60 * 60 * 1000)
      return error(`Daily bonus available in ${Math.ceil(COOLDOWN_HOURS - hoursSince)} hours`)
    }
  }

  await supabase.rpc('update_balance', { p_user_id: user.id, p_delta: DAILY_BONUS })
  await supabase.from('profiles').update({ last_login: now.toISOString() }).eq('id', user.id)

  const { data: updated } = await supabase.from('profiles').select('balance').eq('id', user.id).single()

  return json({ bonus: DAILY_BONUS, newBalance: updated?.balance })
}
