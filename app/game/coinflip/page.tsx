'use client'

import { useState } from 'react'
import { GameShell, GameCard } from '@/components/game/game-shell'
import { useStore } from '@/store/use-store'
import { toast } from 'sonner'
import { motion, AnimatePresence } from 'framer-motion'
import { playCoinWin, playLose } from '@/lib/sounds'
import { QuickBetButtons } from '@/components/game/bet-controls'

export default function CoinFlipPage() {
  const { profile, updateBalance, triggerCoinRain } = useStore()
  const [bet, setBet] = useState(500)
  const [choice, setChoice] = useState<'heads' | 'tails'>('heads')
  const [flipping, setFlipping] = useState(false)
  const [result, setResult] = useState<{ side: 'heads' | 'tails'; won: boolean } | null>(null)
  const [flipKey, setFlipKey] = useState(0)

  async function handleFlip() {
    if (!profile || profile.balance < bet) { toast.error('Insufficient balance'); return }
    setFlipping(true)
    setResult(null)

    try {
      const res = await fetch('/api/game/coinflip', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bet, choice }),
      })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error); setFlipping(false); return }

      setFlipKey(k => k + 1)

      setTimeout(() => {
        setResult({ side: data.result, won: data.won })
        updateBalance(data.newBalance)
        if (data.won) {
          playCoinWin()
          if (bet >= 5000) triggerCoinRain()
          toast.success(`🪙 ${data.result === 'heads' ? 'Heads' : 'Tails'}! WIN +${data.delta.toLocaleString()} VC`)
        } else {
          playLose()
          toast.error(`🪙 ${data.result === 'heads' ? 'Heads' : 'Tails'}! LOSS`)
        }
        setFlipping(false)
      }, 1200)
    } catch {
      toast.error('Network error')
      setFlipping(false)
    }
  }

  return (
    <GameShell title="Coin Flip">
      <div className="max-w-sm mx-auto space-y-4">
        {/* Coin display */}
        <GameCard>
          <div className="text-center py-8">
            <motion.div
              key={flipKey}
              animate={flipping ? {
                rotateY: [0, 180, 360, 540, 720],
                scale: [1, 1.1, 1, 1.1, 1],
              } : {}}
              transition={{ duration: 1.2, ease: 'easeInOut' }}
              className="inline-block"
            >
              <div className={`w-32 h-32 rounded-full mx-auto flex items-center justify-center text-6xl shadow-2xl border-4 ${
                result?.side === 'tails'
                  ? 'bg-gradient-to-br from-slate-400 to-slate-600 border-slate-300'
                  : 'bg-gradient-to-br from-[#f0c040] to-[#c9a020] border-[#ffd96a] glow-gold'
              }`}>
                {flipping ? '🪙' : result ? (result.side === 'heads' ? '👑' : '🦅') : '🪙'}
              </div>
            </motion.div>

            <AnimatePresence>
              {result && !flipping && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`mt-4 text-xl font-black ${result.won ? 'text-green-400' : 'text-red-400'}`}
                >
                  {result.won ? `🏆 WIN! +${bet.toLocaleString()} VC` : `💸 LOSS -${bet.toLocaleString()} VC`}
                </motion.div>
              )}
            </AnimatePresence>

            <div className="mt-2 text-white/40 text-sm capitalize">
              {flipping ? 'Flipping...' : result ? result.side : 'Ready to flip'}
            </div>
          </div>
        </GameCard>

        {/* Bet */}
        <GameCard>
          <div className="space-y-4">
            {/* Choose side */}
            <div>
              <div className="text-xs text-white/50 mb-2">Your Pick</div>
              <div className="flex gap-3">
                <button
                  onClick={() => setChoice('heads')}
                  disabled={flipping}
                  className={`flex-1 py-3 rounded-xl border-2 font-bold text-sm transition-all ${
                    choice === 'heads'
                      ? 'border-[#f0c040] bg-[#f0c040]/10 text-[#f0c040]'
                      : 'border-white/10 text-white/40 hover:border-white/20'
                  }`}
                >
                  👑 Heads
                </button>
                <button
                  onClick={() => setChoice('tails')}
                  disabled={flipping}
                  className={`flex-1 py-3 rounded-xl border-2 font-bold text-sm transition-all ${
                    choice === 'tails'
                      ? 'border-[#f0c040] bg-[#f0c040]/10 text-[#f0c040]'
                      : 'border-white/10 text-white/40 hover:border-white/20'
                  }`}
                >
                  🦅 Tails
                </button>
              </div>
            </div>

            <div>
              <div className="text-xs text-white/40 mb-2">Quick Bet</div>
              <QuickBetButtons onBet={setBet} disabled={flipping} />
              <div className="text-center mt-2 text-sm">
                Bet: <span className="text-[#f0c040] font-bold">{bet.toLocaleString()} VC</span>
                <span className="text-white/30 ml-2">→ Win: +{bet.toLocaleString()} VC</span>
              </div>
            </div>

            <button
              onClick={handleFlip}
              disabled={flipping || !profile || profile.balance < bet}
              className="w-full py-3 bg-gradient-to-r from-[#f0c040] to-[#c9a020] text-black font-black text-lg rounded-xl hover:opacity-90 disabled:opacity-50 transition-opacity glow-gold"
            >
              {flipping ? '🪙 Flipping...' : '🪙 FLIP'}
            </button>
          </div>
        </GameCard>
      </div>
    </GameShell>
  )
}
