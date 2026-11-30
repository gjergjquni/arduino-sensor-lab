import { Link, useParams } from 'react-router-dom'
import { useLabTrack } from '../hooks/useLabTrack'
import { ItemStatusBadge } from '../components/labtrack/ItemStatusBadge'
import { PlaceholderBadge } from '../components/labtrack/PlaceholderBadge'
import { getZone } from '../data/labtrack/zones'
import { isPlaceholderTag } from '../data/labtrack/equipment'
import { getPerson } from '../data/labtrack/people'
import { formatDate, formatDateTime, pick, type TKey } from '../data/labtrack/i18n'
import { eventsForItem, openLoanFor } from '../lib/labtrack'
import type { LabEvent, ScanSource } from '../types/labtrack'

const sourceKey: Record<ScanSource, TKey> = {
  reader: 'src_reader',
  simulated: 'src_simulated',
  manual: 'src_manual',
}

export function LabTrackItemPage() {
  const { id } = useParams()
  const { t, lang, tags, sightings, loans, events } = useLabTrack()
  const item = [...tags.values()].find((e) => e.id === id)

  if (!item) {
    return (
      <div className="container lt-page">
        <div className="panel empty">
          <h1>{t('item_not_found')}</h1>
          <Link className="btn btn-primary" to="/labtrack">
            {t('back_to_map')}
          </Link>
        </div>
      </div>
    )
  }

  const seen = sightings.get(item.id)
  const seenZone = seen ? getZone(seen.zoneId) : undefined
  const homeZone = getZone(item.homeZoneId)
  const loan = openLoanFor(loans, item.id)
  const holder = loan?.status === 'active' ? getPerson(loan.studentId)?.name : undefined
  const itemLoans = loans.filter((l) => l.equipmentId === item.id)
  const history = eventsForItem(events, item.id)

  function describe(ev: LabEvent): string {
    switch (ev.type) {
      case 'zone_scan':
        return t('ev_zone_scan', { zone: getZone(ev.zoneId)?.code ?? ev.zoneId })
      case 'loan_created':
        return t('ev_loan_created', {
          name: getPerson(ev.studentId)?.name ?? '?',
          due: formatDate(lang, ev.dueDate),
        })
      case 'checkout_scan':
        return t('ev_checkout', { zone: getZone(ev.zoneId)?.code ?? ev.zoneId })
      case 'return_scan':
        return t('ev_return', { zone: getZone(ev.zoneId)?.code ?? ev.zoneId })
      case 'tag_assigned':
        return t('ev_tag', { uid: ev.tagUid })
    }
  }

  return (
    <div className="container lt-page">
      <p className="breadcrumbs">
        <Link to="/labtrack">LabTrack</Link> / {pick(lang, item.name)}
      </p>

      <div className="lt-grid">
        <div>
          <section className="panel">
            <div className="lt-head">
              <div>
                <h1 style={{ fontSize: '1.6rem', marginBottom: '0.25rem' }}>
                  {pick(lang, item.name)} {item.placeholder && <PlaceholderBadge />}
                </h1>
                <p className="muted" style={{ margin: 0 }}>
                  {pick(lang, item.category)}
                </p>
              </div>
              <ItemStatusBadge equipmentId={item.id} />
            </div>

            <div className="lt-facts">
              <div className="lt-fact">
                <span>{t('last_seen')}</span>
                <strong>
                  {seen && seenZone ? `${seenZone.code} · ${pick(lang, seenZone.name)}` : t('never_seen')}
                </strong>
                {seen && <small>{formatDateTime(lang, seen.at)}</small>}
              </div>
              <div className="lt-fact">
                <span>{t('custody')}</span>
                <strong>{holder ?? t('custody_lab')}</strong>
                {loan?.status === 'active' && (
                  <small className={loan.overdue ? 'lt-late-text' : undefined}>
                    {t('due')}: {formatDate(lang, loan.dueDate)}
                  </small>
                )}
              </div>
            </div>
            <p className="disclaimer">{t('two_facts_note')}</p>

            <div className="kv" style={{ marginTop: '1rem' }}>
              <div className="kv-row">
                <span>{t('col_tag')}</span>
                <span>
                  <code>{item.tagUid}</code> {isPlaceholderTag(item.tagUid) && <PlaceholderBadge />}
                </span>
              </div>
              <div className="kv-row">
                <span>{t('home_zone')}</span>
                <span>{homeZone ? `${homeZone.code} · ${pick(lang, homeZone.name)}` : '—'}</span>
              </div>
            </div>

            {item.sensorSlug && (
              <Link className="btn btn-secondary btn-sm" style={{ marginTop: '1rem' }} to={`/sensors/${item.sensorSlug}`}>
                {t('open_lesson')}
              </Link>
            )}
          </section>

          <section className="panel">
            <h2>{t('timeline')}</h2>
            <ol className="lt-timeline">
              {history.map((ev) => (
                <li key={ev.id} className={`lt-ev lt-ev-${ev.type}`}>
                  <time>{formatDateTime(lang, ev.at)}</time>
                  <span>{describe(ev)}</span>
                  {'source' in ev && <small className="muted">{t(sourceKey[ev.source])}</small>}
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside>
          <section className="panel">
            <h2>{t('loans_history')}</h2>
            {itemLoans.length === 0 ? (
              <p className="muted" style={{ margin: 0 }}>
                {t('no_loans')}
              </p>
            ) : (
              <ul className="lt-items">
                {itemLoans.map((l) => {
                  const returnedLate = !!l.returnedAt && l.returnedAt > l.dueDate
                  return (
                  <li key={l.id}>
                    <div>
                      <strong>{getPerson(l.studentId)?.name}</strong>
                      <p className="muted" style={{ margin: 0 }}>
                        {formatDate(lang, l.createdAt)} → {formatDate(lang, l.dueDate)}
                        {l.returnedAt && ` · ${t('returned_on', { date: formatDate(lang, l.returnedAt) })}`}
                      </p>
                    </div>
                    <span
                      className={`lt-status ${
                        l.overdue || returnedLate
                          ? 'lt-status-late'
                          : l.status === 'returned'
                            ? 'lt-status-lab'
                            : 'lt-status-loan'
                      }`}
                    >
                      {l.overdue
                        ? t('status_overdue')
                        : returnedLate
                          ? t('loan_returned_late')
                          : t(
                              l.status === 'awaiting_scan'
                                ? 'loan_awaiting_scan'
                                : l.status === 'active'
                                  ? 'loan_active'
                                  : 'loan_returned',
                            )}
                    </span>
                  </li>
                  )
                })}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </div>
  )
}
