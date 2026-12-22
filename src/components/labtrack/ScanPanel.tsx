import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLabTrack } from '../../hooks/useLabTrack'
import { useAuth } from '../../hooks/useAuth'
import { useLivePresence } from '../../hooks/useLivePresence'
import { getZone, zones } from '../../data/labtrack/zones'
import { pick, type TKey } from '../../data/labtrack/i18n'
import { isStaff, type StationMode } from '../../types/labtrack'
import type { ReaderStatus } from '../../hooks/useRfidReader'
import { CameraScanner } from './CameraScanner'

const stationModes: { mode: StationMode; label: TKey; help: TKey }[] = [
  { mode: 'quick', label: 'mode_quick', help: 'mode_quick_help' },
  { mode: 'zone', label: 'mode_zone', help: 'mode_zone_help' },
  { mode: 'checkout', label: 'mode_checkout', help: 'mode_checkout_help' },
  { mode: 'return', label: 'mode_return', help: 'mode_return_help' },
]

const readerLabel: Record<ReaderStatus, TKey> = {
  unsupported: 'reader_unsupported',
  disconnected: 'reader_disconnected',
  connecting: 'reader_connecting',
  connected: 'reader_connected',
  error: 'reader_error',
}

export function ScanPanel({ auditMode = false }: { auditMode?: boolean }) {
  const {
    t,
    lang,
    role,
    mode,
    setMode,
    zoneId,
    tags,
    zoneTags,
    messages,
    handleScan,
    readerStatus,
    connectReader,
    disconnectReader,
    quickBorrowerId,
    setQuickBorrowerId,
    quickDays,
    setQuickDays,
  } = useLabTrack()
  const { students } = useAuth()
  const live = useLivePresence()

  const [simUid, setSimUid] = useState('')
  const [manualUid, setManualUid] = useState('')

  const zone = zoneId ? getZone(zoneId) : undefined
  const help = auditMode ? 'mode_audit_help' : stationModes.find((m) => m.mode === mode)?.help

  if (!isStaff(role)) {
    return (
      <section className="panel lt-scan">
        <h2>{t('scan_title')}</h2>
        <p className="muted" style={{ margin: 0 }}>
          {t('professor_only')}
        </p>
      </section>
    )
  }

  return (
    <section className="panel lt-scan">
      <h2>{t('scan_title')}</h2>

      <div className={`lt-reader lt-reader-${readerStatus}`}>
        <span className="lt-reader-dot" aria-hidden />
        <span>{t(readerLabel[readerStatus])}</span>
        {readerStatus === 'connected' ? (
          <button type="button" className="btn btn-secondary btn-sm" onClick={disconnectReader}>
            {t('reader_disconnect')}
          </button>
        ) : (
          readerStatus !== 'unsupported' && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => connectReader()}
              disabled={readerStatus === 'connecting'}
            >
              {t('reader_connect')}
            </button>
          )
        )}
      </div>

      {live.enabled && readerStatus !== 'connected' && (
        <p className={live.online ? 'lt-live lt-live-on' : 'lt-live'}>
          <span aria-hidden>{live.online ? '🟢' : '⚪'}</span>{' '}
          {t(live.online ? 'live_reader_online' : 'live_reader_offline')}
          {live.lastAt && !live.online && (
            <span className="muted">
              {' '}
              · {t('live_reader_seen', { time: new Date(live.lastAt).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' }) })}
            </span>
          )}
        </p>
      )}
      {live.enabled && <p className="lt-live-badge">📡 {t('live_badge')}</p>}

      <p className="lt-setup-link">
        <Link to="/labtrack/setup">{t('setup_guide_link')} →</Link>
      </p>

      <CameraScanner onCode={(code) => handleScan(code, 'camera')} />

      {!auditMode && (
        <div className="chip-filters" style={{ marginBottom: '0.5rem' }}>
          {stationModes.map((m) => (
            <button
              key={m.mode}
              type="button"
              className={mode === m.mode ? 'active' : undefined}
              onClick={() => setMode(m.mode)}
            >
              {t(m.label)}
            </button>
          ))}
        </div>
      )}
      {help && (
        <p className="muted" style={{ marginBottom: '0.5rem' }}>
          {t(help)}
        </p>
      )}

      {mode === 'quick' && !auditMode && (
        <div className="lt-row lt-quick">
          <label>
            <span>{t('quick_borrower')}</span>
            <select
              className="select-input"
              value={quickBorrowerId}
              onChange={(e) => setQuickBorrowerId(e.target.value)}
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.firstName} {s.lastName}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>{t('quick_days')}</span>
            <input
              className="search-input"
              type="number"
              min={1}
              max={60}
              value={quickDays}
              onChange={(e) => setQuickDays(Math.max(1, Number(e.target.value) || 1))}
            />
          </label>
        </div>
      )}

      {(mode === 'zone' || auditMode) && (
        <p className="lt-current-zone">
          {t('current_zone')}:{' '}
          <strong>{zone ? `${zone.code} · ${pick(lang, zone.name)}` : '—'}</strong>
        </p>
      )}

      <div className="lt-sim">
        <p className="lt-sim-title">{t('simulate_title')}</p>
        <div className="lt-row">
          <select
            className="select-input"
            value={simUid}
            onChange={(e) => setSimUid(e.target.value)}
            aria-label={t('simulate_title')}
          >
            <option value="">—</option>
            <optgroup label={t('group_zones')}>
              {zones.map((z) => (
                <option key={z.id} value={zoneTags.get(z.id) ?? z.tagUid}>
                  {z.code} · {pick(lang, z.name)} ({zoneTags.get(z.id) ?? z.tagUid})
                </option>
              ))}
            </optgroup>
            <optgroup label={t('group_items')}>
              {[...tags.values()].map((item) => (
                <option key={item.id} value={item.tagUid}>
                  {pick(lang, item.name)} ({item.tagUid})
                </option>
              ))}
            </optgroup>
          </select>
          <button
            type="button"
            className="btn btn-copper btn-sm"
            disabled={!simUid}
            onClick={() => handleScan(simUid, 'simulated')}
          >
            {t('simulate_btn')}
          </button>
        </div>
        <form
          className="lt-row"
          onSubmit={(e) => {
            e.preventDefault()
            handleScan(manualUid, 'manual')
            setManualUid('')
          }}
        >
          <input
            className="search-input"
            value={manualUid}
            onChange={(e) => setManualUid(e.target.value)}
            placeholder={t('manual_label')}
            aria-label={t('manual_label')}
          />
          <button type="submit" className="btn btn-secondary btn-sm" disabled={!manualUid.trim()}>
            {t('manual_btn')}
          </button>
        </form>
      </div>

      {messages.length > 0 && (
        <ul className="lt-messages" aria-live="polite">
          {messages.map((m) => (
            <li key={m.id} className={m.ok ? 'ok' : 'err'}>
              {m.text}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
