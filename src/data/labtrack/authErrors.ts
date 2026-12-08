import { AuthError, type AuthErrorCode } from '../../lib/backend'
import type { TKey } from './i18n'

export const errorKey: Record<AuthErrorCode, TKey> = {
  bad_credentials: 'err_bad_credentials',
  email_taken: 'err_email_taken',
  email_not_confirmed: 'err_email_not_confirmed',
  bad_professor_code: 'err_bad_professor_code',
  domain_not_allowed: 'err_domain_not_allowed',
  weak_password: 'err_weak_password',
  missing_name: 'err_missing_name',
  google_unavailable: 'err_google_unavailable',
  forbidden: 'err_forbidden',
  last_admin: 'err_last_admin',
  not_supported: 'err_not_supported',
  code_too_short: 'err_code_too_short',
  invalid_domain: 'err_invalid_domain',
  unknown: 'err_unknown',
}

export function errorKeyOf(err: unknown): TKey {
  return errorKey[err instanceof AuthError ? err.code : 'unknown']
}
