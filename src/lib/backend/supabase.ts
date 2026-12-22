import { createClient, type AuthError as SupabaseAuthError } from '@supabase/supabase-js'
import type { LabEvent, Profile, Role } from '../../types/labtrack'
import { ALLOWED_EMAIL_DOMAIN, SUPABASE_ANON_KEY, SUPABASE_URL, emailAllowed } from './config'
import { AuthError, type Backend, type GoogleIntent } from './types'
import { APP_BASE } from '../base'

const INTENT_KEY = 'asl-google-intent-v1'
const PAGE = 1000

interface ProfileRow {
  id: string
  email: string
  first_name: string
  last_name: string
  role: Role
}

const toProfile = (r: ProfileRow): Profile => ({
  id: r.id,
  email: r.email,
  firstName: r.first_name,
  lastName: r.last_name,
  role: r.role,
})

function mapAuthError(error: SupabaseAuthError): AuthError {
  const msg = error.message.toLowerCase()
  if (msg.includes('invalid login credentials')) return new AuthError('bad_credentials', error.message)
  if (msg.includes('already registered') || msg.includes('already exists')) {
    return new AuthError('email_taken', error.message)
  }
  if (msg.includes('email not confirmed')) return new AuthError('email_not_confirmed', error.message)
  if (msg.includes('password')) return new AuthError('weak_password', error.message)
  if (msg.includes('email_domain_not_allowed') || msg.includes('database error saving new user')) {
    return new AuthError('domain_not_allowed', error.message)
  }
  return new AuthError('unknown', error.message)
}

export function createSupabaseBackend(): Backend {
  const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

  async function checkProfessorCode(code: string): Promise<boolean> {
    const { data, error } = await client.rpc('check_professor_code', { code })
    return !error && data === true
  }

  /** Google sign-in can't carry the chosen role, so it is applied after the redirect. */
  async function applyGoogleIntent() {
    const raw = localStorage.getItem(INTENT_KEY)
    if (!raw) return
    localStorage.removeItem(INTENT_KEY)
    const intent = JSON.parse(raw) as GoogleIntent
    if (intent.role === 'professor' && intent.professorCode) {
      await client.rpc('claim_professor', { code: intent.professorCode })
    }
  }

  return {
    mode: 'supabase',

    async getCurrentProfile() {
      const { data } = await client.auth.getSession()
      const user = data.session?.user
      if (!user) return null
      if (!emailAllowed(user.email ?? '')) {
        await client.auth.signOut()
        throw new AuthError('domain_not_allowed')
      }
      await applyGoogleIntent()
      const { data: row, error } = await client
        .from('profiles')
        .select('id, email, first_name, last_name, role')
        .eq('id', user.id)
        .single<ProfileRow>()
      if (error || !row) throw new AuthError('unknown', error?.message)
      return toProfile(row)
    },

    onAuthChange(callback) {
      const { data } = client.auth.onAuthStateChange((event) => {
        if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED') {
          // Supabase warns against awaiting its own calls inside this callback.
          setTimeout(callback, 0)
        }
      })
      return () => data.subscription.unsubscribe()
    },

    async signIn(email, password) {
      if (!emailAllowed(email)) throw new AuthError('domain_not_allowed')
      const { error } = await client.auth.signInWithPassword({ email: email.trim(), password })
      if (error) throw mapAuthError(error)
    },

    async signUp(input) {
      if (!input.firstName.trim() || !input.lastName.trim()) throw new AuthError('missing_name')
      if (!emailAllowed(input.email)) throw new AuthError('domain_not_allowed')
      if (input.role === 'professor' && !(await checkProfessorCode(input.professorCode?.trim() ?? ''))) {
        throw new AuthError('bad_professor_code')
      }
      const { data, error } = await client.auth.signUp({
        email: input.email.trim(),
        password: input.password,
        options: {
          emailRedirectTo: window.location.origin + APP_BASE,
          data: {
            first_name: input.firstName.trim(),
            last_name: input.lastName.trim(),
            role: input.role,
            professor_code: input.role === 'professor' ? input.professorCode?.trim() : undefined,
          },
        },
      })
      if (error) throw mapAuthError(error)
      return { needsConfirmation: !data.session }
    },

    async signInWithGoogle(intent) {
      if (intent.role === 'professor' && !(await checkProfessorCode(intent.professorCode?.trim() ?? ''))) {
        throw new AuthError('bad_professor_code')
      }
      localStorage.setItem(INTENT_KEY, JSON.stringify(intent))
      const { error } = await client.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin + APP_BASE,
          queryParams: ALLOWED_EMAIL_DOMAIN ? { hd: ALLOWED_EMAIL_DOMAIN } : undefined,
        },
      })
      if (error) {
        localStorage.removeItem(INTENT_KEY)
        throw new AuthError('google_unavailable', error.message)
      }
    },

    async signOut() {
      await client.auth.signOut()
    },

    async listProfiles() {
      const { data, error } = await client
        .from('profiles')
        .select('id, email, first_name, last_name, role')
        .order('last_name')
      if (error) throw error
      return (data as ProfileRow[]).map(toProfile)
    },

    // Account management needs the service key, so with Supabase it is done in its dashboard.
    admin: {
      async createUser() {
        throw new AuthError('not_supported')
      },
      async updateUser(id, patch) {
        const { data, error } = await client
          .from('profiles')
          .update({
            ...(patch.firstName !== undefined ? { first_name: patch.firstName.trim() } : {}),
            ...(patch.lastName !== undefined ? { last_name: patch.lastName.trim() } : {}),
            ...(patch.role !== undefined ? { role: patch.role } : {}),
          })
          .eq('id', id)
          .select('id, email, first_name, last_name, role')
          .single<ProfileRow>()
        if (error || !data) throw new AuthError('forbidden', error?.message)
        return toProfile(data)
      },
      async setPassword() {
        throw new AuthError('not_supported')
      },
      async deleteUser() {
        throw new AuthError('not_supported')
      },
      async getSettings() {
        throw new AuthError('not_supported')
      },
      async updateSettings() {
        throw new AuthError('not_supported')
      },
    },

    async loadEvents() {
      const all: LabEvent[] = []
      for (let from = 0; ; from += PAGE) {
        const { data, error } = await client
          .from('events')
          .select('data')
          .order('at')
          .range(from, from + PAGE - 1)
        if (error) throw error
        all.push(...(data as { data: LabEvent }[]).map((r) => r.data))
        if (data.length < PAGE) return all
      }
    },

    async appendEvents(events) {
      const rows = events.map((ev) => ({
        id: ev.id,
        type: ev.type,
        at: ev.at,
        student_id: 'studentId' in ev ? ev.studentId : null,
        data: ev,
      }))
      // One at a time, in order: a student's scan is checked against the loan
      // row just before it, which a single multi-row insert cannot see.
      for (const row of rows) {
        const { error } = await client.from('events').insert(row)
        if (error) throw error
      }
    },

    subscribeEvents(onEvent) {
      const channel = client
        .channel('labtrack-events')
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'events' }, (payload) => {
          const row = payload.new as { data?: LabEvent }
          if (row.data) onEvent(row.data)
        })
        .subscribe()
      return () => {
        void client.removeChannel(channel)
      }
    },
  }
}
