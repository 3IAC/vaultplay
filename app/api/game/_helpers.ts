import { createServiceClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function getAuthedUser() {
  const supabase = await createServiceClient()
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error || !user) return { user: null, supabase }
  return { user, supabase }
}

export async function processGameResult(
  userId: string,
  game: string,
  bet: number,
  winAmount: number, // net change (positive = win, negative = loss)
  result: 'win' | 'loss' | 'push'
) {
  const supabase = await createServiceClient()

  // Atomic balance update via RPC
  const { error: rpcError } = await supabase.rpc('update_balance', {
    p_user_id: userId,
    p_delta: winAmount,
  })

  if (rpcError) throw rpcError

  // Record transaction
  await supabase.from('transactions').insert({
    user_id: userId,
    game,
    amount: Math.abs(winAmount),
    result,
  })

  // Update stats
  const updateData: Record<string, unknown> = {
    games_played: supabase.rpc('increment', { x: 1 }) as unknown,
  }

  if (result === 'win') {
    updateData.total_wins = supabase.rpc('increment', { x: 1 }) as unknown
    // Check if this is biggest win
    if (winAmount > 0) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('biggest_win')
        .eq('id', userId)
        .single()
      if (profile && winAmount > profile.biggest_win) {
        updateData.biggest_win = winAmount
      }
    }
  } else if (result === 'loss') {
    updateData.total_losses = supabase.rpc('increment', { x: 1 }) as unknown
  }

  // Get updated balance
  const { data: profile } = await supabase
    .from('profiles')
    .select('balance')
    .eq('id', userId)
    .single()

  return { newBalance: profile?.balance ?? 0 }
}

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status })
}

export function error(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status })
}
