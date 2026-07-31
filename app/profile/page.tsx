'use client'

import { useEffect, useState } from 'react'
import { Shell } from '@/components/layout/shell'
import { useStore } from '@/store/use-store'
import { createClient } from '@/lib/supabase/client'
import { formatVC } from '@/lib/utils'
import { toast } from 'sonner'
import { Trophy, Coins, Gamepad2, TrendingUp } from 'lucide-react'

interface Transaction {
  id: string
  game: string
  amount: number
  result: 'win' | 'loss' | 'push'
  created_at: string
}

export default function ProfilePage() {
  const { profile, setProfile } = useStore()
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [editing, setEditing] = useState(false)
  const [newUsername, setNewUsername] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const fetchTx = async () => {
      if (!profile) return
      const supabase = createClient()
      const { data } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', profile.id)
        .order('created_at', { ascending: false })
        .limit(50)
      setTransactions(data || [])
    }
    fetchTx()
    setNewUsername(profile?.username || '')
  }, [profile])

  async function saveUsername() {
    if (!profile || !newUsername || newUsername.length < 3) return
    setLoading(true)
    const supabase = createClient()
    const { data, error } = await supabase
      .from('profiles')
      .update({ username: newUsername })
      .eq('id', profile.id)
      .select()
      .single()

    if (error) {
      toast.error(error.message)
    } else {
      setProfile({ ...profile, username: data.username })
      toast.success('Username updated!')
      setEditing(false)
    }
    setLoading(false)
  }

  if (!profile) return null

  const stats = [
    { icon: <Coins className="w-5 h-5 text-[#f0c040]" />, label: 'Balance', value: `${formatVC(profile.balance)} VC` },
    { icon: <Trophy className="w-5 h-5 text-green-400" />, label: 'Total Wins', value: profile.total_wins.toLocaleString() },
    { icon: <TrendingUp className="w-5 h-5 text-red-400" />, label: 'Total Losses', value: profile.total_losses.toLocaleString() },
    { icon: <Gamepad2 className="w-5 h-5 text-purple-400" />, label: 'Games Played', value: profile.games_played.toLocaleString() },
    { icon: <Trophy className="w-5 h-5 text-[#f0c040]" />, label: 'Biggest Win', value: `${formatVC(profile.biggest_win)} VC` },
  ]

  const winRate = profile.games_played > 0
    ? Math.round((profile.total_wins / (profile.total_wins + profile.total_losses)) * 100)
    : 0

  return (
    <Shell>
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Profile header */}
        <div className="glass rounded-2xl p-6 border border-white/[0.08]">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#f0c040] to-[#c9a020] flex items-center justify-center text-2xl font-black text-black">
              {(profile.username || 'P')[0].toUpperCase()}
            </div>
            <div className="flex-1">
              {editing ? (
                <div className="flex gap-2">
                  <input
                    value={newUsername}
                    onChange={e => setNewUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                    className="bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-white text-sm focus:outline-none focus:border-[#f0c040]/50"
                    maxLength={20}
                    minLength={3}
                  />
                  <button onClick={saveUsername} disabled={loading}
                    className="px-3 py-1.5 bg-[#f0c040] text-black text-sm font-bold rounded-lg disabled:opacity-50">
                    Save
                  </button>
                  <button onClick={() => setEditing(false)}
                    className="px-3 py-1.5 bg-white/10 text-white text-sm rounded-lg">
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-xl font-black text-white">{profile.username || 'Anonymous'}</span>
                  <button onClick={() => setEditing(true)}
                    className="text-xs text-white/30 hover:text-white/60 transition-colors">
                    Edit
                  </button>
                </div>
              )}
              <p className="text-white/40 text-sm mt-0.5">
                Member since {new Date(profile.created_at).toLocaleDateString()}
              </p>
            </div>
          </div>

          {/* Win rate bar */}
          <div className="mt-4">
            <div className="flex justify-between text-xs text-white/40 mb-1.5">
              <span>Win Rate</span>
              <span className="font-bold text-white">{winRate}%</span>
            </div>
            <div className="h-2 bg-white/5 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-green-500 to-emerald-400 rounded-full transition-all"
                style={{ width: `${winRate}%` }}
              />
            </div>
          </div>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {stats.map(({ icon, label, value }) => (
            <div key={label} className="glass rounded-xl p-4 border border-white/[0.06]">
              <div className="flex items-center gap-2 mb-1">{icon}<span className="text-xs text-white/40">{label}</span></div>
              <div className="font-black text-white text-lg">{value}</div>
            </div>
          ))}
        </div>

        {/* Transaction history */}
        <div className="glass rounded-2xl border border-white/[0.08] overflow-hidden">
          <div className="px-5 py-4 border-b border-white/[0.06]">
            <h2 className="font-black text-white">Recent Activity</h2>
          </div>
          <div className="divide-y divide-white/[0.04] max-h-80 overflow-y-auto">
            {transactions.length === 0 ? (
              <div className="py-8 text-center text-white/30">No transactions yet</div>
            ) : transactions.map(tx => (
              <div key={tx.id} className="flex items-center justify-between px-5 py-3">
                <div>
                  <div className="text-sm font-medium text-white capitalize">{tx.game.replace(/-/g, ' ')}</div>
                  <div className="text-xs text-white/30">{new Date(tx.created_at).toLocaleString()}</div>
                </div>
                <div className={`font-bold text-sm ${tx.result === 'win' ? 'text-green-400' : tx.result === 'push' ? 'text-white/50' : 'text-red-400'}`}>
                  {tx.result === 'win' ? '+' : tx.result === 'push' ? '±' : '-'}{formatVC(tx.amount)} VC
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Achievements */}
        <div className="glass rounded-2xl p-5 border border-white/[0.08]">
          <h2 className="font-black text-white mb-4">Achievements</h2>
          <div className="flex flex-wrap gap-2">
            {[
              { icon: '🎰', label: 'First Bet', earned: profile.games_played > 0 },
              { icon: '🏆', label: 'First Win', earned: profile.total_wins > 0 },
              { icon: '💰', label: 'High Roller', earned: profile.biggest_win >= 10000 },
              { icon: '💎', label: 'Jackpot', earned: profile.biggest_win >= 50000 },
              { icon: '🎮', label: 'Veteran', earned: profile.games_played >= 100 },
              { icon: '🃏', label: 'Card Shark', earned: profile.games_played >= 50 },
            ].map(({ icon, label, earned }) => (
              <div key={label} className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-sm font-medium transition-all ${
                earned ? 'bg-[#f0c040]/10 border-[#f0c040]/30 text-[#f0c040]' : 'bg-white/[0.03] border-white/[0.05] text-white/20'
              }`}>
                <span className={earned ? '' : 'grayscale opacity-30'}>{icon}</span>
                {label}
              </div>
            ))}
          </div>
        </div>
      </div>
    </Shell>
  )
}
