'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { GameShell, GameCard } from '@/components/game/game-shell'
import { useStore } from '@/store/use-store'
import { toast } from 'sonner'
import { motion } from 'framer-motion'
import { playCoinWin, playLose, playBigWin } from '@/lib/sounds'
import { QuickBetButtons } from '@/components/game/bet-controls'

const HISTORY_COLORS: Record<string, string> = {}

function getHistoryColor(val: number): string {
  if (val < 1.5) return 'text-red-400'
  if (val < 2) return 'text-orange-400'
  if (val < 5) return 'text-yellow-400'
  return 'text-green-400'
}

type Phase = 'idle' | 'countdown' | 'flying' | 'crashed' | 'cashedout'

export default function CrashPage() {
  const { profile, updateBalance, triggerCoinRain } = useStore()
  const [bet, setBet] = useState(500)
  const [autoCashout, setAutoCashout] = useState(2.0)
  const [useAuto, setUseAuto] = useState(false)
  const [phase, setPhase] = useState<Phase>('idle')
  const [currentMult, setCurrentMult] = useState(1.0)
  const [crashPoint, setCrashPoint] = useState<number | null>(null)
  const [history, setHistory] = useState<number[]>([2.34, 1.12, 5.67, 1.03, 8.20, 1.89, 3.45])
  const [loading, setLoading] = useState(false)
  const [cashedAt, setCashedAt] = useState<number | null>(null)
  const animRef = useRef<number | null>(null)
  const startTimeRef = useRef<number>(0)
  const crashPointRef = useRef<number>(0)
  const betRef = useRef<number>(0)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const drawGraph = useCallback((mult: number, crashed: boolean) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const w = canvas.width
    const h = canvas.height

    ctx.clearRect(0, 0, w, h)

    // Draw grid
    ctx.strokeStyle = 'rgba(255,255,255,0.05)'
    ctx.lineWidth = 1
    for (let i = 0; i < 5; i++) {
      ctx.beginPath()
      ctx.moveTo(0, (h / 5) * i)
      ctx.lineTo(w, (h / 5) * i)
      ctx.stroke()
    }

    // Draw curve
    const elapsed = Date.now() - startTimeRef.current
    const points: [number, number][] = []
    for (let t = 0; t <= elapsed; t += 50) {
      const m = Math.pow(Math.E, 0.00006 * t)
      const x = (t / elapsed) * w
      const y = h - (Math.min(m, mult) / mult) * h * 0.85
      points.push([x, Math.max(0, y)])
    }

    if (points.length < 2) return

    const gradient = ctx.createLinearGradient(0, h, w, 0)
    gradient.addColorStop(0, crashed ? 'rgba(239,68,68,0.8)' : 'rgba(16,185,129,0.8)')
    gradient.addColorStop(1, crashed ? 'rgba(239,68,68,0.2)' : 'rgba(16,185,129,0.2)')

    ctx.beginPath()
    ctx.moveTo(points[0][0], points[0][1])
    for (const [x, y] of points) ctx.lineTo(x, y)

    // Fill below curve
    const fillCtx = ctx
    fillCtx.lineTo(w, h)
    fillCtx.lineTo(0, h)
    fillCtx.closePath()
    fillCtx.fillStyle = crashed ? 'rgba(239,68,68,0.1)' : 'rgba(16,185,129,0.05)'
    fillCtx.fill()

    ctx.beginPath()
    ctx.moveTo(points[0][0], points[0][1])
    for (const [x, y] of points) ctx.lineTo(x, y)
    ctx.strokeStyle = crashed ? '#ef4444' : '#10b981'
    ctx.lineWidth = 3
    ctx.stroke()
  }, [])

  const animate = useCallback((cp: number) => {
    const loop = () => {
      const elapsed = Date.now() - startTimeRef.current
      const mult = Math.pow(Math.E, 0.00006 * elapsed)

      setCurrentMult(parseFloat(mult.toFixed(2)))
      drawGraph(mult, false)

      if (mult >= cp) {
        // Crash
        setCurrentMult(cp)
        drawGraph(cp, true)
        setPhase('crashed')
        setHistory(h => [cp, ...h.slice(0, 9)])
        return
      }

      animRef.current = requestAnimationFrame(loop)
    }
    animRef.current = requestAnimationFrame(loop)
  }, [drawGraph])

  async function handleStart() {
    if (!profile || profile.balance < bet) { toast.error('Insufficient balance'); return }
    setLoading(true)
    setPhase('countdown')
    setCashedAt(null)
    setCurrentMult(1.0)

    const res = await fetch('/api/game/crash', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'start', bet, autoCashout: useAuto ? autoCashout : null }),
    })
    const data = await res.json()
    if (!res.ok) { toast.error(data.error); setPhase('idle'); setLoading(false); return }

    updateBalance(data.newBalance)
    crashPointRef.current = data.crashPoint
    betRef.current = bet
    setCrashPoint(data.crashPoint)

    // Handle auto cashout resolved server-side
    if (data.autoCashedOut) {
      setCashedAt(data.cashedOutAt)
      updateBalance(data.newBalance)
      setPhase('cashedout')
      playCoinWin()
      if (data.profit >= 5000) triggerCoinRain()
      toast.success(`🚀 Auto cashed out at ${data.cashedOutAt}x! +${data.profit.toLocaleString()} VC`)
      setHistory(h => [data.crashPoint, ...h.slice(0, 9)])
      setLoading(false)
      return
    }

    setLoading(false)

    // Countdown then fly
    setTimeout(() => {
      setPhase('flying')
      startTimeRef.current = Date.now()
      animate(data.crashPoint)
    }, 2000)
  }

  async function handleCashout() {
    if (phase !== 'flying') return
    if (animRef.current) cancelAnimationFrame(animRef.current)

    const mult = parseFloat(Math.pow(Math.E, 0.00006 * (Date.now() - startTimeRef.current)).toFixed(2))

    const res = await fetch('/api/game/crash', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'cashout', cashoutMultiplier: mult }),
    })
    const data = await res.json()

    if (data.crashed) {
      setPhase('crashed')
      playLose()
      toast.error('Too late! Crashed before cashout')
    } else {
      setCashedAt(mult)
      setPhase('cashedout')
      updateBalance(data.newBalance)
      playCoinWin()
      if (data.profit >= 5000) { playBigWin(); triggerCoinRain() }
      toast.success(`🚀 Cashed out at ${mult}x! +${data.profit.toLocaleString()} VC`)
    }
  }

  useEffect(() => {
    return () => { if (animRef.current) cancelAnimationFrame(animRef.current) }
  }, [])

  const reset = () => {
    setPhase('idle')
    setCurrentMult(1.0)
    setCrashPoint(null)
    setCashedAt(null)
    if (animRef.current) cancelAnimationFrame(animRef.current)
  }

  return (
    <GameShell title="Crash">
      <div className="space-y-4">
        {/* Graph */}
        <GameCard>
          <div className="relative">
            <canvas
              ref={canvasRef}
              width={600}
              height={250}
              className="w-full rounded-xl bg-black/30"
            />

            {/* Multiplier overlay */}
            <div className="absolute inset-0 flex items-center justify-center">
              {phase === 'countdown' && (
                <div className="text-4xl font-black text-white animate-pulse">Starting...</div>
              )}
              {(phase === 'flying' || phase === 'cashedout') && (
                <motion.div
                  key={currentMult}
                  className={`text-6xl font-black tabular-nums ${
                    phase === 'cashedout' ? 'text-green-400' : 'text-white'
                  }`}
                >
                  {currentMult.toFixed(2)}x
                </motion.div>
              )}
              {phase === 'crashed' && (
                <motion.div
                  initial={{ scale: 0.5 }}
                  animate={{ scale: 1 }}
                  className="text-center"
                >
                  <div className="text-6xl font-black text-red-500">{crashPoint?.toFixed(2)}x</div>
                  <div className="text-red-400 font-bold mt-1">CRASHED</div>
                </motion.div>
              )}
              {phase === 'idle' && (
                <div className="text-white/20 text-2xl">Place your bet to start</div>
              )}
            </div>

            {cashedAt && (
              <div className="absolute top-3 right-3 bg-green-500/20 border border-green-500/40 rounded-lg px-3 py-1 text-green-400 text-sm font-bold">
                Cashed at {cashedAt.toFixed(2)}x ✓
              </div>
            )}
          </div>

          {/* History */}
          <div className="flex gap-2 flex-wrap mt-3">
            {history.map((val, i) => (
              <span key={i} className={`text-xs font-bold px-2 py-0.5 rounded bg-white/5 ${getHistoryColor(val)}`}>
                {val.toFixed(2)}x
              </span>
            ))}
          </div>
        </GameCard>

        {/* Controls */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <GameCard>
            <div className="space-y-3">
              <QuickBetButtons onBet={setBet} disabled={phase !== 'idle'} />
              <div className="text-center text-sm">Bet: <span className="text-[#f0c040] font-bold">{bet.toLocaleString()} VC</span></div>

              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={useAuto} onChange={e => setUseAuto(e.target.checked)}
                  className="rounded" />
                <span className="text-sm text-white/60">Auto cashout at</span>
                <input
                  type="number"
                  value={autoCashout}
                  onChange={e => setAutoCashout(parseFloat(e.target.value))}
                  min={1.01} max={1000} step={0.1}
                  disabled={!useAuto}
                  className="w-20 bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-sm text-white text-center disabled:opacity-30"
                />
                <span className="text-sm text-white/40">x</span>
              </label>
            </div>
          </GameCard>

          <GameCard>
            {phase === 'idle' || phase === 'crashed' || phase === 'cashedout' ? (
              <button
                onClick={phase === 'idle' ? handleStart : reset}
                disabled={loading}
                className="w-full h-full min-h-[80px] bg-gradient-to-r from-[#f0c040] to-[#c9a020] text-black font-black text-xl rounded-xl hover:opacity-90 disabled:opacity-50 transition-opacity glow-gold"
              >
                {loading ? '...' : phase === 'idle' ? '🚀 BET & FLY' : '🔄 Play Again'}
              </button>
            ) : phase === 'flying' ? (
              <button
                onClick={handleCashout}
                className="w-full h-full min-h-[80px] bg-green-600 hover:bg-green-500 text-white font-black text-xl rounded-xl transition-colors glow-green"
              >
                💰 CASH OUT<br />
                <span className="text-lg">{currentMult.toFixed(2)}x</span>
              </button>
            ) : (
              <div className="flex items-center justify-center h-full min-h-[80px] text-white/30 text-lg">
                Waiting...
              </div>
            )}
          </GameCard>
        </div>
      </div>
    </GameShell>
  )
}
