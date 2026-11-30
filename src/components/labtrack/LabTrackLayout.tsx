import { NavLink, Outlet } from 'react-router-dom'
import { LabTrackProvider } from './LabTrackProvider'
import { PlaceholderBadge } from './PlaceholderBadge'
import { useLabTrack } from '../../hooks/useLabTrack'
import { students } from '../../data/labtrack/people'
import type { Lang, Role } from '../../types/labtrack'

function LabTrackBar() {
  const { t, lang, setLang, role, setRole, studentId, setStudentId, resetDemo } = useLabTrack()

  return (
    <div className="lt-bar">
      <div className="container lt-bar-inner">
        <div>
          <p className="eyebrow" style={{ marginBottom: 0 }}>
            LabTrack
          </p>
          <p className="muted" style={{ margin: 0 }}>
            {t('lt_subtitle')}
          </p>
        </div>

        <nav className="lt-subnav" aria-label="LabTrack">
          <NavLink to="/labtrack" end>
            {t('nav_map')}
          </NavLink>
          <NavLink to="/labtrack/admin">{t('nav_admin')}</NavLink>
          <NavLink to="/labtrack/audit">{t('nav_audit')}</NavLink>
        </nav>

        <div className="lt-controls">
          <div className="lt-toggle" role="group" aria-label={t('role_label')}>
            {(['professor', 'student'] as Role[]).map((r) => (
              <button
                key={r}
                type="button"
                className={role === r ? 'active' : undefined}
                onClick={() => setRole(r)}
              >
                {r === 'professor' ? t('role_professor') : t('role_student')}
              </button>
            ))}
          </div>

          {role === 'student' && (
            <label className="lt-inline">
              <span>{t('acting_as')}</span>
              <select
                className="select-input lt-select-sm"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
          )}

          <div className="lt-toggle" role="group" aria-label={t('lang_label')}>
            {(['sq', 'en'] as Lang[]).map((l) => (
              <button
                key={l}
                type="button"
                className={lang === l ? 'active' : undefined}
                onClick={() => setLang(l)}
              >
                {l.toUpperCase()}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              if (window.confirm(t('reset_confirm'))) resetDemo()
            }}
          >
            {t('reset_demo')}
          </button>
        </div>
      </div>
      <div className="container">
        <p className="lt-ph-note">
          <PlaceholderBadge /> {t('placeholder_note')}
        </p>
      </div>
    </div>
  )
}

export function LabTrackLayout() {
  return (
    <LabTrackProvider>
      <LabTrackBar />
      <Outlet />
    </LabTrackProvider>
  )
}
