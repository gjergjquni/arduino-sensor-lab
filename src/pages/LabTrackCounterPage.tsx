import { useEffect, useMemo, useState } from 'react'
import { useLabTrack } from '../hooks/useLabTrack'
import { equipment, isPlaceholderTag } from '../data/labtrack/equipment'
import { formatDateTime, pick } from '../data/labtrack/i18n'
import { openLoanFor } from '../lib/labtrack'
import { BAUD_RATES, parseUidLine } from '../hooks/useRfidReader'
import type { CheckoutScanEvent, Equipment, ReturnScanEvent } from '../types/labtrack'

/** Always on the board, even before they have a real tag. */
const FEATURED = ['eq-ipad', 'eq-sensor-kit']

const iconFor = (id: string) => (id.startsWith('eq-ipad') ? '📱' : id.startsWith('eq-sensor-kit') ? '🧰' : '🏷️')

/** Counting starts from this time; "Start over" moves it to now. */
const SINCE_KEY = 'asl-counter-since-v1'
const BAUD_KEY = 'asl-counter-baud-v1'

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
    readerDiag,
    readerError,
  } = useLabTrack()
  const L = (sq: string, en: string) => (lang === 'en' ? en : sq)
  const [since, setSince] = useState(readSince)
  const [baud, setBaud] = useState<number>(() => Number(localStorage.getItem(BAUD_KEY)) || 9600)
  const [typed, setTyped] = useState('')
  const incoming = readerDiag.log.filter((l) => l.dir === 'in').slice(-12)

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

  const lastMsg = messages[0] // newest first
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
                  : readerStatus === 'error'
                    ? L('Lidhja dështoi', 'Connection failed')
                    : L('Lexuesi nuk është i lidhur', 'Reader not connected')}
          </span>
          {readerStatus === 'connected' ? (
            <button type="button" className="btn btn-secondary btn-sm" onClick={disconnectReader}>
              {L('Shkëput', 'Disconnect')}
            </button>
          ) : (
            readerStatus !== 'unsupported' && (
              <>
                <select
                  className="lt-select-sm"
                  value={baud}
                  aria-label={L('Shpejtësia (baud)', 'Speed (baud)')}
                  title={L('Duhet të jetë si Serial.begin(...) në sketch', 'Must match Serial.begin(...) in the sketch')}
                  onChange={(e) => {
                    setBaud(Number(e.target.value))
                    localStorage.setItem(BAUD_KEY, e.target.value)
                  }}
                >
                  {BAUD_RATES.map((b) => (
                    <option key={b} value={b}>
                      {b} baud
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => connectReader(baud)}
                  disabled={readerStatus === 'connecting'}
                >
                  {L('Lidh lexuesin', 'Connect reader')}
                </button>
              </>
            )
          )}
        </div>
      </div>

      {readerStatus === 'error' && readerError && (
        <div className="counter-help">
          <strong>
            {readerError.kind === 'busy'
              ? L('Porti është i zënë nga një program tjetër.', 'The port is busy: another program is using it.')
              : readerError.kind === 'lost'
                ? L('Lidhja me Arduino u ndërpre.', 'The connection to the Arduino was lost.')
                : L('Porti nuk u hap.', 'The port could not be opened.')}
          </strong>
          <ol>
            {readerError.kind === 'lost' ? (
              <>
                <li>{L('Kontrollo kabllon USB (mos e lëviz gjatë skanimit).', 'Check the USB cable (do not move it while scanning).')}</li>
                <li>{L('Mos bëj Upload nga Arduino IDE ndërsa faqja është e lidhur.', 'Do not Upload from the Arduino IDE while the page is connected.')}</li>
                <li>{L('Shtyp përsëri “Lidh lexuesin”.', 'Press “Connect reader” again.')}</li>
              </>
            ) : (
              <>
                <li>
                  {L(
                    'Në Arduino IDE mbyll skedën “Serial Monitor” (X) — ose mbylle krejt Arduino IDE.',
                    'In the Arduino IDE close the “Serial Monitor” tab (X) — or close the Arduino IDE completely.',
                  )}
                </li>
                <li>
                  {L(
                    'Mbyll edhe skedat e tjera të shfletuesit me këtë faqe: vetëm një skedë mund ta përdorë portin.',
                    'Close other browser tabs with this site: only one tab can use the port.',
                  )}
                </li>
                <li>
                  {L(
                    'Shtyp “Lidh lexuesin” dhe zgjidh portin e saktë (p.sh. COM8, ku është lidhur RC522), jo një Arduino tjetër.',
                    'Press “Connect reader” and pick the right port (e.g. COM8, where the RC522 is wired), not another Arduino.',
                  )}
                </li>
                <li>
                  {L(
                    'Nëse prapë nuk hapet: hiqe kabllon USB, prit 3 sekonda, vendose përsëri.',
                    'If it still fails: unplug the USB cable, wait 3 seconds, plug it back in.',
                  )}
                </li>
              </>
            )}
          </ol>
          <small className="muted">{readerError.message}</small>
        </div>
      )}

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

      <section className="panel counter-serial">
        <h2>{L('Çka po dërgon Arduino', 'What the Arduino is sending')}</h2>
        {readerStatus !== 'connected' ? (
          <p className="muted">
            {L(
              'Lidh lexuesin për të parë rreshtat. Mbyll Serial Monitor në Arduino IDE para se ta lidhësh.',
              'Connect the reader to see its lines. Close the Serial Monitor in the Arduino IDE first.',
            )}
          </p>
        ) : incoming.length === 0 ? (
          <p className="muted">
            {L(
              'Asgjë ende. Afro kartën te lexuesi. Nëse prapë s’vjen asgjë, kontrollo kabllon USB dhe portin e zgjedhur.',
              'Nothing yet. Hold a card on the reader. If still nothing, check the USB cable and the chosen port.',
            )}
          </p>
        ) : (
          <>
            <ol className="counter-serial-lines">
              {incoming.map((l) => {
                const uid = parseUidLine(l.text)
                return (
                  <li key={l.id} className={uid ? 'is-uid' : undefined}>
                    <code>{l.text}</code>
                    {uid && <span> → {tags.get(uid) ? pick(lang, tags.get(uid)!.name) : `UID ${uid}`}</span>}
                  </li>
                )
              })}
            </ol>
            {/[^\x09\x0A\x0D\x20-\x7E]/.test(incoming.map((l) => l.text).join('')) && (
              <p className="counter-msg bad">
                {L(
                  'Shkronja të çuditshme: shpejtësia nuk përputhet. Shkëput, zgjidh baud-in si te Serial.begin(...) në sketch dhe lidhe përsëri.',
                  'Garbled text: the speed does not match. Disconnect, pick the baud from Serial.begin(...) in the sketch, and connect again.',
                )}
              </p>
            )}
          </>
        )}
        <form
          className="counter-type"
          onSubmit={(e) => {
            e.preventDefault()
            const uid = parseUidLine(`UID:${typed}`) ?? typed.trim().toUpperCase()
            if (uid) handleScan(uid, 'manual')
            setTyped('')
          }}
        >
          <input
            className="search-input"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder={L('Pa lexues? Shkruaj UID, p.sh. EC F2 AE 89', 'No reader? Type a UID, e.g. EC F2 AE 89')}
            aria-label="UID"
          />
          <button type="submit" className="btn btn-secondary btn-sm">
            {L('Skano', 'Scan')}
          </button>
        </form>
      </section>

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
