import type { LabEvent, Profile } from '../../types/labtrack'
import { demoAccounts, type DemoAccount } from '../../data/labtrack/people'
import { buildSeedEvents } from '../../data/labtrack/seed'
import { DEMO_PROFESSOR_CODE, emailAllowed } from './config'
import { AuthError, type Backend } from './types'
import { newId } from '../labtrack'

const USERS_KEY = 'asl-demo-users-v1'
const SESSION_KEY = 'asl-demo-session-v1'
const EVENTS_KEY = 'asl-labtrack-v2'

function read<T>(key: string, fallback: () => T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback()
  } catch {
    return fallback()
  }
}

function write(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value))
}

const users = () => read<DemoAccount[]>(USERS_KEY, () => demoAccounts)
const events = () => read<LabEvent[]>(EVENTS_KEY, () => buildSeedEvents())

function toProfile(u: DemoAccount): Profile {
  return { id: u.id, email: u.email, firstName: u.firstName, lastName: u.lastName, role: u.role }
}

function currentUser(): DemoAccount | undefined {
  const id = read<string | null>(SESSION_KEY, () => null)
  return id ? users().find((u) => u.id === id) : undefined
}

/**
 * Accounts and data live in this browser's localStorage. Passwords are stored
 * in plain text, which is acceptable only because this mode is a demo.
 */
export function createDemoBackend(): Backend {
  const authListeners = new Set<() => void>()
  const notifyAuth = () => authListeners.forEach((cb) => cb())

  window.addEventListener('storage', (e) => {
    if (e.key === SESSION_KEY) notifyAuth()
  })

  return {
    mode: 'demo',

    async getCurrentProfile() {
      const u = currentUser()
      return u ? toProfile(u) : null
    },

    onAuthChange(callback) {
      authListeners.add(callback)
      return () => authListeners.delete(callback)
    },

    async signIn(email, password) {
      const u = users().find((x) => x.email.toLowerCase() === email.trim().toLowerCase())
      if (!u || u.password !== password) throw new AuthError('bad_credentials')
      write(SESSION_KEY, u.id)
      notifyAuth()
    },

    async signUp(input) {
      const email = input.email.trim().toLowerCase()
      if (!input.firstName.trim() || !input.lastName.trim()) throw new AuthError('missing_name')
      if (!emailAllowed(email)) throw new AuthError('domain_not_allowed')
      if (input.password.length < 6) throw new AuthError('weak_password')
      if (input.role === 'professor' && input.professorCode?.trim() !== DEMO_PROFESSOR_CODE) {
        throw new AuthError('bad_professor_code')
      }
      const all = users()
      if (all.some((u) => u.email.toLowerCase() === email)) throw new AuthError('email_taken')
      const account: DemoAccount = {
        id: newId('demo-user'),
        email,
        password: input.password,
        firstName: input.firstName.trim(),
        lastName: input.lastName.trim(),
        role: input.role,
      }
      write(USERS_KEY, [...all, account])
      write(SESSION_KEY, account.id)
      notifyAuth()
      return { needsConfirmation: false }
    },

    async signInWithGoogle() {
      throw new AuthError('google_unavailable')
    },

    async signOut() {
      localStorage.removeItem(SESSION_KEY)
      notifyAuth()
    },

    async listProfiles() {
      const me = currentUser()
      if (!me) return []
      const all = users().map(toProfile)
      return me.role === 'professor' ? all : all.filter((p) => p.role === 'professor' || p.id === me.id)
    },

    async loadEvents() {
      return events()
    },

    async appendEvents(newEvents) {
      const me = currentUser()
      if (!me) throw new Error('Not signed in')
      const allowed =
        me.role === 'professor' ||
        newEvents.every((ev) => ev.type === 'loan_requested' && ev.studentId === me.id)
      if (!allowed) throw new Error('Not allowed')
      write(EVENTS_KEY, [...events(), ...newEvents])
    },

    subscribeEvents(_onEvent, onReload) {
      const handler = (e: StorageEvent) => {
        if (e.key === EVENTS_KEY) onReload()
      }
      window.addEventListener('storage', handler)
      return () => window.removeEventListener('storage', handler)
    },

    async resetDemo() {
      write(EVENTS_KEY, buildSeedEvents())
    },
  }
}
