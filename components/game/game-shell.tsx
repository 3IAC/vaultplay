'use client'

import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { useStore } from '@/store/use-store'
import { formatVC } from '@/lib/utils'
import { Coins } from 'lucide-react'

interface GameShellProps {
  title: string
  children: React.ReactNode
  sidebar?: React.ReactNode
}

export function GameShell({ title, children, sidebar }: GameShellProps) {
  const { profile } = useStore()

  return (
    <div className="min-h-screen bg-[#0a0a12]">
      {/* Game top bar */}
      <div className="sticky top-0 z-40 glass border-b border-white/[0.06] px-4 h-12 flex items-center justify-between">
        <Link
          href="/"
          className="flex items-center gap-2 text-white/50 hover:text-white text-sm transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Lobby
        </Link>

        <h1 className="text-sm font-bold text-white">{title}</h1>

        <div className="flex items-center gap-2">
          <Coins className="w-4 h-4 text-[#f0c040]" />
          <span className="text-[#f0c040] font-bold text-sm tabular-nums">
            {profile ? formatVC(profile.balance) : '—'}
          </span>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-6">
        {sidebar ? (
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6">
            <div>{children}</div>
            <div className="space-y-4">{sidebar}</div>
          </div>
        ) : (
          children
        )}
      </div>
    </div>
  )
}

export function GameCard({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`glass rounded-2xl border border-white/[0.08] p-5 ${className}`}>
      {children}
    </div>
  )
}

export function ResultOverlay({
  result,
  amount,
  onClose,
}: {
  result: 'win' | 'loss' | 'push'
  amount: number
  onClose: () => void
}) {
  const isWin = result === 'win'
  const isPush = result === 'push'

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className={`glass rounded-2xl p-8 text-center border max-w-xs mx-4 ${
          isWin ? 'border-green-500/50' : isPush ? 'border-white/20' : 'border-red-500/30'
        }`}
        onClick={e => e.stopPropagation()}
      >
        <div className="text-4xl mb-3">
          {isWin ? '🏆' : isPush ? '🤝' : '💸'}
        </div>
        <div className={`text-2xl font-black mb-1 ${isWin ? 'text-green-400' : isPush ? 'text-white' : 'text-red-400'}`}>
          {isWin ? 'WIN!' : isPush ? 'PUSH' : 'BUST'}
        </div>
        {amount > 0 && (
          <div className={`text-lg font-bold ${isWin ? 'text-green-300' : 'text-red-300'}`}>
            {isWin ? '+' : '-'}{formatVC(amount)} VC
          </div>
        )}
        <button
          onClick={onClose}
          className="mt-4 px-6 py-2 bg-white/10 hover:bg-white/20 rounded-xl text-sm font-medium transition-colors"
        >
          Continue
        </button>
      </div>
    </div>
  )
}
