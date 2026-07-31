'use client'

import { useState } from 'react'
import { GameShell, GameCard } from '@/components/game/game-shell'
import { useStore } from '@/store/use-store'
import { Card } from '@/types'
import { cardColor } from '@/lib/utils'
import { toast } from 'sonner'
import { motion, AnimatePresence } from 'framer-motion'
import { playCoinWin, playLose, playCardDeal } from '@/lib/sounds'
import { QuickBetButtons } from '@/components/game/bet-controls'

function CardDisplay({ card }: { card: Card }) {
  const isRed = cardColor(card.suit) === 'red'
  return (
    <motion.div
      key={`${card.rank}${card.suit}`}
      initial={{ scale: 0.5, opacity: 0, rotateY: 90 }}
      animate={{ scale: 1, opacity: 1, rotateY: 0 }}
      className={`w-20 h-28 rounded-xl bg-white flex flex-col items-center justify-center shadow-2xl border-2 border-gray-200 ${isRed ? 'text-red-600' : 'text-gray-900'}`}
    >
      <span className="text-2xl font-black">{card.rank}</span>
      <span className="text-3xl">{card.suit}</span>
    </motion.div>
  )
}

type Phase = 'idle' | 'playing' | 'done'

export default function HiLoPage() {
  const { profile, updateBalance, triggerCoinRain } = useStore()
  const [bet, setBet] = useState(500)
  const [phase, setPhase] = useState<Phase>('idle')
  const [currentCard, setCurrentCard] = useState<Card | null>(null)
  const [multiplier, setMultiplier] = useState(1.0)
  const [chain, setChain] = useState(0)
  const [cashoutValue, setCashoutValue] = useState(0)
  const [lastResult, setLastResult] = useState<string>('')
  const [loading, setLoading] = useState(false)

  async function handleStart() {
    if (!profile || profile.balance < bet) { toast.error('Insufficient balance'); return }
    setLoading(true)
    setLastResult('')
    setMultiplier(1.0)
    setChain(0)

    const res = await fetch('/api/game/hilo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'start', bet }),
    })
    const data = await res.json()
    if (!res.ok) { toast.error(data.error); setLoading(false); return }

    playCardDeal()
    setCurrentCard(data.currentCard)
    updateBalance(data.newBalance)
    setPhase('playing')
    setLoading(false)
  }

  async function handleGuess(direction: 'higher' | 'lower') {
    if (!currentCard) return
    setLoading(true)

    const res = await fetch('/api/game/hilo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'guess', direction }),
    })
    const data = await res.json()
    if (!res.ok) { toast.error(data.error); setLoading(false); return }

    playCardDeal()

    if (!data.correct) {
      setCurrentCard(data.nextCard)
      setPhase('done')
      setLastResult('lose')
      playLose()
      updateBalance(data.newBalance)
      toast.error(data.isTie ? '🤝 Tie — you lose!' : `❌ Wrong! It was ${data.nextCard.rank}`)
    } else {
      setCurrentCard(data.nextCard)
      setMultiplier(data.multiplier)
      setChain(data.chain)
      setCashoutValue(data.cashoutValue)
      playCoinWin()
      toast.success(`✅ Correct! ${data.multiplier}x — Cash out for ${data.cashoutValue.toLocaleString()} VC?`)
    }
    setLoading(false)
  }

  async function handleCashout() {
    setLoading(true)
    const res = await fetch('/api/game/hilo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'cashout' }),
    })
    const data = await res.json()
    if (!res.ok) { toast.error(data.error); setLoading(false); return }

    updateBalance(data.newBalance)
    setPhase('done')
    setLastResult('win')
    if (data.profit >= 5000) triggerCoinRain()
    toast.success(`💰 Cashed out ${data.payout.toLocaleString()} VC at ${data.multiplier}x!`)
    setLoading(false)
  }

  return (
    <GameShell title="Hi-Lo">
      <div className="max-w-sm mx-auto space-y-4">
        <GameCard>
          <div className="text-center py-6">
            <div className="flex justify-center mb-4">
              <AnimatePresence mode="wait">
                {currentCard ? (
                  <CardDisplay key={`${currentCard.rank}${currentCard.suit}`} card={currentCard} />
                ) : (
                  <div className="w-20 h-28 rounded-xl bg-white/5 border border-white/10" />
                )}
              </AnimatePresence>
            </div>

            {phase === 'playing' && chain > 0 && (
              <div className="space-y-1 mb-4">
                <div className="text-white/40 text-xs">{chain} correct guess{chain !== 1 ? 'es' : ''}</div>
                <div className="text-3xl font-black text-[#f0c040]">{multiplier}x</div>
                <div className="text-green-400 font-bold">{cashoutValue.toLocaleString()} VC</div>
              </div>
            )}

            {phase === 'done' && (
              <div className={`text-xl font-black ${lastResult === 'win' ? 'text-green-400' : 'text-red-400'}`}>
                {lastResult === 'win' ? '🏆 Cashed Out!' : '💸 Wrong Guess!'}
              </div>
            )}
          </div>
        </GameCard>

        <GameCard>
          <div className="space-y-3">
            {phase === 'idle' || phase === 'done' ? (
              <>
                <QuickBetButtons onBet={setBet} disabled={loading} />
                <div className="text-center text-sm">Bet: <span className="text-[#f0c040] font-bold">{bet.toLocaleString()} VC</span></div>
                <button onClick={handleStart} disabled={loading || !profile || profile.balance < bet}
                  className="w-full py-3 bg-gradient-to-r from-[#f0c040] to-[#c9a020] text-black font-black text-lg rounded-xl hover:opacity-90 disabled:opacity-50 glow-gold">
                  {loading ? '...' : phase === 'done' ? '🔄 Play Again' : '🃏 START'}
                </button>
              </>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <button onClick={() => handleGuess('higher')} disabled={loading}
                    className="py-4 bg-green-600 hover:bg-green-500 text-white font-black text-xl rounded-xl transition-colors disabled:opacity-50">
                    ⬆ HIGHER
                  </button>
                  <button onClick={() => handleGuess('lower')} disabled={loading}
                    className="py-4 bg-red-600 hover:bg-red-500 text-white font-black text-xl rounded-xl transition-colors disabled:opacity-50">
                    ⬇ LOWER
                  </button>
                </div>
                {chain > 0 && (
                  <button onClick={handleCashout} disabled={loading}
                    className="w-full py-2.5 bg-[#f0c040] text-black font-bold rounded-xl hover:opacity-90 disabled:opacity-50">
                    💰 Cash Out ({cashoutValue.toLocaleString()} VC)
                  </button>
                )}
              </>
            )}
          </div>
        </GameCard>

        <GameCard>
          <div className="text-xs text-white/40 space-y-1">
            <p>• Guess if next card is higher or lower</p>
            <p>• Each correct guess multiplies by 1.35x</p>
            <p>• Tie counts as a loss</p>
            <p>• Cash out any time!</p>
          </div>
        </GameCard>
      </div>
    </GameShell>
  )
}
