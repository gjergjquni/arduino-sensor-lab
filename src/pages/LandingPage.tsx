import { useEffect, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useI18n } from '../hooks/useI18n'
import { AuthError, type AuthErrorCode } from '../lib/backend'
import { ALLOWED_EMAIL_DOMAIN, DEMO_PROFESSOR_CODE } from '../lib/backend/config'
import { DEMO_PASSWORD, demoAccounts } from '../data/labtrack/people'
import type { TKey } from '../data/labtrack/i18n'
import type { Lang, Role } from '../types/labtrack'

type Tab = 'sign_in' | 'sign_up'

const errorKey: Record<AuthErrorCode, TKey> = {
  bad_credentials: 'err_bad_credentials',
  email_taken: 'err_email_taken',
  email_not_confirmed: 'err_email_not_confirmed',
  bad_professor_code: 'err_bad_professor_code',
  domain_not_allowed: 'err_domain_not_allowed',
  weak_password: 'err_weak_password',
  missing_name: 'err_missing_name',
  google_unavailable: 'err_google_unavailable',
  unknown: 'err_unknown',
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  )
}

export function LandingPage() {
  const { t, lang, setLang } = useI18n()
  const { signIn, signUp, signInWithGoogle, backendMode, sessionError } = useAuth()
  const [params, setParams] = useSearchParams()

  const [tab, setTab] = useState<Tab>('sign_in')
  const [role, setRole] = useState<Role>('student')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [professorCode, setProfessorCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(sessionError ? t(errorKey[sessionError]) : null)
  const [info, setInfo] = useState<string | null>(null)

  useEffect(() => {
    const code = params.get('auth_error')
    if (!code) return
    setError(t(errorKey[(code as AuthErrorCode) in errorKey ? (code as AuthErrorCode) : 'unknown']))
    params.delete('auth_error')
    setParams(params, { replace: true })
  }, [params, setParams, t])

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError(null)
    setInfo(null)
    try {
      await action()
    } catch (err) {
      setError(t(errorKey[err instanceof AuthError ? err.code : 'unknown']))
    } finally {
      setBusy(false)
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    void run(async () => {
      if (tab === 'sign_in') {
        await signIn(email, password)
        return
      }
      const { needsConfirmation } = await signUp({
        email,
        password,
        firstName,
        lastName,
        role,
        professorCode: role === 'professor' ? professorCode : undefined,
      })
      if (needsConfirmation) {
        setInfo(t('auth_confirm_sent'))
        setTab('sign_in')
      }
    })
  }

  const emailPlaceholder = ALLOWED_EMAIL_DOMAIN ? `emri.mbiemri@${ALLOWED_EMAIL_DOMAIN}` : 'emri@uni-pr.edu'

  return (
    <div className="landing">
      <section className="landing-brand">
        <img className="landing-logo" src="/University_of_Prishtina_logo.svg" alt="Universiteti i Prishtinës" />
        <p className="hero-kicker">{t('landing_kicker')}</p>
        <h1 className="hero-brand">
          Arduino
          <br />
          Sensor <span>Lab</span>
        </h1>
        <p className="landing-lead">{t('landing_lead')}</p>
        <ul className="landing-points">
          <li>{t('landing_point_1')}</li>
          <li>{t('landing_point_2')}</li>
          <li>{t('landing_point_3')}</li>
        </ul>
      </section>

      <section className="landing-auth">
        <div className="auth-card">
          <div className="auth-top">
            <div className="auth-tabs" role="tablist">
              {(['sign_in', 'sign_up'] as Tab[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  role="tab"
                  aria-selected={tab === k}
                  className={tab === k ? 'active' : undefined}
                  onClick={() => {
                    setTab(k)
                    setError(null)
                  }}
                >
                  {k === 'sign_in' ? t('auth_sign_in') : t('auth_sign_up')}
                </button>
              ))}
            </div>
            <div className="lt-toggle" role="group" aria-label={t('lang_label')}>
              {(['sq', 'en'] as Lang[]).map((l) => (
                <button key={l} type="button" className={lang === l ? 'active' : undefined} onClick={() => setLang(l)}>
                  {l.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <h2 className="auth-title">{tab === 'sign_in' ? t('auth_welcome_back') : t('auth_create_account')}</h2>

          <form className="lt-form" onSubmit={onSubmit}>
            <div className="auth-field">
              <span>{t('auth_role')}</span>
              <div className="auth-roles" role="radiogroup">
                {(['student', 'professor'] as Role[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    role="radio"
                    aria-checked={role === r}
                    className={role === r ? 'active' : undefined}
                    onClick={() => setRole(r)}
                  >
                    {r === 'student' ? t('role_student') : t('role_professor')}
                  </button>
                ))}
              </div>
            </div>

            {tab === 'sign_up' && (
              <div className="auth-row">
                <label>
                  <span>{t('auth_first_name')}</span>
                  <input
                    className="search-input"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    autoComplete="given-name"
                    required
                  />
                </label>
                <label>
                  <span>{t('auth_last_name')}</span>
                  <input
                    className="search-input"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    autoComplete="family-name"
                    required
                  />
                </label>
              </div>
            )}

            <label>
              <span>{t('auth_email')}</span>
              <input
                className="search-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={emailPlaceholder}
                autoComplete="email"
                required
              />
              {ALLOWED_EMAIL_DOMAIN && (
                <small className="muted">{t('auth_email_domain', { domain: ALLOWED_EMAIL_DOMAIN })}</small>
              )}
            </label>
            <label>
              <span>{t('auth_password')}</span>
              <input
                className="search-input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={tab === 'sign_in' ? 'current-password' : 'new-password'}
                minLength={6}
                required
              />
              {tab === 'sign_up' && <small className="muted">{t('auth_password_hint')}</small>}
            </label>

            {role === 'professor' && (
              <label>
                <span>{t('auth_prof_code')}</span>
                <input
                  className="search-input"
                  type="password"
                  value={professorCode}
                  onChange={(e) => setProfessorCode(e.target.value)}
                  autoComplete="off"
                  required={tab === 'sign_up'}
                />
                <small className="muted">{t('auth_prof_code_hint')}</small>
              </label>
            )}

            {error && <p className="auth-error">{error}</p>}
            {info && <p className="auth-info">{info}</p>}

            <button type="submit" className="btn btn-primary auth-submit" disabled={busy}>
              {busy ? t('auth_working') : tab === 'sign_in' ? t('auth_sign_in') : t('auth_submit_up')}
            </button>
          </form>

          <div className="auth-divider">
            <span>{t('auth_or')}</span>
          </div>

          <button
            type="button"
            className="btn auth-google"
            disabled={busy}
            onClick={() =>
              void run(() => signInWithGoogle(role, role === 'professor' ? professorCode : undefined))
            }
          >
            <GoogleIcon /> {t('auth_google')}
          </button>
          <p className="muted auth-small">{t('auth_google_role_note')}</p>

          {backendMode === 'demo' && (
            <div className="auth-demo">
              <p className="lt-sim-title">{t('auth_demo_title')}</p>
              <p className="muted auth-small">{t('auth_demo_note', { code: DEMO_PROFESSOR_CODE })}</p>
              <div className="auth-demo-list">
                <span className="muted auth-small">{t('auth_demo_as')}:</span>
                {demoAccounts.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={busy}
                    onClick={() => void run(() => signIn(a.email, DEMO_PASSWORD))}
                  >
                    {a.role === 'professor' ? a.firstName : `${a.firstName} ${a.lastName}`}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
