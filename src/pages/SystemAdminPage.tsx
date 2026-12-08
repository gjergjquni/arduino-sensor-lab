import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useAuth } from '../hooks/useAuth'
import { useLabTrack } from '../hooks/useLabTrack'
import { fullName } from '../components/auth/AuthProvider'
import { backend, type AppSettings, type NewUserInput } from '../lib/backend'
import { errorKeyOf } from '../data/labtrack/authErrors'
import type { TKey } from '../data/labtrack/i18n'
import { ROLES, type Profile, type Role } from '../types/labtrack'

const roleKey: Record<Role, TKey> = {
  student: 'role_student',
  professor: 'role_professor',
  admin: 'role_admin',
}

type Notice = { ok: boolean; text: string } | null

const emptyNewUser: NewUserInput = { firstName: '', lastName: '', email: '', password: '', role: 'student' }

export function SystemAdminPage() {
  const { t, events, canResetDemo, resetDemo } = useLabTrack()
  const { profile, profiles, refreshProfiles } = useAuth()

  const [notice, setNotice] = useState<Notice>(null)
  const [busy, setBusy] = useState(false)
  const [query, setQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState<Role | 'all'>('all')
  const [editing, setEditing] = useState<{ id: string; firstName: string; lastName: string } | null>(null)
  const [newUser, setNewUser] = useState<NewUserInput>(emptyNewUser)
  const [settings, setSettings] = useState<AppSettings | null>(null)
  const [settingsError, setSettingsError] = useState<string | null>(null)

  useEffect(() => {
    backend.admin
      .getSettings()
      .then(setSettings)
      .catch((err: unknown) => setSettingsError(t(errorKeyOf(err))))
  }, [t])

  async function run(action: () => Promise<string | void>) {
    setBusy(true)
    setNotice(null)
    try {
      const text = await action()
      await refreshProfiles()
      setNotice({ ok: true, text: text || t('sys_saved') })
    } catch (err) {
      setNotice({ ok: false, text: t(errorKeyOf(err)) })
    } finally {
      setBusy(false)
    }
  }

  const counts = useMemo(() => {
    const by = (r: Role) => profiles.filter((p) => p.role === r).length
    return { student: by('student'), professor: by('professor'), admin: by('admin') }
  }, [profiles])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return profiles
      .filter((p) => roleFilter === 'all' || p.role === roleFilter)
      .filter((p) => !q || fullName(p).toLowerCase().includes(q) || p.email.toLowerCase().includes(q))
      .sort((a, b) => ROLES.indexOf(b.role) - ROLES.indexOf(a.role) || fullName(a).localeCompare(fullName(b)))
  }, [profiles, query, roleFilter])

  const stats = [
    { label: t('sys_stat_users'), value: profiles.length },
    { label: t('sys_stat_students'), value: counts.student },
    { label: t('sys_stat_professors'), value: counts.professor },
    { label: t('sys_stat_admins'), value: counts.admin },
    { label: t('sys_stat_events'), value: events.length },
  ]

  const changeRole = (p: Profile, role: Role) => void run(() => backend.admin.updateUser(p.id, { role }).then(() => {}))

  const resetPassword = (p: Profile) => {
    const password = window.prompt(t('sys_password_prompt', { name: fullName(p) }))
    if (password === null) return
    void run(async () => {
      await backend.admin.setPassword(p.id, password)
      return t('sys_password_set', { name: fullName(p) })
    })
  }

  const remove = (p: Profile) => {
    if (!window.confirm(t('sys_delete_confirm', { name: fullName(p) }))) return
    void run(async () => {
      await backend.admin.deleteUser(p.id)
      return t('sys_user_deleted')
    })
  }

  const saveEdit = (e: FormEvent) => {
    e.preventDefault()
    if (!editing) return
    const { id, firstName, lastName } = editing
    void run(async () => {
      await backend.admin.updateUser(id, { firstName, lastName })
      setEditing(null)
    })
  }

  const createUser = (e: FormEvent) => {
    e.preventDefault()
    void run(async () => {
      const created = await backend.admin.createUser(newUser)
      setNewUser(emptyNewUser)
      return t('sys_user_created', { name: fullName(created) })
    })
  }

  const saveSettings = (e: FormEvent) => {
    e.preventDefault()
    if (!settings) return
    void run(async () => {
      await backend.admin.updateSettings(settings)
      setSettings(await backend.admin.getSettings())
    })
  }

  const exportBackup = () => {
    const data = {
      exportedAt: new Date().toISOString(),
      backend: backend.mode,
      users: profiles,
      events,
    }
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `labtrack-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="container lt-page sys-page">
      <header className="sys-head">
        <p className="eyebrow">{t('role_admin')}</p>
        <h1>{t('sys_title')}</h1>
        <p className="muted">{t('sys_lead')}</p>
      </header>

      <div className="lt-stats">
        {stats.map((s) => (
          <div key={s.label} className="lt-stat">
            <strong>{s.value}</strong>
            <span>{s.label}</span>
          </div>
        ))}
      </div>

      {notice && (
        <p className={notice.ok ? 'auth-info' : 'auth-error'} role="status" style={{ marginBottom: '1rem' }}>
          {notice.text}
        </p>
      )}

      <section className="panel">
        <div className="sys-users-head">
          <h2>{t('sys_users_title')}</h2>
          <input
            className="search-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('sys_users_search')}
            aria-label={t('sys_users_search')}
          />
        </div>
        <div className="chip-filters" role="group" aria-label={t('sys_col_role')} style={{ marginBottom: '0.75rem' }}>
          {(['all', ...ROLES] as const).map((r) => (
            <button
              key={r}
              type="button"
              className={roleFilter === r ? 'active' : undefined}
              aria-pressed={roleFilter === r}
              onClick={() => setRoleFilter(r)}
            >
              {r === 'all' ? t('sys_filter_all') : t(roleKey[r])}
            </button>
          ))}
        </div>

        {visible.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>
            {t('sys_users_empty')}
          </p>
        ) : (
          <div className="lt-table-wrap">
            <table className="pin-table sys-table">
              <thead>
                <tr>
                  <th>{t('sys_col_name')}</th>
                  <th>{t('sys_col_email')}</th>
                  <th>{t('sys_col_role')}</th>
                  <th>{t('sys_col_actions')}</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((p) => {
                  const isMe = p.id === profile?.id
                  const isEditing = editing?.id === p.id
                  return (
                    <tr key={p.id}>
                      <td>
                        {isEditing ? (
                          <form className="sys-edit" onSubmit={saveEdit}>
                            <input
                              className="search-input"
                              value={editing.firstName}
                              onChange={(e) => setEditing({ ...editing, firstName: e.target.value })}
                              aria-label={t('auth_first_name')}
                              required
                            />
                            <input
                              className="search-input"
                              value={editing.lastName}
                              onChange={(e) => setEditing({ ...editing, lastName: e.target.value })}
                              aria-label={t('auth_last_name')}
                              required
                            />
                            <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                              {t('sys_save')}
                            </button>
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditing(null)}>
                              {t('sys_cancel')}
                            </button>
                          </form>
                        ) : (
                          <>
                            <strong>{fullName(p)}</strong>
                            {isMe && <span className="sys-you">{t('sys_you')}</span>}
                          </>
                        )}
                      </td>
                      <td>{p.email}</td>
                      <td>
                        <select
                          className={`select-input sys-role sys-role-${p.role}`}
                          value={p.role}
                          disabled={busy || isMe}
                          onChange={(e) => changeRole(p, e.target.value as Role)}
                          aria-label={t('sys_col_role')}
                        >
                          {ROLES.map((r) => (
                            <option key={r} value={r}>
                              {t(roleKey[r])}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <div className="lt-actions">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={busy || isEditing}
                            onClick={() => setEditing({ id: p.id, firstName: p.firstName, lastName: p.lastName })}
                          >
                            {t('sys_edit')}
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={busy}
                            onClick={() => resetPassword(p)}
                          >
                            {t('sys_new_password')}
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm sys-danger"
                            disabled={busy || isMe}
                            onClick={() => remove(p)}
                          >
                            {t('sys_delete')}
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="sys-grid">
        <section className="panel">
          <h2>{t('sys_create_title')}</h2>
          <p className="muted">{t('sys_create_hint')}</p>
          <form className="lt-form" onSubmit={createUser}>
            <div className="auth-row">
              <label>
                <span>{t('auth_first_name')}</span>
                <input
                  className="search-input"
                  value={newUser.firstName}
                  onChange={(e) => setNewUser({ ...newUser, firstName: e.target.value })}
                  required
                />
              </label>
              <label>
                <span>{t('auth_last_name')}</span>
                <input
                  className="search-input"
                  value={newUser.lastName}
                  onChange={(e) => setNewUser({ ...newUser, lastName: e.target.value })}
                  required
                />
              </label>
            </div>
            <label>
              <span>{t('auth_email')}</span>
              <input
                className="search-input"
                type="email"
                value={newUser.email}
                onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                autoComplete="off"
                required
              />
            </label>
            <label>
              <span>{t('auth_password')}</span>
              <input
                className="search-input"
                type="text"
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                minLength={6}
                autoComplete="new-password"
                required
              />
              <small className="muted">{t('auth_password_hint')}</small>
            </label>
            <label>
              <span>{t('sys_col_role')}</span>
              <select
                className="select-input"
                value={newUser.role}
                onChange={(e) => setNewUser({ ...newUser, role: e.target.value as Role })}
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {t(roleKey[r])}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {t('sys_create_btn')}
            </button>
          </form>
        </section>

        <div>
          <section className="panel">
            <h2>{t('sys_settings_title')}</h2>
            {settingsError ? (
              <p className="muted" style={{ margin: 0 }}>
                {settingsError}
              </p>
            ) : !settings ? (
              <p className="muted" style={{ margin: 0 }}>
                {t('loading')}
              </p>
            ) : (
              <form className="lt-form" onSubmit={saveSettings}>
                <label>
                  <span>{t('sys_prof_code')}</span>
                  <input
                    className="search-input"
                    value={settings.professorCode}
                    onChange={(e) => setSettings({ ...settings, professorCode: e.target.value })}
                    minLength={4}
                    required
                  />
                  <small className="muted">{t('sys_prof_code_hint')}</small>
                </label>
                <label>
                  <span>{t('sys_domain')}</span>
                  <input
                    className="search-input"
                    value={settings.allowedEmailDomain}
                    onChange={(e) => setSettings({ ...settings, allowedEmailDomain: e.target.value })}
                    placeholder="uni-pr.edu"
                  />
                  <small className="muted">{t('sys_domain_hint')}</small>
                </label>
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  {t('sys_settings_save')}
                </button>
              </form>
            )}
          </section>

          <section className="panel">
            <h2>{t('sys_data_title')}</h2>
            <p className="muted">{t('sys_export_hint')}</p>
            <div className="lt-actions">
              <button type="button" className="btn btn-secondary" onClick={exportBackup}>
                {t('sys_export')}
              </button>
              {canResetDemo && (
                <button
                  type="button"
                  className="btn btn-sm sys-danger"
                  onClick={() => {
                    if (window.confirm(t('reset_confirm'))) resetDemo()
                  }}
                >
                  {t('reset_demo')}
                </button>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
