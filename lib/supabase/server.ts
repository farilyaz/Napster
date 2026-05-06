import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

const FALLBACK_SUPABASE_URL = 'https://ywfkomtyadqkyugiibhi.supabase.co'
const FALLBACK_SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl3ZmtvbXR5YWRxa3l1Z2lpYmhpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjMzNTQ0MjEsImV4cCI6MjA3ODkzMDQyMX0.w4onmVyp4tnkpfFj525EXzfTay9kW3HY7z6MN26otrM'

function getSupabaseServerConfig() {
  return {
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || FALLBACK_SUPABASE_URL,
    supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || FALLBACK_SUPABASE_ANON_KEY,
  }
}

export async function createRouteClient() {
  const { supabaseUrl, supabaseAnonKey } = getSupabaseServerConfig()
  const cookieStore = await cookies()

  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        for (const cookie of cookiesToSet) {
          cookieStore.set(cookie.name, cookie.value, cookie.options)
        }
      },
    },
  })
}
