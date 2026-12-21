import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useLabTrack } from '../hooks/useLabTrack'
import { LabMap } from '../components/labtrack/LabMap'
import { ScanPanel } from '../components/labtrack/ScanPanel'
import { ItemStatusBadge } from '../components/labtrack/ItemStatusBadge'
import { PlaceholderBadge } from '../components/labtrack/PlaceholderBadge'
import { ShowInCabinet } from '../components/labtrack/ShowInCabinet'
import type { CabinetItem } from '../components/labtrack/Cabinet3D'
import { getZone, zones } from '../data/labtrack/zones'
import { getEquipment } from '../data/labtrack/equipment'
import { sensors } from '../data/sensors'

/** Kit contents, searchable: "KY-026" or "Flame" finds the kits. */
const sensorText = new Map(sensors.map((s) => [s.slug, `${s.code} ${s.name}`]))
import { formatDate, formatDateTime, pick } from '../data/labtrack/i18n'
import { openLoanFor } from '../lib/labtrack'
import { isStaff, type Equipment } from '../types/labtrack'

const Cabinet3D = lazy(() => import('../components/labtrack/Cabinet3D'))

/** Short text for the front of a box, e.g. "KY-023" or "Tablet #1". */
function boxLabel(name: string): string {
  const ky = /^(KY-\d+)/.exec(name)
  if (ky) return ky[1]
  const kit = /(?:Kit me 37 sensorë|37 Sensor Kit) #(\d+)/.exec(name)
  if (kit) return `Kit #${kit[1]}`
  return name.length > 11 ? `${name.slice(0, 10)}…` : name
}

export function LabTrackMapPage({ view = '3d' }: { view?: '3d' | '2d' }) {
  const { t, lang, role, me, tags, sightings, loans, nameOf } = useLabTrack()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null)
  const [doorsOpen, setDoorsOpen] = useState(false)
  const mapRef = useRef<HTMLElement | null>(null)

  const items = useMemo(() => [...tags.values()], [tags])

  // "Show in cabinet" links arrive as ?item=<equipment id>.
  const focusItem = items.find((e) => e.id === params.get('item'))
  const focusSeen = focusItem ? sightings.get(focusItem.id) : undefined
  const focusLoan = focusItem ? openLoanFor(loans, focusItem.id) : undefined
  const focusOnLoan = focusLoan?.status === 'active'
  const focusZoneId = focusItem && !focusOnLoan ? (focusSeen?.zoneId ?? focusItem.homeZoneId) : null
  const focusZone = focusZoneId ? getZone(focusZoneId) : undefined

  useEffect(() => {
    if (!focusItem) return
    setQuery('')
    if (focusZoneId) {
      setSelectedZoneId(focusZoneId)
      if (getZone(focusZoneId)?.kind === 'shelf') setDoorsOpen(true)
    }
    mapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [focusItem, focusZoneId])

  const clearFocus = () => {
    if (!params.has('item')) return
    params.delete('item')
    setParams(params, { replace: true })
  }

  const counts = useMemo(() => {
    const m = new Map<string, number>()
    for (const s of sightings.values()) m.set(s.zoneId, (m.get(s.zoneId) ?? 0) + 1)
    return m
  }, [sightings])

  const overdueZoneIds = useMemo(() => {
    const ids = new Set<string>()
    for (const loan of loans) {
      if (!loan.overdue) continue
      const item = getEquipment(loan.equipmentId)
      if (item) ids.add(item.homeZoneId)
    }
    return ids
  }, [loans])

  const q = query.trim().toLowerCase()
  const matches = useMemo(() => {
    if (!q) return []
    return items.filter((e) =>
      [e.name.sq, e.name.en, e.category.sq, e.category.en, e.tagUid, ...(e.contents ?? []).map((c) => sensorText.get(c) ?? '')]
        .join(' ')
        .toLowerCase()
        .includes(q),
    )
  }, [items, q])

  const matchZoneIds = useMemo(() => {
    const ids = new Set<string>()
    for (const e of matches) {
      const zoneId = sightings.get(e.id)?.zoneId
      if (zoneId) ids.add(zoneId)
    }
    return ids
  }, [matches, sightings])

  const matchIds = useMemo(() => new Set(matches.map((e) => e.id)), [matches])

  const itemsByZone = useMemo(() => {
    const m = new Map<string, CabinetItem[]>()
    for (const item of items) {
      if (openLoanFor(loans, item.id)?.status === 'active') continue
      const zoneId = sightings.get(item.id)?.zoneId
      if (!zoneId) continue
      const list = m.get(zoneId) ?? []
      list.push({
        id: item.id,
        label: boxLabel(pick(lang, item.name)),
        match: matchIds.has(item.id) || item.id === focusItem?.id,
        focus: item.id === focusItem?.id,
      })
      m.set(zoneId, list)
    }
    return m
  }, [items, loans, sightings, lang, matchIds, focusItem])

  const matchInCabinet = [...matchZoneIds].some((id) => getZone(id)?.kind === 'shelf')
  const showDoorsOpen = doorsOpen || matchInCabinet

  const selectZone = (id: string) => {
    clearFocus()
    setSelectedZoneId(id)
    setQuery('')
    if (getZone(id)?.kind === 'shelf') setDoorsOpen(true)
  }

  const zone = selectedZoneId ? getZone(selectedZoneId) : undefined
  const zoneItems = zone ? items.filter((e) => sightings.get(e.id)?.zoneId === zone.id) : []
  const myLoans = role === 'student' ? loans.filter((l) => l.studentId === me.id && l.status !== 'returned') : []

  const list: Equipment[] = q ? matches : zoneItems

  return (
    <div className="container lt-page">
      <div className="lt-grid">
        <div>
          <section className="panel lt-map-panel" ref={mapRef}>
            <div className="lt-head">
              <h1 style={{ fontSize: '1.5rem', margin: 0 }}>{t('map_heading')}</h1>
              <div className="lt-head-actions">
                {view === '3d' && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setDoorsOpen(!showDoorsOpen)}
                  >
                    {showDoorsOpen ? t('doors_close') : t('doors_open')}
                  </button>
                )}
                <Link className="btn btn-secondary btn-sm" to={view === '3d' ? '/labtrack/map-2d' : '/labtrack'}>
                  {view === '3d' ? t('map_open_2d') : t('map_open_3d')}
                </Link>
                <input
                  className="search-input lt-search"
                  type="search"
                  value={query}
                  onChange={(e) => {
                    clearFocus()
                    setQuery(e.target.value)
                  }}
                  placeholder={t('search_placeholder')}
                  aria-label={t('search_placeholder')}
                />
              </div>
            </div>
            {focusItem && (
              <div className={`lt-focus ${focusOnLoan ? 'is-away' : ''}`} role="status">
                <p>
                  <strong>{pick(lang, focusItem.name)}</strong>{' '}
                  {focusOnLoan && focusLoan
                    ? isStaff(role) || focusLoan.studentId === me.id
                      ? t('focus_on_loan_to', {
                          name: nameOf(focusLoan.studentId),
                          date: formatDate(lang, focusLoan.dueDate),
                        })
                      : t('focus_on_loan')
                    : focusZone
                      ? t(focusSeen ? 'focus_here' : 'focus_never', {
                          zone: focusZone.code,
                          zoneName: pick(lang, focusZone.name),
                        })
                      : null}
                </p>
                <div className="lt-actions">
                  <Link className="btn btn-secondary btn-sm" to={`/labtrack/item/${focusItem.id}`}>
                    {t('focus_details')}
                  </Link>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={clearFocus}>
                    {t('focus_clear')}
                  </button>
                </div>
              </div>
            )}
            {view === '3d' ? (
              <>
                <Suspense fallback={<div className="lt-3d lt-3d-loading">{t('map3d_loading')}</div>}>
                  <Cabinet3D
                    zones={zones}
                    itemsByZone={itemsByZone}
                    selectedZoneId={selectedZoneId}
                    matchZoneIds={matchZoneIds}
                    overdueZoneIds={overdueZoneIds}
                    focusZoneId={focusZoneId}
                    doorsOpen={showDoorsOpen}
                    onToggleDoors={() => setDoorsOpen(!showDoorsOpen)}
                    onSelectZone={selectZone}
                    onOpenItem={(id) => navigate(`/labtrack/item/${id}`)}
                    ariaLabel={t('map3d_aria')}
                    unsupportedText={t('map3d_unsupported')}
                  />
                </Suspense>
                <p className="muted lt-3d-hint">{t('map3d_hint')}</p>
                <div className="chip-filters" role="group" aria-label={t('map_zones')}>
                  {zones.map((z) => (
                    <button
                      key={z.id}
                      type="button"
                      className={[
                        selectedZoneId === z.id && 'active',
                        matchZoneIds.has(z.id) && 'is-match',
                        overdueZoneIds.has(z.id) && 'is-late',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      aria-pressed={selectedZoneId === z.id}
                      onClick={() => selectZone(z.id)}
                    >
                      {z.code} · {counts.get(z.id) ?? 0}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <LabMap
                selectedZoneId={selectedZoneId}
                onSelect={selectZone}
                counts={counts}
                matchZoneIds={matchZoneIds}
                overdueZoneIds={overdueZoneIds}
              />
            )}
          </section>

          <section className="panel">
            <h2>
              {q ? t('results') : zone ? `${zone.code} · ${pick(lang, zone.name)}` : t('results')}
            </h2>
            {!q && !zone && <p className="muted">{t('select_zone_hint')}</p>}
            {q && list.length === 0 && <p className="muted">{t('no_results')}</p>}
            {!q && zone && list.length === 0 && <p className="muted">{t('zone_empty')}</p>}
            {list.length > 0 && (
              <ul className="lt-items">
                {list.map((item) => {
                  const seen = sightings.get(item.id)
                  const seenZone = seen ? getZone(seen.zoneId) : undefined
                  return (
                    <li key={item.id}>
                      <div>
                        <Link to={`/labtrack/item/${item.id}`} className="lt-item-name">
                          {pick(lang, item.name)}
                        </Link>{' '}
                        {item.placeholder && <PlaceholderBadge />}
                        <p className="muted" style={{ margin: 0 }}>
                          {pick(lang, item.category)} · {t('last_seen')}:{' '}
                          {seen && seenZone
                            ? `${seenZone.code}, ${formatDateTime(lang, seen.at)}`
                            : t('never_seen')}
                        </p>
                      </div>
                      <div className="lt-actions">
                        <ItemStatusBadge equipmentId={item.id} />
                        {item.id !== focusItem?.id && <ShowInCabinet equipmentId={item.id} />}
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </div>

        <aside>
          {role === 'student' && (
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
                      <li key={loan.id}>
                        <div>
                          <Link to={`/labtrack/item/${loan.equipmentId}`} className="lt-item-name">
                            {item ? pick(lang, item.name) : loan.equipmentId}
                          </Link>
                          <p className={loan.overdue ? 'lt-late-text' : 'muted'} style={{ margin: 0 }}>
                            {t('due')}: {formatDate(lang, loan.dueDate)}
                            {loan.overdue && ` · ${t('status_overdue')}`}
                          </p>
                        </div>
                        <ItemStatusBadge equipmentId={loan.equipmentId} />
                      </li>
                    )
                  })}
                </ul>
              )}
              <Link className="btn btn-primary btn-sm" style={{ marginTop: '0.85rem' }} to="/#request">
                {t('request_form_title')}
              </Link>
            </section>
          )}
          {isStaff(role) && <ScanPanel />}
        </aside>
      </div>
    </div>
  )
}
