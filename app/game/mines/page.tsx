'use client'

import { useState } from 'react'
import { GameShell, GameCard } from '@/components/game/game-shell'
import { useStore } from '@/store/use-store'
import { minesMultiplier } from '@/lib/utils'
import { toast } from 'sonner'
import { motion, AnimatePresence } from 'framer-motion'
import { playCoinWin, playLose, playExplosion, playClick } from '@/lib/sounds'
import { QuickBetButtons } from '@/components/game/bet-controls'

type TileState = 'hidden' | 'gem' | 'mine' | 'mine-miss'

export default function MinesPage() {
  const { profile, updateBalance, triggerCoinRain } = useStore()
  const [bet, setBet] = useState(500)
  const [mineCount, setMineCount] = useState(5)
  const [gameActive, setGameActive] = useState(false)
  const [tiles, setTiles] = useState<TileState[]>(Array(25).fill('hidden'))
  const [revealed, setRevealed] = useState<number[]>([])
  const [multiplier, setMultiplier] = useState(1.0)
  const [cashoutValue, setCashoutValue] = useState(0)
  const [loading, setLoading] = useState(false)
  const [gameover, setGameover] = useState(false)
  const [minePositions, setMinePositions] = useState<number[]>([])

  async function handleStart() {
    if (!profile || profile.balance < bet) { toast.error('Insufficient balance'); return }
    setLoading(true)
    setGameover(false)
    setTiles(Array(25).fill('hidden'))
    setRevealed([])
    setMultiplier(1.0)
    setCashoutValue(0)
    setMinePositions([])

    const res = await fetch('/api/game/mines', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'start', bet, mineCount }),
    })
    const data = await res.json()
    if (!res.ok) { toast.error(data.error); setLoading(false); return }

    updateBalance(data.newBalance)
    setGameActive(true)
    setLoading(false)
  }

  async function handleTileClick(index: number) {
    if (!gameActive || tiles[index] !== 'hidden' || gameover) return
    setLoading(true)

    const res = await fetch('/api/game/mines', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'reveal', tileIndex: index }),
    })
    const data = await res.json()
    if (!res.ok) { toast.error(data.error); setLoading(false); return }

    if (data.hit) {
      // Mine hit!
      playExplosion()
      const newTiles = [...tiles]
      newTiles[index] = 'mine'
      // Reveal all mines
      data.minePositions.forEach((pos: number) => {
        if (pos !== index) newTiles[pos] = 'mine-miss'
      })
      setTiles(newTiles)
      setGameActive(false)
      setGameover(true)
      setMinePositions(data.minePositions)
      updateBalance(data.newBalance)
      toast.error('💥 BOOM! You hit a mine!')
    } else {
      playClick()
      const newTiles = [...tiles]
      newTiles[index] = 'gem'
      setTiles(newTiles)
      setRevealed(data.revealed)
      setMultiplier(data.multiplier)
      setCashoutValue(data.cashoutValue)
    }
    setLoading(false)
  }

  async function handleCashout() {
    if (!gameActive) return
    setLoading(true)

    const res = await fetch('/api/game/mines', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'cashout' }),
    })
    const data = await res.json()
    if (!res.ok) { toast.error(data.error); setLoading(false); return }

    playCoinWin()
    updateBalance(data.newBalance)
    setGameActive(false)
    setGameover(true)
    if (data.profit >= 5000) triggerCoinRain()
    toast.success(`💎 Cashed out ${data.payout.toLocaleString()} VC (${data.multiplier}x)!`)
    setLoading(false)
  }

  return (
    <GameShell
      title="Mines"
      sidebar={
        <div className="space-y-4">
          <GameCard>
            {!gameActive && !gameover ? (
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-white/60">Mines</span>
                    <span className="font-bold text-red-400">{mineCount} 💣</span>
                  </div>
                  <input
                    type="range" min={1} max={24} value={mineCount}
                    onChange={e => setMineCount(Number(e.target.value))}
                    className="w-full accent-red-500"
                  />
                </div>
                <div className="text-xs text-white/40 space-y-1">
                  <div>Gems: {25 - mineCount} 💎</div>
                  <div>First gem mult: {minesMultiplier(25, mineCount, 1).toFixed(2)}x</div>
                </div>
                <QuickBetButtons onBet={setBet} />
                <div className="text-center text-sm">Bet: <span className="text-[#f0c040] font-bold">{bet.toLocaleString()} VC</span></div>
                <button
                  onClick={handleStart}
                  disabled={loading || !profile || profile.balance < bet}
                  className="w-full py-2.5 bg-gradient-to-r from-[#f0c040] to-[#c9a020] text-black font-bold rounded-xl hover:opacity-90 disabled:opacity-50 transition-opacity"
                >
                  {loading ? 'Starting...' : 'Start Game'}
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="text-center">
                  <div className="text-xs text-white/40 mb-1">Current Multiplier</div>
                  <div className="text-3xl font-black text-[#f0c040]">{multiplier}x</div>
                </div>
                <div className="text-center">
                  <div className="text-xs text-white/40 mb-1">Cash Out Value</div>
                  <div className="text-xl font-bold text-green-400">{cashoutValue.toLocaleString()} VC</div>
                </div>
                {gameActive && (
                  <button
                    onClick={handleCashout}
                    disabled={loading || revealed.length === 0}
                    className="w-full py-2.5 bg-green-600 hover:bg-green-500 text-white font-bold rounded-xl transition-colors disabled:opacity-40"
                  >
                    💰 Cash Out
                  </button>
                )}
                {gameover && (
                  <button
                    onClick={() => { setGameover(false); setTiles(Array(25).fill('hidden')) }}
                    className="w-full py-2.5 bg-[#f0c040] text-black font-bold rounded-xl hover:opacity-90"
                  >
                    Play Again
                  </button>
                )}
              </div>
            )}
          </GameCard>

          <GameCard>
            <div className="text-xs text-white/40 space-y-1">
              <p>• Click tiles to reveal gems</p>
              <p>• Each gem increases multiplier</p>
              <p>• Cash out before hitting a mine</p>
              <p>• More mines = bigger multipliers</p>
            </div>
          </GameCard>
        </div>
      }
    >
      <GameCard>
        {/* 5x5 Grid */}
        <div className="grid grid-cols-5 gap-2">
          {tiles.map((tile, i) => (
            <motion.button
              key={i}
              onClick={() => handleTileClick(i)}
              disabled={!gameActive || tile !== 'hidden' || loading}
              whileHover={gameActive && tile === 'hidden' ? { scale: 1.05 } : {}}
              whileTap={gameActive && tile === 'hidden' ? { scale: 0.95 } : {}}
              className={`mine-tile ${
                tile === 'gem' ? 'gem' :
                tile === 'mine' ? 'mine-hit' :
                tile === 'mine-miss' ? 'opacity-50' :
                ''
              } ${loading && tile === 'hidden' ? 'cursor-wait' : ''}`}
            >
              <AnimatePresence mode="wait">
                {tile === 'gem' && (
                  <motion.span key="gem" initial={{ scale: 0, rotate: -180 }} animate={{ scale: 1, rotate: 0 }}>
                    💎
                  </motion.span>
                )}
                {(tile === 'mine' || tile === 'mine-miss') && (
                  <motion.span key="mine" initial={{ scale: 0 }} animate={{ scale: 1 }}>
                    💣
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
          ))}
        </div>

        {revealed.length > 0 && gameActive && (
          <div className="text-center mt-4 text-sm text-white/40">
            {revealed.length} gems found · Next tile: {minesMultiplier(25, mineCount, revealed.length + 1).toFixed(2)}x potential
          </div>
        )}
      </GameCard>
    </GameShell>
  )
}
