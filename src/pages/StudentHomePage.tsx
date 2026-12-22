import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { useLabTrack } from '../hooks/useLabTrack'
import { ItemStatusBadge } from '../components/labtrack/ItemStatusBadge'
import { ShowInCabinet } from '../components/labtrack/ShowInCabinet'
import { getEquipment } from '../data/labtrack/equipment'
import { formatDate, formatDateTime, pick } from '../data/labtrack/i18n'
import { dueDateIn, openLoanFor } from '../lib/labtrack'
import type { RequestStatus } from '../types/labtrack'
import { HomePage } from './HomePage'

const requestClass: Record<RequestStatus, string> = {
  pending: 'lt-status-wait',
  approved: 'lt-status-lab',
  declined: 'lt-status-late',
}

export function StudentHomePage() {
  const { t, lang, me, loans, requests, tags, requestLoan } = useLabTrack()
  const [params] = useSearchParams()
  const location = useLocation()

  const myLoans = loans.filter((l) => l.studentId === me.id && l.status !== 'returned')
  const myOverdue = myLoans.filter((l) => l.overdue)
  const myRequests = requests.filter((r) => r.studentId === me.id).slice(0, 8)

  const requestable = useMemo(
    () =>
      [...tags.values()].filter(
        (e) =>
          !openLoanFor(loans, e.id) &&
          !requests.some((r) => r.equipmentId === e.id && r.studentId === me.id && r.status === 'pending'),
      ),
    [tags, loans, requests, me.id],
  )

  const [itemId, setItemId] = useState(params.get('item') ?? '')
  const [days, setDays] = useState(3)
  const [note, setNote] = useState('')
  const [sent, setSent] = useState(false)
  const selectedItemId = requestable.some((e) => e.id === itemId) ? itemId : (requestable[0]?.id ?? '')

  useEffect(() => {
    if (location.hash === '#request') {
      document.getElementById('request')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [location.hash])

  return (
    <>
      <section className="section student-home">
        <div className="container">
          <div className="section-head">
            <div>
              <p className="eyebrow">LabTrack</p>
              <h1 style={{ fontSize: 'clamp(1.8rem, 3vw, 2.4rem)' }}>{t('greeting', { name: me.firstName })}</h1>
              <p className="muted" style={{ margin: 0 }}>
                {t('student_home_lead')}
              </p>
            </div>
            <div className="lt-head-actions">
              <Link className="btn btn-primary btn-sm" to="/labtrack/take">
                📲 {t('nav_take')}
              </Link>
              <Link className="btn btn-secondary btn-sm" to="/labtrack">
                {t('open_map')}
              </Link>
            </div>
          </div>

          {myOverdue.length > 0 && (
            <p className="warning" style={{ marginBottom: '1rem' }}>
              {t('overdue_alert', { n: myOverdue.length })}
            </p>
          )}

          <div className="lt-grid">
            <div>
              <section className="panel">
                <h2>{t('my_loans')}</h2>
                {myLoans.length === 0 ? (
                  <p className="muted" style={{ margin: 0 }}>
                    {t('my_loans_empty')}
                  </p>
                ) : (
                  <ul className="lt-items">
                    {myLoans.map((loan) => {
                      const item = getEquipment(loan.equipmentId)
                      return (
                        <li key={loan.id} className={loan.overdue ? 'is-late' : undefined}>
                          <div>
                            <Link to={`/labtrack/item/${loan.equipmentId}`} className="lt-item-name">
                              {item ? pick(lang, item.name) : loan.equipmentId}
                            </Link>
                            <p className={loan.overdue ? 'lt-late-text' : 'muted'} style={{ margin: 0 }}>
                              {t('due')}: {formatDate(lang, loan.dueDate)}
                            </p>
                          </div>
                          <ItemStatusBadge equipmentId={loan.equipmentId} />
                        </li>
                      )
                    })}
                  </ul>
                )}
              </section>

              <section className="panel">
                <h2>{t('my_requests')}</h2>
                {myRequests.length === 0 ? (
                  <p className="muted" style={{ margin: 0 }}>
                    {t('my_requests_empty')}
                  </p>
                ) : (
                  <ul className="lt-items">
                    {myRequests.map((req) => {
                      const item = getEquipment(req.equipmentId)
                      return (
                        <li key={req.id}>
                          <div>
                            <Link to={`/labtrack/item/${req.equipmentId}`} className="lt-item-name">
                              {item ? pick(lang, item.name) : req.equipmentId}
                            </Link>
                            <p className="muted" style={{ margin: 0 }}>
                              {t('days_n', { n: req.days })} · {formatDateTime(lang, req.createdAt)}
                            </p>
                            {req.reason && (
                              <p className="lt-note">{t('req_declined_reason', { reason: req.reason })}</p>
                            )}
                          </div>
                          <div className="lt-actions">
                            <span className={`lt-status ${requestClass[req.status]}`}>
                              {t(`req_${req.status}`)}
                            </span>
                            {req.status === 'pending' && <ShowInCabinet equipmentId={req.equipmentId} />}
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </section>
            </div>

            <aside>
              <section className="panel" id="request">
                <h2>{t('request_form_title')}</h2>
                {requestable.length === 0 ? (
                  <p className="muted" style={{ margin: 0 }}>
                    {t('request_none_available')}
                  </p>
                ) : (
                  <form
                    className="lt-form"
                    onSubmit={(e) => {
                      e.preventDefault()
                      if (!selectedItemId) return
                      void requestLoan(selectedItemId, days, note).then((ok) => {
                        if (ok) {
                          setSent(true)
                          setNote('')
                          setItemId('')
                        }
                      })
                    }}
                  >
                    <label>
                      <span>{t('field_item')}</span>
                      <select
                        className="select-input"
                        value={selectedItemId}
                        onChange={(e) => {
                          setItemId(e.target.value)
                          setSent(false)
                        }}
                      >
                        {requestable.map((e) => (
                          <option key={e.id} value={e.id}>
                            {pick(lang, e.name)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      <span>{t('request_days')}</span>
                      <input
                        className="search-input"
                        type="number"
                        min={1}
                        max={14}
                        value={days}
                        onChange={(e) => setDays(Math.min(14, Number(e.target.value) || 1))}
                      />
                    </label>
                    <p className="muted" style={{ margin: 0 }}>
                      {t('due_preview', { date: formatDate(lang, dueDateIn(days)) })}
                    </p>
                    <label>
                      <span>{t('request_note')}</span>
                      <input
                        className="search-input"
                        value={note}
                        maxLength={140}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder={t('request_note_ph')}
                      />
                    </label>
                    <button type="submit" className="btn btn-primary">
                      {t('request_submit')}
                    </button>
                    {sent && <p className="lt-ok-text">{t('request_sent')}</p>}
                  </form>
                )}
              </section>
            </aside>
          </div>
        </div>
      </section>

      <HomePage />
    </>
  )
}
