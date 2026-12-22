import { isStaff, type LabEvent, type Profile } from '../../types/labtrack'
import { demoAccounts, type DemoAccount } from '../../data/labtrack/people'
import { buildSeedEvents } from '../../data/labtrack/seed'
import { ALLOWED_EMAIL_DOMAIN, DEMO_PROFESSOR_CODE } from './config'
import { AuthError, type AppSettings, type Backend, type NewUserInput } from './types'
import { newId, studentMayAppend } from '../labtrack'

const USERS_KEY = 'asl-demo-users-v1'
const SESSION_KEY = 'asl-demo-session-v1'
const EVENTS_KEY = 'asl-labtrack-v3'
const SETTINGS_KEY = 'asl-demo-settings-v1'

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

/** Browsers that saved the user list before admins existed still get the demo admin. */
function users(): DemoAccount[] {
  const list = read<DemoAccount[]>(USERS_KEY, () => demoAccounts)
  if (list.some((u) => u.role === 'admin')) return list
  const admin = demoAccounts.find((u) => u.role === 'admin')
  return admin && !list.some((u) => u.id === admin.id || u.email === admin.email) ? [admin, ...list] : list
}
/**
 * The starting placement always follows the current inventory, so items
 * added to the catalog show up on their shelves in browsers that saved
 * events before. Real scans and loans are kept as they are.
 */
const events = () => {
  const saved = read<LabEvent[]>(EVENTS_KEY, () => buildSeedEvents())
  const oldSeedAt = new Map(saved.filter((e) => e.id.startsWith('seed-scan-')).map((e) => [e.id, e.at]))
  // A saved seed keeps its time, so later real scans still come after it.
  const seed = buildSeedEvents().map((e) => ({ ...e, at: oldSeedAt.get(e.id) ?? e.at }))
  return [...seed, ...saved.filter((e) => !e.id.startsWith('seed-scan-'))]
}
const settings = () =>
  read<AppSettings>(SETTINGS_KEY, () => ({
    professorCode: DEMO_PROFESSOR_CODE,
    allowedEmailDomain: ALLOWED_EMAIL_DOMAIN,
  }))

function emailAllowed(email: string): boolean {
  const domain = settings().allowedEmailDomain.trim().toLowerCase()
  return !domain || email.trim().toLowerCase().endsWith(`@${domain}`)
}

function toProfile(u: DemoAccount): Profile {
  return { id: u.id, email: u.email, firstName: u.firstName, lastName: u.lastName, role: u.role }
}

function currentUser(): DemoAccount | undefined {
  const id = read<string | null>(SESSION_KEY, () => null)
  return id ? users().find((u) => u.id === id) : undefined
}

function requireAdmin(): DemoAccount {
  const me = currentUser()
  if (me?.role !== 'admin') throw new AuthError('forbidden')
  return me
}

function validateNewUser(input: NewUserInput, all: DemoAccount[]): string {
  const email = input.email.trim().toLowerCase()
  if (!input.firstName.trim() || !input.lastName.trim()) throw new AuthError('missing_name')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new AuthError('bad_credentials')
  if (input.password.length < 6) throw new AuthError('weak_password')
  if (all.some((u) => u.email.toLowerCase() === email)) throw new AuthError('email_taken')
  return email
}

/**
 * Accounts and data live in this browser's localStorage. Passwords are stored
 * in plain text, which is acceptable only because this mode is a demo.
 */
export function createDemoBackend(): Backend {
  const authListeners = new Set<() => void>()
  const notifyAuth = () => authListeners.forEach((cb) => cb())

  window.addEventListener('storage', (e) => {
    if (e.key === SESSION_KEY || e.key === USERS_KEY) notifyAuth()
  })

  return {
    mode: 'demo',

    async getCurrentProfile() {
      const u = currentUser()
      if (!u) return null
      if (u.role !== 'admin' && !emailAllowed(u.email)) {
        localStorage.removeItem(SESSION_KEY)
        throw new AuthError('domain_not_allowed')
      }
      return toProfile(u)
    },

    onAuthChange(callback) {
      authListeners.add(callback)
      return () => authListeners.delete(callback)
    },

    async signIn(email, password) {
      const u = users().find((x) => x.email.toLowerCase() === email.trim().toLowerCase())
      if (!u || u.password !== password) throw new AuthError('bad_credentials')
      // Admins are exempt so a domain setting can never lock them out.
      if (u.role !== 'admin' && !emailAllowed(u.email)) throw new AuthError('domain_not_allowed')
      write(SESSION_KEY, u.id)
      notifyAuth()
    },

    async signUp(input) {
      if (!emailAllowed(input.email)) throw new AuthError('domain_not_allowed')
      const role = input.role === 'professor' ? 'professor' : 'student'
      if (role === 'professor' && input.professorCode?.trim() !== settings().professorCode) {
        throw new AuthError('bad_professor_code')
      }
      const all = users()
      const email = validateNewUser({ ...input, role }, all)
      const account: DemoAccount = {
        id: newId('demo-user'),
        email,
        password: input.password,
        firstName: input.firstName.trim(),
        lastName: input.lastName.trim(),
        role,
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
      return isStaff(me.role) ? all : all.filter((p) => isStaff(p.role) || p.id === me.id)
    },

    admin: {
      async createUser(input) {
        requireAdmin()
        const all = users()
        const email = validateNewUser(input, all)
        const account: DemoAccount = {
          id: newId('demo-user'),
          email,
          password: input.password,
          firstName: input.firstName.trim(),
          lastName: input.lastName.trim(),
          role: input.role,
        }
        write(USERS_KEY, [...all, account])
        return toProfile(account)
      },

      async updateUser(id, patch) {
        const me = requireAdmin()
        const all = users()
        const target = all.find((u) => u.id === id)
        if (!target) throw new AuthError('unknown')
        if (patch.role && patch.role !== target.role) {
          if (target.id === me.id) throw new AuthError('last_admin')
          if (target.role === 'admin' && all.filter((u) => u.role === 'admin').length <= 1) {
            throw new AuthError('last_admin')
          }
        }
        const firstName = patch.firstName?.trim() ?? target.firstName
        const lastName = patch.lastName?.trim() ?? target.lastName
        if (!firstName || !lastName) throw new AuthError('missing_name')
        const updated: DemoAccount = { ...target, firstName, lastName, role: patch.role ?? target.role }
        write(
          USERS_KEY,
          all.map((u) => (u.id === id ? updated : u)),
        )
        return toProfile(updated)
      },

      async setPassword(id, password) {
        requireAdmin()
        if (password.length < 6) throw new AuthError('weak_password')
        const all = users()
        if (!all.some((u) => u.id === id)) throw new AuthError('unknown')
        write(
          USERS_KEY,
          all.map((u) => (u.id === id ? { ...u, password } : u)),
        )
      },

      async deleteUser(id) {
        const me = requireAdmin()
        if (id === me.id) throw new AuthError('last_admin')
        const all = users()
        const target = all.find((u) => u.id === id)
        if (!target) return
        if (target.role === 'admin' && all.filter((u) => u.role === 'admin').length <= 1) {
          throw new AuthError('last_admin')
        }
        write(
          USERS_KEY,
          all.filter((u) => u.id !== id),
        )
      },

      async getSettings() {
        requireAdmin()
        return settings()
      },

      async updateSettings(next) {
        requireAdmin()
        const professorCode = next.professorCode.trim()
        const allowedEmailDomain = next.allowedEmailDomain.trim().toLowerCase().replace(/^@/, '')
        if (professorCode.length < 4) throw new AuthError('code_too_short')
        if (allowedEmailDomain && !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(allowedEmailDomain)) {
          throw new AuthError('invalid_domain')
        }
        write(SETTINGS_KEY, { professorCode, allowedEmailDomain })
      },
    },

    async loadEvents() {
      return events()
    },

    async appendEvents(newEvents) {
      const me = currentUser()
      if (!me) throw new Error('Not signed in')
      const history = events()
      const allowed = isStaff(me.role) || studentMayAppend(me.id, newEvents, history)
      if (!allowed) throw new Error('Not allowed')
      write(EVENTS_KEY, [...history, ...newEvents])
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
