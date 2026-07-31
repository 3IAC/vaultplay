'use client'

import { useEffect, useState } from 'react'
import { Shell } from '@/components/layout/shell'
import { createClient } from '@/lib/supabase/client'
import { useStore } from '@/store/use-store'
import { getTypeBgGradient, getTypeColor } from '@/lib/pokemon-data'
import { cn } from '@/lib/utils'
import Link from 'next/link'

interface Card {
  id: string
  card_name: string
  card_rarity: 'Common' | 'Uncommon' | 'Rare' | 'Ultra Rare' | 'Secret Rare'
  card_type: string
  card_number: number
  obtained_at: string
}

const RARITY_ORDER = ['Secret Rare', 'Ultra Rare', 'Rare', 'Uncommon', 'Common']

const RARITY_STYLE: Record<string, string> = {
  'Common': 'card-common',
  'Uncommon': 'card-uncommon',
  'Rare': 'card-rare',
  'Ultra Rare': 'card-ultra-rare',
  'Secret Rare': 'card-secret-rare',
}

export default function CollectionPage() {
  const { profile } = useStore()
  const [cards, setCards] = useState<Card[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<string>('all')
  const [sort, setSort] = useState<'rarity' | 'name' | 'date'>('rarity')

  useEffect(() => {
    const fetchCollection = async () => {
      if (!profile) return
      const supabase = createClient()
      const { data } = await supabase
        .from('pokemon_collection')
        .select('*')
        .eq('user_id', profile.id)
        .order('obtained_at', { ascending: false })

      setCards(data || [])
      setLoading(false)
    }
    fetchCollection()
  }, [profile])

  // Deduplicate by name (show count)
  const cardMap = new Map<string, { card: Card; count: number }>()
  for (const card of cards) {
    const key = card.card_name
    if (cardMap.has(key)) {
      cardMap.get(key)!.count++
    } else {
      cardMap.set(key, { card, count: 1 })
    }
  }

  let displayCards = Array.from(cardMap.values())

  if (filter !== 'all') {
    displayCards = displayCards.filter(({ card }) => card.card_rarity === filter)
  }

  if (sort === 'rarity') {
    displayCards.sort((a, b) => RARITY_ORDER.indexOf(a.card.card_rarity) - RARITY_ORDER.indexOf(b.card.card_rarity))
  } else if (sort === 'name') {
    displayCards.sort((a, b) => a.card.card_name.localeCompare(b.card.card_name))
  } else {
    displayCards.sort((a, b) => new Date(b.card.obtained_at).getTime() - new Date(a.card.obtained_at).getTime())
  }

  return (
    <Shell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-gold-gradient">My Collection</h1>
            <p className="text-white/40 text-sm">{cardMap.size} unique cards · {cards.length} total</p>
          </div>
          <Link href="/packs" className="px-4 py-2 bg-[#f0c040] text-black font-bold rounded-xl text-sm hover:opacity-90 transition-opacity">
            📦 Open More Packs
          </Link>
        </div>

        {/* Filters */}
        <div className="flex gap-2 flex-wrap">
          <div className="flex gap-1">
            {['all', 'Secret Rare', 'Ultra Rare', 'Rare', 'Uncommon', 'Common'].map(r => (
              <button key={r} onClick={() => setFilter(r)}
                className={cn('px-2 py-1 rounded-lg text-xs font-bold transition-all',
                  filter === r ? 'bg-[#f0c040]/20 text-[#f0c040] border border-[#f0c040]/30' : 'bg-white/5 text-white/40 hover:bg-white/10'
                )}>
                {r === 'all' ? 'All' : r}
              </button>
            ))}
          </div>
          <div className="ml-auto flex gap-1">
            {(['rarity', 'name', 'date'] as const).map(s => (
              <button key={s} onClick={() => setSort(s)}
                className={cn('px-2 py-1 rounded-lg text-xs font-bold capitalize transition-all',
                  sort === s ? 'bg-white/10 text-white' : 'bg-white/5 text-white/30 hover:bg-white/10'
                )}>
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="text-center py-16 text-white/30">Loading collection...</div>
        ) : displayCards.length === 0 ? (
          <div className="text-center py-16">
            <div className="text-4xl mb-4">🎴</div>
            <p className="text-white/40">No cards yet</p>
            <Link href="/packs" className="mt-4 inline-block px-6 py-2 bg-[#f0c040] text-black font-bold rounded-xl text-sm hover:opacity-90">
              Open Your First Pack
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3">
            {displayCards.map(({ card, count }) => {
              const typeBg = getTypeBgGradient(card.card_type)
              const typeColor = getTypeColor(card.card_type)
              return (
                <div key={card.id} className={`relative rounded-xl overflow-hidden ${RARITY_STYLE[card.card_rarity]}`}>
                  <div className={`bg-gradient-to-br ${typeBg} p-2`}>
                    {/* Number + type */}
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-white/60 text-[9px]">#{String(card.card_number).padStart(3,'0')}</span>
                      <span className="text-[9px] font-bold px-1 rounded text-black" style={{ background: typeColor }}>
                        {card.card_type}
                      </span>
                    </div>
                    {/* Art */}
                    <div className="aspect-square bg-black/20 rounded-lg flex items-center justify-center text-3xl mb-1">
                      {card.card_type === 'Fire' ? '🔥' : card.card_type === 'Water' ? '💧' :
                       card.card_type === 'Grass' ? '🌿' : card.card_type === 'Electric' ? '⚡' :
                       card.card_type === 'Psychic' ? '🔮' : card.card_type === 'Dragon' ? '🐉' :
                       card.card_type === 'Ghost' ? '👻' : card.card_type === 'Ice' ? '❄️' : '⭐'}
                    </div>
                    <div className="text-white font-bold text-[10px] truncate">{card.card_name}</div>
                    <div className={`text-[9px] truncate ${
                      card.card_rarity === 'Secret Rare' ? 'text-yellow-300' :
                      card.card_rarity === 'Ultra Rare' ? 'text-purple-300' :
                      card.card_rarity === 'Rare' ? 'text-yellow-400' :
                      card.card_rarity === 'Uncommon' ? 'text-blue-300' : 'text-white/40'
                    }`}>{card.card_rarity}</div>
                  </div>
                  {count > 1 && (
                    <div className="absolute top-1 right-1 bg-black/70 text-white text-[9px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                      {count}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </Shell>
  )
}
