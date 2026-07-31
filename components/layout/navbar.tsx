'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import { useStore } from '@/store/use-store'
import { createClient } from '@/lib/supabase/client'
import { formatVC } from '@/lib/utils'
import { cn } from '@/lib/utils'
import {
  Coins, User, Trophy, Package, Grid3x3, LogOut, Menu, X, Gamepad2, Home
} from 'lucide-react'

const NAV_LINKS = [
  { href: '/', label: 'Lobby', icon: Home },
  { href: '/leaderboard', label: 'Leaderboard', icon: Trophy },
  { href: '/packs', label: 'Packs', icon: Package },
  { href: '/collection', label: 'Collection', icon: Grid3x3 },
  { href: '/profile', label: 'Profile', icon: User },
]

export function Navbar() {
  const { profile } = useStore()
  const [menuOpen, setMenuOpen] = useState(false)
  const router = useRouter()
  const pathname = usePathname()

  async function handleSignOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <nav className="sticky top-0 z-40 glass border-b border-white/[0.06] px-4 h-14">
      <div className="max-w-7xl mx-auto h-full flex items-center justify-between gap-4">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#f0c040] to-[#c9a020] flex items-center justify-center">
            <Gamepad2 className="w-4 h-4 text-black" />
          </div>
          <span className="text-gold-gradient font-bold text-lg tracking-tight hidden sm:block">VaultPlay</span>
        </Link>

        {/* Desktop nav links */}
        <div className="hidden md:flex items-center gap-1">
          {NAV_LINKS.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors',
                pathname === href
                  ? 'bg-[#f0c040]/10 text-[#f0c040]'
                  : 'text-white/60 hover:text-white hover:bg-white/5'
              )}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </Link>
          ))}
        </div>

        {/* Balance + profile */}
        <div className="flex items-center gap-3">
          {profile && (
            <div className="flex items-center gap-2 px-3 py-1.5 glass-gold rounded-xl">
              <Coins className="w-4 h-4 text-[#f0c040]" />
              <span className="text-[#f0c040] font-bold text-sm tabular-nums">
                {formatVC(profile.balance)}
              </span>
            </div>
          )}

          {profile ? (
            <button
              onClick={handleSignOut}
              className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-white/50 hover:text-white hover:bg-white/5 text-sm transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          ) : (
            <Link
              href="/login"
              className="px-4 py-1.5 bg-[#f0c040] text-black text-sm font-bold rounded-lg hover:bg-[#ffd96a] transition-colors"
            >
              Sign In
            </Link>
          )}

          {/* Mobile menu toggle */}
          <button
            className="md:hidden p-2 rounded-lg hover:bg-white/5 text-white/70"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="md:hidden absolute top-14 left-0 right-0 glass border-b border-white/[0.06] p-4 flex flex-col gap-1">
          {NAV_LINKS.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setMenuOpen(false)}
              className={cn(
                'flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                pathname === href
                  ? 'bg-[#f0c040]/10 text-[#f0c040]'
                  : 'text-white/70 hover:text-white hover:bg-white/5'
              )}
            >
              <Icon className="w-4 h-4" />
              {label}
            </Link>
          ))}
          {profile && (
            <button
              onClick={() => { setMenuOpen(false); handleSignOut() }}
              className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-white/50 hover:text-white hover:bg-white/5 text-sm"
            >
              <LogOut className="w-4 h-4" />
              Sign out
            </button>
          )}
        </div>
      )}
    </nav>
  )
}
