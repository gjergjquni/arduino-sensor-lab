import type { LabEvent, Profile, Role } from '../../types/labtrack'

export type AuthErrorCode =
  | 'bad_credentials'
  | 'email_taken'
  | 'email_not_confirmed'
  | 'bad_professor_code'
  | 'domain_not_allowed'
  | 'weak_password'
  | 'missing_name'
  | 'google_unavailable'
  | 'forbidden'
  | 'last_admin'
  | 'not_supported'
  | 'code_too_short'
  | 'invalid_domain'
  | 'unknown'

export class AuthError extends Error {
  code: AuthErrorCode
  constructor(code: AuthErrorCode, message?: string) {
    super(message ?? code)
    this.code = code
  }
}

export interface SignUpInput {
  email: string
  password: string
  firstName: string
  lastName: string
  role: Role
  professorCode?: string
}

export interface GoogleIntent {
  role: Role
  professorCode?: string
}

export interface SignUpResult {
  /** True when the account exists but the email must be confirmed first. */
  needsConfirmation: boolean
}

export interface AppSettings {
  professorCode: string
  /** e.g. "uni-pr.edu"; empty accepts any email. */
  allowedEmailDomain: string
}

export interface NewUserInput {
  email: string
  password: string
  firstName: string
  lastName: string
  role: Role
}

export interface UserPatch {
  firstName?: string
  lastName?: string
  role?: Role
}

/** Admin-only operations. The server refuses them for anyone else. */
export interface AdminApi {
  createUser(input: NewUserInput): Promise<Profile>
  updateUser(id: string, patch: UserPatch): Promise<Profile>
  setPassword(id: string, password: string): Promise<void>
  /** Removes the account and every event it created. */
  deleteUser(id: string): Promise<void>
  getSettings(): Promise<AppSettings>
  updateSettings(settings: AppSettings): Promise<void>
}

export interface Backend {
  mode: 'demo' | 'supabase' | 'php' | 'live'

  /** Throws AuthError when a session exists but is not allowed (e.g. wrong email domain). */
  getCurrentProfile(): Promise<Profile | null>
  onAuthChange(callback: () => void): () => void
  signIn(email: string, password: string): Promise<void>
  signUp(input: SignUpInput): Promise<SignUpResult>
  signInWithGoogle(intent: GoogleIntent): Promise<void>
  signOut(): Promise<void>

  /** Professors and admins see everyone; students see themselves and the staff. */
  listProfiles(): Promise<Profile[]>

  admin: AdminApi

  loadEvents(): Promise<LabEvent[]>
  appendEvents(events: LabEvent[]): Promise<void>
  /** `onEvent` gets single new events; `onReload` asks for a full reload. */
  subscribeEvents(onEvent: (event: LabEvent) => void, onReload: () => void): () => void

  resetDemo?(): Promise<void>
}
