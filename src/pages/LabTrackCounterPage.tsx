import { useEffect, useMemo, useState } from 'react'
import { useLabTrack } from '../hooks/useLabTrack'
import { equipment, isPlaceholderTag } from '../data/labtrack/equipment'
import { formatDateTime, pick } from '../data/labtrack/i18n'
import { openLoanFor } from '../lib/labtrack'
import type { CheckoutScanEvent, Equipment, ReturnScanEvent } from '../types/labtrack'

/** Always on the board, even before they have a real tag. */
const FEATURED = ['eq-ipad', 'eq-sensor-kit']

const iconFor = (id: string) => (id.startsWith('eq-ipad') ? '📱' : id.startsWith('eq-sensor-kit') ? '🧰' : '🏷️')

/** Counting starts from this time; "Start over" moves it to now. */
const SINCE_KEY = 'asl-counter-since-v1'

function readSince(): number {
  const v = Number(localStorage.getItem(SINCE_KEY))
  return Number.isFinite(v) ? v : 0
}

interface Row {
  item: Equipment
  ins: number
  outs: number
  last: string | null
}

/**
 * A big, simple board for a live demo: each scan of a tag in quick mode
 * lends the item (it goes out) and the next scan brings it back (it comes in).
 * The counts come from the same scan log as the rest of LabTrack.
 */
export function LabTrackCounterPage() {
  const {
    lang,
    events,
    loans,
    tags,
    mode,
    setMode,
    messages,
    lastScan,
    lastUnknownUid,
    linkTag,
    handleScan,
    nameOf,
    readerStatus,
    connectReader,
    disconnectReader,
  } = useLabTrack()
  const L = (sq: string, en: string) => (lang === 'en' ? en : sq)
  const [since, setSince] = useState(readSince)

  // One scan out, the next scan back in.
  useEffect(() => {
    if (mode !== 'quick') setMode('quick')
  }, [mode, setMode])

  const tagOf = useMemo(() => {
    const m = new Map<string, string>()
    for (const [uid, item] of tags) m.set(item.id, uid)
    return m
  }, [tags])

  const rows = useMemo<Row[]>(() => {
    const withRealTag = equipment.filter((e) => {
      const uid = tagOf.get(e.id)
      return uid && !isPlaceholderTag(uid)
    })
    const shown = [
      ...FEATURED.map((id) => equipment.find((e) => e.id === id)).filter((e): e is Equipment => !!e),
      ...withRealTag.filter((e) => !FEATURED.includes(e.id)),
    ]
    return shown.map((item) => {
      let ins = 0
      let outs = 0
      let last: string | null = null
      for (const ev of events) {
        if (ev.type !== 'checkout_scan' && ev.type !== 'return_scan') continue
        if (ev.equipmentId !== item.id || Date.parse(ev.at) < since) continue
        if (ev.type === 'return_scan') ins++
        else outs++
        if (!last || ev.at > last) last = ev.at
      }
      return { item, ins, outs, last }
    })
  }, [events, tagOf, since])

  const recent = useMemo(
    () =>
      events
        .filter(
          (ev): ev is CheckoutScanEvent | ReturnScanEvent =>
            (ev.type === 'checkout_scan' || ev.type === 'return_scan') && Date.parse(ev.at) >= since,
        )
        .sort((a, b) => (a.at < b.at ? 1 : -1))
        .slice(0, 8),
    [events, since],
  )

  const lastMsg = messages[messages.length - 1]
  const recentlyScanned = (uid: string | undefined) =>
    !!uid && !!lastScan && lastScan.uid === uid.toUpperCase() && Date.now() - lastScan.at < 2500

  function startOver() {
    const now = Date.now()
    localStorage.setItem(SINCE_KEY, String(now))
    setSince(now)
  }

  return (
    <div className="container lt-page counter-page">
      <div className="counter-head">
        <div>
          <h1>{L('Numëruesi live', 'Live counter')}</h1>
          <p className="muted">
            {L(
              'Skano etiketën: skanimi i parë = DOLI nga laboratori, skanimi tjetër = HYRI përsëri.',
              'Scan the tag: first scan = went OUT of the lab, next scan = came back IN.',
            )}
          </p>
        </div>
        <div className={`lt-reader lt-reader-${readerStatus}`}>
          <span className="lt-reader-dot" aria-hidden />
          <span>
            {readerStatus === 'connected'
              ? L('Lexuesi RFID i lidhur', 'RFID reader connected')
              : readerStatus === 'unsupported'
                ? L('Përdor Chrome ose Edge', 'Use Chrome or Edge')
                : readerStatus === 'connecting'
                  ? L('Duke u lidhur…', 'Connecting…')
                  : L('Lexuesi nuk është i lidhur', 'Reader not connected')}
          </span>
          {readerStatus === 'connected' ? (
            <button type="button" className="btn btn-secondary btn-sm" onClick={disconnectReader}>
              {L('Shkëput', 'Disconnect')}
            </button>
          ) : (
            readerStatus !== 'unsupported' && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={connectReader}
                disabled={readerStatus === 'connecting'}
              >
                {L('Lidh lexuesin', 'Connect reader')}
              </button>
            )
          )}
        </div>
      </div>

      {lastMsg && <div className={`counter-msg ${lastMsg.ok ? 'ok' : 'bad'}`}>{lastMsg.text}</div>}

      <div className="counter-grid">
        {rows.map(({ item, ins, outs, last }) => {
          const uid = tagOf.get(item.id)
          const hasTag = !!uid && !isPlaceholderTag(uid)
          const loan = openLoanFor(loans, item.id)
          const out = loan?.status === 'active'
          return (
            <section
              key={item.id}
              className={`counter-card ${out ? 'is-out' : 'is-in'} ${recentlyScanned(uid) ? 'flash' : ''}`}
            >
              <div className="counter-title">
                <span className="counter-icon" aria-hidden>
                  {iconFor(item.id)}
                </span>
                <h2>{pick(lang, item.name)}</h2>
              </div>

              <div className="counter-status">
                {out
                  ? L(`JASHTË · te ${nameOf(loan.studentId)}`, `OUT · with ${nameOf(loan.studentId)}`)
                  : L('NË LABORATOR', 'IN THE LAB')}
              </div>

              <div className="counter-nums">
                <div>
                  <strong>{ins}</strong>
                  <span>{L('herë hyri', 'times in')}</span>
                </div>
                <div>
                  <strong>{outs}</strong>
                  <span>{L('herë doli', 'times out')}</span>
                </div>
              </div>

              <p className="muted counter-last">
                {last ? `${L('Skanimi i fundit', 'Last scan')}: ${formatDateTime(lang, last)}` : L('Ende pa skanime', 'No scans yet')}
              </p>

              {hasTag ? (
                <p className="counter-tag">
                  RFID: <code>{uid}</code>
                </p>
              ) : (
                <div className="counter-link">
                  {lastUnknownUid ? (
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => linkTag(item.id, lastUnknownUid)}>
                      {L(`Lidh etiketën ${lastUnknownUid} me këtë`, `Link tag ${lastUnknownUid} to this`)}
                    </button>
                  ) : (
                    <span className="muted">
                      {L('Pa etiketë RFID: skano një etiketë të re, pastaj lidhe këtu.', 'No RFID tag yet: scan a new tag, then link it here.')}
                    </span>
                  )}
                </div>
              )}

              {uid && (
                <button type="button" className="counter-sim" onClick={() => handleScan(uid, 'simulated')}>
                  {L('Simulo një skanim', 'Simulate a scan')}
                </button>
              )}
            </section>
          )
        })}
      </div>

      <section className="panel counter-log">
        <div className="counter-log-head">
          <h2>{L('Lëvizjet e fundit', 'Latest movements')}</h2>
          <button type="button" className="btn btn-secondary btn-sm" onClick={startOver}>
            {L('Fillo numërimin nga zero', 'Start counting from zero')}
          </button>
        </div>
        {recent.length === 0 ? (
          <p className="muted">{L('Asnjë lëvizje ende.', 'No movements yet.')}</p>
        ) : (
          <ul>
            {recent.map((ev) => {
              const item = equipment.find((e) => e.id === ev.equipmentId)
              const inside = ev.type === 'return_scan'
              return (
                <li key={ev.id}>
                  <span className={inside ? 'arrow in' : 'arrow out'}>{inside ? '⬅ ' + L('HYRI', 'IN') : '➡ ' + L('DOLI', 'OUT')}</span>
                  <strong>{item ? pick(lang, item.name) : ev.equipmentId}</strong>
                  <span className="muted">{formatDateTime(lang, ev.at)}</span>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
