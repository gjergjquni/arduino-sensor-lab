import { useState } from 'react'
import { NavLink, Link } from 'react-router-dom'
import { useProgress } from '../../hooks/useProgress'
import { useAuth } from '../../hooks/useAuth'
import { useI18n } from '../../hooks/useI18n'
import type { TKey } from '../../data/labtrack/i18n'
import { isStaff, type Lang, type Role } from '../../types/labtrack'
import { asset } from '../../lib/base'

interface NavItem {
  to: string
  label: TKey
  end?: boolean
}

const studentLinks: NavItem[] = [
  { to: '/', label: 'nav_home', end: true },
  { to: '/labtrack/take', label: 'nav_take' },
  { to: '/labtrack', label: 'nav_map', end: true },
  { to: '/sensors', label: 'nav_sensors' },
  { to: '/learn', label: 'nav_learn', end: true },
  { to: '/projects', label: 'nav_projects' },
  { to: '/simulator', label: 'nav_simulator' },
  { to: '/learn/quiz', label: 'nav_quiz' },
  { to: '/creators', label: 'nav_creators' },
]

const professorLinks: NavItem[] = [
  { to: '/labtrack/admin', label: 'nav_dashboard' },
  { to: '/labtrack/counter', label: 'nav_counter' },
  { to: '/labtrack', label: 'nav_map', end: true },
  { to: '/labtrack/audit', label: 'nav_audit' },
  { to: '/labtrack/reports', label: 'nav_reports' },
  { to: '/labtrack/labels', label: 'nav_labels' },
  { to: '/labtrack/setup', label: 'nav_setup' },
  { to: '/sensors', label: 'nav_sensors' },
  { to: '/learn', label: 'nav_learn', end: true },
  { to: '/simulator', label: 'nav_simulator' },
]

const adminLinks: NavItem[] = [
  { to: '/admin', label: 'nav_system' },
  { to: '/labtrack/admin', label: 'nav_dashboard' },
  { to: '/labtrack/counter', label: 'nav_counter' },
  { to: '/labtrack', label: 'nav_map', end: true },
  { to: '/labtrack/audit', label: 'nav_audit' },
  { to: '/labtrack/reports', label: 'nav_reports' },
  { to: '/labtrack/labels', label: 'nav_labels' },
  { to: '/labtrack/setup', label: 'nav_setup' },
]

const roleLabel: Record<Role, TKey> = {
  student: 'role_student',
  professor: 'role_professor',
  admin: 'role_admin',
}

export function Navbar() {
  const [open, setOpen] = useState(false)
  const { percent } = useProgress()
  const { profile, signOut } = useAuth()
  const { t, lang, setLang } = useI18n()
  const isProfessor = isStaff(profile?.role)
  const links =
    profile?.role === 'admin' ? adminLinks : profile?.role === 'professor' ? professorLinks : studentLinks
  const close = () => setOpen(false)

  return (
    <header className="nav">
      <div className="container nav-inner">
        <Link to="/" className="brand" onClick={close}>
          <span className="brand-mark">
            <img src={asset('/University_of_Prishtina_logo.svg')} alt="Universiteti i Prishtinës" />
          </span>
          <span className="brand-text">
            Arduino Sensor <span style={{ color: 'var(--teal-600)' }}>Lab</span>
          </span>
        </Link>

        {!isProfessor && (
          <span className="progress-chip" title="Progresi i të nxënit">
            {percent}%
          </span>
        )}

        <button
          type="button"
          className="nav-toggle"
          aria-expanded={open}
          aria-label={t('nav_menu')}
          onClick={() => setOpen((v) => !v)}
        >
          {t('nav_menu')}
        </button>

        <nav className={`nav-links ${open ? 'open' : ''}`} aria-label="Navigimi kryesor">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              onClick={close}
              className={({ isActive }) => (isActive ? 'active' : undefined)}
            >
              {t(l.label)}
            </NavLink>
          ))}

          <div className="nav-user">
            <div className="lt-toggle" role="group" aria-label={t('lang_label')}>
              {(['sq', 'en'] as Lang[]).map((l) => (
                <button key={l} type="button" className={lang === l ? 'active' : undefined} onClick={() => setLang(l)}>
                  {l.toUpperCase()}
                </button>
              ))}
            </div>
            {profile && (
              <span className="nav-user-chip" title={profile.email}>
                <span className="nav-avatar" aria-hidden>
                  {profile.firstName.charAt(0)}
                  {profile.lastName.charAt(0)}
                </span>
                <span className="nav-user-text">
                  <strong>{profile.firstName}</strong>
                  <small>{t(roleLabel[profile.role])}</small>
                </span>
              </span>
            )}
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                close()
                void signOut()
              }}
            >
              {t('sign_out')}
            </button>
          </div>
        </nav>
      </div>
    </header>
  )
}
