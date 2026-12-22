import type { LabEvent, Profile } from '../../types/labtrack'
import { AuthError, type AppSettings, type Backend, type GoogleIntent, type SignUpInput } from './types'
import { APP_BASE } from '../base'

// The API sits in api/ next to index.html, wherever the site is installed.
const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined)?.replace(/\/$/, '') || `${APP_BASE}api`

type ErrorBody = { error?: string; message?: string }

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers ?? {}),
    },
    ...init,
  })

  let body: unknown = null
  try {
    body = await res.json()
  } catch {
    body = null
  }

  if (!res.ok) {
    const err = (body as ErrorBody | null)?.error ?? 'unknown'
    throw mapError(err, (body as ErrorBody | null)?.message)
  }
  return body as T
}

function mapError(code: string, message?: string): AuthError {
  const known: AuthError['code'][] = [
    'bad_credentials',
    'email_taken',
    'email_not_confirmed',
    'bad_professor_code',
    'domain_not_allowed',
    'weak_password',
    'missing_name',
    'google_unavailable',
    'forbidden',
    'last_admin',
    'not_supported',
    'code_too_short',
    'invalid_domain',
    'unknown',
  ]
  const matched = known.includes(code as AuthError['code']) ? (code as AuthError['code']) : 'unknown'
  return new AuthError(matched, message)
}

/**
 * PHP + MySQL backend. Same origin (or Vite proxy) with cookie sessions.
 * Live updates use short polling because shared hosting has no websockets.
 */
export function createPhpBackend(): Backend {
  const authListeners = new Set<() => void>()
  const notifyAuth = () => authListeners.forEach((cb) => cb())

  return {
    mode: 'php',

    async getCurrentProfile() {
      try {
        const data = await api<{ profile: Profile | null }>('/me')
        return data.profile
      } catch (err) {
        if (err instanceof AuthError && err.code === 'domain_not_allowed') throw err
        return null
      }
    },

    onAuthChange(callback) {
      authListeners.add(callback)
      return () => authListeners.delete(callback)
    },

    async signIn(email, password) {
      await api('/auth/sign-in', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      })
      notifyAuth()
    },

    async signUp(input: SignUpInput) {
      await api('/auth/sign-up', {
        method: 'POST',
        body: JSON.stringify(input),
      })
      notifyAuth()
      return { needsConfirmation: false }
    },

    async signInWithGoogle(intent: GoogleIntent) {
      const params = new URLSearchParams({
        role: intent.role,
        ...(intent.professorCode ? { professorCode: intent.professorCode } : {}),
      })
      // Full navigation so Google can redirect back through the PHP callback.
      window.location.assign(`${API_BASE}/auth/google/start?${params.toString()}`)
    },

    async signOut() {
      await api('/auth/sign-out', { method: 'POST' })
      notifyAuth()
    },

    async listProfiles() {
      const data = await api<{ profiles: Profile[] }>('/profiles')
      return data.profiles
    },

    // POST only: some shared hosts block PUT and DELETE.
    admin: {
      async createUser(input) {
        const data = await api<{ profile: Profile }>('/admin/users/create', {
          method: 'POST',
          body: JSON.stringify(input),
        })
        return data.profile
      },
      async updateUser(id, patch) {
        const data = await api<{ profile: Profile }>('/admin/users/update', {
          method: 'POST',
          body: JSON.stringify({ id, ...patch }),
        })
        return data.profile
      },
      async setPassword(id, password) {
        await api('/admin/users/password', { method: 'POST', body: JSON.stringify({ id, password }) })
      },
      async deleteUser(id) {
        await api('/admin/users/delete', { method: 'POST', body: JSON.stringify({ id }) })
      },
      async getSettings() {
        const data = await api<{ settings: AppSettings }>('/admin/settings')
        return data.settings
      },
      async updateSettings(settings) {
        await api('/admin/settings', { method: 'POST', body: JSON.stringify(settings) })
      },
    },

    async loadEvents() {
      const data = await api<{ events: LabEvent[] }>('/events')
      return data.events
    },

    async appendEvents(events) {
      await api('/events', {
        method: 'POST',
        body: JSON.stringify({ events }),
      })
    },

    subscribeEvents(onEvent, onReload) {
      let stopped = false
      let lastAt = ''

      const tick = async () => {
        if (stopped) return
        try {
          if (!lastAt) {
            onReload()
            const all = await api<{ events: LabEvent[] }>('/events')
            const last = all.events[all.events.length - 1]
            lastAt = last?.at ?? new Date().toISOString()
          } else {
            const data = await api<{ events: LabEvent[] }>(`/events?since=${encodeURIComponent(lastAt)}`)
            for (const ev of data.events) {
              onEvent(ev)
              if (ev.at > lastAt) lastAt = ev.at
            }
          }
        } catch {
          // Stay quiet while offline; next tick retries.
        }
      }

      void tick()
      const id = window.setInterval(() => void tick(), 4000)
      return () => {
        stopped = true
        window.clearInterval(id)
      }
    },
  }
}
