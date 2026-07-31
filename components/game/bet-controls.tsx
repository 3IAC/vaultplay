'use client'

import { useState } from 'react'
import { formatVC } from '@/lib/utils'
import { cn } from '@/lib/utils'
import { Minus, Plus } from 'lucide-react'

const CHIP_VALUES = [
  { amount: 100, label: '100', class: 'chip-100' },
  { amount: 500, label: '500', class: 'chip-500' },
  { amount: 1000, label: '1K', class: 'chip-1k' },
  { amount: 5000, label: '5K', class: 'chip-5k' },
  { amount: 10000, label: '10K', class: 'chip-10k' },
]

interface BetControlsProps {
  bet: number
  onBetChange: (bet: number) => void
  maxBet?: number
  disabled?: boolean
}

export function BetControls({ bet, onBetChange, maxBet = 1000000, disabled }: BetControlsProps) {
  const handleChip = (amount: number) => {
    if (disabled) return
    onBetChange(Math.min(bet + amount, maxBet))
  }

  const handleHalf = () => {
    if (disabled) return
    onBetChange(Math.max(100, Math.floor(bet / 2)))
  }

  const handleDouble = () => {
    if (disabled) return
    onBetChange(Math.min(bet * 2, maxBet))
  }

  const handleMax = () => {
    if (disabled) return
    onBetChange(maxBet)
  }

  return (
    <div className="space-y-3">
      {/* Chips */}
      <div className="flex items-center gap-2 flex-wrap justify-center">
        {CHIP_VALUES.map(({ amount, label, class: cls }) => (
          <button
            key={amount}
            onClick={() => handleChip(amount)}
            disabled={disabled}
            className={cn('chip', cls, disabled && 'opacity-40 cursor-not-allowed')}
            title={`+${formatVC(amount)}`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Bet display + quick actions */}
      <div className="flex items-center gap-2">
        <button
          onClick={handleHalf}
          disabled={disabled || bet <= 100}
          className="px-2 py-1.5 text-xs bg-white/5 hover:bg-white/10 rounded-lg text-white/60 disabled:opacity-30 transition-colors"
        >
          ½
        </button>

        <div className="flex-1 text-center">
          <div className="text-xs text-white/40 mb-0.5">BET</div>
          <div className="text-xl font-bold text-[#f0c040] tabular-nums">
            {formatVC(bet)} VC
          </div>
        </div>

        <button
          onClick={handleDouble}
          disabled={disabled || bet * 2 > maxBet}
          className="px-2 py-1.5 text-xs bg-white/5 hover:bg-white/10 rounded-lg text-white/60 disabled:opacity-30 transition-colors"
        >
          2x
        </button>
      </div>

      {/* Clear bet button */}
      <button
        onClick={() => !disabled && onBetChange(100)}
        disabled={disabled || bet === 100}
        className="w-full text-xs text-white/30 hover:text-white/60 disabled:opacity-30 transition-colors py-1"
      >
        Clear → Min (100 VC)
      </button>
    </div>
  )
}

export function QuickBetButtons({
  onBet,
  disabled,
}: {
  onBet: (amount: number) => void
  disabled?: boolean
}) {
  const bets = [100, 500, 1000, 5000, 10000]
  return (
    <div className="flex gap-2 flex-wrap justify-center">
      {bets.map(b => (
        <button
          key={b}
          onClick={() => onBet(b)}
          disabled={disabled}
          className="px-3 py-1.5 text-xs font-bold bg-white/5 hover:bg-[#f0c040]/20 border border-white/10 hover:border-[#f0c040]/30 rounded-lg text-white/70 hover:text-[#f0c040] disabled:opacity-30 transition-all"
        >
          {formatVC(b)}
        </button>
      ))}
    </div>
  )
}
