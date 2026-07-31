'use client'

import { useState } from 'react'
import { GameShell, GameCard } from '@/components/game/game-shell'
import { useStore } from '@/store/use-store'
import { toast } from 'sonner'
import { motion } from 'framer-motion'
import { playCoinWin, playBigWin, playLose } from '@/lib/sounds'
import { QuickBetButtons } from '@/components/game/bet-controls'
import { cn } from '@/lib/utils'

export default function KenoPage() {
  const { profile, updateBalance, triggerCoinRain } = useStore()
  const [bet, setBet] = useState(500)
  const [picks, setPicks] = useState<number[]>([])
  const [drawn, setDrawn] = useState<number[]>([])
  const [matches, setMatches] = useState<number[]>([])
  const [playing, setPlaying] = useState(false)
  const [delta, setDelta] = useState<number | null>(null)

  function togglePick(n: number) {
    if (playing) return
    if (picks.includes(n)) {
      setPicks(picks.filter(p => p !== n))
    } else if (picks.length < 10) {
      setPicks([...picks, n])
    } else {
      toast.error('Maximum 10 picks')
    }
  }

  async function handlePlay() {
    if (!profile || profile.balance < bet) { toast.error('Insufficient balance'); return }
    if (picks.length === 0) { toast.error('Select at least 1 number'); return }
    setPlaying(true)
    setDrawn([])
    setMatches([])
    setDelta(null)

    const res = await fetch('/api/game/keno', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bet, picks }),
    })
    const data = await res.json()
    if (!res.ok) { toast.error(data.error); setPlaying(false); return }

    // Animate balls drawing one by one
    for (let i = 0; i < data.drawn.length; i++) {
      await new Promise(r => setTimeout(r, 100))
      setDrawn(data.drawn.slice(0, i + 1))
    }

    setMatches(data.matches)
    setDelta(data.delta)
    updateBalance(data.newBalance)

    if (data.delta > 0) {
      if (data.delta >= 5000) { playBigWin(); triggerCoinRain() }
      else playCoinWin()
      toast.success(`🎱 ${data.matchCount} matches! ${data.payoutMultiplier}x — +${data.payout.toLocaleString()} VC`)
    } else {
      playLose()
      toast.error(`🎱 ${data.matchCount} matches. Better luck next draw!`)
    }
    setPlaying(false)
  }

  return (
    <GameShell title="Keno" sidebar={
      <div className="space-y-4">
        <GameCard>
          <div className="space-y-3">
            <div className="text-xs text-white/50">
              Picks: <span className="text-[#f0c040] font-bold">{picks.length}/10</span>
            </div>
            <QuickBetButtons onBet={setBet} disabled={playing} />
            <div className="text-center text-sm">Bet: <span className="text-[#f0c040] font-bold">{bet.toLocaleString()} VC</span></div>
            <button onClick={() => { setPicks([]); setDrawn([]); setMatches([]); setDelta(null) }}
              className="w-full py-2 text-xs bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-white/50">
              Clear Picks
            </button>
            <button onClick={handlePlay}
              disabled={playing || picks.length === 0 || !profile || profile.balance < bet}
              className="w-full py-2.5 bg-gradient-to-r from-[#f0c040] to-[#c9a020] text-black font-bold rounded-xl hover:opacity-90 disabled:opacity-50">
              {playing ? '🎱 Drawing...' : '🎱 DRAW'}
            </button>
            {delta !== null && (
              <div className={`text-center py-2 rounded-xl font-bold ${delta > 0 ? 'bg-green-900/20 text-green-400' : 'bg-red-900/10 text-red-400'}`}>
                {matches.length} matches
                {delta > 0 ? ` +${delta.toLocaleString()} VC` : ' — No win'}
              </div>
            )}
          </div>
        </GameCard>
      </div>
    }>
      <GameCard>
        <div className="grid grid-cols-10 gap-1.5">
          {Array.from({ length: 80 }, (_, i) => i + 1).map(n => {
            const isPick = picks.includes(n)
            const isDrawn = drawn.includes(n)
            const isMatch = matches.includes(n)
            return (
              <motion.button
                key={n}
                onClick={() => togglePick(n)}
                animate={isDrawn ? { scale: [1, 1.2, 1] } : {}}
                className={cn(
                  'keno-number',
                  isPick && !isDrawn && 'selected',
                  isDrawn && !isMatch && 'drawn',
                  isMatch && 'match',
                )}
              >
                {n}
              </motion.button>
            )
          })}
        </div>
      </GameCard>
    </GameShell>
  )
}
