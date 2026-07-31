import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Lobby } from '@/components/lobby/lobby'

export default async function Home() {
  const hasConfig = process.env.NEXT_PUBLIC_SUPABASE_URL?.startsWith('http')
  if (!hasConfig) {
    redirect('/login')
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  return <Lobby />
}
