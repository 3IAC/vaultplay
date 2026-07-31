'use client'

import { useState } from 'react'
import { GameShell, GameCard } from '@/components/game/game-shell'
import { useStore } from '@/store/use-store'
import { Card } from '@/types'
import { cardColor } from '@/lib/utils'
import { toast } from 'sonner'
import { motion } from 'framer-motion'
import { playCoinWin, playBigWin, playLose, playCardDeal } from '@/lib/sounds'
import { QuickBetButtons } from '@/components/game/bet-controls'

const PAYTABLE = [
  ['Royal Flush', 800], ['Straight Flush', 50], ['Four of a Kind', 25],
  ['Full House', 9], ['Flush', 6], ['Straight', 4],
  ['Three of a Kind', 3], ['Two Pair', 2], ['Jacks or Better', 1],
]

type Phase = 'idle' | 'dealt' | 'done'

export default function VideoPokerPage() {
  const { profile, updateBalance, triggerCoinRain } = useStore()
  const [bet, setBet] = useState(500)
  const [phase, setPhase] = useState<Phase>('idle')
  const [cards, setCards] = useState<Card[]>([])
  const [held, setHeld] = useState([false, false, false, false, false])
  const [finalCards, setFinalCards] = useState<Card[]>([])
  const [handName, setHandName] = useState('')
  const [delta, setDelta] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleDeal() {
    if (!profile || profile.balance < bet) { toast.error('Insufficient balance'); return }
    setLoading(true)
    setPhase('idle')
    setHeld([false, false, false, false, false])
    setFinalCards([])
    setHandName('')
    setDelta(null)

    playCardDeal()

    const res = await fetch('/api/game/videopoker', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'deal', bet }),
    })
    const data = await res.json()
    if (!res.ok) { toast.error(data.error); setLoading(false); return }

    setCards(data.cards)
    updateBalance(data.newBalance)
    setPhase('dealt')
    setLoading(false)
  }

  async function handleDraw() {
    setLoading(true)

    const res = await fetch('/api/game/videopoker', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'draw', held }),
    })
    const data = await res.json()
    if (!res.ok) { toast.error(data.error); setLoading(false); return }

    playCardDeal()
    setFinalCards(data.finalCards)
    setHandName(data.hand)
    setDelta(data.delta)
    updateBalance(data.newBalance)
    setPhase('done')

    if (data.delta > 0) {
      if (data.multiplier >= 25) { playBigWin(); triggerCoinRain() }
      else playCoinWin()
      toast.success(`🃏 ${data.hand}! +${data.payout.toLocaleString()} VC`)
    } else {
      playLose()
    }

    setLoading(false)
  }

  const displayCards = phase === 'done' ? finalCards : cards

  return (
    <GameShell title="Video Poker — Jacks or Better">
      <div className="max-w-lg mx-auto space-y-4">
        {/* Cards */}
        <GameCard>
          <div className="flex gap-3 justify-center py-4">
            {displayCards.length > 0 ? displayCards.map((card, i) => {
              const isRed = cardColor(card.suit) === 'red'
              const isHeld = held[i] && phase === 'dealt'
              const wasReplaced = phase === 'done' && !held[i]
              return (
                <div key={i} className="text-center">
                  <motion.button
                    onClick={() => {
                      if (phase !== 'dealt') return
                      setHeld(h => h.map((v, j) => j === i ? !v : v))
                    }}
                    animate={wasReplaced ? { rotateY: [90, 0] } : {}}
                    transition={{ duration: 0.3 }}
                    className={`poker-card ${isHeld ? 'held' : ''} ${isRed ? 'red' : ''} w-16 h-[100px] rounded-xl bg-white text-${isRed ? 'red-600' : 'gray-900'} border-2 border-gray-200 flex flex-col items-center justify-center relative`}
                    disabled={phase !== 'dealt'}
                  >
                    <span className="absolute top-1 left-1.5 text-xs font-bold">{card.rank}</span>
                    <span className="text-2xl">{card.suit}</span>
                    <span className="absolute bottom-1 right-1.5 text-xs font-bold rotate-180">{card.rank}</span>
                  </motion.button>
                  {phase === 'dealt' && <div className={`text-xs mt-1 font-bold ${isHeld ? 'text-[#f0c040]' : 'text-white/30'}`}>{isHeld ? 'HELD' : 'click'}</div>}
                </div>
              )
            }) : Array(5).fill(null).map((_, i) => (
              <div key={i} className="w-16 h-[100px] rounded-xl bg-white/5 border border-white/10" />
            ))}
          </div>

          {handName && (
            <div className={`text-center py-2 rounded-xl text-lg font-black ${delta && delta > 0 ? 'text-green-400' : 'text-red-400'}`}>
              {handName} {delta !== null ? (delta > 0 ? `+${delta.toLocaleString()} VC` : 'No win') : ''}
            </div>
          )}
        </GameCard>

        {/* Controls */}
        <GameCard>
          <div className="space-y-3">
            <QuickBetButtons onBet={setBet} disabled={phase === 'dealt'} />
            <div className="text-center text-sm">Bet: <span className="text-[#f0c040] font-bold">{bet.toLocaleString()} VC</span></div>
            {phase === 'idle' || phase === 'done' ? (
              <button onClick={handleDeal} disabled={loading || !profile || profile.balance < bet}
                className="w-full py-3 bg-gradient-to-r from-[#f0c040] to-[#c9a020] text-black font-black text-lg rounded-xl hover:opacity-90 disabled:opacity-50 glow-gold">
                {loading ? '...' : '🃏 DEAL'}
              </button>
            ) : (
              <button onClick={handleDraw} disabled={loading}
                className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-black text-lg rounded-xl hover:opacity-90 disabled:opacity-50 transition-all">
                {loading ? '...' : '🔄 DRAW'}
              </button>
            )}
          </div>
        </GameCard>

        {/* Pay table */}
        <GameCard>
          <h3 className="text-xs font-bold mb-2 text-white/50">Pay Table (per bet)</h3>
          <div className="space-y-1">
            {PAYTABLE.map(([name, mult]) => (
              <div key={name as string} className={`flex justify-between text-xs px-2 py-1 rounded ${handName === name ? 'bg-[#f0c040]/20 text-[#f0c040]' : 'text-white/50'}`}>
                <span>{name}</span>
                <span className="font-bold">{mult}x</span>
              </div>
            ))}
          </div>
        </GameCard>
      </div>
    </GameShell>
  )
}
