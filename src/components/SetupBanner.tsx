import { isSupabaseConfigured } from '@/lib/supabase'

/** Development only: hidden when in-memory demo fallback is active. */
export function SetupBanner() {
  if (isSupabaseConfigured || import.meta.env.PROD) return null
  return null
}
