import type { ReactNode } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useI18n } from '../../hooks/useI18n'
import { LabTrackProvider } from '../labtrack/LabTrackProvider'
import { LandingPage } from '../../pages/LandingPage'
import { StudentHomePage } from '../../pages/StudentHomePage'

/** Signed out: landing page at "/", everything else redirects there. */
export function AuthGate() {
  const { status, profile } = useAuth()
  const { t } = useI18n()
  const location = useLocation()

  if (status === 'loading') {
    return (
      <div className="auth-loading">
        <img src="/University_of_Prishtina_logo.svg" alt="" />
        <p className="muted">{t('loading')}</p>
      </div>
    )
  }
  if (status === 'signed_out' || !profile) {
    return location.pathname === '/' ? <LandingPage /> : <Navigate to="/" replace />
  }
  return (
    <LabTrackProvider key={profile.id} me={profile}>
      <Outlet />
    </LabTrackProvider>
  )
}

export function RequireProfessor({ children }: { children: ReactNode }) {
  const { profile } = useAuth()
  if (profile?.role !== 'professor') return <Navigate to="/" replace />
  return <>{children}</>
}

export function RoleHome() {
  const { profile } = useAuth()
  if (profile?.role === 'professor') return <Navigate to="/labtrack/admin" replace />
  return <StudentHomePage />
}
