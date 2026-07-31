import { NextRequest } from 'next/server'
import { getAuthedUser, json, error } from '../_helpers'
import { getRandomPokemon, rollRarity } from '@/lib/pokemon-data'

const PACK_COST = 500
const CARDS_PER_PACK = 5

export async function POST(request: NextRequest) {
  const { user, supabase } = await getAuthedUser()
  if (!user) return error('Unauthorized', 401)

  const { data: profile } = await supabase
    .from('profiles')
    .select('balance')
    .eq('id', user.id)
    .single()

  if (!profile || profile.balance < PACK_COST) return error('Insufficient balance. Packs cost 500 VC.')

  // Deduct pack cost
  await supabase.rpc('update_balance', { p_user_id: user.id, p_delta: -PACK_COST })

  // Generate 5 cards
  const cards = Array.from({ length: CARDS_PER_PACK }, () => {
    const pokemon = getRandomPokemon()
    const rarity = rollRarity()
    return {
      card_name: pokemon.name,
      card_rarity: rarity,
      card_type: pokemon.type,
      card_number: pokemon.id,
      card_image_url: null,
    }
  })

  // Save to collection
  const cardInserts = cards.map(card => ({
    user_id: user.id,
    ...card,
  }))

  await supabase.from('pokemon_collection').insert(cardInserts)

  // Track transaction
  await supabase.from('transactions').insert({
    user_id: user.id,
    game: 'packs',
    amount: PACK_COST,
    result: 'loss', // cost
  })

  const { data: updated } = await supabase.from('profiles').select('balance').eq('id', user.id).single()

  return json({ cards, newBalance: updated?.balance })
}
