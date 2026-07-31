'use client'

import { useEffect, useState } from 'react'

export function CoinRain() {
  const [coins, setCoins] = useState<{ id: number; left: number; delay: number; duration: number }[]>([])

  useEffect(() => {
    const newCoins = Array.from({ length: 30 }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      delay: Math.random() * 1.5,
      duration: 1.5 + Math.random() * 1.5,
    }))
    setCoins(newCoins)
  }, [])

  return (
    <div className="coin-rain pointer-events-none">
      {coins.map((coin) => (
        <span
          key={coin.id}
          style={{
            left: `${coin.left}%`,
            animationDelay: `${coin.delay}s`,
            animationDuration: `${coin.duration}s`,
          }}
        >
          🪙
        </span>
      ))}
    </div>
  )
}
