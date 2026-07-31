'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useStore } from '@/store/use-store'
import { Shell } from '@/components/layout/shell'
import { motion } from 'framer-motion'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { formatVC } from '@/lib/utils'
import { Gift, Zap } from 'lucide-react'

const CASINO_GAMES = [
  { id: 'blackjack', name: 'Blackjack', emoji: '🃏', desc: 'Beat the dealer to 21', color: 'from-green-900 to-green-800', glow: 'glow-green' },
  { id: 'roulette', name: 'Roulette', emoji: '🎰', desc: 'Spin the wheel', color: 'from-red-900 to-red-800', glow: '' },
  { id: 'dice', name: 'Dice', emoji: '🎲', desc: 'Roll over or under', color: 'from-blue-900 to-blue-800', glow: '' },
  { id: 'mines', name: 'Mines', emoji: '💣', desc: 'Find the gems', color: 'from-yellow-900 to-yellow-800', glow: '' },
  { id: 'slots', name: 'Slots', emoji: '🎰', desc: '3 reel slot machine', color: 'from-purple-900 to-purple-800', glow: 'glow-purple' },
  { id: 'crash', name: 'Crash', emoji: '🚀', desc: 'Cash out before crash', color: 'from-orange-900 to-orange-800', glow: '' },
  { id: 'plinko', name: 'Plinko', emoji: '⚪', desc: 'Drop the ball', color: 'from-indigo-900 to-indigo-800', glow: '' },
  { id: 'coinflip', name: 'Coin Flip', emoji: '🪙', desc: 'Heads or tails', color: 'from-amber-900 to-amber-800', glow: 'glow-gold' },
  { id: 'baccarat', name: 'Baccarat', emoji: '🃏', desc: 'Player vs Banker', color: 'from-emerald-900 to-emerald-800', glow: '' },
  { id: 'videopoker', name: 'Video Poker', emoji: '♠️', desc: 'Jacks or Better', color: 'from-slate-800 to-slate-700', glow: '' },
  { id: 'keno', name: 'Keno', emoji: '🎱', desc: 'Pick your numbers', color: 'from-teal-900 to-teal-800', glow: '' },
  { id: 'hilo', name: 'Hi-Lo', emoji: '🔼', desc: 'Higher or Lower?', color: 'from-pink-900 to-pink-800', glow: '' },
]

const ARCADE_GAMES = [
  { id: 'vault-runner', name: 'Vault Runner', emoji: '🏃', desc: 'Endless runner • Earn VC', color: 'from-cyan-900 to-cyan-800', glow: 'glow-cyan' },
  { id: 'vault-hop', name: 'Vault Hop', emoji: '🐸', desc: 'Crossy road • Earn VC', color: 'from-lime-900 to-lime-800', glow: '' },
]

const COLLECTIBLE_GAMES = [
  { id: 'packs', name: 'VaultDex Packs', emoji: '🎴', desc: '500 VC · 5 cards · 151 Pokémon', color: 'from-violet-900 to-violet-800', glow: 'glow-purple', href: '/packs' },
]

const ticker = [
  '🎉 player_xyz just won 25,000 VC at Crash!',
  '🏆 vaultking hit a Royal Flush for 40,000 VC!',
  '💎 cryptofrog found 8 gems in Mines for 12,000 VC!',
  '🚀 moonshot cashed out at 11.2x for 56,000 VC!',
  '🎰 luckystar landed Triple 7s for 50,000 VC!',
  '🃏 cardshark hit Blackjack for 15,000 VC!',
  '⭐ starlord opened a Secret Rare Mewtwo!',
]

function GameCard({ id, name, emoji, desc, color, glow, href }: {
  id?: string; name: string; emoji: string; desc: string; color: string; glow: string; href?: string
}) {
  const link = href || `/game/${id}`
  return (
    <motion.div
      whileHover={{ y: -4, scale: 1.02 }}
      transition={{ duration: 0.2 }}
      className="game-card"
    >
      <Link href={link}>
        <div className={`glass rounded-2xl overflow-hidden border border-white/[0.06] hover:border-white/[0.12] transition-all ${glow}`}>
          <div className={`h-24 bg-gradient-to-br ${color} flex items-center justify-center relative overflow-hidden`}>
            <span className="text-5xl">{emoji}</span>
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
          </div>
          <div className="p-3">
            <div className="font-bold text-white text-sm">{name}</div>
            <div className="text-white/40 text-xs mt-0.5">{desc}</div>
          </div>
        </div>
      </Link>
    </motion.div>
  )
}

export function Lobby() {
  const { profile, updateBalance } = useStore()
  const [tickerIdx, setTickerIdx] = useState(0)
  const [dailyLoading, setDailyLoading] = useState(false)
  const [refilling, setRefilling] = useState(false)

  useEffect(() => {
    const interval = setInterval(() => {
      setTickerIdx(i => (i + 1) % ticker.length)
    }, 3500)
    return () => clearInterval(interval)
  }, [])

  async function claimDaily() {
    setDailyLoading(true)
    const res = await fetch('/api/daily-bonus', { method: 'POST' })
    const data = await res.json()
    if (!res.ok) {
      toast.error(data.error)
    } else {
      updateBalance(data.newBalance)
      toast.success(`🎁 Daily bonus claimed! +${data.bonus.toLocaleString()} VC`)
    }
    setDailyLoading(false)
  }

  async function refill() {
    setRefilling(true)
    const res = await fetch('/api/refill', { method: 'POST' })
    const data = await res.json()
    if (!res.ok) {
      toast.error(data.error)
    } else {
      updateBalance(data.newBalance)
      toast.success('💰 1,000 VC added to your balance!')
    }
    setRefilling(false)
  }

  return (
    <Shell>
      {/* Welcome banner */}
      <div className="glass-gold rounded-2xl p-5 mb-6 border border-[#f0c040]/20">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-black text-gold-gradient">
              Welcome back, {profile?.username || 'Player'} 👋
            </h1>
            <p className="text-white/50 text-sm mt-1">
              Balance: <span className="text-[#f0c040] font-bold">{profile ? formatVC(profile.balance) : '—'} VC</span>
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={claimDaily}
              disabled={dailyLoading}
              className="flex items-center gap-2 px-4 py-2 bg-[#f0c040]/10 hover:bg-[#f0c040]/20 border border-[#f0c040]/30 text-[#f0c040] rounded-xl text-sm font-bold transition-colors disabled:opacity-50"
            >
              <Gift className="w-4 h-4" />
              Daily Bonus
            </button>
            {profile && profile.balance < 100 && (
              <button
                onClick={refill}
                disabled={refilling}
                className="flex items-center gap-2 px-4 py-2 bg-green-900/30 hover:bg-green-900/50 border border-green-500/30 text-green-400 rounded-xl text-sm font-bold transition-colors disabled:opacity-50"
              >
                <Zap className="w-4 h-4" />
                Refill (1K VC)
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Live ticker */}
      <div className="overflow-hidden rounded-xl bg-white/[0.03] border border-white/[0.05] mb-6 px-4 py-2.5">
        <motion.div
          key={tickerIdx}
          initial={{ x: 100, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: -100, opacity: 0 }}
          className="text-sm text-white/60"
        >
          {ticker[tickerIdx]}
        </motion.div>
      </div>

      {/* Casino Games */}
      <section className="mb-8">
        <h2 className="text-lg font-black text-white mb-4 flex items-center gap-2">
          🎰 Casino Games
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {CASINO_GAMES.map(g => <GameCard key={g.id} {...g} />)}
        </div>
      </section>

      {/* Arcade Games */}
      <section className="mb-8">
        <h2 className="text-lg font-black text-white mb-4 flex items-center gap-2">
          🎮 Arcade Games <span className="text-xs text-green-400 font-normal">Earn real VC!</span>
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {ARCADE_GAMES.map(g => <GameCard key={g.id} {...g} />)}
        </div>
      </section>

      {/* Collectibles */}
      <section>
        <h2 className="text-lg font-black text-white mb-4 flex items-center gap-2">
          🎴 Collectibles
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {COLLECTIBLE_GAMES.map(g => <GameCard key={g.id} {...g} />)}
        </div>
      </section>
    </Shell>
  )
}
