import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Profile, Role } from '../../types/labtrack'
import { backend, AuthError, type AuthErrorCode, type SignUpInput } from '../../lib/backend'

export type AuthStatus = 'loading' | 'signed_out' | 'signed_in'

export interface AuthContextValue {
  status: AuthStatus
  profile: Profile | null
  profiles: Profile[]
  students: Profile[]
  /** Error from restoring a session, e.g. an email domain that is not allowed. */
  sessionError: AuthErrorCode | null
  backendMode: 'demo' | 'supabase' | 'php' | 'live'
  nameOf: (id: string) => string | undefined
  /** Reloads the people list, e.g. after a new student registered. */
  refreshProfiles: () => Promise<void>
  signIn: (email: string, password: string) => Promise<void>
  signUp: (input: SignUpInput) => Promise<{ needsConfirmation: boolean }>
  signInWithGoogle: (role: Role, professorCode?: string) => Promise<void>
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function fullName(p: Pick<Profile, 'firstName' | 'lastName'>): string {
  return `${p.firstName} ${p.lastName}`.trim()
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading')
  const [profile, setProfile] = useState<Profile | null>(null)
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [sessionError, setSessionError] = useState<AuthErrorCode | null>(null)

  const refresh = useCallback(async () => {
    try {
      const me = await backend.getCurrentProfile()
      if (!me) {
        setProfile(null)
        setProfiles([])
        setStatus('signed_out')
        return
      }
      const all = await backend.listProfiles()
      setProfile(me)
      setProfiles(all.some((p) => p.id === me.id) ? all : [me, ...all])
      setSessionError(null)
      setStatus('signed_in')
    } catch (err) {
      setSessionError(err instanceof AuthError ? err.code : 'unknown')
      setProfile(null)
      setProfiles([])
      setStatus('signed_out')
    }
  }, [])

  useEffect(() => {
    void refresh()
    return backend.onAuthChange(() => void refresh())
  }, [refresh])

  const refreshProfiles = useCallback(async () => {
    try {
      const all = await backend.listProfiles()
      setProfiles((prev) => {
        const me = prev.find((p) => p.id === profile?.id)
        return me && !all.some((p) => p.id === me.id) ? [me, ...all] : all
      })
      // An admin may have just renamed themselves.
      setProfile((prev) => all.find((p) => p.id === prev?.id) ?? prev)
    } catch {
      // Keep the current list; names fall back to a generic label.
    }
  }, [profile?.id])

  const value = useMemo<AuthContextValue>(() => {
    const byId = new Map(profiles.map((p) => [p.id, p]))
    return {
      status,
      profile,
      profiles,
      students: profiles
        .filter((p) => p.role === 'student')
        .sort((a, b) => fullName(a).localeCompare(fullName(b))),
      sessionError,
      backendMode: backend.mode,
      nameOf: (id) => {
        const p = byId.get(id)
        return p ? fullName(p) : undefined
      },
      refreshProfiles,
      signIn: async (email, password) => {
        await backend.signIn(email, password)
        await refresh()
      },
      signUp: async (input) => {
        const result = await backend.signUp(input)
        if (!result.needsConfirmation) await refresh()
        return result
      },
      signInWithGoogle: (role, professorCode) => backend.signInWithGoogle({ role, professorCode }),
      signOut: async () => {
        await backend.signOut()
        await refresh()
      },
    }
  }, [status, profile, profiles, sessionError, refresh, refreshProfiles])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
