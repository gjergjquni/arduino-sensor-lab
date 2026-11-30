import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLabTrack } from '../hooks/useLabTrack'
import { ScanPanel } from '../components/labtrack/ScanPanel'
import { getZone, zones, DESK_ZONE_ID } from '../data/labtrack/zones'
import { pick } from '../data/labtrack/i18n'
import { auditZone } from '../lib/labtrack'

export function LabTrackAuditPage() {
  const { t, lang, role, events, zoneId, setZoneId, setMode, auditIds, clearAudit, finishAudit } =
    useLabTrack()
  const [saved, setSaved] = useState<string | null>(null)

  useEffect(() => {
    setMode('audit')
    return () => setMode('zone')
  }, [setMode])

  useEffect(() => {
    setSaved(null)
  }, [zoneId])

  if (role !== 'professor') {
    return (
      <div className="container lt-page">
        <div className="panel empty">
          <p style={{ margin: 0 }}>{t('admin_student_notice')}</p>
        </div>
      </div>
    )
  }

  const zone = zoneId ? getZone(zoneId) : undefined
  const result = zone ? auditZone(events, zone.id, auditIds) : null
  const auditable = zones.filter((z) => z.id !== DESK_ZONE_ID)

  return (
    <div className="container lt-page">
      <div className="lt-grid">
        <div>
          <section className="panel">
            <h1 style={{ fontSize: '1.5rem' }}>{t('nav_audit')}</h1>
            <p className="muted">{t('audit_intro')}</p>
            <p className="lt-sim-title">{t('audit_pick_zone')}</p>
            <div className="chip-filters">
              {auditable.map((z) => (
                <button
                  key={z.id}
                  type="button"
                  className={zoneId === z.id ? 'active' : undefined}
                  onClick={() => setZoneId(z.id)}
                >
                  {z.code}
                </button>
              ))}
            </div>
            {!zone && <p className="muted" style={{ margin: 0 }}>{t('audit_no_zone')}</p>}
            {saved && <p className="lt-ok-text">{saved}</p>}
          </section>

          {zone && result && !(saved && auditIds.length === 0) && (
            <>
              <div className="lt-audit">
                <section className="panel lt-audit-col is-ok">
                  <h2>
                    {t('audit_found')} <span className="lt-count">{result.found.length}</span>
                  </h2>
                  {result.found.length === 0 ? (
                    <p className="muted">{t('audit_empty')}</p>
                  ) : (
                    <ul className="list-check">
                      {result.found.map((e) => (
                        <li key={e.id}>
                          <Link to={`/labtrack/item/${e.id}`}>{pick(lang, e.name)}</Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
                <section className="panel lt-audit-col is-missing">
                  <h2>
                    {t('audit_missing')} <span className="lt-count">{result.missing.length}</span>
                  </h2>
                  {result.missing.length === 0 ? (
                    <p className="muted">{t('audit_empty')}</p>
                  ) : (
                    <ul className="list-check">
                      {result.missing.map(({ item, onLoan }) => (
                        <li key={item.id}>
                          <Link to={`/labtrack/item/${item.id}`}>{pick(lang, item.name)}</Link>
                          {onLoan && <span className="muted"> · {t('audit_on_loan')}</span>}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
                <section className="panel lt-audit-col is-wrong">
                  <h2>
                    {t('audit_unexpected')} <span className="lt-count">{result.unexpected.length}</span>
                  </h2>
                  {result.unexpected.length === 0 ? (
                    <p className="muted">{t('audit_empty')}</p>
                  ) : (
                    <ul className="list-check">
                      {result.unexpected.map(({ item, expectedZoneId }) => (
                        <li key={item.id}>
                          <Link to={`/labtrack/item/${item.id}`}>{pick(lang, item.name)}</Link>
                          {expectedZoneId && (
                            <span className="muted">
                              {' '}
                              · {t('audit_expected_in', { zone: getZone(expectedZoneId)?.code ?? expectedZoneId })}
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>

              <div className="lt-row" style={{ marginTop: '1rem' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={auditIds.length === 0}
                  onClick={() => {
                    const n = finishAudit()
                    setSaved(t('audit_saved', { n, zone: zone.code }))
                  }}
                >
                  {t('audit_finish')}
                </button>
                <button type="button" className="btn btn-secondary" onClick={clearAudit}>
                  {t('audit_clear')}
                </button>
              </div>
            </>
          )}
        </div>

        <aside>
          <ScanPanel auditMode />
        </aside>
      </div>
    </div>
  )
}
