export interface Profile {
  id: string
  username: string | null
  avatar_url: string | null
  balance: number
  total_wins: number
  total_losses: number
  biggest_win: number
  games_played: number
  last_login: string | null
  created_at: string
}

export interface Transaction {
  id: string
  user_id: string
  game: string
  amount: number
  result: 'win' | 'loss' | 'push'
  created_at: string
}

export interface PokemonCard {
  id: string
  user_id: string
  card_name: string
  card_rarity: 'Common' | 'Uncommon' | 'Rare' | 'Ultra Rare' | 'Secret Rare'
  card_image_url: string | null
  card_type: string
  card_number: number
  obtained_at: string
}

export type GameName =
  | 'blackjack'
  | 'roulette'
  | 'dice'
  | 'mines'
  | 'slots'
  | 'crash'
  | 'plinko'
  | 'coinflip'
  | 'baccarat'
  | 'videopoker'
  | 'keno'
  | 'hilo'
  | 'vault-runner'
  | 'vault-hop'
  | 'packs'

export interface LeaderboardEntry {
  id: string
  username: string | null
  avatar_url: string | null
  balance: number
  biggest_win: number
  games_played: number
}

// Blackjack types
export type Suit = '♠' | '♥' | '♦' | '♣'
export type Rank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K'

export interface Card {
  suit: Suit
  rank: Rank
  faceDown?: boolean
}

export interface BlackjackHand {
  cards: Card[]
  bet: number
  doubled?: boolean
  surrendered?: boolean
  busted?: boolean
  blackjack?: boolean
}

// Mines types
export interface MinesState {
  grid: ('hidden' | 'gem' | 'mine')[]
  minePositions: number[]
  revealed: number[]
  active: boolean
  multiplier: number
  bet: number
  cashoutValue: number
}

// Crash types
export interface CrashRound {
  multiplier: number
  crashed: boolean
  crashPoint: number
}

// Video poker
export interface PokerCard {
  suit: Suit
  rank: Rank
  held: boolean
}

export type PokerHandName =
  | 'Royal Flush'
  | 'Straight Flush'
  | 'Four of a Kind'
  | 'Full House'
  | 'Flush'
  | 'Straight'
  | 'Three of a Kind'
  | 'Two Pair'
  | 'Jacks or Better'
  | 'Nothing'
