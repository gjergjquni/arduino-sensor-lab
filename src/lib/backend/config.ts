const env = import.meta.env

export const SUPABASE_URL: string = env.VITE_SUPABASE_URL ?? ''
export const SUPABASE_ANON_KEY: string = env.VITE_SUPABASE_ANON_KEY ?? ''
export const isSupabaseConfigured = SUPABASE_URL !== '' && SUPABASE_ANON_KEY !== ''

/** e.g. "uni-pr.edu". Empty means any email is accepted. */
export const ALLOWED_EMAIL_DOMAIN: string = (env.VITE_ALLOWED_EMAIL_DOMAIN ?? '').trim().toLowerCase()

/** Demo mode only. With Supabase the code lives in the database (`app_settings`). */
export const DEMO_PROFESSOR_CODE: string = env.VITE_DEMO_PROFESSOR_CODE || 'PROF-2026'

export function emailAllowed(email: string): boolean {
  if (!ALLOWED_EMAIL_DOMAIN) return true
  return email.trim().toLowerCase().endsWith(`@${ALLOWED_EMAIL_DOMAIN}`)
}
