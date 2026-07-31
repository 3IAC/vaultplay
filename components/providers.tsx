'use client'

import { useEffect, useState } from 'react'
import { useStore } from '@/store/use-store'
import { createClient } from '@/lib/supabase/client'
import { CoinRain } from '@/components/ui/coin-rain'
import { SoundInit } from '@/components/ui/sound-init'

export function Providers({ children }: { children: React.ReactNode }) {
  const { setProfile, showCoinRain } = useStore()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    if (!supabaseUrl?.startsWith('http') || !supabaseKey || supabaseKey === 'your_supabase_anon_key') return

    const supabase = createClient()

    // Fetch profile on mount
    const fetchProfile = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const { data } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single()
        if (data) setProfile(data)

        // Real-time balance sync
        const channel = supabase
          .channel('profile-changes')
          .on('postgres_changes', {
            event: 'UPDATE',
            schema: 'public',
            table: 'profiles',
            filter: `id=eq.${user.id}`,
          }, (payload) => {
            setProfile(payload.new as ReturnType<typeof setProfile> extends (p: infer P) => void ? NonNullable<P> : never)
          })
          .subscribe()

        return () => { supabase.removeChannel(channel) }
      }
    }

    fetchProfile()

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' && session?.user) {
        const { data } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single()
        if (data) setProfile(data)
      } else if (event === 'SIGNED_OUT') {
        setProfile(null)
      }
    })

    return () => subscription.unsubscribe()
  }, [setProfile])

  if (!mounted) return <>{children}</>

  return (
    <>
      {children}
      {showCoinRain && <CoinRain />}
      <SoundInit />
    </>
  )
}
