'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import { GameShell } from '@/components/game/game-shell'
import { useStore } from '@/store/use-store'
import { toast } from 'sonner'

const CANVAS_W = 360
const CANVAS_H = 500
const GRID = 40
const ROWS = CANVAS_H / GRID
const PLAYER_SIZE = 30
const SAFE_ROWS = 2

type Cell = 'safe' | 'road' | 'water' | 'log' | 'car'

interface Vehicle { x: number; speed: number; w: number; isLog?: boolean }
interface Lane { type: 'safe' | 'road' | 'water'; vehicles: Vehicle[] }

export default function VaultHopPage() {
  const { profile, updateBalance } = useStore()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const gameRef = useRef({
    running: false,
    px: CANVAS_W / 2,
    py: CANVAS_H - GRID * 1.5,
    score: 0,
    maxRow: 0,
    lanes: [] as Lane[],
    animFrame: 0,
    frameCount: 0,
    onLog: -1,
    logOffsetX: 0,
  })
  const [score, setScore] = useState(0)
  const [phase, setPhase] = useState<'idle' | 'playing' | 'dead'>('idle')
  const [highScore, setHighScore] = useState(0)

  function generateLanes(count: number): Lane[] {
    const lanes: Lane[] = []
    // Bottom safe zone
    lanes.push({ type: 'safe', vehicles: [] })
    for (let i = 1; i < count - 1; i++) {
      const r = Math.random()
      if (r < 0.4) {
        const speed = (Math.random() * 2 + 1) * (Math.random() < 0.5 ? 1 : -1)
        const vehicles: Vehicle[] = []
        for (let x = 0; x < CANVAS_W; x += GRID * 3) {
          vehicles.push({ x, speed, w: GRID * 1.5 })
        }
        lanes.push({ type: 'road', vehicles })
      } else if (r < 0.7) {
        const speed = (Math.random() * 1.5 + 0.5) * (Math.random() < 0.5 ? 1 : -1)
        const vehicles: Vehicle[] = []
        for (let x = 0; x < CANVAS_W; x += GRID * 4) {
          vehicles.push({ x, speed, w: GRID * 3, isLog: true })
        }
        lanes.push({ type: 'water', vehicles })
      } else {
        lanes.push({ type: 'safe', vehicles: [] })
      }
    }
    lanes.push({ type: 'safe', vehicles: [] })
    return lanes
  }

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const g = gameRef.current

    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H)

    // Draw lanes
    for (let i = 0; i < g.lanes.length; i++) {
      const lane = g.lanes[i]
      const ly = CANVAS_H - (i + 1) * GRID

      if (lane.type === 'safe') {
        ctx.fillStyle = '#1a3a1a'
        ctx.fillRect(0, ly, CANVAS_W, GRID)
        // Grass dots
        ctx.fillStyle = '#2a5a2a'
        for (let x = 0; x < CANVAS_W; x += 20) {
          ctx.fillRect(x + Math.sin(i + x) * 3, ly + 8, 6, 6)
        }
      } else if (lane.type === 'road') {
        ctx.fillStyle = '#2a2a2a'
        ctx.fillRect(0, ly, CANVAS_W, GRID)
        ctx.strokeStyle = '#555'
        ctx.setLineDash([15, 15])
        ctx.beginPath()
        ctx.moveTo(0, ly + GRID / 2)
        ctx.lineTo(CANVAS_W, ly + GRID / 2)
        ctx.stroke()
        ctx.setLineDash([])
      } else {
        ctx.fillStyle = '#0e3a5e'
        ctx.fillRect(0, ly, CANVAS_W, GRID)
        // Water ripples
        ctx.strokeStyle = '#1a5a8e'
        ctx.lineWidth = 1
        for (let x = (g.frameCount * 0.5) % 20; x < CANVAS_W; x += 20) {
          ctx.beginPath()
          ctx.moveTo(x, ly + 10)
          ctx.lineTo(x + 12, ly + 10)
          ctx.stroke()
        }
      }

      // Vehicles / logs
      for (const v of lane.vehicles) {
        if (lane.type === 'road') {
          ctx.fillStyle = '#ef4444'
          ctx.beginPath()
          ctx.roundRect(v.x, ly + 4, v.w, GRID - 8, 4)
          ctx.fill()
          ctx.fillStyle = '#fca5a5'
          ctx.fillRect(v.x + 4, ly + 8, v.w - 8, 4) // window
        } else if (v.isLog) {
          ctx.fillStyle = '#6b4423'
          ctx.beginPath()
          ctx.roundRect(v.x, ly + 6, v.w, GRID - 12, 6)
          ctx.fill()
          ctx.fillStyle = '#8b6543'
          for (let sx = v.x + 8; sx < v.x + v.w - 8; sx += 15) {
            ctx.beginPath()
            ctx.arc(sx, ly + GRID / 2, 4, 0, Math.PI * 2)
            ctx.fill()
          }
        }
      }
    }

    // Player
    ctx.fillStyle = '#10b981'
    ctx.beginPath()
    ctx.roundRect(g.px - PLAYER_SIZE / 2, g.py - PLAYER_SIZE / 2, PLAYER_SIZE, PLAYER_SIZE, 8)
    ctx.fill()
    ctx.fillStyle = 'white'
    ctx.font = 'bold 18px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('🐸', g.px, g.py + 7)
    ctx.textAlign = 'left'

    // Score HUD
    ctx.fillStyle = 'rgba(0,0,0,0.5)'
    ctx.fillRect(0, 0, CANVAS_W, 35)
    ctx.fillStyle = '#f0c040'
    ctx.font = 'bold 13px sans-serif'
    ctx.fillText(`Distance: ${g.score}m`, 10, 22)
    ctx.fillStyle = '#10b981'
    ctx.fillText(`VC: +${g.score * 2}`, CANVAS_W - 90, 22)
  }, [])

  const gameLoop = useCallback(() => {
    const g = gameRef.current
    if (!g.running) return

    g.frameCount++

    // Move vehicles
    for (const lane of g.lanes) {
      for (const v of lane.vehicles) {
        v.x += v.speed
        if (v.speed > 0 && v.x > CANVAS_W + 10) v.x = -v.w - 10
        if (v.speed < 0 && v.x < -v.w - 10) v.x = CANVAS_W + 10
      }
    }

    // Check which lane player is in
    const laneIdx = Math.round((CANVAS_H - g.py) / GRID) - 1
    const currentLane = g.lanes[Math.max(0, Math.min(laneIdx, g.lanes.length - 1))]

    if (currentLane?.type === 'water') {
      // Must be on a log
      let onLog = false
      for (const v of currentLane.vehicles) {
        if (v.isLog && g.px >= v.x && g.px <= v.x + v.w) {
          onLog = true
          g.px += v.speed
          break
        }
      }
      if (!onLog) {
        g.running = false
        setScore(g.score)
        setPhase('dead')
        submitScore(g.score)
        if (g.score > highScore) setHighScore(g.score)
        return
      }
    } else if (currentLane?.type === 'road') {
      for (const v of currentLane.vehicles) {
        if (g.px + PLAYER_SIZE / 2 > v.x && g.px - PLAYER_SIZE / 2 < v.x + v.w) {
          g.running = false
          setScore(g.score)
          setPhase('dead')
          submitScore(g.score)
          if (g.score > highScore) setHighScore(g.score)
          return
        }
      }
    }

    // Keep player in bounds
    g.px = Math.max(PLAYER_SIZE / 2, Math.min(CANVAS_W - PLAYER_SIZE / 2, g.px))

    draw()
    g.animFrame = requestAnimationFrame(gameLoop)
  }, [draw, highScore])

  async function submitScore(meters: number) {
    if (!profile || meters <= 0) return
    try {
      const res = await fetch('/api/arcade-earn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ game: 'vault-hop', score: meters }),
      })
      const data = await res.json()
      if (data.earned > 0) {
        updateBalance(data.newBalance)
        toast.success(`🐸 Earned ${data.earned} VC!`)
      }
    } catch {}
  }

  function startGame() {
    const g = gameRef.current
    g.running = true
    g.px = CANVAS_W / 2
    g.py = CANVAS_H - GRID * 1.5
    g.score = 0
    g.maxRow = 0
    g.frameCount = 0
    g.lanes = generateLanes(20)
    setScore(0)
    setPhase('playing')
    g.animFrame = requestAnimationFrame(gameLoop)
  }

  function handleMove(dir: 'up' | 'down' | 'left' | 'right') {
    const g = gameRef.current
    if (!g.running) return
    if (dir === 'up') {
      g.py -= GRID
      const newRow = Math.round((CANVAS_H - g.py) / GRID)
      if (newRow > g.maxRow) {
        g.maxRow = newRow
        g.score++
        setScore(g.score)
      }
    }
    if (dir === 'down') g.py = Math.min(g.py + GRID, CANVAS_H - GRID * 1.5)
    if (dir === 'left') g.px -= GRID
    if (dir === 'right') g.px += GRID
  }

  function handleKey(e: React.KeyboardEvent) {
    const map: Record<string, 'up' | 'down' | 'left' | 'right'> = {
      ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
      w: 'up', s: 'down', a: 'left', d: 'right'
    }
    if (map[e.key]) { e.preventDefault(); handleMove(map[e.key]) }
  }

  useEffect(() => {
    return () => { if (gameRef.current.animFrame) cancelAnimationFrame(gameRef.current.animFrame) }
  }, [])

  return (
    <GameShell title="Vault Hop">
      <div className="max-w-sm mx-auto space-y-4">
        <div className="relative rounded-2xl overflow-hidden border border-white/10" tabIndex={0} onKeyDown={handleKey}>
          <canvas ref={canvasRef} width={CANVAS_W} height={CANVAS_H} className="w-full" />

          {phase === 'idle' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 gap-4">
              <div className="text-4xl font-black text-gold-gradient">VAULT HOP</div>
              <p className="text-white/60 text-sm text-center px-8">
                🐸 Hop across roads and rivers!<br />
                Earn 2 VC per meter (300 VC cap/day)
              </p>
              <button onClick={startGame} className="px-8 py-3 bg-[#f0c040] text-black font-black rounded-xl hover:opacity-90 glow-gold">
                ▶ PLAY
              </button>
            </div>
          )}

          {phase === 'dead' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 gap-4">
              <div className="text-4xl font-black text-red-400">💀 GAME OVER</div>
              <div className="text-center">
                <div className="text-white text-xl font-bold">{score}m</div>
                <div className="text-[#f0c040]">+{score * 2} VC earned</div>
              </div>
              <button onClick={startGame} className="px-8 py-3 bg-[#f0c040] text-black font-black rounded-xl hover:opacity-90">
                🔄 RETRY
              </button>
            </div>
          )}
        </div>

        {/* Touch controls */}
        <div className="grid grid-cols-3 gap-2 max-w-[200px] mx-auto">
          <div />
          <button onClick={() => handleMove('up')} className="py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-xl">↑</button>
          <div />
          <button onClick={() => handleMove('left')} className="py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-xl">←</button>
          <button onClick={() => handleMove('down')} className="py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-xl">↓</button>
          <button onClick={() => handleMove('right')} className="py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-xl">→</button>
        </div>
      </div>
    </GameShell>
  )
}
