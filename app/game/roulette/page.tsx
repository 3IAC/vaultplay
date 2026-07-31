'use client'

import { useState } from 'react'
import { GameShell, GameCard } from '@/components/game/game-shell'
import { useStore } from '@/store/use-store'
import { toast } from 'sonner'
import { rouletteColor, RED_NUMBERS } from '@/lib/utils'
import { motion, AnimatePresence } from 'framer-motion'
import { playCoinWin, playBigWin, playLose } from '@/lib/sounds'

type BetType = { type: string; value: number | number[] | string; amount: number; label: string }

const ROULETTE_GRID = [3,6,9,12,15,18,21,24,27,30,33,36,2,5,8,11,14,17,20,23,26,29,32,35,1,4,7,10,13,16,19,22,25,28,31,34]

function SpinningWheel({ spinning, result }: { spinning: boolean; result: number | null }) {
  return (
    <div className="relative w-48 h-48 mx-auto">
      <motion.div
        className="w-full h-full rounded-full border-4 border-[#f0c040]/50 relative overflow-hidden"
        animate={spinning ? { rotate: 360 * 8 } : {}}
        transition={spinning ? { duration: 3, ease: 'easeOut' } : {}}
        style={{ background: 'conic-gradient(#1a1a1a 0deg, #065f46 10deg, #1a1a1a 20deg, #7f1d1d 30deg, #1a1a1a 40deg, #065f46 50deg, #1a1a1a 60deg, #7f1d1d 70deg, #1a1a1a 80deg, #065f46 90deg, #1a1a1a 100deg, #7f1d1d 110deg, #1a1a1a 120deg, #065f46 130deg, #1a1a1a 140deg, #7f1d1d 150deg, #1a1a1a 160deg, #065f46 170deg, #1a1a1a 180deg, #7f1d1d 190deg, #1a1a1a 200deg, #065f46 210deg, #1a1a1a 220deg, #7f1d1d 230deg, #1a1a1a 240deg, #065f46 250deg, #1a1a1a 260deg, #7f1d1d 270deg, #1a1a1a 280deg, #065f46 290deg, #1a1a1a 300deg, #7f1d1d 310deg, #1a1a1a 320deg, #065f46 330deg, #1a1a1a 340deg, #7f1d1d 350deg, #1a1a1a 360deg)' }}
      >
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-16 h-16 rounded-full bg-[#0a0a12] border-2 border-[#f0c040]/30 flex items-center justify-center">
            <span className={`text-2xl font-black ${
              result === null ? 'text-white/20' :
              rouletteColor(result) === 'green' ? 'text-green-400' :
              rouletteColor(result) === 'red' ? 'text-red-400' : 'text-white'
            }`}>
              {result !== null ? result : '?'}
            </span>
          </div>
        </div>
      </motion.div>
      {/* Pointer */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-2 text-[#f0c040] text-xl">▼</div>
    </div>
  )
}

export default function RoulettePage() {
  const { profile, updateBalance, triggerCoinRain } = useStore()
  const [bets, setBets] = useState<BetType[]>([])
  const [chipSize, setChipSize] = useState(500)
  const [spinning, setSpinning] = useState(false)
  const [result, setResult] = useState<number | null>(null)
  const [american, setAmerican] = useState(false)
  const [history, setHistory] = useState<number[]>([])
  const [lastDelta, setLastDelta] = useState<number | null>(null)

  const totalBet = bets.reduce((s, b) => s + b.amount, 0)

  function addBet(type: string, value: number | number[] | string, label: string) {
    const existing = bets.find(b => b.type === type && JSON.stringify(b.value) === JSON.stringify(value))
    if (existing) {
      setBets(bets.map(b =>
        b.type === type && JSON.stringify(b.value) === JSON.stringify(value)
          ? { ...b, amount: b.amount + chipSize }
          : b
      ))
    } else {
      setBets([...bets, { type, value, amount: chipSize, label }])
    }
  }

  async function handleSpin() {
    if (!profile || profile.balance < totalBet) { toast.error('Insufficient balance'); return }
    if (bets.length === 0) { toast.error('Place at least one bet'); return }
    setSpinning(true)
    setResult(null)
    setLastDelta(null)

    try {
      const res = await fetch('/api/game/roulette', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bets, american }),
      })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error); setSpinning(false); return }

      await new Promise(r => setTimeout(r, 3000))
      setResult(data.spinResult)
      setHistory(h => [data.spinResult, ...h.slice(0, 19)])
      updateBalance(data.newBalance)
      setLastDelta(data.delta)

      if (data.delta >= 0) {
        if (data.delta >= 10000) { playBigWin(); triggerCoinRain() }
        else playCoinWin()
        toast.success(`🎰 Landed ${data.spinResult}! +${data.payout.toLocaleString()} VC`)
      } else {
        playLose()
        toast.error(`🎰 Landed ${data.spinResult}. Better luck next time!`)
      }
    } catch { toast.error('Network error') }
    setSpinning(false)
  }

  return (
    <GameShell title="Roulette">
      <div className="space-y-4">
        {/* Wheel + controls */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <GameCard>
            <SpinningWheel spinning={spinning} result={result} />

            {/* History */}
            <div className="flex gap-1.5 flex-wrap justify-center mt-4">
              {history.map((n, i) => (
                <span key={i} className={`number-badge ${
                  rouletteColor(n) === 'red' ? 'badge-red' :
                  rouletteColor(n) === 'green' ? 'badge-green' : 'badge-black'
                }`}>{n}</span>
              ))}
            </div>

            {lastDelta !== null && (
              <div className={`text-center mt-3 font-bold text-lg ${lastDelta >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {lastDelta >= 0 ? '+' : ''}{lastDelta.toLocaleString()} VC
              </div>
            )}
          </GameCard>

          <GameCard>
            <div className="space-y-3">
              {/* Outside bets */}
              <div className="text-xs text-white/40 mb-1">Outside Bets (1:1)</div>
              <div className="grid grid-cols-3 gap-1.5">
                {[['red','🔴 Red','red'],['black','⚫ Black','black'],['odd','ODD','odd'],['even','EVEN','even'],['low','1-18','low'],['high','19-36','high']].map(([type,label]) => (
                  <button key={type} onClick={() => addBet(type, type, label)}
                    className="py-2 text-xs font-bold bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg transition-colors">
                    {label}
                  </button>
                ))}
              </div>

              <div className="text-xs text-white/40">Dozens (2:1)</div>
              <div className="grid grid-cols-3 gap-1.5">
                {[[1,'1st 12'],[2,'2nd 12'],[3,'3rd 12']].map(([val,label]) => (
                  <button key={val} onClick={() => addBet('dozen', val as number, label as string)}
                    className="py-2 text-xs font-bold bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg transition-colors">
                    {label}
                  </button>
                ))}
              </div>

              {/* Chip selector */}
              <div className="flex gap-2">
                {[100,500,1000,5000].map(c => (
                  <button key={c} onClick={() => setChipSize(c)}
                    className={`flex-1 py-1.5 text-xs font-bold rounded-lg border transition-all ${
                      chipSize === c ? 'border-[#f0c040]/50 bg-[#f0c040]/10 text-[#f0c040]' : 'border-white/10 text-white/40'
                    }`}>
                    {c >= 1000 ? c/1000+'K' : c}
                  </button>
                ))}
              </div>

              {/* Current bets */}
              {bets.length > 0 && (
                <div className="bg-black/20 rounded-xl p-2 space-y-1 max-h-28 overflow-y-auto">
                  {bets.map((b, i) => (
                    <div key={i} className="flex justify-between text-xs text-white/60">
                      <span>{b.label}</span>
                      <span className="text-[#f0c040]">{b.amount.toLocaleString()}</span>
                    </div>
                  ))}
                  <div className="border-t border-white/10 pt-1 flex justify-between text-xs font-bold">
                    <span>Total</span>
                    <span className="text-[#f0c040]">{totalBet.toLocaleString()} VC</span>
                  </div>
                </div>
              )}

              <div className="flex gap-2">
                <button onClick={() => setBets([])}
                  className="flex-1 py-2 text-xs bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl transition-colors text-white/50">
                  Clear
                </button>
                <button
                  onClick={handleSpin}
                  disabled={spinning || bets.length === 0 || !profile || profile.balance < totalBet}
                  className="flex-2 px-6 py-2 bg-gradient-to-r from-[#f0c040] to-[#c9a020] text-black font-bold rounded-xl hover:opacity-90 disabled:opacity-50 transition-opacity text-sm"
                >
                  {spinning ? '🎰 Spinning...' : '🎰 SPIN'}
                </button>
              </div>
            </div>
          </GameCard>
        </div>

        {/* Number grid */}
        <GameCard>
          <div className="text-xs text-white/40 mb-3">Number Grid — Click to bet straight (35:1)</div>
          <div className="flex gap-1">
            <button onClick={() => addBet('straight', 0, '0')}
              className="py-2 px-2 bg-green-800 hover:bg-green-700 rounded text-xs font-bold text-white writing-mode-vertical" style={{ writingMode: 'vertical-rl' }}>
              0
            </button>
            <div className="grid grid-cols-12 gap-1 flex-1">
              {ROULETTE_GRID.map(n => (
                <button key={n} onClick={() => addBet('straight', n, String(n))}
                  className={`py-1.5 rounded text-xs font-bold hover:opacity-80 transition-opacity ${
                    rouletteColor(n) === 'red' ? 'bg-red-700 text-white' : 'bg-gray-800 text-white border border-gray-700'
                  }`}>
                  {n}
                </button>
              ))}
            </div>
          </div>
        </GameCard>
      </div>
    </GameShell>
  )
}
