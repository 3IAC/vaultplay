'use client'

import { useState, useRef, useCallback } from 'react'
import { GameShell, GameCard } from '@/components/game/game-shell'
import { useStore } from '@/store/use-store'
import { toast } from 'sonner'
import { playCoinWin, playBigWin, playLose } from '@/lib/sounds'
import { QuickBetButtons } from '@/components/game/bet-controls'
import { cn } from '@/lib/utils'

type Risk = 'low' | 'medium' | 'high'

const MULTIPLIERS: Record<Risk, Record<number, number[]>> = {
  low: {
    8: [5.6, 2.1, 1.1, 1, 0.5, 1, 1.1, 2.1, 5.6],
    12: [8.9, 3, 1.4, 1.1, 1, 0.5, 1, 1.1, 1.4, 3, 8.9],
    16: [16, 5.6, 2.1, 1.4, 1.1, 1, 0.5, 1, 1.1, 1.4, 2.1, 5.6, 16],
  },
  medium: {
    8: [13, 3, 1.3, 0.7, 0.4, 0.7, 1.3, 3, 13],
    12: [24, 6, 2, 1.4, 0.6, 0.4, 0.6, 1.4, 2, 6, 24],
    16: [33, 11, 4, 2, 1.1, 0.6, 0.3, 0.6, 1.1, 2, 4, 11, 33],
  },
  high: {
    8: [29, 4, 1.5, 0.3, 0.2, 0.3, 1.5, 4, 29],
    12: [141, 24, 5.2, 1.4, 0.4, 0.2, 0.4, 1.4, 5.2, 24, 141],
    16: [999, 130, 26, 8.1, 2, 0.7, 0.2, 0.7, 2, 8.1, 26, 130, 999],
  },
}

function getBucketColor(mult: number): string {
  if (mult >= 10) return 'bg-[#f0c040] text-black'
  if (mult >= 2) return 'bg-green-600 text-white'
  if (mult >= 1) return 'bg-blue-600 text-white'
  return 'bg-red-700 text-white'
}

export default function PlinkoPage() {
  const { profile, updateBalance, triggerCoinRain } = useStore()
  const [bet, setBet] = useState(500)
  const [rows, setRows] = useState<8 | 12 | 16>(8)
  const [risk, setRisk] = useState<Risk>('medium')
  const [dropping, setDropping] = useState(false)
  const [activeBucket, setActiveBucket] = useState<number | null>(null)
  const [lastResult, setLastResult] = useState<{ multiplier: number; delta: number } | null>(null)
  const [ballPath, setBallPath] = useState<('L' | 'R')[]>([])
  const [animating, setAnimating] = useState(false)

  const multsForRows = MULTIPLIERS[risk][rows]

  async function handleDrop() {
    if (!profile || profile.balance < bet) { toast.error('Insufficient balance'); return }
    setDropping(true)
    setActiveBucket(null)
    setLastResult(null)
    setBallPath([])

    try {
      const res = await fetch('/api/game/plinko', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bet, rows, risk }),
      })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error); setDropping(false); return }

      setBallPath(data.path)
      setAnimating(true)

      // Animate the ball dropping through pegs
      await new Promise(r => setTimeout(r, rows * 100 + 300))

      setActiveBucket(data.bucket)
      setLastResult({ multiplier: data.multiplier, delta: data.delta })
      updateBalance(data.newBalance)
      setAnimating(false)

      if (data.delta >= 0) {
        if (data.delta >= 5000) { playBigWin(); triggerCoinRain() }
        else playCoinWin()
        toast.success(`🎯 ${data.multiplier}x — ${data.delta >= 0 ? '+' : ''}${data.delta.toLocaleString()} VC`)
      } else {
        playLose()
      }
    } catch { toast.error('Network error') }
    setDropping(false)
  }

  return (
    <GameShell title="Plinko" sidebar={
      <div className="space-y-4">
        <GameCard>
          <div className="space-y-4">
            {/* Rows */}
            <div>
              <div className="text-xs text-white/50 mb-2">Rows</div>
              <div className="flex gap-2">
                {([8, 12, 16] as const).map(r => (
                  <button key={r} onClick={() => setRows(r)}
                    className={cn('flex-1 py-2 rounded-lg text-sm font-bold border transition-all',
                      rows === r ? 'border-[#f0c040]/50 bg-[#f0c040]/10 text-[#f0c040]' : 'border-white/10 text-white/40'
                    )}>
                    {r}
                  </button>
                ))}
              </div>
            </div>

            {/* Risk */}
            <div>
              <div className="text-xs text-white/50 mb-2">Risk</div>
              <div className="flex gap-2">
                {(['low', 'medium', 'high'] as Risk[]).map(r => (
                  <button key={r} onClick={() => setRisk(r)}
                    className={cn('flex-1 py-2 rounded-lg text-xs font-bold border capitalize transition-all',
                      risk === r ? 'border-[#f0c040]/50 bg-[#f0c040]/10 text-[#f0c040]' : 'border-white/10 text-white/40'
                    )}>
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <QuickBetButtons onBet={setBet} disabled={dropping} />
            <div className="text-center text-sm">Bet: <span className="text-[#f0c040] font-bold">{bet.toLocaleString()} VC</span></div>

            <button
              onClick={handleDrop}
              disabled={dropping || !profile || profile.balance < bet}
              className="w-full py-2.5 bg-gradient-to-r from-[#f0c040] to-[#c9a020] text-black font-black rounded-xl hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              {dropping ? '⚪ Dropping...' : '⚪ DROP BALL'}
            </button>

            {lastResult && (
              <div className={`text-center py-2 rounded-xl text-sm font-bold ${lastResult.delta >= 0 ? 'bg-green-900/20 text-green-400' : 'bg-red-900/20 text-red-400'}`}>
                {lastResult.multiplier}x {lastResult.delta >= 0 ? '+' : ''}{lastResult.delta.toLocaleString()} VC
              </div>
            )}
          </div>
        </GameCard>
      </div>
    }>
      <GameCard>
        {/* Plinko board */}
        <div className="overflow-x-auto">
          <div className="min-w-[300px] max-w-sm mx-auto">
            {/* Pegs */}
            <div className="relative py-4" style={{ minHeight: `${rows * 28}px` }}>
              {Array.from({ length: rows }, (_, row) => (
                <div key={row} className="flex justify-center gap-0" style={{ marginBottom: '4px' }}>
                  {Array.from({ length: row + 2 }, (_, col) => (
                    <div key={col} className="plinko-peg mx-3" />
                  ))}
                </div>
              ))}
            </div>

            {/* Buckets */}
            <div className="flex gap-1">
              {multsForRows.map((mult, i) => (
                <div
                  key={i}
                  className={cn(
                    'flex-1 py-1.5 rounded text-center text-xs font-bold transition-all',
                    getBucketColor(mult),
                    activeBucket === i ? 'ring-2 ring-white scale-110' : 'opacity-80'
                  )}
                >
                  {mult}x
                </div>
              ))}
            </div>
          </div>
        </div>
      </GameCard>
    </GameShell>
  )
}
