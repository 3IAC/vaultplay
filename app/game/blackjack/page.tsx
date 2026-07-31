'use client'

import { useState, useCallback } from 'react'
import { GameShell, GameCard } from '@/components/game/game-shell'
import { BetControls } from '@/components/game/bet-controls'
import { useStore } from '@/store/use-store'
import { Card, Suit } from '@/types'
import { handValue, isBlackjack, cardColor } from '@/lib/utils'
import { toast } from 'sonner'
import { motion, AnimatePresence } from 'framer-motion'
import { playCoinWin, playLose, playCardDeal, playBigWin } from '@/lib/sounds'

function PlayingCardUI({ card, index = 0 }: { card: Card; index?: number }) {
  const isRed = cardColor(card.suit) === 'red'
  return (
    <motion.div
      initial={{ y: -60, opacity: 0, rotateY: 90 }}
      animate={{ y: 0, opacity: 1, rotateY: 0 }}
      transition={{ delay: index * 0.1, duration: 0.3 }}
      className={`playing-card ${card.faceDown ? 'face-down' : isRed ? 'red' : ''}`}
    >
      {!card.faceDown && (
        <>
          <span className="absolute top-1 left-1.5 text-xs font-bold leading-none">{card.rank}</span>
          <span className="text-xl">{card.suit}</span>
          <span className="absolute bottom-1 right-1.5 text-xs font-bold leading-none rotate-180">{card.rank}</span>
        </>
      )}
    </motion.div>
  )
}

function HandDisplay({ cards, label, value, isDealer }: {
  cards: Card[]
  label: string
  value: number
  isDealer?: boolean
}) {
  return (
    <div className="text-center">
      <div className="text-xs text-white/50 mb-2">{label}</div>
      <div className="flex gap-2 justify-center flex-wrap min-h-[100px] items-center">
        <AnimatePresence>
          {cards.map((card, i) => (
            <PlayingCardUI key={`${card.rank}${card.suit}${i}`} card={card} index={i} />
          ))}
        </AnimatePresence>
      </div>
      <div className="text-sm font-bold mt-2 text-[#f0c040]">
        {isDealer && cards.some(c => c.faceDown) ? `${value} + ?` : value}
      </div>
    </div>
  )
}

type GameState = 'idle' | 'playing' | 'dealer' | 'done'

export default function BlackjackPage() {
  const { profile, updateBalance, triggerCoinRain } = useStore()
  const [bet, setBet] = useState(500)
  const [gameState, setGameState] = useState<GameState>('idle')
  const [playerCards, setPlayerCards] = useState<Card[]>([])
  const [dealerCards, setDealerCards] = useState<Card[]>([])
  const [shoe, setShoe] = useState<Card[]>([])
  const [result, setResult] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  const handleDeal = async () => {
    if (!profile || profile.balance < bet) {
      toast.error('Insufficient balance')
      return
    }
    setLoading(true)
    setResult('')
    setMessage('')

    try {
      const res = await fetch('/api/game/blackjack', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'deal', bet }),
      })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error); setLoading(false); return }

      playCardDeal()
      setPlayerCards(data.playerCards)
      setDealerCards(data.dealerCards)
      setShoe(data.shoe)
      updateBalance(data.newBalance)

      if (data.isBlackjack) {
        setTimeout(() => handleResolve(data.playerCards, data.dealerCards, data.shoe, 'blackjack'), 500)
      } else {
        setGameState('playing')
      }
    } catch {
      toast.error('Network error')
    }
    setLoading(false)
  }

  const drawCard = (currentShoe: Card[]): [Card, Card[]] => {
    const newShoe = [...currentShoe]
    const card = newShoe.pop()!
    return [card, newShoe]
  }

  const handleHit = () => {
    const [card, newShoe] = drawCard(shoe)
    playCardDeal()
    const newCards = [...playerCards, card]
    setPlayerCards(newCards)
    setShoe(newShoe)
    const val = handValue(newCards)
    if (val > 21) {
      handleResolve(newCards, dealerCards, newShoe, 'bust')
    } else if (val === 21) {
      handleStand(newCards, dealerCards, newShoe)
    }
  }

  const handleStand = async (pCards = playerCards, dCards = dealerCards, currentShoe = shoe) => {
    setGameState('dealer')
    let dHand = [...dCards]
    let currentShoeCopy = [...currentShoe]

    // Reveal dealer hole card
    dHand = dHand.map(c => ({ ...c, faceDown: false }))
    setDealerCards([...dHand])
    await new Promise(r => setTimeout(r, 600))

    // Dealer hits on soft 16, stands on soft 17+
    while (handValue(dHand) < 17) {
      const [card, newShoe] = drawCard(currentShoeCopy)
      playCardDeal()
      dHand.push(card)
      currentShoeCopy = newShoe
      setDealerCards([...dHand])
      await new Promise(r => setTimeout(r, 500))
    }

    const pVal = handValue(pCards)
    const dVal = handValue(dHand)

    let outcome: string
    if (dVal > 21 || pVal > dVal) outcome = 'win'
    else if (pVal === dVal) outcome = 'push'
    else outcome = 'loss'

    handleResolve(pCards, dHand, currentShoeCopy, outcome)
  }

  const handleResolve = async (pCards: Card[], dCards: Card[], currentShoe: Card[], clientResult: string) => {
    setGameState('done')

    // Reveal dealer cards
    setDealerCards(dCards.map(c => ({ ...c, faceDown: false })))

    const res = await fetch('/api/game/blackjack', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'resolve',
        bet,
        handState: {
          playerValue: handValue(pCards),
          dealerValue: handValue(dCards),
          bet,
          result: clientResult,
        },
      }),
    })
    const data = await res.json()
    if (res.ok) updateBalance(data.newBalance)

    if (clientResult === 'blackjack') {
      setResult('win')
      setMessage('🃏 BLACKJACK! +' + Math.floor(bet * 1.5) + ' VC')
      playBigWin()
      triggerCoinRain()
    } else if (clientResult === 'win') {
      setResult('win')
      setMessage('🏆 You Win! +' + bet + ' VC')
      playCoinWin()
      if (bet >= 5000) triggerCoinRain()
    } else if (clientResult === 'push') {
      setResult('push')
      setMessage('🤝 Push — Bet Returned')
    } else {
      setResult('loss')
      setMessage('💸 ' + (clientResult === 'bust' ? 'Bust!' : 'Dealer Wins'))
      playLose()
    }
  }

  const handleDouble = () => {
    const [card, newShoe] = drawCard(shoe)
    playCardDeal()
    const newCards = [...playerCards, card]
    setPlayerCards(newCards)
    setShoe(newShoe)
    handleStand(newCards, dealerCards, newShoe)
  }

  const reset = () => {
    setGameState('idle')
    setPlayerCards([])
    setDealerCards([])
    setResult('')
    setMessage('')
    setShoe([])
  }

  const pVal = handValue(playerCards)
  const dVal = handValue(dealerCards.filter(c => !c.faceDown))
  const canSplit = playerCards.length === 2 && playerCards[0].rank === playerCards[1].rank

  return (
    <GameShell
      title="Blackjack"
      sidebar={
        <div className="space-y-4">
          <GameCard>
            <h3 className="text-sm font-bold mb-3 text-white/70">Place Your Bet</h3>
            <BetControls
              bet={bet}
              onBetChange={setBet}
              maxBet={profile?.balance || 0}
              disabled={gameState === 'playing' || gameState === 'dealer' || loading}
            />
          </GameCard>

          <GameCard>
            <h3 className="text-sm font-bold mb-2 text-white/70">Rules</h3>
            <div className="text-xs text-white/40 space-y-1">
              <p>• Blackjack pays 3:2</p>
              <p>• Dealer hits soft 16</p>
              <p>• Dealer stands soft 17</p>
              <p>• Double Down available</p>
              <p>• Split on pairs</p>
            </div>
          </GameCard>
        </div>
      }
    >
      <GameCard>
        <div className="space-y-6">
          {/* Dealer */}
          <div className="text-center pb-4 border-b border-white/[0.06]">
            <HandDisplay
              cards={dealerCards}
              label={`DEALER${dVal > 0 ? ` (${dealerCards.some(c => c.faceDown) ? dVal + '+ ?' : dVal})` : ''}`}
              value={dVal}
              isDealer
            />
          </div>

          {/* Result message */}
          <AnimatePresence>
            {message && (
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ opacity: 0 }}
                className={`text-center py-4 rounded-xl font-black text-xl ${
                  result === 'win' ? 'text-green-400 bg-green-900/20' :
                  result === 'push' ? 'text-white bg-white/5' :
                  'text-red-400 bg-red-900/20'
                }`}
              >
                {message}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Player */}
          <div className="text-center pt-4 border-t border-white/[0.06]">
            <HandDisplay
              cards={playerCards}
              label={`YOU${pVal > 0 ? ` (${pVal})` : ''}`}
              value={pVal}
            />
          </div>

          {/* Actions */}
          <div className="flex gap-3 justify-center flex-wrap">
            {gameState === 'idle' && (
              <button
                onClick={handleDeal}
                disabled={loading || !profile || profile.balance < bet}
                className="px-8 py-3 bg-gradient-to-r from-[#f0c040] to-[#c9a020] text-black font-black text-lg rounded-xl hover:opacity-90 transition-opacity disabled:opacity-50 glow-gold"
              >
                {loading ? 'Dealing...' : '🃏 DEAL'}
              </button>
            )}

            {gameState === 'playing' && (
              <>
                <button onClick={handleHit}
                  className="px-6 py-2.5 bg-green-600 hover:bg-green-500 text-white font-bold rounded-xl transition-colors">
                  Hit
                </button>
                <button onClick={() => handleStand()}
                  className="px-6 py-2.5 bg-red-600 hover:bg-red-500 text-white font-bold rounded-xl transition-colors">
                  Stand
                </button>
                <button onClick={handleDouble}
                  disabled={(profile?.balance || 0) < bet}
                  className="px-6 py-2.5 bg-[#8b5cf6] hover:bg-purple-500 text-white font-bold rounded-xl transition-colors disabled:opacity-30">
                  Double
                </button>
                {canSplit && (
                  <button
                    className="px-6 py-2.5 bg-[#f0c040] hover:bg-yellow-400 text-black font-bold rounded-xl transition-colors"
                    onClick={() => toast.info('Split coming soon!')}
                  >
                    Split
                  </button>
                )}
              </>
            )}

            {gameState === 'done' && (
              <button
                onClick={reset}
                className="px-8 py-3 bg-gradient-to-r from-[#f0c040] to-[#c9a020] text-black font-black text-lg rounded-xl hover:opacity-90 transition-opacity"
              >
                New Hand
              </button>
            )}
          </div>
        </div>
      </GameCard>
    </GameShell>
  )
}
