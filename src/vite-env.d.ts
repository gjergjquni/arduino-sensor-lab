/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string
  readonly VITE_SUPABASE_ANON_KEY?: string
  readonly VITE_ALLOWED_EMAIL_DOMAIN?: string
  readonly VITE_DEMO_PROFESSOR_CODE?: string
  readonly VITE_BACKEND?: 'php' | 'supabase' | 'demo'
  readonly VITE_API_BASE?: string
}
