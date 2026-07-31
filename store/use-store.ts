'use client'

import { create } from 'zustand'
import { Profile } from '@/types'

interface VaultStore {
  profile: Profile | null
  setProfile: (profile: Profile | null) => void
  updateBalance: (newBalance: number) => void
  soundEnabled: boolean
  setSoundEnabled: (enabled: boolean) => void
  showCoinRain: boolean
  triggerCoinRain: () => void
}

export const useStore = create<VaultStore>((set) => ({
  profile: null,
  setProfile: (profile) => set({ profile }),
  updateBalance: (newBalance) =>
    set((state) => ({
      profile: state.profile ? { ...state.profile, balance: newBalance } : null,
    })),
  soundEnabled: false,
  setSoundEnabled: (enabled) => set({ soundEnabled: enabled }),
  showCoinRain: false,
  triggerCoinRain: () => {
    set({ showCoinRain: true })
    setTimeout(() => set({ showCoinRain: false }), 3000)
  },
}))
