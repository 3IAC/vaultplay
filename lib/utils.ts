import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { Card, Rank, Suit } from '@/types'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatVC(amount: number): string {
  if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(1)}M`
  if (amount >= 1_000) return `${(amount / 1_000).toFixed(1)}K`
  return amount.toLocaleString()
}

// Fisher-Yates shuffle
export function shuffle<T>(array: T[]): T[] {
  const arr = [...array]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

// Create a 6-deck shoe
export function createShoe(): Card[] {
  const suits: Suit[] = ['♠', '♥', '♦', '♣']
  const ranks: Rank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']
  const deck: Card[] = []
  for (let d = 0; d < 6; d++) {
    for (const suit of suits) {
      for (const rank of ranks) {
        deck.push({ suit, rank })
      }
    }
  }
  return shuffle(deck)
}

export function cardValue(rank: Rank): number {
  if (['J', 'Q', 'K'].includes(rank)) return 10
  if (rank === 'A') return 11
  return parseInt(rank)
}

export function handValue(cards: Card[]): number {
  let total = 0
  let aces = 0
  for (const card of cards) {
    if (card.faceDown) continue
    const val = cardValue(card.rank)
    total += val
    if (card.rank === 'A') aces++
  }
  while (total > 21 && aces > 0) {
    total -= 10
    aces--
  }
  return total
}

export function isSoftHand(cards: Card[]): boolean {
  let total = 0
  let aces = 0
  for (const card of cards) {
    if (card.faceDown) continue
    const val = cardValue(card.rank)
    total += val
    if (card.rank === 'A') aces++
  }
  return aces > 0 && total <= 21 && total - 10 !== total
}

export function isBlackjack(cards: Card[]): boolean {
  return cards.length === 2 && handValue(cards) === 21
}

export function cardColor(suit: Suit): 'red' | 'black' {
  return suit === '♥' || suit === '♦' ? 'red' : 'black'
}

// Roulette helpers
export const ROULETTE_NUMBERS = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10,
  5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26
]

export const RED_NUMBERS = [1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]

export function rouletteColor(n: number): 'red' | 'black' | 'green' {
  if (n === 0 || n === 37) return 'green' // 37 = 00 for American
  return RED_NUMBERS.includes(n) ? 'red' : 'black'
}

// Mines multiplier calculation
export function minesMultiplier(totalTiles: number, mines: number, revealed: number): number {
  // Calculate fair multiplier based on probability
  let prob = 1
  for (let i = 0; i < revealed; i++) {
    prob *= (totalTiles - mines - i) / (totalTiles - i)
  }
  return Math.floor((0.99 / prob) * 100) / 100
}

// Crash game RNG
export function generateCrashPoint(): number {
  const r = Math.random()
  if (r < 0.01) return 1.0 // 1% instant crash
  const point = 0.99 / (1 - r)
  return Math.max(1.0, Math.floor(point * 100) / 100)
}

// Plinko multipliers
export const PLINKO_MULTIPLIERS: Record<string, number[][]> = {
  low: {
    8: [5.6, 2.1, 1.1, 1, 0.5, 1, 1.1, 2.1, 5.6],
    12: [8.9, 3, 1.4, 1.1, 1, 0.5, 1, 1.1, 1.4, 3, 8.9],
    16: [16, 5.6, 2.1, 1.4, 1.1, 1, 0.5, 1, 1.1, 1.4, 2.1, 5.6, 16],
  } as unknown as number[][],
  medium: {
    8: [13, 3, 1.3, 0.7, 0.4, 0.7, 1.3, 3, 13],
    12: [24, 6, 2, 1.4, 0.6, 0.4, 0.6, 1.4, 2, 6, 24],
    16: [33, 11, 4, 2, 1.1, 0.6, 0.3, 0.6, 1.1, 2, 4, 11, 33],
  } as unknown as number[][],
  high: {
    8: [29, 4, 1.5, 0.3, 0.2, 0.3, 1.5, 4, 29],
    12: [141, 24, 5.2, 1.4, 0.4, 0.2, 0.4, 1.4, 5.2, 24, 141],
    16: [999, 130, 26, 8.1, 2, 0.7, 0.2, 0.7, 2, 8.1, 26, 130, 999],
  } as unknown as number[][],
}

// Keno payout table (picks vs matches)
export function kenoPayout(picks: number, matches: number): number {
  const table: Record<number, number[]> = {
    1: [0, 3.8],
    2: [0, 0, 8],
    3: [0, 0, 3, 27],
    4: [0, 0, 1, 5, 50],
    5: [0, 0, 0, 2, 8, 100],
    10: [0, 0, 0, 0, 0, 1, 3, 10, 50, 200, 1000],
    15: [0, 0, 0, 0, 0, 0, 1, 2, 5, 20, 80, 200, 500, 2000, 10000, 50000],
    20: [0, 0, 0, 0, 0, 0, 0, 1, 2, 5, 10, 25, 50, 100, 250, 500, 2000, 5000, 20000, 100000, 500000],
  }
  const row = table[picks]
  if (!row || matches >= row.length) return 0
  return row[matches]
}

// Baccarat draw rules
export function baccaratDraw(hand: Card[], bankerTotal?: number): boolean {
  const total = handValue(hand) % 10
  if (bankerTotal === undefined) {
    // Player draws on 0-5, stands on 6-7
    return total <= 5
  } else {
    // Banker draw rules
    if (bankerTotal <= 2) return true
    if (bankerTotal === 3 && total !== 8) return true
    if (bankerTotal === 4 && [2,3,4,5,6,7].includes(total)) return true
    if (bankerTotal === 5 && [4,5,6,7].includes(total)) return true
    if (bankerTotal === 6 && [6,7].includes(total)) return true
    return false
  }
}

// Video poker hand evaluator
export function evaluatePokerHand(cards: Card[]): { name: string; multiplier: number } {
  const ranks = cards.map(c => c.rank)
  const suits = cards.map(c => c.suit)
  const rankOrder = ['A','2','3','4','5','6','7','8','9','10','J','Q','K','A']
  const rankIndex = (r: string) => rankOrder.indexOf(r)
  const rankCounts = ranks.reduce((acc, r) => ({ ...acc, [r]: (acc[r] || 0) + 1 }), {} as Record<string, number>)
  const counts = Object.values(rankCounts).sort((a,b) => b-a)
  const isFlush = suits.every(s => s === suits[0])
  const sortedIdx = ranks.map(rankIndex).sort((a,b) => a-b)
  const isStraight = sortedIdx.every((v,i) => i === 0 || v === sortedIdx[i-1] + 1) ||
    (sortedIdx[0] === 0 && sortedIdx[4] === 12 && sortedIdx[3] === 11) // A-high straight
  const isRoyalFlush = isFlush && isStraight && sortedIdx.includes(rankIndex('A')) && sortedIdx.includes(rankIndex('K'))

  if (isRoyalFlush) return { name: 'Royal Flush', multiplier: 800 }
  if (isFlush && isStraight) return { name: 'Straight Flush', multiplier: 50 }
  if (counts[0] === 4) return { name: 'Four of a Kind', multiplier: 25 }
  if (counts[0] === 3 && counts[1] === 2) return { name: 'Full House', multiplier: 9 }
  if (isFlush) return { name: 'Flush', multiplier: 6 }
  if (isStraight) return { name: 'Straight', multiplier: 4 }
  if (counts[0] === 3) return { name: 'Three of a Kind', multiplier: 3 }
  if (counts[0] === 2 && counts[1] === 2) return { name: 'Two Pair', multiplier: 2 }
  if (counts[0] === 2) {
    // Jacks or better
    const pairRank = Object.entries(rankCounts).find(([,v]) => v === 2)?.[0]
    if (pairRank && ['J','Q','K','A'].includes(pairRank)) return { name: 'Jacks or Better', multiplier: 1 }
  }
  return { name: 'Nothing', multiplier: 0 }
}

export function randomBetween(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}
