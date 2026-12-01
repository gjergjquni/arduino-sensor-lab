import { isSupabaseConfigured } from './config'
import { createDemoBackend } from './demo'
import { createSupabaseBackend } from './supabase'

export const backend = isSupabaseConfigured ? createSupabaseBackend() : createDemoBackend()

export { AuthError, type AuthErrorCode, type SignUpInput } from './types'
