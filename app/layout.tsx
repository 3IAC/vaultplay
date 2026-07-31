import type { Metadata } from 'next'
import { Geist } from 'next/font/google'
import './globals.css'
import { Providers } from '@/components/providers'
import { Toaster } from 'sonner'

const geist = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  title: 'VaultPlay — Free Social Casino',
  description: 'Play free casino games, arcade games, and collect cards. No real money involved.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geist.variable} h-full`}>
      <body className="min-h-full bg-[#0a0a12] text-white antialiased">
        <Providers>
          {children}
          <Toaster
            position="bottom-right"
            toastOptions={{
              style: {
                background: 'rgba(15,15,30,0.95)',
                border: '1px solid rgba(255,255,255,0.1)',
                color: '#f5f5f5',
                backdropFilter: 'blur(20px)',
              },
            }}
          />
        </Providers>
      </body>
    </html>
  )
}
