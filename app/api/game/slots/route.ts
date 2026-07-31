import { NextRequest } from 'next/server'
import { getAuthedUser, json, error } from '../_helpers'

const SYMBOLS = ['🍒', '🍋', '🔔', '💎', '7️⃣', '⭐', 'BAR']
const WEIGHTS = [30, 25, 20, 10, 8, 5, 2] // Lower = rarer

function weightedRandom(): string {
  const totalWeight = WEIGHTS.reduce((a, b) => a + b, 0)
  let r = Math.random() * totalWeight
  for (let i = 0; i < SYMBOLS.length; i++) {
    r -= WEIGHTS[i]
    if (r <= 0) return SYMBOLS[i]
  }
  return SYMBOLS[0]
}

function spinReels(count = 3): string[] {
  return Array.from({ length: count * 3 }, () => weightedRandom())
}

function calculatePayout(reels: string[], bet: number): { payout: number; winning: boolean; line: string } {
  // Check middle row (indices 1, 4, 7 in 3x3 grid)
  const row = [reels[1], reels[4], reels[7]]
  const [a, b, c] = row

  if (a === b && b === c) {
    switch (a) {
      case '7️⃣': return { payout: bet * 100, winning: true, line: 'Triple 7s!' }
      case '💎': return { payout: bet * 50, winning: true, line: 'Triple Diamonds!' }
      case 'BAR': return { payout: bet * 20, winning: true, line: 'Triple BAR!' }
      case '⭐': return { payout: bet * 15, winning: true, line: 'Triple Stars!' }
      case '🔔': return { payout: bet * 10, winning: true, line: 'Triple Bells!' }
      case '🍒': return { payout: bet * 5, winning: true, line: 'Triple Cherries!' }
      case '🍋': return { payout: bet * 3, winning: true, line: 'Triple Lemons!' }
    }
  }

  // Two of a kind
  if (a === b || b === c) {
    const sym = a === b ? a : b
    if (sym === '7️⃣') return { payout: bet * 5, winning: true, line: 'Two 7s!' }
    if (sym === '💎') return { payout: bet * 3, winning: true, line: 'Two Diamonds!' }
    if (sym === '🍒') return { payout: bet * 2, winning: true, line: 'Two Cherries!' }
  }

  // Scatter: 3 stars in full grid
  const stars = reels.filter(s => s === '⭐').length
  if (stars >= 3) return { payout: bet * 0, winning: true, line: 'Free Spins!' }

  return { payout: 0, winning: false, line: '' }
}

export async function POST(request: NextRequest) {
  const { user, supabase } = await getAuthedUser()
  if (!user) return error('Unauthorized', 401)

  const body = await request.json()
  const { bet, theme } = body as { bet: number; theme: string }

  if (!bet || bet < 100) return error('Minimum bet is 100 VC')

  const { data: profile } = await supabase
    .from('profiles')
    .select('balance')
    .eq('id', user.id)
    .single()

  if (!profile || profile.balance < bet) return error('Insufficient balance')

  const reels = spinReels(3)
  const stars = reels.filter(s => s === '⭐').length
  const freeSpins = stars >= 3 ? 10 : 0
  const { payout, winning, line } = calculatePayout(reels, bet)

  const delta = payout - bet
  await supabase.rpc('update_balance', { p_user_id: user.id, p_delta: delta })

  const result = delta >= 0 ? 'win' : 'loss'
  await supabase.from('transactions').insert({
    user_id: user.id,
    game: `slots-${theme || 'classic'}`,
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
    reels,
    payout,
    delta,
    winning,
    line,
    freeSpins,
    newBalance: updated?.balance,
  })
}
