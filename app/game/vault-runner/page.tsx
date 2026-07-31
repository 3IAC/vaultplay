'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import { GameShell } from '@/components/game/game-shell'
import { useStore } from '@/store/use-store'
import { toast } from 'sonner'

interface GameObject {
  x: number; y: number; w: number; h: number
}

const LANE_COUNT = 3
const CANVAS_W = 360
const CANVAS_H = 500
const GROUND_Y = 420
const PLAYER_W = 40
const PLAYER_H = 60
const OBSTACLE_W = 40
const COIN_SIZE = 20

export default function VaultRunnerPage() {
  const { profile, updateBalance } = useStore()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const gameRef = useRef({
    running: false,
    score: 0,
    coins: 0,
    speed: 4,
    playerLane: 1,
    playerY: GROUND_Y - PLAYER_H,
    jumping: false,
    jumpVel: 0,
    obstacles: [] as GameObject[],
    coinObjs: [] as { x: number; y: number; collected: boolean }[],
    frameCount: 0,
    animFrame: 0,
  })
  const [score, setScore] = useState(0)
  const [coins, setCoins] = useState(0)
  const [phase, setPhase] = useState<'idle' | 'playing' | 'dead'>('idle')
  const [highScore, setHighScore] = useState(0)

  const getLaneX = (lane: number) => (CANVAS_W / LANE_COUNT) * lane + (CANVAS_W / LANE_COUNT / 2) - PLAYER_W / 2

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const g = gameRef.current

    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H)

    // Background
    const bgGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_H)
    bgGrad.addColorStop(0, '#0a0a12')
    bgGrad.addColorStop(1, '#0f0f2e')
    ctx.fillStyle = bgGrad
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)

    // Ground
    ctx.fillStyle = '#1a1a3e'
    ctx.fillRect(0, GROUND_Y, CANVAS_W, CANVAS_H - GROUND_Y)
    ctx.fillStyle = '#f0c040'
    ctx.fillRect(0, GROUND_Y, CANVAS_W, 2)

    // Lane dividers
    for (let i = 1; i < LANE_COUNT; i++) {
      ctx.strokeStyle = 'rgba(255,255,255,0.05)'
      ctx.setLineDash([20, 20])
      ctx.beginPath()
      ctx.moveTo((CANVAS_W / LANE_COUNT) * i, 0)
      ctx.lineTo((CANVAS_W / LANE_COUNT) * i, GROUND_Y)
      ctx.stroke()
      ctx.setLineDash([])
    }

    // Player
    const px = getLaneX(g.playerLane)
    ctx.fillStyle = '#8b5cf6'
    ctx.beginPath()
    ctx.roundRect(px, g.playerY, PLAYER_W, PLAYER_H, 6)
    ctx.fill()
    ctx.fillStyle = '#f0c040'
    ctx.fillRect(px + 10, g.playerY + 8, 8, 8) // eyes
    ctx.fillRect(px + 22, g.playerY + 8, 8, 8)

    // Obstacles
    for (const obs of g.obstacles) {
      ctx.fillStyle = '#ef4444'
      ctx.beginPath()
      ctx.roundRect(obs.x, obs.y, obs.w, obs.h, 4)
      ctx.fill()
      ctx.fillStyle = '#fca5a5'
      ctx.fillRect(obs.x + 5, obs.y + 5, obs.w - 10, 4)
    }

    // Coins
    for (const coin of g.coinObjs) {
      if (!coin.collected) {
        ctx.fillStyle = '#f0c040'
        ctx.beginPath()
        ctx.arc(coin.x, coin.y, COIN_SIZE / 2, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#ffd96a'
        ctx.beginPath()
        ctx.arc(coin.x - 2, coin.y - 2, COIN_SIZE / 4, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    // HUD
    ctx.fillStyle = 'rgba(0,0,0,0.5)'
    ctx.fillRect(0, 0, CANVAS_W, 40)
    ctx.fillStyle = '#f0c040'
    ctx.font = 'bold 14px sans-serif'
    ctx.fillText(`Score: ${g.score}`, 10, 25)
    ctx.fillStyle = '#ffd96a'
    ctx.fillText(`🪙 ${g.coins}`, CANVAS_W - 80, 25)
  }, [])

  const gameLoop = useCallback(() => {
    const g = gameRef.current
    if (!g.running) return

    g.frameCount++
    g.score++
    g.speed = 4 + Math.floor(g.score / 200) * 0.5

    // Jump physics
    if (g.jumping) {
      g.playerY += g.jumpVel
      g.jumpVel += 0.6
      if (g.playerY >= GROUND_Y - PLAYER_H) {
        g.playerY = GROUND_Y - PLAYER_H
        g.jumping = false
        g.jumpVel = 0
      }
    }

    // Spawn obstacles
    if (g.frameCount % Math.max(60, 120 - Math.floor(g.score / 100)) === 0) {
      const lane = Math.floor(Math.random() * LANE_COUNT)
      const lx = getLaneX(lane)
      g.obstacles.push({ x: lx, y: GROUND_Y - 50, w: OBSTACLE_W, h: 50 })
    }

    // Spawn coins
    if (g.frameCount % 40 === 0) {
      const lane = Math.floor(Math.random() * LANE_COUNT)
      const lx = getLaneX(lane) + PLAYER_W / 2
      g.coinObjs.push({ x: lx, y: GROUND_Y - PLAYER_H - 20 - Math.random() * 80, collected: false })
    }

    // Move obstacles
    g.obstacles = g.obstacles.filter(o => o.x > -OBSTACLE_W)
    for (const obs of g.obstacles) obs.x -= g.speed

    // Move coins
    g.coinObjs = g.coinObjs.filter(c => c.x > -30)
    for (const coin of g.coinObjs) coin.x -= g.speed

    // Player rect
    const px = getLaneX(g.playerLane)
    const playerRect = { x: px + 4, y: g.playerY + 4, w: PLAYER_W - 8, h: PLAYER_H - 4 }

    // Check collisions
    for (const obs of g.obstacles) {
      if (px < obs.x + obs.w && px + PLAYER_W > obs.x &&
          g.playerY < obs.y + obs.h && g.playerY + PLAYER_H > obs.y) {
        g.running = false
        setPhase('dead')
        setScore(g.score)
        setCoins(g.coins)
        if (g.score > highScore) setHighScore(g.score)
        submitScore(g.coins, g.score)
        return
      }
    }

    // Collect coins
    for (const coin of g.coinObjs) {
      if (!coin.collected &&
          Math.abs(coin.x - (px + PLAYER_W / 2)) < 25 &&
          Math.abs(coin.y - (g.playerY + PLAYER_H / 2)) < 30) {
        coin.collected = true
        g.coins++
        setCoins(g.coins)
      }
    }

    draw()
    g.animFrame = requestAnimationFrame(gameLoop)
  }, [draw, highScore])

  async function submitScore(coinsEarned: number, finalScore: number) {
    if (!profile || coinsEarned <= 0) return
    try {
      const res = await fetch('/api/arcade-earn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ game: 'vault-runner', score: coinsEarned }),
      })
      const data = await res.json()
      if (data.earned > 0) {
        updateBalance(data.newBalance)
        toast.success(`🎮 Earned ${data.earned} VC from your run!`)
      } else if (data.message) {
        toast.info(data.message)
      }
    } catch {}
  }

  function startGame() {
    const g = gameRef.current
    g.running = true
    g.score = 0
    g.coins = 0
    g.speed = 4
    g.playerLane = 1
    g.playerY = GROUND_Y - PLAYER_H
    g.jumping = false
    g.jumpVel = 0
    g.obstacles = []
    g.coinObjs = []
    g.frameCount = 0
    setScore(0)
    setCoins(0)
    setPhase('playing')
    requestAnimationFrame(gameLoop)
  }

  function handleInput(e: React.KeyboardEvent) {
    const g = gameRef.current
    if (!g.running) return
    if (e.key === 'ArrowLeft' && g.playerLane > 0) g.playerLane--
    if (e.key === 'ArrowRight' && g.playerLane < 2) g.playerLane++
    if ((e.key === 'ArrowUp' || e.key === ' ') && !g.jumping) {
      g.jumping = true
      g.jumpVel = -14
    }
  }

  function handleTouch(dir: 'left' | 'right' | 'jump') {
    const g = gameRef.current
    if (!g.running) return
    if (dir === 'left' && g.playerLane > 0) g.playerLane--
    if (dir === 'right' && g.playerLane < 2) g.playerLane++
    if (dir === 'jump' && !g.jumping) { g.jumping = true; g.jumpVel = -14 }
  }

  useEffect(() => {
    return () => {
      if (gameRef.current.animFrame) cancelAnimationFrame(gameRef.current.animFrame)
    }
  }, [])

  return (
    <GameShell title="Vault Runner">
      <div className="max-w-sm mx-auto space-y-4">
        <div
          className="relative rounded-2xl overflow-hidden border border-white/10 focus:outline-none"
          tabIndex={0}
          onKeyDown={handleInput}
        >
          <canvas
            ref={canvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            className="w-full"
            style={{ imageRendering: 'pixelated' }}
          />

          {phase === 'idle' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 gap-4">
              <div className="text-4xl font-black text-gold-gradient">VAULT RUNNER</div>
              <p className="text-white/60 text-sm text-center px-8">
                Dodge obstacles, collect coins!<br />
                Earn up to 500 VC per session.
              </p>
              <button onClick={startGame} className="px-8 py-3 bg-[#f0c040] text-black font-black rounded-xl hover:opacity-90 glow-gold">
                ▶ PLAY
              </button>
              {highScore > 0 && <div className="text-white/40 text-sm">Best: {highScore}</div>}
            </div>
          )}

          {phase === 'dead' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 gap-4">
              <div className="text-4xl font-black text-red-400">GAME OVER</div>
              <div className="text-center">
                <div className="text-white text-xl font-bold">Score: {score}</div>
                <div className="text-[#f0c040] font-bold">🪙 {coins} coins collected</div>
              </div>
              <button onClick={startGame} className="px-8 py-3 bg-[#f0c040] text-black font-black rounded-xl hover:opacity-90">
                🔄 RETRY
              </button>
            </div>
          )}
        </div>

        {/* Touch controls */}
        <div className="grid grid-cols-3 gap-2">
          <button onClick={() => handleTouch('left')}
            className="py-4 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-2xl font-bold transition-colors">
            ←
          </button>
          <button onClick={() => handleTouch('jump')}
            className="py-4 bg-[#f0c040]/10 hover:bg-[#f0c040]/20 border border-[#f0c040]/30 rounded-xl text-2xl font-bold text-[#f0c040] transition-colors">
            ↑ JUMP
          </button>
          <button onClick={() => handleTouch('right')}
            className="py-4 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-2xl font-bold transition-colors">
            →
          </button>
        </div>

        <div className="text-center text-xs text-white/30">
          Arrow keys or touch controls · Up/Space to jump<br />
          Daily cap: 500 VC
        </div>
      </div>
    </GameShell>
  )
}
