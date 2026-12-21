import { resolveBackendMode } from './config'
import { createDemoBackend } from './demo'
import { createLiveBackend } from './live'
import { createPhpBackend } from './php'
import { createSupabaseBackend } from './supabase'

const mode = resolveBackendMode()

export const backend =
  mode === 'php'
    ? createPhpBackend()
    : mode === 'supabase'
      ? createSupabaseBackend()
      : mode === 'live'
        ? createLiveBackend()
        : createDemoBackend()

export {
  AuthError,
  type AppSettings,
  type AuthErrorCode,
  type NewUserInput,
  type SignUpInput,
  type UserPatch,
} from './types'
export { resolveBackendMode }
