import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')

  if (code) {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)

    if (!error && data.user) {
      // Upsert profile for OAuth users
      const { data: existing } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', data.user.id)
        .single()

      if (!existing) {
        const username = data.user.user_metadata?.full_name?.toLowerCase().replace(/\s+/g, '_') ||
          `player_${Math.random().toString(36).slice(2, 8)}`
        await supabase.from('profiles').insert({
          id: data.user.id,
          username,
          avatar_url: data.user.user_metadata?.avatar_url || null,
          balance: 10000,
        })
      }

      return NextResponse.redirect(`${origin}/`)
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth`)
}
