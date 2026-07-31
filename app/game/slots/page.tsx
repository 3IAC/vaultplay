'use client'

import { useState, useRef } from 'react'
import { GameShell, GameCard } from '@/components/game/game-shell'
import { useStore } from '@/store/use-store'
import { toast } from 'sonner'
import { motion, AnimatePresence } from 'framer-motion'
import { playCoinWin, playBigWin, playLose, playSlotSpin, playSlotStop } from '@/lib/sounds'
import { QuickBetButtons } from '@/components/game/bet-controls'
import { cn } from '@/lib/utils'

const SYMBOLS = ['🍒', '🍋', '🔔', '💎', '7️⃣', '⭐', 'BAR']
const THEMES = [
  { id: 'classic', label: 'Fruit Fiesta', emoji: '🍒' },
  { id: 'vault', label: 'Vault Riches', emoji: '🏦' },
  { id: 'dragon', label: 'Neon Dragon', emoji: '🐉' },
]

export default function SlotsPage() {
  const { profile, updateBalance, triggerCoinRain } = useStore()
  const [bet, setBet] = useState(500)
  const [theme, setTheme] = useState('classic')
  const [spinning, setSpinning] = useState(false)
  const [reels, setReels] = useState<string[]>(['🍒','🍒','🍒','🍒','🍒','🍒','🍒','🍒','🍒'])
  const [spinKey, setSpinKey] = useState(0)
  const [result, setResult] = useState<{ won: boolean; line: string; delta: number } | null>(null)
  const [freeSpins, setFreeSpins] = useState(0)
  const [autoSpin, setAutoSpin] = useState(false)

  async function doSpin() {
    if (!profile || profile.balance < bet) { toast.error('Insufficient balance'); return }
    setSpinning(true)
    setResult(null)
    playSlotSpin()
    setSpinKey(k => k + 1)

    await new Promise(r => setTimeout(r, 800))

    try {
      const res = await fetch('/api/game/slots', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bet, theme }),
      })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error); setSpinning(false); return }

      playSlotStop()
      setReels(data.reels)
      updateBalance(data.newBalance)

      if (data.winning) {
        setResult({ won: true, line: data.line, delta: data.delta })
        if (data.freeSpins > 0) {
          setFreeSpins(fs => fs + data.freeSpins)
          toast.success(`⭐ ${data.freeSpins} Free Spins!`)
        } else {
          if (data.delta >= 10000) { playBigWin(); triggerCoinRain() }
          else playCoinWin()
          toast.success(`${data.line} +${data.payout.toLocaleString()} VC`)
        }
      } else {
        setResult({ won: false, line: '', delta: data.delta })
        playLose()
      }
    } catch { toast.error('Network error') }

    setSpinning(false)
  }

  return (
    <GameShell title="Slots">
      <div className="max-w-lg mx-auto space-y-4">
        {/* Theme selector */}
        <div className="flex gap-2">
          {THEMES.map(t => (
            <button
              key={t.id}
              onClick={() => setTheme(t.id)}
              className={cn(
                'flex-1 py-2 rounded-xl text-xs font-bold transition-all border',
                theme === t.id
                  ? 'bg-[#f0c040]/10 border-[#f0c040]/50 text-[#f0c040]'
                  : 'bg-white/5 border-white/10 text-white/40'
              )}
            >
              {t.emoji} {t.label}
            </button>
          ))}
        </div>

        {/* Slot machine */}
        <GameCard>
          <div className="text-center">
            {/* Reels */}
            <div className="grid grid-cols-3 gap-2 mb-4">
              {[0, 1, 2].map(col => (
                <div key={col} className="bg-black/40 rounded-xl overflow-hidden border border-white/10">
                  {[0, 1, 2].map(row => {
                    const idx = row * 3 + col
                    const isMiddle = row === 1
                    return (
                      <motion.div
                        key={`${spinKey}-${idx}`}
                        initial={spinning ? { y: -100 } : {}}
                        animate={{ y: 0 }}
                        transition={{ delay: col * 0.15, duration: 0.4, type: 'spring' }}
                        className={cn(
                          'flex items-center justify-center h-[70px] text-3xl',
                          isMiddle && 'bg-white/5 border-y border-[#f0c040]/30',
                        )}
                      >
                        {reels[idx]}
                      </motion.div>
                    )
                  })}
                </div>
              ))}
            </div>

            {/* Pay line indicator */}
            <div className="flex items-center gap-2 justify-center mb-4">
              <div className="h-0.5 w-12 bg-[#f0c040]/50" />
              <span className="text-xs text-[#f0c040]/70">PAYLINE</span>
              <div className="h-0.5 w-12 bg-[#f0c040]/50" />
            </div>

            {/* Result */}
            <AnimatePresence>
              {result && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className={`py-2 px-4 rounded-xl text-sm font-bold ${
                    result.won ? 'bg-green-900/20 text-green-400' : 'bg-red-900/10 text-red-400/60'
                  }`}
                >
                  {result.won ? `🏆 ${result.line} +${result.delta.toLocaleString()} VC` : '😔 No win — try again!'}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </GameCard>

        {/* Controls */}
        <GameCard>
          <div className="space-y-3">
            {freeSpins > 0 && (
              <div className="text-center py-2 bg-yellow-500/10 border border-yellow-500/30 rounded-xl text-yellow-400 font-bold text-sm">
                ⭐ {freeSpins} Free Spins remaining!
              </div>
            )}
            <QuickBetButtons onBet={setBet} disabled={spinning} />
            <div className="text-center text-sm">Bet: <span className="text-[#f0c040] font-bold">{bet.toLocaleString()} VC</span></div>
            <button
              onClick={doSpin}
              disabled={spinning || (!freeSpins && (!profile || profile.balance < bet))}
              className="w-full py-3 bg-gradient-to-r from-[#f0c040] to-[#c9a020] text-black font-black text-xl rounded-xl hover:opacity-90 disabled:opacity-50 transition-opacity glow-gold"
            >
              {spinning ? '🎰 Spinning...' : freeSpins > 0 ? `🆓 FREE SPIN (${freeSpins})` : '🎰 SPIN'}
            </button>
          </div>
        </GameCard>

        {/* Pay table */}
        <GameCard>
          <h3 className="text-sm font-bold mb-3 text-white/60">Pay Table</h3>
          <div className="grid grid-cols-2 gap-1 text-xs">
            {[
              ['7️⃣7️⃣7️⃣', '100x'],
              ['💎💎💎', '50x'],
              ['BAR BAR BAR', '20x'],
              ['⭐⭐⭐', '15x'],
              ['🔔🔔🔔', '10x'],
              ['🍒🍒🍒', '5x'],
              ['🍋🍋🍋', '3x'],
              ['Any 2 7️⃣', '5x'],
              ['3 ⭐ scatter', 'Free spins'],
            ].map(([combo, pay]) => (
              <div key={combo} className="flex justify-between px-2 py-1 rounded bg-white/5">
                <span className="text-white/60">{combo}</span>
                <span className="text-[#f0c040] font-bold">{pay}</span>
              </div>
            ))}
          </div>
        </GameCard>
      </div>
    </GameShell>
  )
}
