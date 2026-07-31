import { NextRequest } from 'next/server'
import { getAuthedUser, json, error } from '../_helpers'
import { generateCrashPoint } from '@/lib/utils'

export async function POST(request: NextRequest) {
  const { user, supabase } = await getAuthedUser()
  if (!user) return error('Unauthorized', 401)

  const body = await request.json()
  const { action } = body

  if (action === 'start') {
    const { bet, autoCashout } = body
    if (!bet || bet < 100) return error('Minimum bet is 100 VC')

    const { data: profile } = await supabase
      .from('profiles')
      .select('balance')
      .eq('id', user.id)
      .single()

    if (!profile || profile.balance < bet) return error('Insufficient balance')

    const crashPoint = generateCrashPoint()

    // Deduct bet and save game state
    await supabase.rpc('update_balance', { p_user_id: user.id, p_delta: -bet })
    await supabase.from('active_crash_game').upsert({
      user_id: user.id,
      bet,
      crash_point: crashPoint,
      auto_cashout: autoCashout || null,
      created_at: new Date().toISOString(),
    })

    const { data: updated } = await supabase.from('profiles').select('balance').eq('id', user.id).single()

    // If auto-cashout is set and it's below crash point, auto-resolve
    if (autoCashout && autoCashout <= crashPoint) {
      const payout = Math.floor(bet * autoCashout)
      const profit = payout - bet
      await supabase.rpc('update_balance', { p_user_id: user.id, p_delta: payout })
      await supabase.from('active_crash_game').delete().eq('user_id', user.id)
      await supabase.from('transactions').insert({
        user_id: user.id, game: 'crash', amount: profit, result: 'win'
      })
      if (profit > 0) {
        const { data: p } = await supabase.from('profiles').select('biggest_win').eq('id', user.id).single()
        if (p && profit > p.biggest_win) {
          await supabase.from('profiles').update({ biggest_win: profit }).eq('id', user.id)
        }
      }
      const { data: final } = await supabase.from('profiles').select('balance').eq('id', user.id).single()
      return json({
        crashPoint,
        autoCashedOut: true,
        cashedOutAt: autoCashout,
        payout,
        profit,
        newBalance: final?.balance,
      })
    }

    return json({
      crashPoint,
      newBalance: updated?.balance,
    })
  }

  if (action === 'cashout') {
    const { cashoutMultiplier } = body

    const { data: game } = await supabase
      .from('active_crash_game')
      .select('*')
      .eq('user_id', user.id)
      .single()

    if (!game) return error('No active crash game')

    const crashPoint: number = game.crash_point
    const bet: number = game.bet

    if (cashoutMultiplier > crashPoint) {
      // Tried to cash out after crash - loss
      await supabase.from('active_crash_game').delete().eq('user_id', user.id)
      await supabase.from('transactions').insert({
        user_id: user.id, game: 'crash', amount: bet, result: 'loss'
      })
      const { data: p } = await supabase.from('profiles').select('balance').eq('id', user.id).single()
      return json({ crashed: true, crashPoint, newBalance: p?.balance })
    }

    const payout = Math.floor(bet * cashoutMultiplier)
    const profit = payout - bet

    await supabase.rpc('update_balance', { p_user_id: user.id, p_delta: payout })
    await supabase.from('active_crash_game').delete().eq('user_id', user.id)
    await supabase.from('transactions').insert({
      user_id: user.id, game: 'crash', amount: profit, result: 'win'
    })

    if (profit > 0) {
      const { data: p } = await supabase.from('profiles').select('biggest_win').eq('id', user.id).single()
      if (p && profit > p.biggest_win) {
        await supabase.from('profiles').update({ biggest_win: profit }).eq('id', user.id)
      }
    }

    const { data: updated } = await supabase.from('profiles').select('balance').eq('id', user.id).single()
    return json({ crashed: false, cashedOutAt: cashoutMultiplier, payout, profit, newBalance: updated?.balance })
  }

  return error('Unknown action')
}
