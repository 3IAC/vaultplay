export interface PokemonData {
  id: number
  name: string
  type: string
  typeColor: string
  bgGradient: string
}

const typeColors: Record<string, { color: string; gradient: string }> = {
  Fire: { color: '#ff6b35', gradient: 'from-orange-900 via-red-800 to-orange-700' },
  Water: { color: '#4fc3f7', gradient: 'from-blue-900 via-blue-700 to-cyan-600' },
  Grass: { color: '#66bb6a', gradient: 'from-green-900 via-green-700 to-emerald-600' },
  Electric: { color: '#ffee58', gradient: 'from-yellow-900 via-yellow-700 to-amber-500' },
  Psychic: { color: '#f06292', gradient: 'from-pink-900 via-pink-700 to-fuchsia-600' },
  Ice: { color: '#80deea', gradient: 'from-cyan-900 via-cyan-700 to-sky-500' },
  Dragon: { color: '#7986cb', gradient: 'from-indigo-900 via-purple-800 to-indigo-600' },
  Dark: { color: '#78909c', gradient: 'from-gray-900 via-slate-800 to-gray-700' },
  Fairy: { color: '#f48fb1', gradient: 'from-pink-900 via-rose-700 to-pink-500' },
  Fighting: { color: '#ef9a9a', gradient: 'from-red-900 via-red-800 to-orange-700' },
  Poison: { color: '#ce93d8', gradient: 'from-purple-900 via-purple-800 to-violet-600' },
  Ground: { color: '#bcaaa4', gradient: 'from-yellow-900 via-amber-800 to-yellow-700' },
  Rock: { color: '#b0bec5', gradient: 'from-gray-800 via-stone-700 to-gray-600' },
  Bug: { color: '#a5d6a7', gradient: 'from-lime-900 via-green-800 to-lime-600' },
  Ghost: { color: '#9575cd', gradient: 'from-purple-900 via-violet-800 to-purple-700' },
  Steel: { color: '#b0bec5', gradient: 'from-slate-800 via-gray-700 to-slate-600' },
  Normal: { color: '#eeeeee', gradient: 'from-gray-800 via-gray-700 to-zinc-600' },
  Flying: { color: '#81d4fa', gradient: 'from-sky-900 via-blue-700 to-sky-500' },
}

const POKEMON_LIST: Array<{ name: string; type: string }> = [
  { name: 'Bulbasaur', type: 'Grass' }, { name: 'Ivysaur', type: 'Grass' }, { name: 'Venusaur', type: 'Grass' },
  { name: 'Charmander', type: 'Fire' }, { name: 'Charmeleon', type: 'Fire' }, { name: 'Charizard', type: 'Fire' },
  { name: 'Squirtle', type: 'Water' }, { name: 'Wartortle', type: 'Water' }, { name: 'Blastoise', type: 'Water' },
  { name: 'Caterpie', type: 'Bug' }, { name: 'Metapod', type: 'Bug' }, { name: 'Butterfree', type: 'Bug' },
  { name: 'Weedle', type: 'Bug' }, { name: 'Kakuna', type: 'Bug' }, { name: 'Beedrill', type: 'Bug' },
  { name: 'Pidgey', type: 'Flying' }, { name: 'Pidgeotto', type: 'Flying' }, { name: 'Pidgeot', type: 'Flying' },
  { name: 'Rattata', type: 'Normal' }, { name: 'Raticate', type: 'Normal' },
  { name: 'Spearow', type: 'Flying' }, { name: 'Fearow', type: 'Flying' },
  { name: 'Ekans', type: 'Poison' }, { name: 'Arbok', type: 'Poison' },
  { name: 'Pikachu', type: 'Electric' }, { name: 'Raichu', type: 'Electric' },
  { name: 'Sandshrew', type: 'Ground' }, { name: 'Sandslash', type: 'Ground' },
  { name: 'Nidoran♀', type: 'Poison' }, { name: 'Nidorina', type: 'Poison' }, { name: 'Nidoqueen', type: 'Poison' },
  { name: 'Nidoran♂', type: 'Poison' }, { name: 'Nidorino', type: 'Poison' }, { name: 'Nidoking', type: 'Poison' },
  { name: 'Clefairy', type: 'Fairy' }, { name: 'Clefable', type: 'Fairy' },
  { name: 'Vulpix', type: 'Fire' }, { name: 'Ninetales', type: 'Fire' },
  { name: 'Jigglypuff', type: 'Fairy' }, { name: 'Wigglytuff', type: 'Fairy' },
  { name: 'Zubat', type: 'Poison' }, { name: 'Golbat', type: 'Poison' },
  { name: 'Oddish', type: 'Grass' }, { name: 'Gloom', type: 'Grass' }, { name: 'Vileplume', type: 'Grass' },
  { name: 'Paras', type: 'Bug' }, { name: 'Parasect', type: 'Bug' },
  { name: 'Venonat', type: 'Bug' }, { name: 'Venomoth', type: 'Bug' },
  { name: 'Diglett', type: 'Ground' }, { name: 'Dugtrio', type: 'Ground' },
  { name: 'Meowth', type: 'Normal' }, { name: 'Persian', type: 'Normal' },
  { name: 'Psyduck', type: 'Water' }, { name: 'Golduck', type: 'Water' },
  { name: 'Mankey', type: 'Fighting' }, { name: 'Primeape', type: 'Fighting' },
  { name: 'Growlithe', type: 'Fire' }, { name: 'Arcanine', type: 'Fire' },
  { name: 'Poliwag', type: 'Water' }, { name: 'Poliwhirl', type: 'Water' }, { name: 'Poliwrath', type: 'Water' },
  { name: 'Abra', type: 'Psychic' }, { name: 'Kadabra', type: 'Psychic' }, { name: 'Alakazam', type: 'Psychic' },
  { name: 'Machop', type: 'Fighting' }, { name: 'Machoke', type: 'Fighting' }, { name: 'Machamp', type: 'Fighting' },
  { name: 'Bellsprout', type: 'Grass' }, { name: 'Weepinbell', type: 'Grass' }, { name: 'Victreebel', type: 'Grass' },
  { name: 'Tentacool', type: 'Water' }, { name: 'Tentacruel', type: 'Water' },
  { name: 'Geodude', type: 'Rock' }, { name: 'Graveler', type: 'Rock' }, { name: 'Golem', type: 'Rock' },
  { name: 'Ponyta', type: 'Fire' }, { name: 'Rapidash', type: 'Fire' },
  { name: 'Slowpoke', type: 'Water' }, { name: 'Slowbro', type: 'Water' },
  { name: 'Magnemite', type: 'Electric' }, { name: 'Magneton', type: 'Electric' },
  { name: 'Farfetch\'d', type: 'Flying' },
  { name: 'Doduo', type: 'Flying' }, { name: 'Dodrio', type: 'Flying' },
  { name: 'Seel', type: 'Water' }, { name: 'Dewgong', type: 'Water' },
  { name: 'Grimer', type: 'Poison' }, { name: 'Muk', type: 'Poison' },
  { name: 'Shellder', type: 'Water' }, { name: 'Cloyster', type: 'Water' },
  { name: 'Gastly', type: 'Ghost' }, { name: 'Haunter', type: 'Ghost' }, { name: 'Gengar', type: 'Ghost' },
  { name: 'Onix', type: 'Rock' },
  { name: 'Drowzee', type: 'Psychic' }, { name: 'Hypno', type: 'Psychic' },
  { name: 'Krabby', type: 'Water' }, { name: 'Kingler', type: 'Water' },
  { name: 'Voltorb', type: 'Electric' }, { name: 'Electrode', type: 'Electric' },
  { name: 'Exeggcute', type: 'Grass' }, { name: 'Exeggutor', type: 'Grass' },
  { name: 'Cubone', type: 'Ground' }, { name: 'Marowak', type: 'Ground' },
  { name: 'Hitmonlee', type: 'Fighting' }, { name: 'Hitmonchan', type: 'Fighting' },
  { name: 'Lickitung', type: 'Normal' },
  { name: 'Koffing', type: 'Poison' }, { name: 'Weezing', type: 'Poison' },
  { name: 'Rhyhorn', type: 'Rock' }, { name: 'Rhydon', type: 'Rock' },
  { name: 'Chansey', type: 'Normal' },
  { name: 'Tangela', type: 'Grass' },
  { name: 'Kangaskhan', type: 'Normal' },
  { name: 'Horsea', type: 'Water' }, { name: 'Seadra', type: 'Water' },
  { name: 'Goldeen', type: 'Water' }, { name: 'Seaking', type: 'Water' },
  { name: 'Staryu', type: 'Water' }, { name: 'Starmie', type: 'Water' },
  { name: 'Mr. Mime', type: 'Psychic' },
  { name: 'Scyther', type: 'Bug' },
  { name: 'Jynx', type: 'Ice' },
  { name: 'Electabuzz', type: 'Electric' },
  { name: 'Magmar', type: 'Fire' },
  { name: 'Pinsir', type: 'Bug' },
  { name: 'Tauros', type: 'Normal' },
  { name: 'Magikarp', type: 'Water' }, { name: 'Gyarados', type: 'Water' },
  { name: 'Lapras', type: 'Water' },
  { name: 'Ditto', type: 'Normal' },
  { name: 'Eevee', type: 'Normal' }, { name: 'Vaporeon', type: 'Water' }, { name: 'Jolteon', type: 'Electric' }, { name: 'Flareon', type: 'Fire' },
  { name: 'Porygon', type: 'Normal' },
  { name: 'Omanyte', type: 'Water' }, { name: 'Omastar', type: 'Water' },
  { name: 'Kabuto', type: 'Water' }, { name: 'Kabutops', type: 'Water' },
  { name: 'Aerodactyl', type: 'Rock' },
  { name: 'Snorlax', type: 'Normal' },
  { name: 'Articuno', type: 'Ice' }, { name: 'Zapdos', type: 'Electric' }, { name: 'Moltres', type: 'Fire' },
  { name: 'Dratini', type: 'Dragon' }, { name: 'Dragonair', type: 'Dragon' }, { name: 'Dragonite', type: 'Dragon' },
  { name: 'Mewtwo', type: 'Psychic' },
  { name: 'Mew', type: 'Psychic' },
]

export const POKEMON_DATA: PokemonData[] = POKEMON_LIST.map((p, i) => ({
  id: i + 1,
  name: p.name,
  type: p.type,
  typeColor: typeColors[p.type]?.color || '#fff',
  bgGradient: typeColors[p.type]?.gradient || 'from-gray-800 to-gray-700',
}))

export function getTypeColor(type: string): string {
  return typeColors[type]?.color || '#fff'
}

export function getTypeBgGradient(type: string): string {
  return typeColors[type]?.gradient || 'from-gray-800 to-gray-700'
}

export function getRandomPokemon(): PokemonData {
  return POKEMON_DATA[Math.floor(Math.random() * POKEMON_DATA.length)]
}

export function rollRarity(): 'Common' | 'Uncommon' | 'Rare' | 'Ultra Rare' | 'Secret Rare' {
  const r = Math.random() * 100
  if (r < 1) return 'Secret Rare'
  if (r < 5) return 'Ultra Rare'
  if (r < 15) return 'Rare'
  if (r < 40) return 'Uncommon'
  return 'Common'
}
