'use client'

import { useEffect, useState } from 'react'
import { useStore } from '@/store/use-store'
import { initSounds } from '@/lib/sounds'

export function SoundInit() {
  const { soundEnabled, setSoundEnabled } = useStore()
  const [shown, setShown] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setShown(true), 1000)
    return () => clearTimeout(timer)
  }, [])

  if (soundEnabled || dismissed || !shown) return null

  return (
    <div className="fixed bottom-20 right-4 z-50 glass rounded-xl p-4 flex items-center gap-3 border border-white/10 shadow-2xl animate-in slide-in-from-bottom-4">
      <span className="text-2xl">🔊</span>
      <div>
        <p className="text-sm font-semibold text-white">Enable sound effects?</p>
        <p className="text-xs text-white/50">Enhances your casino experience</p>
      </div>
      <div className="flex gap-2">
        <button
          onClick={() => {
            initSounds()
            setSoundEnabled(true)
            setDismissed(true)
          }}
          className="px-3 py-1.5 bg-[#f0c040] text-black text-xs font-bold rounded-lg hover:bg-[#ffd96a] transition-colors"
        >
          Yes
        </button>
        <button
          onClick={() => setDismissed(true)}
          className="px-3 py-1.5 bg-white/10 text-white text-xs font-bold rounded-lg hover:bg-white/20 transition-colors"
        >
          No
        </button>
      </div>
    </div>
  )
}
