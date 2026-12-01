import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useLabTrack } from '../hooks/useLabTrack'
import { useAuth } from '../hooks/useAuth'
import { fullName } from '../components/auth/AuthProvider'
import { getEquipment } from '../data/labtrack/equipment'
import { getZone } from '../data/labtrack/zones'
import { formatDate, formatDateTime, pick } from '../data/labtrack/i18n'
import { daysLate, openLoanFor, returnedLate } from '../lib/labtrack'
import { downloadTable } from '../lib/exportTable'

const DAY = 24 * 60 * 60 * 1000

export function LabTrackReportsPage() {
  const { t, lang, loans, tags, sightings, nameOf } = useLabTrack()
  const { students } = useAuth()

  const stats = useMemo(() => {
    const returned = loans.filter((l) => l.status === 'returned')
    const onTime = returned.filter((l) => !returnedLate(l)).length
    const durations = returned
      .filter((l) => l.checkedOutAt && l.returnedAt)
      .map((l) => (new Date(l.returnedAt!).getTime() - new Date(l.checkedOutAt!).getTime()) / DAY)
    const avg = durations.length ? durations.reduce((a, b) => a + b, 0) / durations.length : null

    const perItem = new Map<string, number>()
    for (const l of loans) perItem.set(l.equipmentId, (perItem.get(l.equipmentId) ?? 0) + 1)
    const topItems = [...perItem.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6)

    const perStudent = students.map((s) => {
      const mine = loans.filter((l) => l.studentId === s.id)
      return {
        student: s,
        total: mine.length,
        late: mine.filter((l) => l.overdue || returnedLate(l)).length,
        holding: mine.filter((l) => l.status === 'active').length,
      }
    })

    return {
      total: loans.length,
      onTimePct: returned.length ? Math.round((onTime / returned.length) * 100) : null,
      avg,
      topItems,
      perStudent: perStudent.sort((a, b) => b.total - a.total),
    }
  }, [loans, students])

  const maxTop = stats.topItems[0]?.[1] ?? 1
  const stamp = new Date().toISOString().slice(0, 10)
  const itemName = (id: string) => pick(lang, getEquipment(id)?.name ?? { sq: id, en: id })
  const emailOf = (id: string) => students.find((s) => s.id === id)?.email ?? ''

  function exportInventory() {
    downloadTable(
      `labtrack-inventari-${stamp}.csv`,
      [t('col_item'), t('col_category'), t('col_tag'), t('home_zone'), t('col_last_seen'), t('col_status')],
      [...tags.values()].map((item) => {
        const seen = sightings.get(item.id)
        const loan = openLoanFor(loans, item.id)
        const status = !loan
          ? t('status_in_lab')
          : loan.status === 'awaiting_scan'
            ? t('status_awaiting')
            : loan.overdue
              ? `${t('status_overdue')} · ${nameOf(loan.studentId)}`
              : t('status_on_loan', { name: nameOf(loan.studentId) })
        return [
          pick(lang, item.name),
          pick(lang, item.category),
          item.tagUid,
          getZone(item.homeZoneId)?.code,
          seen ? `${getZone(seen.zoneId)?.code ?? seen.zoneId}, ${formatDateTime(lang, seen.at)}` : t('never_seen'),
          status,
        ]
      }),
    )
  }

  const loanRow = (l: (typeof loans)[number]) => [
    itemName(l.equipmentId),
    nameOf(l.studentId),
    emailOf(l.studentId),
    formatDate(lang, l.createdAt),
    l.checkedOutAt ? formatDate(lang, l.checkedOutAt) : '',
    formatDate(lang, l.dueDate),
    l.returnedAt ? formatDate(lang, l.returnedAt) : '',
    l.overdue || returnedLate(l) ? daysLate(l) : 0,
  ]
  const loanHeaders = [
    t('col_item'),
    t('col_student'),
    t('col_email'),
    t('col_created'),
    t('col_checked_out'),
    t('due'),
    t('col_returned'),
    t('col_days_late'),
  ]

  return (
    <div className="container lt-page">
      <div className="lt-head">
        <h1 style={{ fontSize: '1.6rem', margin: 0 }}>{t('reports_title')}</h1>
      </div>

      <div className="lt-stats">
        <div className="lt-stat">
          <strong>{stats.total}</strong>
          <span>{t('rep_total_loans')}</span>
        </div>
        <div className="lt-stat">
          <strong>{stats.onTimePct === null ? '—' : `${stats.onTimePct}%`}</strong>
          <span>{t('rep_on_time')}</span>
        </div>
        <div className="lt-stat">
          <strong>{stats.avg === null ? '—' : t('days_n', { n: stats.avg.toFixed(1) })}</strong>
          <span>{t('rep_avg_days')}</span>
        </div>
        <div className={`lt-stat ${loans.some((l) => l.overdue) ? 'is-late' : ''}`}>
          <strong>{loans.filter((l) => l.overdue).length}</strong>
          <span>{t('stat_overdue')}</span>
        </div>
      </div>

      <div className="lt-grid">
        <div>
          <section className="panel">
            <h2>{t('rep_top_items')}</h2>
            {stats.topItems.length === 0 ? (
              <p className="muted" style={{ margin: 0 }}>
                {t('rep_none')}
              </p>
            ) : (
              <ul className="lt-bars">
                {stats.topItems.map(([id, n]) => (
                  <li key={id}>
                    <Link to={`/labtrack/item/${id}`}>{itemName(id)}</Link>
                    <div className="lt-bar-track">
                      <span style={{ width: `${(n / maxTop) * 100}%` }} />
                    </div>
                    <strong>{n}</strong>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="panel">
            <h2>{t('rep_students')}</h2>
            {stats.perStudent.length === 0 ? (
              <p className="muted" style={{ margin: 0 }}>
                {t('no_students')}
              </p>
            ) : (
              <div className="lt-table-wrap">
                <table className="pin-table">
                  <thead>
                    <tr>
                      <th>{t('col_student')}</th>
                      <th>{t('rep_col_loans')}</th>
                      <th>{t('rep_col_late')}</th>
                      <th>{t('rep_col_holding')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.perStudent.map((row) => (
                      <tr key={row.student.id}>
                        <td>
                          <strong>{fullName(row.student)}</strong>
                          <br />
                          <small className="muted">{row.student.email}</small>
                        </td>
                        <td>{row.total}</td>
                        <td className={row.late > 0 ? 'lt-late-text' : undefined}>{row.late}</td>
                        <td>{row.holding}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <aside>
          <section className="panel">
            <h2>{t('rep_export')}</h2>
            <p className="muted">{t('rep_export_note')}</p>
            <div className="lt-form">
              <button type="button" className="btn btn-primary" onClick={exportInventory}>
                {t('rep_export_inventory')}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => downloadTable(`labtrack-huazimet-${stamp}.csv`, loanHeaders, loans.map(loanRow))}
              >
                {t('rep_export_loans')}
              </button>
              <button
                type="button"
                className="btn btn-copper"
                onClick={() =>
                  downloadTable(
                    `labtrack-vonesat-${stamp}.csv`,
                    loanHeaders,
                    loans.filter((l) => l.overdue || returnedLate(l)).map(loanRow),
                  )
                }
              >
                {t('rep_export_overdue')}
              </button>
            </div>
          </section>
        </aside>
      </div>
    </div>
  )
}
