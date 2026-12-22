import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useLabTrack } from '../hooks/useLabTrack'
import { useNfcReader } from '../hooks/useNfcReader'
import { getEquipment } from '../data/labtrack/equipment'
import { formatDate, formatDateTime, pick } from '../data/labtrack/i18n'
import type { CheckoutScanEvent, ReturnScanEvent } from '../types/labtrack'

const iconFor = (id: string) => (id.startsWith('eq-ipad') ? '📱' : id.startsWith('eq-sensor-kit') ? '🧰' : '🏷️')

/**
 * The student's own scan station: take a Sensor Kit or an iPad by scanning
 * its card, on the lab laptop's RC522 or with the phone's NFC. The scans go
 * into the same log the professor's counter reads, so they show up there live.
 */
export function StudentTakePage() {
  const { lang, me, loans, events, messages, handleScan, readerStatus, readerError, connectReader, disconnectReader } =
    useLabTrack()
  const L = (sq: string, en: string) => (lang === 'en' ? en : sq)
  const nfc = useNfcReader((uid) => handleScan(uid, 'nfc'))

  const mine = loans.filter((l) => l.studentId === me.id && l.status === 'active')
  const myMoves = useMemo(() => {
    const myLoanIds = new Set(loans.filter((l) => l.studentId === me.id).map((l) => l.id))
    return events
      .filter(
        (e): e is CheckoutScanEvent | ReturnScanEvent =>
          (e.type === 'checkout_scan' || e.type === 'return_scan') && myLoanIds.has(e.loanId),
      )
      .sort((a, b) => (a.at < b.at ? 1 : -1))
      .slice(0, 6)
  }, [events, loans, me.id])

  const lastMsg = messages[0]

  return (
    <div className="container lt-page take-page">
      <h1>{L('Merr pajisjen', 'Take an item')}</h1>
      <p className="muted take-lead">
        {L(
          'Afro kartën e Sensor Kit-it ose të iPad-it. Skanimi i parë: e merr ti. Skanimi tjetër: e kthen. Profesoresha e sheh menjëherë te Numëruesi.',
          'Hold the card of the Sensor Kit or the iPad. First scan: you take it. Next scan: you return it. The professor sees it at once on the Counter.',
        )}
      </p>

      {lastMsg && <div className={`counter-msg ${lastMsg.ok ? 'ok' : 'bad'} take-msg`}>{lastMsg.text}</div>}

      <div className="take-ways">
        <section className="panel take-way">
          <h2>💻 {L('Lexuesi RFID i laboratorit', "The lab's RFID reader")}</h2>
          <p className="muted">
            {L(
              'Në laptopin e laboratorit, me RC522 të lidhur me USB (Chrome ose Edge).',
              'On the lab laptop, with the RC522 on USB (Chrome or Edge).',
            )}
          </p>
          <div className={`lt-reader lt-reader-${readerStatus}`}>
            <span className="lt-reader-dot" aria-hidden />
            <span>
              {readerStatus === 'connected'
                ? L('I lidhur: afro kartën', 'Connected: hold the card')
                : readerStatus === 'unsupported'
                  ? L('Ky shfletues nuk e lexon USB-në', 'This browser cannot use USB')
                  : readerStatus === 'connecting'
                    ? L('Duke u lidhur…', 'Connecting…')
                    : readerStatus === 'error'
                      ? L('Lidhja dështoi', 'Connection failed')
                      : L('Jo i lidhur', 'Not connected')}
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
                  onClick={() => connectReader()}
                  disabled={readerStatus === 'connecting'}
                >
                  {L('Lidh lexuesin', 'Connect reader')}
                </button>
              )
            )}
          </div>
          {readerStatus === 'error' && readerError?.kind === 'busy' && (
            <p className="take-hint">
              {L(
                'Porti është i zënë: mbyll Arduino IDE (Serial Monitor) dhe skedat e tjera me këtë faqe, pastaj provo përsëri.',
                'The port is busy: close the Arduino IDE (Serial Monitor) and other tabs with this site, then try again.',
              )}
            </p>
          )}
        </section>

        <section className="panel take-way">
          <h2>📱 {L('Telefoni im (NFC)', 'My phone (NFC)')}</h2>
          <p className="muted">
            {L(
              'Me Chrome në Android. iPhone nuk e lejon NFC-në në shfletues.',
              'With Chrome on Android. iPhone does not allow NFC in the browser.',
            )}
          </p>
          {nfc.status === 'unsupported' ? (
            <p className="take-hint">
              {L(
                'Ky pajisje/shfletues nuk ka NFC për uebin. Përdor lexuesin e laboratorit.',
                'This device or browser has no web NFC. Use the lab reader.',
              )}
            </p>
          ) : (
            <div className={`lt-reader lt-reader-${nfc.status === 'scanning' ? 'connected' : nfc.status === 'idle' ? 'disconnected' : 'error'}`}>
              <span className="lt-reader-dot" aria-hidden />
              <span>
                {nfc.status === 'scanning'
                  ? L('Duke dëgjuar: afro kartën te shpina e telefonit', 'Listening: hold the card to the back of the phone')
                  : nfc.status === 'starting'
                    ? L('Duke nisur…', 'Starting…')
                    : nfc.status === 'denied'
                      ? L('Leja për NFC u refuzua', 'NFC permission was denied')
                      : nfc.status === 'error'
                        ? L('NFC nuk u nis: a është NFC i ndezur?', 'NFC did not start: is NFC turned on?')
                        : L('NFC i ndalur', 'NFC stopped')}
              </span>
              {nfc.status === 'scanning' ? (
                <button type="button" className="btn btn-secondary btn-sm" onClick={nfc.stop}>
                  {L('Ndalo', 'Stop')}
                </button>
              ) : (
                <button type="button" className="btn btn-primary btn-sm" onClick={() => void nfc.start()}>
                  {L('Skano me telefon', 'Scan with phone')}
                </button>
              )}
            </div>
          )}
          {nfc.unreadable > 0 && (
            <p className="take-hint">
              {L(
                'Telefoni e pa kartën por nuk e lexoi (disa telefona nuk i lexojnë kartat MIFARE Classic). Përdor lexuesin e laboratorit.',
                'The phone saw the card but could not read it (some phones cannot read MIFARE Classic cards). Use the lab reader.',
              )}
            </p>
          )}
        </section>
      </div>

      <section className="panel">
        <h2>{L('Pajisjet që i ke tani', 'Items you have now')}</h2>
        {mine.length === 0 ? (
          <p className="muted">{L('Asnjë. Skano një kartë për të marrë një pajisje.', 'None. Scan a card to take an item.')}</p>
        ) : (
          <ul className="take-mine">
            {mine.map((loan) => {
              const item = getEquipment(loan.equipmentId)
              return (
                <li key={loan.id} className={loan.overdue ? 'is-late' : undefined}>
                  <span className="counter-icon" aria-hidden>
                    {iconFor(loan.equipmentId)}
                  </span>
                  <Link to={`/labtrack/item/${loan.equipmentId}`}>
                    <strong>{item ? pick(lang, item.name) : loan.equipmentId}</strong>
                  </Link>
                  <span className="muted">
                    {loan.overdue ? L('Me vonesë! Afati ishte ', 'Overdue! It was due ') : L('Ktheje deri më ', 'Bring it back by ')}
                    {formatDate(lang, loan.dueDate)}
                  </span>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {myMoves.length > 0 && (
        <section className="panel counter-log">
          <h2>{L('Lëvizjet e mia', 'My movements')}</h2>
          <ul>
            {myMoves.map((ev) => {
              const item = getEquipment(ev.equipmentId)
              const back = ev.type === 'return_scan'
              return (
                <li key={ev.id}>
                  <span className={back ? 'arrow in' : 'arrow out'}>{back ? '⬅ ' + L('E KTHEVA', 'RETURNED') : '➡ ' + L('E MORA', 'TOOK')}</span>
                  <strong>{item ? pick(lang, item.name) : ev.equipmentId}</strong>
                  <span className="muted">{formatDateTime(lang, ev.at)}</span>
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </div>
  )
}
