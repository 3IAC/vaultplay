'use client'

import { useEffect, useState } from 'react'
import { Shell } from '@/components/layout/shell'
import { createClient } from '@/lib/supabase/client'
import { formatVC } from '@/lib/utils'
import { Trophy, Coins, Gamepad2 } from 'lucide-react'

interface LeaderEntry {
  id: string
  username: string | null
  balance: number
  biggest_win: number
  games_played: number
}

export default function LeaderboardPage() {
  const [balanceLeaders, setBalanceLeaders] = useState<LeaderEntry[]>([])
  const [winLeaders, setWinLeaders] = useState<LeaderEntry[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const supabase = createClient()

    const fetchLeaders = async () => {
      const { data: byBalance } = await supabase
        .from('profiles')
        .select('id, username, balance, biggest_win, games_played')
        .order('balance', { ascending: false })
        .limit(10)

      const { data: byWin } = await supabase
        .from('profiles')
        .select('id, username, balance, biggest_win, games_played')
        .order('biggest_win', { ascending: false })
        .limit(10)

      setBalanceLeaders(byBalance || [])
      setWinLeaders(byWin || [])
      setLoading(false)
    }

    fetchLeaders()

    // Real-time updates
    const channel = supabase
      .channel('leaderboard')
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles' }, () => {
        fetchLeaders()
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [])

  function Medal({ rank }: { rank: number }) {
    if (rank === 1) return <span className="text-2xl">🥇</span>
    if (rank === 2) return <span className="text-2xl">🥈</span>
    if (rank === 3) return <span className="text-2xl">🥉</span>
    return <span className="text-white/30 font-bold w-8 text-center">{rank}</span>
  }

  function Table({ title, icon, data, valueKey, valueLabel }: {
    title: string
    icon: React.ReactNode
    data: LeaderEntry[]
    valueKey: keyof LeaderEntry
    valueLabel: string
  }) {
    return (
      <div className="glass rounded-2xl border border-white/[0.08] overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.06] flex items-center gap-2">
          {icon}
          <h2 className="font-black text-white">{title}</h2>
        </div>
        {loading ? (
          <div className="py-12 text-center text-white/30">Loading...</div>
        ) : (
          <div className="divide-y divide-white/[0.04]">
            {data.map((entry, i) => (
              <div key={entry.id} className="flex items-center gap-4 px-5 py-3">
                <Medal rank={i + 1} />
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-white truncate">{entry.username || 'Anonymous'}</div>
                  <div className="text-xs text-white/30">{entry.games_played} games played</div>
                </div>
                <div className="text-right">
                  <div className="text-[#f0c040] font-black tabular-nums">
                    {formatVC(entry[valueKey] as number)} VC
                  </div>
                  <div className="text-xs text-white/30">{valueLabel}</div>
                </div>
              </div>
            ))}
            {data.length === 0 && (
              <div className="py-12 text-center text-white/30">No data yet</div>
            )}
          </div>
        )}
      </div>
    )
  }

  return (
    <Shell>
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="text-center">
          <h1 className="text-3xl font-black text-gold-gradient mb-2">Leaderboard</h1>
          <p className="text-white/40 text-sm">Updated in real-time</p>
        </div>

        <Table
          title="Top Balances"
          icon={<Coins className="w-5 h-5 text-[#f0c040]" />}
          data={balanceLeaders}
          valueKey="balance"
          valueLabel="balance"
        />

        <Table
          title="Biggest Single Wins"
          icon={<Trophy className="w-5 h-5 text-[#f0c040]" />}
          data={winLeaders}
          valueKey="biggest_win"
          valueLabel="biggest win"
        />
      </div>
    </Shell>
  )
}
