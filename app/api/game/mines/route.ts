import { NextRequest } from 'next/server'
import { getAuthedUser, json, error } from '../_helpers'
import { shuffle, minesMultiplier } from '@/lib/utils'

export async function POST(request: NextRequest) {
  const { user, supabase } = await getAuthedUser()
  if (!user) return error('Unauthorized', 401)

  const body = await request.json()
  const { action } = body

  if (action === 'start') {
    const { bet, mineCount } = body
    if (!bet || bet < 100) return error('Minimum bet is 100 VC')
    if (!mineCount || mineCount < 1 || mineCount > 24) return error('Invalid mine count')

    const { data: profile } = await supabase
      .from('profiles')
      .select('balance')
      .eq('id', user.id)
      .single()

    if (!profile || profile.balance < bet) return error('Insufficient balance')

    // Generate mine positions server-side
    const allPositions = Array.from({ length: 25 }, (_, i) => i)
    const shuffled = shuffle(allPositions)
    const minePositions = shuffled.slice(0, mineCount)

    // Deduct bet
    await supabase.rpc('update_balance', { p_user_id: user.id, p_delta: -bet })

    // Save active game state
    await supabase.from('active_mines_game').upsert({
      user_id: user.id,
      mine_positions: minePositions,
      mine_count: mineCount,
      bet,
      revealed: [],
      created_at: new Date().toISOString(),
    })

    const { data: updated } = await supabase.from('profiles').select('balance').eq('id', user.id).single()

    return json({
      success: true,
      newBalance: updated?.balance,
    })
  }

  if (action === 'reveal') {
    const { tileIndex } = body

    // Fetch active game
    const { data: game } = await supabase
      .from('active_mines_game')
      .select('*')
      .eq('user_id', user.id)
      .single()

    if (!game) return error('No active game')

    const minePositions: number[] = game.mine_positions
    const revealed: number[] = game.revealed || []
    const bet: number = game.bet
    const mineCount: number = game.mine_count

    if (revealed.includes(tileIndex)) return error('Tile already revealed')

    if (minePositions.includes(tileIndex)) {
      // Hit a mine!
      await supabase.from('active_mines_game').delete().eq('user_id', user.id)
      await supabase.from('transactions').insert({
        user_id: user.id, game: 'mines', amount: bet, result: 'loss'
      })
      const { data: p } = await supabase.from('profiles').select('balance').eq('id', user.id).single()

      return json({
        hit: true,
        minePositions,
        newBalance: p?.balance,
      })
    }

    // Safe tile
    const newRevealed = [...revealed, tileIndex]
    const multiplier = minesMultiplier(25, mineCount, newRevealed.length)

    await supabase.from('active_mines_game').update({ revealed: newRevealed }).eq('user_id', user.id)

    return json({
      hit: false,
      revealed: newRevealed,
      multiplier,
      cashoutValue: Math.floor(bet * multiplier),
    })
  }

  if (action === 'cashout') {
    const { data: game } = await supabase
      .from('active_mines_game')
      .select('*')
      .eq('user_id', user.id)
      .single()

    if (!game) return error('No active game')

    const revealed: number[] = game.revealed || []
    if (revealed.length === 0) {
      // Cancel game, refund bet
      await supabase.rpc('update_balance', { p_user_id: user.id, p_delta: game.bet })
      await supabase.from('active_mines_game').delete().eq('user_id', user.id)
      const { data: p } = await supabase.from('profiles').select('balance').eq('id', user.id).single()
      return json({ success: true, payout: game.bet, newBalance: p?.balance })
    }

    const multiplier = minesMultiplier(25, game.mine_count, revealed.length)
    const payout = Math.floor(game.bet * multiplier)
    const profit = payout - game.bet

    await supabase.rpc('update_balance', { p_user_id: user.id, p_delta: payout })
    await supabase.from('active_mines_game').delete().eq('user_id', user.id)

    await supabase.from('transactions').insert({
      user_id: user.id, game: 'mines', amount: profit, result: 'win'
    })

    if (profit > 0) {
      const { data: p } = await supabase.from('profiles').select('biggest_win').eq('id', user.id).single()
      if (p && profit > p.biggest_win) {
        await supabase.from('profiles').update({ biggest_win: profit }).eq('id', user.id)
      }
    }

    const { data: updated } = await supabase.from('profiles').select('balance').eq('id', user.id).single()

    return json({
      success: true,
      payout,
      profit,
      multiplier,
      minePositions: game.mine_positions,
      newBalance: updated?.balance,
    })
  }

  return error('Unknown action')
}
