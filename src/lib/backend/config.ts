const env = import.meta.env

export const SUPABASE_URL: string = env.VITE_SUPABASE_URL ?? ''
export const SUPABASE_ANON_KEY: string = env.VITE_SUPABASE_ANON_KEY ?? ''
export const isSupabaseConfigured = SUPABASE_URL !== '' && SUPABASE_ANON_KEY !== ''

/** Explicit override: php | supabase | demo */
export const BACKEND_OVERRIDE = (env.VITE_BACKEND ?? '').trim().toLowerCase()

/**
 * Production ZIP for the professor uses PHP+MySQL.
 * Local `npm run dev` stays on demo unless VITE_BACKEND=php (and MySQL is running).
 */
export type BackendMode = 'php' | 'supabase' | 'demo'

export function resolveBackendMode(): BackendMode {
  if (BACKEND_OVERRIDE === 'php' || BACKEND_OVERRIDE === 'supabase' || BACKEND_OVERRIDE === 'demo') {
    return BACKEND_OVERRIDE
  }
  if (isSupabaseConfigured) return 'supabase'
  if (env.PROD) return 'php'
  return 'demo'
}

/** e.g. "uni-pr.edu". Empty means any email is accepted (demo / client-side hint only). */
export const ALLOWED_EMAIL_DOMAIN: string = (env.VITE_ALLOWED_EMAIL_DOMAIN ?? '').trim().toLowerCase()

/** Demo mode only. With PHP/MySQL the code lives in app_settings. */
export const DEMO_PROFESSOR_CODE: string = env.VITE_DEMO_PROFESSOR_CODE || 'PROF-2026'

export function emailAllowed(email: string): boolean {
  if (!ALLOWED_EMAIL_DOMAIN) return true
  return email.trim().toLowerCase().endsWith(`@${ALLOWED_EMAIL_DOMAIN}`)
}
