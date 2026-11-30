import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLabTrack } from '../hooks/useLabTrack'
import { ScanPanel } from '../components/labtrack/ScanPanel'
import { ItemStatusBadge } from '../components/labtrack/ItemStatusBadge'
import { PlaceholderBadge } from '../components/labtrack/PlaceholderBadge'
import { getZone } from '../data/labtrack/zones'
import { getEquipment, isPlaceholderTag } from '../data/labtrack/equipment'
import { getPerson, students } from '../data/labtrack/people'
import { formatDate, formatDateTime, pick } from '../data/labtrack/i18n'
import { openLoanFor } from '../lib/labtrack'

const DAY = 24 * 60 * 60 * 1000

function startOfDay(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
}

export function LabTrackAdminPage() {
  const { t, lang, role, tags, sightings, loans, createLoan, lastUnknownUid, linkTag } = useLabTrack()
  const items = useMemo(() => [...tags.values()], [tags])
  const available = items.filter((e) => !openLoanFor(loans, e.id))

  const [itemId, setItemId] = useState('')
  const [studentId, setStudentId] = useState(students[0].id)
  const [days, setDays] = useState(5)

  if (role !== 'professor') {
    return (
      <div className="container lt-page">
        <div className="panel empty">
          <p style={{ margin: 0 }}>{t('admin_student_notice')}</p>
        </div>
      </div>
    )
  }

  const openLoans = loans.filter((l) => l.status !== 'returned')
  const overdue = openLoans.filter((l) => l.overdue)
  const onLoan = openLoans.filter((l) => l.status === 'active').length
  const selectedItemId = available.some((e) => e.id === itemId) ? itemId : (available[0]?.id ?? '')
  const duePreview = new Date(Date.now() + Math.max(1, days) * DAY).toISOString()

  const stats = [
    { label: t('stat_total'), value: items.length },
    { label: t('stat_in_lab'), value: items.length - onLoan },
    { label: t('stat_on_loan'), value: onLoan },
    { label: t('stat_overdue'), value: overdue.length, late: overdue.length > 0 },
  ]

  return (
    <div className="container lt-page">
      <div className="lt-stats">
        {stats.map((s) => (
          <div key={s.label} className={`lt-stat ${s.late ? 'is-late' : ''}`}>
            <strong>{s.value}</strong>
            <span>{s.label}</span>
          </div>
        ))}
      </div>

      <div className="lt-grid">
        <div>
          <section className="panel">
            <h2>{t('overdue_title')}</h2>
            {overdue.length === 0 ? (
              <p className="muted" style={{ margin: 0 }}>
                {t('overdue_empty')}
              </p>
            ) : (
              <ul className="lt-items">
                {overdue.map((loan) => {
                  const item = getEquipment(loan.equipmentId)
                  const late = Math.max(1, Math.round((startOfDay(new Date()) - startOfDay(new Date(loan.dueDate))) / DAY))
                  return (
                    <li key={loan.id} className="is-late">
                      <div>
                        <Link to={`/labtrack/item/${loan.equipmentId}`} className="lt-item-name">
                          {item ? pick(lang, item.name) : loan.equipmentId}
                        </Link>
                        <p className="muted" style={{ margin: 0 }}>
                          {getPerson(loan.studentId)?.name} · {t('due')}: {formatDate(lang, loan.dueDate)}
                        </p>
                      </div>
                      <span className="lt-status lt-status-late">{t('days_late', { n: late })}</span>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          <section className="panel">
            <h2>{t('loan_form_title')}</h2>
            {available.length === 0 ? (
              <p className="muted" style={{ margin: 0 }}>
                {t('no_available')}
              </p>
            ) : (
              <form
                className="lt-form"
                onSubmit={(e) => {
                  e.preventDefault()
                  if (selectedItemId) createLoan(selectedItemId, studentId, days)
                }}
              >
                <label>
                  <span>{t('field_item')}</span>
                  <select
                    className="select-input"
                    value={selectedItemId}
                    onChange={(e) => setItemId(e.target.value)}
                  >
                    {available.map((e) => (
                      <option key={e.id} value={e.id}>
                        {pick(lang, e.name)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>{t('field_student')}</span>
                  <select
                    className="select-input"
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
                <label>
                  <span>{t('field_days')}</span>
                  <input
                    className="search-input"
                    type="number"
                    min={1}
                    max={60}
                    value={days}
                    onChange={(e) => setDays(Number(e.target.value) || 1)}
                  />
                </label>
                <p className="muted" style={{ margin: 0 }}>
                  {t('due_preview', { date: formatDate(lang, duePreview) })}
                </p>
                <button type="submit" className="btn btn-primary">
                  {t('create_loan')}
                </button>
              </form>
            )}
          </section>

          <section className="panel">
            <h2>{t('open_loans_title')}</h2>
            {openLoans.length === 0 ? (
              <p className="muted" style={{ margin: 0 }}>
                {t('open_loans_empty')}
              </p>
            ) : (
              <ul className="lt-items">
                {openLoans.map((loan) => {
                  const item = getEquipment(loan.equipmentId)
                  return (
                    <li key={loan.id}>
                      <div>
                        <Link to={`/labtrack/item/${loan.equipmentId}`} className="lt-item-name">
                          {item ? pick(lang, item.name) : loan.equipmentId}
                        </Link>
                        <p className="muted" style={{ margin: 0 }}>
                          {getPerson(loan.studentId)?.name} · {t('due')}: {formatDate(lang, loan.dueDate)}
                        </p>
                      </div>
                      <ItemStatusBadge equipmentId={loan.equipmentId} />
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </div>

        <aside>
          <ScanPanel />
        </aside>
      </div>

      <section className="panel" style={{ marginTop: '1rem' }}>
        <h2>{t('inventory_title')}</h2>
        {lastUnknownUid && (
          <p className="warning" style={{ marginBottom: '0.75rem' }}>
            {t('unknown_tag_banner', { uid: lastUnknownUid })}
          </p>
        )}
        <div className="lt-table-wrap">
          <table className="pin-table">
            <thead>
              <tr>
                <th>{t('col_item')}</th>
                <th>{t('col_tag')}</th>
                <th>{t('col_last_seen')}</th>
                <th>{t('col_status')}</th>
                {lastUnknownUid && <th />}
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const seen = sightings.get(item.id)
                const seenZone = seen ? getZone(seen.zoneId) : undefined
                return (
                  <tr key={item.id}>
                    <td>
                      <Link to={`/labtrack/item/${item.id}`} className="lt-item-name">
                        {pick(lang, item.name)}
                      </Link>{' '}
                      {item.placeholder && <PlaceholderBadge />}
                    </td>
                    <td>
                      <code>{item.tagUid}</code>{' '}
                      {isPlaceholderTag(item.tagUid) && <PlaceholderBadge />}
                    </td>
                    <td>
                      {seen && seenZone ? `${seenZone.code}, ${formatDateTime(lang, seen.at)}` : t('never_seen')}
                    </td>
                    <td>
                      <ItemStatusBadge equipmentId={item.id} />
                    </td>
                    {lastUnknownUid && (
                      <td>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => linkTag(item.id, lastUnknownUid)}
                        >
                          {t('link_tag', { uid: lastUnknownUid })}
                        </button>
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
