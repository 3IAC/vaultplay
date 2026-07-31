'use client'

import { useState } from 'react'
import { GameShell, GameCard } from '@/components/game/game-shell'
import { useStore } from '@/store/use-store'
import { Card } from '@/types'
import { cardColor } from '@/lib/utils'
import { toast } from 'sonner'
import { motion, AnimatePresence } from 'framer-motion'
import { playCoinWin, playLose, playCardDeal } from '@/lib/sounds'
import { QuickBetButtons } from '@/components/game/bet-controls'

function MiniCard({ card }: { card: Card }) {
  const isRed = cardColor(card.suit) === 'red'
  return (
    <motion.div
      initial={{ y: -40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className={`w-10 h-14 rounded-md bg-white flex flex-col items-center justify-center text-xs font-bold shadow-lg border ${isRed ? 'text-red-600' : 'text-gray-900'}`}
    >
      <span>{card.rank}</span>
      <span className="text-base">{card.suit}</span>
    </motion.div>
  )
}

type Bet = 'player' | 'banker' | 'tie'

export default function BaccaratPage() {
  const { profile, updateBalance } = useStore()
  const [bet, setBet] = useState(500)
  const [betOn, setBetOn] = useState<Bet>('player')
  const [playing, setPlaying] = useState(false)
  const [playerCards, setPlayerCards] = useState<Card[]>([])
  const [bankerCards, setBankerCards] = useState<Card[]>([])
  const [outcome, setOutcome] = useState<string>('')
  const [delta, setDelta] = useState<number | null>(null)
  const [history, setHistory] = useState<string[]>([])

  async function handlePlay() {
    if (!profile || profile.balance < bet) { toast.error('Insufficient balance'); return }
    setPlaying(true)
    setPlayerCards([])
    setBankerCards([])
    setOutcome('')
    setDelta(null)

    playCardDeal()

    const res = await fetch('/api/game/baccarat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bet, betOn }),
    })
    const data = await res.json()
    if (!res.ok) { toast.error(data.error); setPlaying(false); return }

    // Animate cards dealing
    for (let i = 0; i < data.playerCards.length; i++) {
      await new Promise(r => setTimeout(r, 300))
      setPlayerCards(data.playerCards.slice(0, i + 1))
    }
    for (let i = 0; i < data.bankerCards.length; i++) {
      await new Promise(r => setTimeout(r, 300))
      setBankerCards(data.bankerCards.slice(0, i + 1))
    }

    await new Promise(r => setTimeout(r, 500))
    setOutcome(data.outcome)
    setDelta(data.delta)
    updateBalance(data.newBalance)
    setHistory(h => [data.outcome[0].toUpperCase(), ...h.slice(0, 19)])

    if (data.delta > 0) {
      playCoinWin()
      toast.success(`${data.outcome === betOn ? '🏆 WIN!' : ''} ${data.delta > 0 ? '+' : ''}${data.delta.toLocaleString()} VC`)
    } else {
      playLose()
      toast.error(`${data.outcome.charAt(0).toUpperCase() + data.outcome.slice(1)} wins! Loss`)
    }

    setPlaying(false)
  }

  const betOptions: { key: Bet; label: string; odds: string; color: string }[] = [
    { key: 'player', label: 'Player', odds: '1:1', color: 'bg-blue-700 hover:bg-blue-600' },
    { key: 'tie', label: 'Tie', odds: '8:1', color: 'bg-green-700 hover:bg-green-600' },
    { key: 'banker', label: 'Banker', odds: '0.95:1', color: 'bg-red-700 hover:bg-red-600' },
  ]

  return (
    <GameShell title="Baccarat">
      <div className="max-w-xl mx-auto space-y-4">
        {/* Table */}
        <GameCard className="roulette-table">
          <div className="grid grid-cols-2 gap-6 py-4">
            <div className="text-center">
              <div className="text-xs text-white/60 mb-3">PLAYER</div>
              <div className="flex gap-2 justify-center min-h-[60px] items-center">
                {playerCards.map((c, i) => <MiniCard key={i} card={c} />)}
              </div>
              <div className="text-2xl font-black text-white mt-2">{playerCards.length > 0 ? Math.floor(playerCards.reduce((s, c) => s + (c.rank === 'A' ? 1 : ['J','Q','K'].includes(c.rank) ? 0 : parseInt(c.rank)), 0) % 10) : '-'}</div>
            </div>
            <div className="text-center">
              <div className="text-xs text-white/60 mb-3">BANKER</div>
              <div className="flex gap-2 justify-center min-h-[60px] items-center">
                {bankerCards.map((c, i) => <MiniCard key={i} card={c} />)}
              </div>
              <div className="text-2xl font-black text-white mt-2">{bankerCards.length > 0 ? Math.floor(bankerCards.reduce((s, c) => s + (c.rank === 'A' ? 1 : ['J','Q','K'].includes(c.rank) ? 0 : parseInt(c.rank)), 0) % 10) : '-'}</div>
            </div>
          </div>

          {outcome && (
            <div className={`text-center py-2 font-black text-xl ${delta && delta > 0 ? 'text-green-400' : 'text-red-400'}`}>
              {outcome.charAt(0).toUpperCase() + outcome.slice(1)} Wins! {delta !== null ? (delta > 0 ? `+${delta.toLocaleString()}` : delta.toLocaleString()) : ''} VC
            </div>
          )}

          {/* Road map */}
          <div className="flex gap-1 flex-wrap mt-3">
            {history.map((h, i) => (
              <span key={i} className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${h === 'P' ? 'bg-blue-600' : h === 'B' ? 'bg-red-600' : 'bg-green-600'}`}>{h}</span>
            ))}
          </div>
        </GameCard>

        {/* Bet selector */}
        <GameCard>
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2">
              {betOptions.map(({ key, label, odds, color }) => (
                <button
                  key={key}
                  onClick={() => setBetOn(key)}
                  disabled={playing}
                  className={`py-3 rounded-xl text-center border-2 transition-all ${
                    betOn === key ? `${color} border-white/50 text-white` : 'border-white/10 text-white/40 hover:border-white/20 bg-white/5'
                  }`}
                >
                  <div className="font-bold text-sm">{label}</div>
                  <div className="text-xs opacity-70">{odds}</div>
                </button>
              ))}
            </div>

            <QuickBetButtons onBet={setBet} disabled={playing} />
            <div className="text-center text-sm">Bet: <span className="text-[#f0c040] font-bold">{bet.toLocaleString()} VC</span></div>

            <button
              onClick={handlePlay}
              disabled={playing || !profile || profile.balance < bet}
              className="w-full py-3 bg-gradient-to-r from-[#f0c040] to-[#c9a020] text-black font-black text-lg rounded-xl hover:opacity-90 disabled:opacity-50 transition-opacity glow-gold"
            >
              {playing ? '🃏 Dealing...' : '🃏 DEAL'}
            </button>
          </div>
        </GameCard>
      </div>
    </GameShell>
  )
}
