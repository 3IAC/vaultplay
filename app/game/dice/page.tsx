'use client'

import { useState } from 'react'
import { GameShell, GameCard } from '@/components/game/game-shell'
import { useStore } from '@/store/use-store'
import { toast } from 'sonner'
import { motion, AnimatePresence } from 'framer-motion'
import { playCoinWin, playDiceRoll, playLose } from '@/lib/sounds'
import { QuickBetButtons } from '@/components/game/bet-controls'

export default function DicePage() {
  const { profile, updateBalance, triggerCoinRain } = useStore()
  const [bet, setBet] = useState(500)
  const [target, setTarget] = useState(50)
  const [direction, setDirection] = useState<'over' | 'under'>('over')
  const [rolling, setRolling] = useState(false)
  const [lastRoll, setLastRoll] = useState<number | null>(null)
  const [won, setWon] = useState<boolean | null>(null)
  const [rollCount, setRollCount] = useState(0)

  const winChance = direction === 'over' ? 99 - target : target - 1
  const multiplier = winChance > 0 ? Math.round((99 / winChance) * 100) / 100 : 0
  const profit = Math.floor(bet * multiplier - bet)

  async function handleRoll() {
    if (!profile || profile.balance < bet) { toast.error('Insufficient balance'); return }
    if (winChance < 1 || winChance > 95) { toast.error('Adjust target for valid win chance (1-95%)'); return }

    setRolling(true)
    playDiceRoll()

    try {
      const res = await fetch('/api/game/dice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bet, target, direction, winChance }),
      })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error); setRolling(false); return }

      setLastRoll(data.roll)
      setWon(data.won)
      setRollCount(c => c + 1)
      updateBalance(data.newBalance)

      if (data.won) {
        playCoinWin()
        if (data.delta >= 5000) triggerCoinRain()
        toast.success(`🎲 Rolled ${data.roll.toFixed(2)} — WIN +${data.delta.toLocaleString()} VC`)
      } else {
        playLose()
        toast.error(`🎲 Rolled ${data.roll.toFixed(2)} — LOSS`)
      }
    } catch { toast.error('Network error') }

    setRolling(false)
  }

  return (
    <GameShell title="Dice">
      <div className="max-w-xl mx-auto space-y-4">
        {/* Roll display */}
        <GameCard>
          <div className="text-center py-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={rollCount}
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className={`text-7xl font-black tabular-nums mb-4 ${
                  won === null ? 'text-white/30' :
                  won ? 'text-green-400' : 'text-red-400'
                }`}
              >
                {lastRoll !== null ? lastRoll.toFixed(2) : '—'}
              </motion.div>
            </AnimatePresence>

            {/* Range indicator */}
            <div className="relative w-full h-3 bg-white/10 rounded-full overflow-hidden">
              <div
                className={`absolute h-full rounded-full transition-all ${
                  direction === 'over' ? 'bg-gradient-to-r from-green-500 to-green-400' : 'bg-gradient-to-r from-red-500 to-orange-400'
                }`}
                style={{
                  left: direction === 'over' ? `${target}%` : '0%',
                  width: direction === 'over' ? `${100 - target}%` : `${target}%`,
                }}
              />
              {lastRoll !== null && (
                <div
                  className="absolute top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-white border-2 border-gray-800 -translate-x-1/2"
                  style={{ left: `${lastRoll}%` }}
                />
              )}
            </div>

            <div className="flex justify-between text-xs text-white/30 mt-1">
              <span>0</span>
              <span>50</span>
              <span>100</span>
            </div>
          </div>
        </GameCard>

        {/* Controls */}
        <GameCard>
          <div className="space-y-4">
            {/* Target slider */}
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-white/60">Target</span>
                <span className="font-bold text-[#f0c040]">{target}</span>
              </div>
              <input
                type="range"
                min={2}
                max={98}
                value={target}
                onChange={e => setTarget(Number(e.target.value))}
                disabled={rolling}
                className="w-full accent-[#f0c040]"
              />
            </div>

            {/* Direction toggle */}
            <div className="flex rounded-xl overflow-hidden border border-white/10">
              <button
                onClick={() => setDirection('over')}
                className={`flex-1 py-2.5 text-sm font-bold transition-colors ${
                  direction === 'over' ? 'bg-green-600 text-white' : 'text-white/40 hover:text-white/60'
                }`}
              >
                Roll Over {target}
              </button>
              <button
                onClick={() => setDirection('under')}
                className={`flex-1 py-2.5 text-sm font-bold transition-colors ${
                  direction === 'under' ? 'bg-red-600 text-white' : 'text-white/40 hover:text-white/60'
                }`}
              >
                Roll Under {target}
              </button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="glass rounded-xl p-3">
                <div className="text-xs text-white/40">Win Chance</div>
                <div className="font-bold text-[#f0c040]">{winChance.toFixed(1)}%</div>
              </div>
              <div className="glass rounded-xl p-3">
                <div className="text-xs text-white/40">Multiplier</div>
                <div className="font-bold text-purple-400">{multiplier}x</div>
              </div>
              <div className="glass rounded-xl p-3">
                <div className="text-xs text-white/40">Profit</div>
                <div className="font-bold text-green-400">+{profit.toLocaleString()}</div>
              </div>
            </div>

            {/* Bet */}
            <div>
              <div className="text-xs text-white/40 mb-2">Quick Bet</div>
              <QuickBetButtons onBet={setBet} disabled={rolling} />
              <div className="text-center mt-2 text-sm">
                Bet: <span className="text-[#f0c040] font-bold">{bet.toLocaleString()} VC</span>
              </div>
            </div>

            <button
              onClick={handleRoll}
              disabled={rolling || !profile || profile.balance < bet}
              className="w-full py-3 bg-gradient-to-r from-[#f0c040] to-[#c9a020] text-black font-black text-lg rounded-xl hover:opacity-90 disabled:opacity-50 transition-opacity glow-gold"
            >
              {rolling ? '🎲 Rolling...' : '🎲 ROLL'}
            </button>
          </div>
        </GameCard>
      </div>
    </GameShell>
  )
}
