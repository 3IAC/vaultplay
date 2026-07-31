'use client'

import { useState } from 'react'
import { Shell } from '@/components/layout/shell'
import { useStore } from '@/store/use-store'
import { toast } from 'sonner'
import { motion, AnimatePresence } from 'framer-motion'
import { getTypeBgGradient, getTypeColor } from '@/lib/pokemon-data'
import { playCoinWin, playBigWin } from '@/lib/sounds'
import { cn } from '@/lib/utils'

interface CardResult {
  card_name: string
  card_rarity: 'Common' | 'Uncommon' | 'Rare' | 'Ultra Rare' | 'Secret Rare'
  card_type: string
  card_number: number
}

const RARITY_STYLE: Record<string, string> = {
  'Common': 'card-common',
  'Uncommon': 'card-uncommon',
  'Rare': 'card-rare',
  'Ultra Rare': 'card-ultra-rare',
  'Secret Rare': 'card-secret-rare',
}

const RARITY_BG: Record<string, string> = {
  'Common': 'from-gray-800 to-gray-700',
  'Uncommon': 'from-blue-900 to-blue-700',
  'Rare': 'from-yellow-900 to-yellow-700',
  'Ultra Rare': 'from-purple-900 to-purple-700',
  'Secret Rare': 'from-slate-900 via-purple-900 to-slate-900',
}

function PokemonCard({ card, index, revealed }: { card: CardResult; index: number; revealed: boolean }) {
  const typeBg = getTypeBgGradient(card.card_type)
  const typeColor = getTypeColor(card.card_type)

  return (
    <motion.div
      initial={{ rotateY: 180, scale: 0.8 }}
      animate={revealed ? { rotateY: 0, scale: 1 } : { rotateY: 180, scale: 0.8 }}
      transition={{ delay: index * 0.4, duration: 0.6, type: 'spring' }}
      className={cn(
        'relative w-36 h-52 rounded-xl overflow-hidden cursor-default',
        RARITY_STYLE[card.card_rarity]
      )}
      style={{ perspective: '1000px', transformStyle: 'preserve-3d' }}
    >
      {/* Card back (face down) */}
      <div className={`absolute inset-0 bg-gradient-to-br from-indigo-900 via-purple-900 to-indigo-800 flex items-center justify-center ${revealed ? 'opacity-0' : 'opacity-100'}`} style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}>
        <div className="text-4xl">🎴</div>
      </div>

      {/* Card front */}
      <div className={`absolute inset-0 bg-gradient-to-br ${typeBg} flex flex-col`}>
        {/* Header */}
        <div className="px-2 pt-2 pb-1">
          <div className="flex justify-between items-center">
            <span className="text-white font-black text-xs">#{String(card.card_number).padStart(3, '0')}</span>
            <span className="text-xs font-bold px-1.5 py-0.5 rounded-full text-black text-[10px]"
              style={{ background: typeColor }}>
              {card.card_type}
            </span>
          </div>
        </div>

        {/* Art area */}
        <div className="flex-1 mx-2 rounded-lg bg-black/30 flex items-center justify-center">
          <div className="text-center">
            <div className="text-5xl mb-1">
              {card.card_type === 'Fire' ? '🔥' :
               card.card_type === 'Water' ? '💧' :
               card.card_type === 'Grass' ? '🌿' :
               card.card_type === 'Electric' ? '⚡' :
               card.card_type === 'Psychic' ? '🔮' :
               card.card_type === 'Ice' ? '❄️' :
               card.card_type === 'Dragon' ? '🐉' :
               card.card_type === 'Ghost' ? '👻' :
               card.card_type === 'Dark' ? '🌑' :
               card.card_type === 'Steel' ? '⚙️' :
               card.card_type === 'Fairy' ? '🧚' :
               card.card_type === 'Fighting' ? '👊' :
               card.card_type === 'Rock' ? '🪨' :
               card.card_type === 'Ground' ? '🏔️' :
               card.card_type === 'Bug' ? '🐛' :
               card.card_type === 'Poison' ? '☠️' :
               card.card_type === 'Flying' ? '🦅' : '⭐'}
            </div>
            <div className="text-white/60 text-[10px]">{card.card_type}</div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-2 pb-2 pt-1">
          <div className="text-white font-black text-xs truncate">{card.card_name}</div>
          <div className={`text-[10px] font-bold mt-0.5 ${
            card.card_rarity === 'Secret Rare' ? 'text-yellow-300' :
            card.card_rarity === 'Ultra Rare' ? 'text-purple-300' :
            card.card_rarity === 'Rare' ? 'text-yellow-400' :
            card.card_rarity === 'Uncommon' ? 'text-blue-300' : 'text-white/50'
          }`}>{card.card_rarity}</div>
        </div>

        {/* Holo overlay for rare+ */}
        {(card.card_rarity === 'Ultra Rare' || card.card_rarity === 'Secret Rare') && (
          <div className="absolute inset-0 holo-effect pointer-events-none" />
        )}
        {card.card_rarity === 'Secret Rare' && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="absolute inset-0 animate-pulse opacity-20 bg-white" />
          </div>
        )}
      </div>
    </motion.div>
  )
}

export default function PacksPage() {
  const { profile, updateBalance } = useStore()
  const [opening, setOpening] = useState(false)
  const [cards, setCards] = useState<CardResult[]>([])
  const [revealedCount, setRevealedCount] = useState(0)
  const [phase, setPhase] = useState<'idle' | 'opening' | 'done'>('idle')

  async function openPack() {
    if (!profile || profile.balance < 500) {
      toast.error('Need 500 VC to open a pack')
      return
    }
    setOpening(true)
    setCards([])
    setRevealedCount(0)
    setPhase('opening')

    const res = await fetch('/api/game/packs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    })
    const data = await res.json()
    if (!res.ok) {
      toast.error(data.error)
      setPhase('idle')
      setOpening(false)
      return
    }

    setCards(data.cards)
    updateBalance(data.newBalance)

    // Reveal cards one by one
    for (let i = 0; i < data.cards.length; i++) {
      await new Promise(r => setTimeout(r, 400))
      setRevealedCount(i + 1)
      const card = data.cards[i]
      if (card.card_rarity === 'Secret Rare') { playBigWin(); toast.success(`✨ SECRET RARE! ${card.card_name}!`) }
      else if (card.card_rarity === 'Ultra Rare') { playCoinWin(); toast.success(`🌈 ULTRA RARE! ${card.card_name}!`) }
      else if (card.card_rarity === 'Rare') { toast.success(`⭐ Rare! ${card.card_name}`) }
    }

    setPhase('done')
    setOpening(false)
  }

  return (
    <Shell>
      <div className="max-w-2xl mx-auto space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-black text-gold-gradient mb-2">VaultDex Packs</h1>
          <p className="text-white/50">Open packs to collect all 151 original Pokémon</p>
        </div>

        {/* Pack */}
        <div className="text-center">
          <motion.div
            className="inline-block cursor-pointer"
            whileHover={phase === 'idle' ? { scale: 1.05, rotate: 2 } : {}}
            whileTap={phase === 'idle' ? { scale: 0.95 } : {}}
            onClick={phase === 'idle' ? openPack : undefined}
          >
            <div className="w-48 h-72 rounded-2xl mx-auto bg-gradient-to-br from-[#1a0a3e] via-[#2d1b69] to-[#1a0a3e] border-2 border-[#f0c040]/40 flex flex-col items-center justify-center gap-4 glow-gold shadow-2xl">
              <div className="text-6xl">🎴</div>
              <div className="text-center">
                <div className="text-white font-black text-lg">VaultDex Pack</div>
                <div className="text-[#f0c040] font-bold">500 VC</div>
                <div className="text-white/40 text-xs mt-1">5 cards per pack</div>
              </div>
              {phase === 'idle' && (
                <div className="text-xs text-white/30">Click to open</div>
              )}
            </div>
          </motion.div>

          {phase === 'idle' && (
            <button
              onClick={openPack}
              disabled={!profile || profile.balance < 500}
              className="mt-6 px-8 py-3 bg-gradient-to-r from-[#f0c040] to-[#c9a020] text-black font-black text-lg rounded-xl hover:opacity-90 disabled:opacity-40 transition-opacity glow-gold"
            >
              {!profile || profile.balance < 500 ? 'Need 500 VC' : '📦 Open Pack (500 VC)'}
            </button>
          )}
        </div>

        {/* Cards reveal */}
        <AnimatePresence>
          {cards.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <div className="flex gap-4 flex-wrap justify-center">
                {cards.map((card, i) => (
                  <PokemonCard
                    key={i}
                    card={card}
                    index={i}
                    revealed={i < revealedCount}
                  />
                ))}
              </div>

              {phase === 'done' && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-center"
                >
                  <button
                    onClick={() => { setPhase('idle'); setCards([]) }}
                    className="px-8 py-3 bg-gradient-to-r from-[#f0c040] to-[#c9a020] text-black font-black rounded-xl hover:opacity-90 mr-3"
                  >
                    📦 Open Another
                  </button>
                  <a href="/collection" className="px-8 py-3 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl inline-block transition-colors">
                    View Collection →
                  </a>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Rarity info */}
        <div className="glass rounded-2xl p-6 border border-white/[0.08]">
          <h3 className="text-sm font-bold text-white/60 mb-4">Rarity Odds</h3>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {[
              { rarity: 'Common', chance: '60%', color: 'text-white/60' },
              { rarity: 'Uncommon', chance: '25%', color: 'text-blue-400' },
              { rarity: 'Rare', chance: '10%', color: 'text-[#f0c040]' },
              { rarity: 'Ultra Rare', chance: '4%', color: 'text-purple-400' },
              { rarity: 'Secret Rare', chance: '1%', color: 'text-white' },
            ].map(({ rarity, chance, color }) => (
              <div key={rarity} className="text-center">
                <div className={`font-bold text-sm ${color}`}>{rarity}</div>
                <div className="text-white/40 text-xs">{chance}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Shell>
  )
}
