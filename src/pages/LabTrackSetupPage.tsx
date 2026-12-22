import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import firmwareSource from '../../firmware/labtrack_reader/labtrack_reader.ino?raw'
import { useLabTrack } from '../hooks/useLabTrack'
import { backend } from '../lib/backend'
import { equipment, isPlaceholderTag } from '../data/labtrack/equipment'
import { getZone, zones } from '../data/labtrack/zones'
import { formatDateTime, pick } from '../data/labtrack/i18n'
import type { Bilingual, Lang, StationMode } from '../types/labtrack'
import { asset } from '../lib/base'

const STORE = 'asl-rfid-setup-v1'

interface SetupState {
  itemId: string
  zoneId: string
  manual: Record<string, boolean>
  open: string | null
}

const DEFAULT_ITEM = 'eq-sensor-kit'

function loadState(): SetupState {
  const item = equipment.find((e) => e.id === DEFAULT_ITEM) ?? equipment[0]
  const fallback: SetupState = { itemId: item.id, zoneId: item.homeZoneId, manual: {}, open: null }
  try {
    const v = JSON.parse(localStorage.getItem(STORE) ?? 'null') as Partial<SetupState> | null
    if (!v) return fallback
    return {
      itemId: equipment.some((e) => e.id === v.itemId) ? (v.itemId as string) : fallback.itemId,
      zoneId: zones.some((z) => z.id === v.zoneId) ? (v.zoneId as string) : fallback.zoneId,
      manual: v.manual ?? {},
      open: v.open ?? null,
    }
  } catch {
    return fallback
  }
}

const B = (sq: string, en: string): Bilingual => ({ sq, en })

/** RC522 header, left to right as printed on the board, and where each pin goes. */
const WIRING: { pin: string; to: string; color: string; colorName: Bilingual; note?: Bilingual }[] = [
  { pin: 'SDA', to: 'D10', color: '#eab308', colorName: B('i verdhë', 'yellow'), note: B('quhet edhe SS / NSS', 'also called SS / NSS') },
  { pin: 'SCK', to: 'D13', color: '#16a34a', colorName: B('i gjelbër', 'green') },
  { pin: 'MOSI', to: 'D11', color: '#2563eb', colorName: B('blu', 'blue') },
  { pin: 'MISO', to: 'D12', color: '#7c3aed', colorName: B('vjollcë', 'purple') },
  { pin: 'IRQ', to: '—', color: '#cbd5e1', colorName: B('pa lidhje', 'not connected'), note: B('lëre të lirë', 'leave it free') },
  { pin: 'GND', to: 'GND', color: '#1f2937', colorName: B('i zi', 'black') },
  { pin: 'RST', to: 'D9', color: '#f97316', colorName: B('portokalli', 'orange') },
  { pin: '3.3V', to: '3.3V', color: '#dc2626', colorName: B('i kuq', 'red'), note: B('JO 5V!', 'NOT 5V!') },
]

type StepState = 'done' | 'current' | 'todo'

export function LabTrackSetupPage() {
  const lt = useLabTrack()
  const {
    lang,
    tags,
    zoneTags,
    events,
    loans,
    mode,
    setMode,
    zoneId: stationZone,
    messages,
    lastScan,
    handleScan,
    linkTag,
    linkZoneTag,
    readerStatus,
    connectReader,
    disconnectReader,
    sendReaderCommand,
    readerDiag,
  } = lt
  const L = (sq: string, en: string) => (lang === 'en' ? en : sq)

  const [state, setState] = useState<SetupState>(loadState)
  const [manualUid, setManualUid] = useState('')
  useEffect(() => {
    localStorage.setItem(STORE, JSON.stringify(state))
  }, [state])

  // The station starts in "place in zone" mode on this page.
  useEffect(() => {
    if (mode === 'audit') setMode('zone')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const item = useMemo(
    () => [...tags.values()].find((e) => e.id === state.itemId) ?? equipment.find((e) => e.id === state.itemId)!,
    [tags, state.itemId],
  )
  const zone = getZone(state.zoneId)!
  const zoneUid = zoneTags.get(zone.id) ?? zone.tagUid
  const itemTagReal = !isPlaceholderTag(item.tagUid)
  const zoneTagReal = !isPlaceholderTag(zoneUid)

  // When the item got its real tag: everything after that counts for the trial.
  const linkAt = useMemo(() => {
    let at: string | null = null
    for (const ev of events) {
      if (ev.type === 'tag_assigned' && ev.equipmentId === item.id && !isPlaceholderTag(ev.tagUid)) {
        if (!at || ev.at > at) at = ev.at
      }
    }
    return at
  }, [events, item.id])

  const placed = !!linkAt && events.some((e) => e.type === 'zone_scan' && e.equipmentId === item.id && e.zoneId === zone.id && e.at >= linkAt)
  const trialLoan = useMemo(() => {
    if (!linkAt) return undefined
    return loans
      .filter((l) => l.equipmentId === item.id && l.createdAt >= linkAt)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
  }, [loans, item.id, linkAt])
  const backOnShelf =
    !!trialLoan?.returnedAt &&
    events.some((e) => e.type === 'zone_scan' && e.equipmentId === item.id && e.zoneId === zone.id && e.at > trialLoan.returnedAt!)

  const readerOk = readerStatus === 'connected' && !!readerDiag.firmware && readerDiag.chip === 'ok'
  const lastUid = lastScan?.uid ?? null
  const lastIsPlaceholder = !!lastUid && (isPlaceholderTag(lastUid) || lastUid.startsWith('LT-'))

  const manual = (id: string) => !!state.manual[id]
  const toggleManual = (id: string) => setState((s) => ({ ...s, manual: { ...s.manual, [id]: !s.manual[id] } }))

  const steps: { id: string; done: boolean; auto: boolean; title: string; body: ReactNode }[] = [
    {
      id: 'parts',
      done: manual('parts'),
      auto: false,
      title: L('Mblidh pjesët', 'Gather the parts'),
      body: <PartsStep lang={lang} />,
    },
    {
      id: 'wiring',
      done: manual('wiring'),
      auto: false,
      title: L('Lidh RC522 me Arduino-n', 'Wire the RC522 to the Arduino'),
      body: <WiringStep lang={lang} />,
    },
    {
      id: 'ide',
      done: manual('ide'),
      auto: false,
      title: L('Instalo Arduino IDE dhe librarinë MFRC522', 'Install the Arduino IDE and the MFRC522 library'),
      body: <IdeStep lang={lang} />,
    },
    {
      id: 'upload',
      done: manual('upload'),
      auto: false,
      title: L('Ngarko sketch-in LabTrack në Arduino', 'Upload the LabTrack sketch to the Arduino'),
      body: <UploadStep lang={lang} />,
    },
    {
      id: 'monitor',
      done: manual('monitor'),
      auto: false,
      title: L('Provoje në Serial Monitor', 'Test it in the Serial Monitor'),
      body: <MonitorStep lang={lang} />,
    },
    {
      id: 'connect',
      done: readerOk,
      auto: true,
      title: L('Lidhe lexuesin me faqen', 'Connect the reader to the website'),
      body: (
        <ConnectStep
          lang={lang}
          status={readerStatus}
          diag={readerDiag}
          onConnect={() => connectReader()}
          onDisconnect={disconnectReader}
          onCommand={sendReaderCommand}
        />
      ),
    },
    {
      id: 'zone',
      done: zoneTagReal,
      auto: true,
      title: L(`Karta e bardhë → rafti ${zone.code}`, `White card → shelf ${zone.code}`),
      body: (
        <>
          <p>
            {L(
              `Karta e bardhë bëhet “etiketa e raftit”. Ngjite me shirit dyanësh në buzën e përparme të raftit ${zone.code} (${pick(lang, zone.name)}), aty ku e arrin lehtë me lexues ose ku e afron lexuesin.`,
              `The white card becomes the “shelf tag”. Stick it with double-sided tape on the front edge of shelf ${zone.code} (${pick(lang, zone.name)}), where you can easily reach it with the reader or bring the reader to it.`,
            )}
          </p>
          <ol>
            <li>{L('Mbaje kartën e bardhë mbi lexues (1–3 cm, e sheshtë).', 'Hold the white card on the reader (1–3 cm, flat).')}</li>
            <li>{L('Lart djathtas shfaqet “Skanimi i fundit” me UID-në e saj.', 'On the right, “Last scan” shows its UID.')}</li>
            <li>{L(`Shtyp butonin poshtë për ta lidhur me raftin ${zone.code}.`, `Press the button below to link it to shelf ${zone.code}.`)}</li>
          </ol>
          <TagLinker
            lang={lang}
            current={zoneUid}
            currentReal={zoneTagReal}
            lastUid={lastIsPlaceholder ? null : lastUid}
            targetLabel={`${L('raftin', 'shelf')} ${zone.code}`}
            onLink={(uid) => linkZoneTag(zone.id, uid)}
          />
        </>
      ),
    },
    {
      id: 'item',
      done: itemTagReal,
      auto: true,
      title: L(`Etiketa blu → ${pick(lang, item.name)}`, `Blue tag → ${pick(lang, item.name)}`),
      body: (
        <>
          <p>
            {L(
              `Etiketa blu (çelësi) bëhet “etiketa e pajisjes”. Lidhe me një fije ose shirit te qeska/kutia e ${pick(lang, item.name)} që të mos ndahet prej saj.`,
              `The blue tag (key fob) becomes the “item tag”. Tie or tape it to the bag/box of the ${pick(lang, item.name)} so it never leaves it.`,
            )}
          </p>
          <ol>
            <li>{L('Mbaje etiketën blu mbi lexues.', 'Hold the blue tag on the reader.')}</li>
            <li>{L('Kontrollo që UID-ja është tjetër nga e kartës së bardhë.', 'Check the UID is different from the white card’s.')}</li>
            <li>{L('Shtyp butonin poshtë.', 'Press the button below.')}</li>
          </ol>
          <TagLinker
            lang={lang}
            current={item.tagUid}
            currentReal={itemTagReal}
            lastUid={lastIsPlaceholder ? null : lastUid}
            targetLabel={pick(lang, item.name)}
            onLink={(uid) => linkTag(item.id, uid)}
          />
        </>
      ),
    },
    {
      id: 'place',
      done: placed,
      auto: true,
      title: L(`Vendose pajisjen në raftin ${zone.code}`, `Put the item on shelf ${zone.code}`),
      body: (
        <>
          <p>
            {L(
              'Kështu regjistrohet ku ndodhet pajisja. Sa herë që e vendos diçka në raft, bën të njëjtat dy skanime.',
              'This records where the item is. Every time you put something on a shelf, you do the same two scans.',
            )}
          </p>
          <ModeButton lang={lang} mode={mode} target="zone" setMode={setMode} />
          <ol>
            <li>{L(`Skano kartën e bardhë të raftit → “Zona aktuale: ${zone.code}”.`, `Scan the shelf’s white card → “Current zone: ${zone.code}”.`)}</li>
            <li>{L('Skano etiketën blu → “… u vendos në …”.', 'Scan the blue tag → “… placed in …”.')}</li>
            <li>{L('Vendose qeskën në raft.', 'Put the bag on the shelf.')}</li>
          </ol>
          {placed && (
            <p className="rfid-ok">
              ✓ {L('Pajisja u regjistrua në raft.', 'The item is registered on the shelf.')}{' '}
              <Link to={`/labtrack?item=${encodeURIComponent(item.id)}`}>{L('Shiko në dollapin 3D →', 'See it in the 3D cabinet →')}</Link>
            </p>
          )}
        </>
      ),
    },
    {
      id: 'loan',
      done: backOnShelf,
      auto: true,
      title: L('Provo një huazim të plotë', 'Try a full loan'),
      body: (
        <LoanStep
          lang={lang}
          itemName={pick(lang, item.name)}
          zoneCode={zone.code}
          mode={mode}
          setMode={setMode}
          created={!!trialLoan}
          checkedOut={!!trialLoan?.checkedOutAt}
          returned={!!trialLoan?.returnedAt}
          backOnShelf={backOnShelf}
          demo={backend.mode === 'demo'}
          onAlert={() => sendReaderCommand('ALERT')}
          readerConnected={readerStatus === 'connected'}
        />
      ),
    },
    {
      id: 'next',
      done: manual('next'),
      auto: false,
      title: L('Pas provës: si ta zgjerosh', 'After the trial: how to scale it up'),
      body: <NextStep lang={lang} demo={backend.mode === 'demo'} />,
    },
  ]

  const firstOpen = steps.find((s) => !s.done)?.id ?? null
  const doneCount = steps.filter((s) => s.done).length
  const stepState = (i: number): StepState => (steps[i].done ? 'done' : steps[i].id === firstOpen ? 'current' : 'todo')
  const openId = state.open ?? firstOpen

  return (
    <div className="container lt-page rfid-page">
      <p className="breadcrumbs">
        <Link to="/labtrack/admin">LabTrack</Link> / {L('Konfigurimi RFID', 'RFID setup')}
      </p>
      <h1>{L('Konfigurimi RFID: nga kutia te huazimi i parë', 'RFID setup: from the box to the first loan')}</h1>
      <p className="muted rfid-lead">
        {L(
          'Ky udhëzues të çon hap pas hapi në një provë të vërtetë me një pajisje: lidh lexuesin RC522, ngarko kodin, jep kartës së bardhë një raft dhe etiketës blu një pajisje, pastaj bëj një huazim dhe kthim të plotë. Hapat me ⚡ kontrollohen vetë nga faqja.',
          'This guide takes you step by step through a real trial with one item: wire the RC522 reader, upload the code, give the white card a shelf and the blue tag an item, then do a full loan and return. Steps marked ⚡ are checked by the page itself.',
        )}
      </p>

      <div className="rfid-pick panel">
        <label>
          {L('Pajisja e provës', 'Trial item')}
          <select
            className="select-input"
            value={state.itemId}
            onChange={(e) => {
              const it = equipment.find((x) => x.id === e.target.value)
              setState((s) => ({ ...s, itemId: e.target.value, zoneId: it?.homeZoneId ?? s.zoneId }))
            }}
          >
            {equipment.map((e) => (
              <option key={e.id} value={e.id}>
                {pick(lang, e.name)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {L('Rafti (karta e bardhë)', 'Shelf (white card)')}
          <select className="select-input" value={state.zoneId} onChange={(e) => setState((s) => ({ ...s, zoneId: e.target.value }))}>
            {zones.map((z) => (
              <option key={z.id} value={z.id}>
                {z.code} · {pick(lang, z.name)}
              </option>
            ))}
          </select>
        </label>
        <div className="rfid-progress">
          <div className="rfid-progress-bar">
            <span style={{ width: `${(doneCount / steps.length) * 100}%` }} />
          </div>
          <span>
            {doneCount}/{steps.length} {L('hapa', 'steps')}
          </span>
        </div>
      </div>

      {backend.mode === 'demo' && (
        <p className="warning rfid-demo">
          {L(
            'Modaliteti demo: të dhënat ruhen vetëm në këtë shfletues. Për provën me një pajisje mjafton; bëje gjithë provën në këtë kompjuter dhe këtë shfletues. Për përdorim të vërtetë me studentët, shih hapin e fundit.',
            'Demo mode: data is saved in this browser only. That is fine for a one-item trial; do the whole trial on this computer and in this browser. For real use with students, see the last step.',
          )}
        </p>
      )}

      <div className="rfid-layout">
        <ol className="rfid-steps">
          {steps.map((s, i) => {
            const st = stepState(i)
            const open = openId === s.id
            return (
              <li key={s.id} className={`rfid-step ${st} ${open ? 'open' : ''}`}>
                <button
                  type="button"
                  className="rfid-step-head"
                  aria-expanded={open}
                  onClick={() => setState((p) => ({ ...p, open: open ? '__none' : s.id }))}
                >
                  <span className="rfid-step-num">{st === 'done' ? '✓' : i + 1}</span>
                  <span className="rfid-step-title">
                    {s.title} {s.auto && <span title={L('Kontrollohet automatikisht', 'Checked automatically')}>⚡</span>}
                  </span>
                  <span className="rfid-step-chev">{open ? '▾' : '▸'}</span>
                </button>
                {open && (
                  <div className="rfid-step-body">
                    {s.body}
                    {!s.auto && (
                      <label className="rfid-manual">
                        <input type="checkbox" checked={s.done} onChange={() => toggleManual(s.id)} />{' '}
                        {L('E kreva këtë hap', 'I did this step')}
                      </label>
                    )}
                    {s.done && i < steps.length - 1 && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => setState((p) => ({ ...p, open: steps[i + 1].id }))}
                      >
                        {L('Hapi tjetër →', 'Next step →')}
                      </button>
                    )}
                  </div>
                )}
              </li>
            )
          })}
        </ol>

        <aside className="rfid-live">
          <section className="panel">
            <h2>{L('Stacioni live', 'Live station')}</h2>
            <ReaderChips lang={lang} status={readerStatus} diag={readerDiag} />
            <div className="rfid-last">
              <span className="muted">{L('Skanimi i fundit', 'Last scan')}</span>
              <code>{lastUid ?? '—'}</code>
              {lastScan && (
                <span className="muted">
                  {formatDateTime(lang, new Date(lastScan.at).toISOString())} · {lastScan.source}
                </span>
              )}
            </div>
            <p className="rfid-mode">
              {L('Mënyra', 'Mode')}: <strong>{modeLabel(lang, mode)}</strong>
              {mode === 'zone' && (
                <>
                  {' '}
                  · {L('Zona', 'Zone')}: <strong>{stationZone ?? '—'}</strong>
                </>
              )}
            </p>
            <form
              className="lt-row"
              onSubmit={(e) => {
                e.preventDefault()
                if (manualUid.trim()) handleScan(manualUid, 'manual')
                setManualUid('')
              }}
            >
              <input
                className="search-input"
                value={manualUid}
                onChange={(e) => setManualUid(e.target.value)}
                placeholder={L('Pa lexues? Shkruaj një UID', 'No reader? Type a UID')}
                aria-label={L('UID manuale', 'Manual UID')}
              />
              <button type="submit" className="btn btn-secondary btn-sm" disabled={!manualUid.trim()}>
                {L('Skano', 'Scan')}
              </button>
            </form>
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
          <section className="panel">
            <h2>{L('Çfarë thotë Arduino', 'What the Arduino says')}</h2>
            <SerialLog lang={lang} lines={readerDiag.log} />
          </section>
        </aside>
      </div>
    </div>
  )
}

function modeLabel(lang: Lang, mode: StationMode) {
  const map: Record<StationMode, Bilingual> = {
    quick: B('Dalje / hyrje e shpejtë', 'Quick out / in'),
    zone: B('Vendos në zonë', 'Place in zone'),
    checkout: B('Huazim', 'Checkout'),
    return: B('Kthim', 'Return'),
    audit: B('Kontroll', 'Audit'),
  }
  return map[mode][lang]
}

function ModeButton({
  lang,
  mode,
  target,
  setMode,
}: {
  lang: Lang
  mode: StationMode
  target: StationMode
  setMode: (m: StationMode) => void
}) {
  const L = (sq: string, en: string) => (lang === 'en' ? en : sq)
  if (mode === target)
    return (
      <p className="rfid-ok">
        ✓ {L('Stacioni është në mënyrën', 'The station is in')} “{modeLabel(lang, target)}”
      </p>
    )
  return (
    <button type="button" className="btn btn-copper btn-sm rfid-mode-btn" onClick={() => setMode(target)}>
      {L('Kalo stacionin në', 'Switch the station to')} “{modeLabel(lang, target)}”
    </button>
  )
}

// ---------- Static steps ----------

type Part = {
  img: string[]
  name: [string, string]
  qty: string
  note: [string, string]
}

/** Pictures live in public/parts (KY-012 reuses the sensor library photo). */
const parts: Part[] = [
  {
    img: ['/parts/arduino-uno.jpg'],
    name: ['Arduino Uno (+ kabllo USB A–B)', 'Arduino Uno (+ USB A–B cable)'],
    qty: '1',
    note: ['Funksionon edhe një klon (CH340).', 'A clone (CH340) works too.'],
  },
  {
    img: ['/parts/rc522.svg'],
    name: ['Moduli RC522 (pllaka blu)', 'RC522 module (blue board)'],
    qty: '1',
    note: [
      '13.56 MHz. Zakonisht vjen me kartën e bardhë dhe etiketën blu.',
      '13.56 MHz. It usually comes with the white card and the blue tag.',
    ],
  },
  {
    img: ['/parts/mifare-card.svg'],
    name: ['Karta e bardhë (MIFARE)', 'White card (MIFARE)'],
    qty: '1',
    note: ['Do të shënojë raftin.', 'It will mark the shelf.'],
  },
  {
    img: ['/parts/key-fob.svg'],
    name: ['Etiketa blu (çelës)', 'Blue tag (key fob)'],
    qty: '1',
    note: ['Do të shënojë pajisjen.', 'It will mark the item.'],
  },
  {
    img: ['/parts/jumper-wires.svg'],
    name: ['Tela jumper mashkull–femër', 'Male–female jumper wires'],
    qty: '7',
    note: [
      'Nëse pinat e RC522 nuk janë salduar, duhen salduar më parë (ose përdor tela femër–femër me pinat e salduar).',
      'If the RC522 header pins are not soldered, solder them first.',
    ],
  },
  {
    img: ['/sensors/ky-012.png'],
    name: ['Buzzer KY-012 (opsional)', 'KY-012 buzzer (optional)'],
    qty: '1',
    note: [
      'Bën bip te çdo skanim dhe alarm te vonesat. Nga kiti i sensorëve.',
      'Beeps on every scan and alarms on overdue items. From the sensor kit.',
    ],
  },
  {
    img: ['/parts/red-led.svg'],
    name: ['LED i kuq + rezistor 220 Ω (opsional)', 'Red LED + 220 Ω resistor (optional)'],
    qty: '1',
    note: ['Ndizet bashkë me alarmin.', 'Lights up with the alarm.'],
  },
  {
    img: ['/parts/laptop.svg'],
    name: ['Laptop me Chrome ose Edge', 'Laptop with Chrome or Edge'],
    qty: '1',
    note: [
      'Firefox dhe Safari nuk e kanë Web Serial: lexuesi nuk lidhet aty.',
      'Firefox and Safari do not have Web Serial: the reader will not connect there.',
    ],
  },
  {
    img: ['/parts/tape-bag.svg'],
    name: ['Shirit dyanësh, qeskë me zinxhir', 'Double-sided tape, zip bag'],
    qty: '—',
    note: [
      'Për kartën te rafti dhe etiketën te pajisja.',
      'For the card on the shelf and the tag on the item.',
    ],
  },
]

function PartsStep({ lang }: { lang: Lang }) {
  const L = (sq: string, en: string) => (lang === 'en' ? en : sq)
  return (
    <>
      <table className="pin-table rfid-table rfid-parts">
        <thead>
          <tr>
            <th>{L('Si duket', 'Looks like')}</th>
            <th>{L('Pjesa', 'Part')}</th>
            <th>{L('Sa', 'Qty')}</th>
            <th>{L('Shënim', 'Note')}</th>
          </tr>
        </thead>
        <tbody>
          {parts.map((p) => {
            const name = L(p.name[0], p.name[1])
            return (
              <tr key={p.img[0]}>
                <td className="rfid-part-img">
                  {p.img.map((src) => (
                    <img key={src} src={asset(src)} alt={name} loading="lazy" />
                  ))}
                </td>
                <td>{name}</td>
                <td>{p.qty}</td>
                <td>{L(p.note[0], p.note[1])}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="muted" style={{ fontSize: '0.8rem' }}>
        {L(
          'Foto e Arduino Uno: SparkFun Electronics, Wikimedia Commons, CC BY 2.0. Figurat e tjera janë vizatime të thjeshta.',
          'Arduino Uno photo: SparkFun Electronics, Wikimedia Commons, CC BY 2.0. The other pictures are simple drawings.',
        )}
      </p>
      <p className="muted">
        {L(
          'Kujdes: etiketat 125 kHz (EM4100, shpesh të verdha ose të zeza “125KHz”) nuk lexohen nga RC522. Kur të blini më shumë, kërkoni “MIFARE Classic 1K” ose “NTAG213/215”, 13.56 MHz.',
          'Careful: 125 kHz tags (EM4100, often marked “125KHz”) are not read by the RC522. When you buy more, look for “MIFARE Classic 1K” or “NTAG213/215”, 13.56 MHz.',
        )}
      </p>
    </>
  )
}

function WiringStep({ lang }: { lang: Lang }) {
  const L = (sq: string, en: string) => (lang === 'en' ? en : sq)
  return (
    <>
      <p className="warning">
        ⚠{' '}
        {L(
          'RC522 punon me 3.3V. Mos e lidh pinin 3.3V të tij me 5V të Arduino-s: mund të digjet. Shkëput USB-në gjatë lidhjes.',
          'The RC522 runs on 3.3V. Do not connect its 3.3V pin to the Arduino 5V: it can burn out. Unplug USB while wiring.',
        )}
      </p>
      <WiringDiagram lang={lang} />
      <table className="pin-table rfid-table">
        <thead>
          <tr>
            <th>RC522</th>
            <th>Arduino Uno</th>
            <th>{L('Ngjyra e sugjeruar', 'Suggested colour')}</th>
            <th>{L('Shënim', 'Note')}</th>
          </tr>
        </thead>
        <tbody>
          {WIRING.map((w) => (
            <tr key={w.pin}>
              <td>
                <code>{w.pin}</code>
              </td>
              <td>
                <code>{w.to}</code>
              </td>
              <td>
                <span className="sim-wire-dot" style={{ background: w.color }} /> {w.colorName[lang]}
              </td>
              <td>{w.note?.[lang] ?? ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h3>{L('Opsionale: buzzer dhe LED', 'Optional: buzzer and LED')}</h3>
      <ul>
        <li>{L('KY-012 buzzer: S → D8, − → GND (pini i mesëm mund të mbetet i lirë).', 'KY-012 buzzer: S → D8, − → GND (the middle pin can stay free).')}</li>
        <li>{L('LED i kuq: D7 → rezistor 220 Ω → këmba e gjatë e LED-it; këmba e shkurtër → GND.', 'Red LED: D7 → 220 Ω resistor → long LED leg; short leg → GND.')}</li>
        <li>
          {L('GND e Arduino-s ka tre pina; mund të përdorësh cilindo. Ose përdor shinën − të breadboard-it për të ndarë GND.', 'The Arduino has three GND pins; any works. Or use the breadboard − rail to share GND.')}
        </li>
      </ul>
      <p className="muted">
        {L(
          'Pinat D11, D12, D13 janë SPI-ja e Uno-s dhe nuk mund të ndryshohen. D9 dhe D10 mund të ndryshohen te kodi (RST_PIN, SS_PIN).',
          'D11, D12 and D13 are the Uno’s SPI pins and cannot change. D9 and D10 can be changed in the code (RST_PIN, SS_PIN).',
        )}
      </p>
    </>
  )
}

function WiringDiagram({ lang }: { lang: Lang }) {
  const rowH = 30
  const top = 40
  return (
    <svg className="rfid-diagram" viewBox="0 0 560 300" role="img" aria-label={lang === 'en' ? 'RC522 to Arduino Uno wiring' : 'Lidhja RC522 me Arduino Uno'}>
      <rect x="20" y="20" width="150" height="260" rx="10" fill="#1d4ed8" />
      <text x="95" y="275" textAnchor="middle" fill="#dbeafe" fontSize="13" fontWeight="700">
        RC522
      </text>
      <rect x="390" y="20" width="150" height="260" rx="10" fill="#00878f" />
      <text x="465" y="275" textAnchor="middle" fill="#e0f2f1" fontSize="13" fontWeight="700">
        Arduino Uno
      </text>
      {WIRING.map((w, i) => {
        const y = top + i * rowH
        return (
          <g key={w.pin}>
            <circle cx="160" cy={y} r="5" fill="#fbbf24" />
            <text x="148" y={y + 4} textAnchor="end" fill="white" fontSize="13" fontFamily="monospace">
              {w.pin}
            </text>
            {w.to !== '—' && (
              <>
                <path d={`M 165 ${y} C 280 ${y}, 290 ${y}, 395 ${y}`} stroke={w.color} strokeWidth="4" fill="none" strokeLinecap="round" />
                <circle cx="400" cy={y} r="5" fill="#fbbf24" />
                <text x="412" y={y + 4} fill="white" fontSize="13" fontFamily="monospace">
                  {w.to}
                </text>
              </>
            )}
          </g>
        )
      })}
    </svg>
  )
}

function IdeStep({ lang }: { lang: Lang }) {
  const L = (sq: string, en: string) => (lang === 'en' ? en : sq)
  return (
    <ol>
      <li>
        {L('Shkarko dhe instalo Arduino IDE 2 nga', 'Download and install Arduino IDE 2 from')}{' '}
        <a href="https://www.arduino.cc/en/software" target="_blank" rel="noreferrer">
          arduino.cc/en/software
        </a>
        .
      </li>
      <li>
        {L(
          'Lidhe Arduino-n me USB. Nëse te Tools → Port nuk shfaqet asnjë port (shpesh me klone CH340 në Windows/Mac), instalo driver-in CH340 dhe rinise kompjuterin.',
          'Plug the Arduino in over USB. If no port shows under Tools → Port (common with CH340 clones on Windows/Mac), install the CH340 driver and restart the computer.',
        )}
      </li>
      <li>
        {L('Hap', 'Open')} <strong>Tools → Manage Libraries…</strong> ({L('ose ikona e librave majtas', 'or the books icon on the left')}).
      </li>
      <li>
        {L('Kërko', 'Search for')} <code>MFRC522</code> {L('dhe instalo', 'and install')} <strong>“MFRC522” by GithubCommunity</strong>{' '}
        ({L('versioni 1.4.x', 'version 1.4.x')}).
      </li>
      <li className="warning">
        {L('Mos instalo “MFRC522v2”: ka komanda të tjera dhe sketch-i nuk kompilohet.', 'Do not install “MFRC522v2”: it has different commands and the sketch will not compile.')}
      </li>
    </ol>
  )
}

function UploadStep({ lang }: { lang: Lang }) {
  const L = (sq: string, en: string) => (lang === 'en' ? en : sq)
  const [copied, setCopied] = useState(false)
  const download = () => {
    const url = URL.createObjectURL(new Blob([firmwareSource], { type: 'text/plain' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'labtrack_reader.ino'
    a.click()
    URL.revokeObjectURL(url)
  }
  return (
    <>
      <div className="lt-row" style={{ marginBottom: '0.75rem' }}>
        <button type="button" className="btn btn-primary btn-sm" onClick={download}>
          ⬇ {L('Shkarko labtrack_reader.ino', 'Download labtrack_reader.ino')}
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => {
            void navigator.clipboard?.writeText(firmwareSource).then(() => setCopied(true))
          }}
        >
          {copied ? L('✓ U kopjua', '✓ Copied') : L('Kopjo kodin', 'Copy the code')}
        </button>
      </div>
      <ol>
        <li>
          {L(
            'Krijo një dosje me emrin labtrack_reader dhe vendos skedarin brenda saj (Arduino IDE kërkon që dosja dhe skedari të kenë të njëjtin emër). Hape me dy klikime. Ose: File → New Sketch, fshi gjithçka dhe ngjit kodin.',
            'Make a folder named labtrack_reader and put the file inside it (the Arduino IDE needs the folder and file to share a name). Double-click to open it. Or: File → New Sketch, delete everything and paste the code.',
          )}
        </li>
        <li>
          <strong>Tools → Board → Arduino AVR Boards → Arduino Uno</strong>
        </li>
        <li>
          <strong>Tools → Port</strong> → {L('porti i Arduino-s', 'the Arduino port')} (Windows: <code>COM3</code>, <code>COM4</code>…; Mac:{' '}
          <code>/dev/cu.usbserial…</code> {L('ose', 'or')} <code>/dev/cu.usbmodem…</code>)
        </li>
        <li>
          {L('Shtyp', 'Press')} <strong>→ Upload</strong>. {L('Pas pak sekondash poshtë shfaqet', 'After a few seconds the bottom shows')}{' '}
          <code>Done uploading</code>.
        </li>
      </ol>
      <details className="rfid-trouble">
        <summary>{L('Probleme me ngarkimin', 'Upload problems')}</summary>
        <ul>
          <li>
            <code>MFRC522.h: No such file or directory</code> → {L('libraria nuk është instaluar (hapi 3).', 'the library is not installed (step 3).')}
          </li>
          <li>
            <code>avrdude: … not in sync</code> / <code>programmer is not responding</code> →{' '}
            {L('porti ose bordi i gabuar; provo portin tjetër ose kabllo tjetër USB (disa kabllo janë vetëm për karikim).', 'wrong port or board; try the other port or another USB cable (some cables only charge).')}
          </li>
          <li>
            <code>Access denied</code> / <code>Port busy</code> →{' '}
            {L('mbyll Serial Monitor dhe faqen LabTrack nëse e ke lidhur, pastaj provo sërish.', 'close the Serial Monitor and the LabTrack page if connected, then try again.')}
          </li>
        </ul>
      </details>
      <details className="rfid-trouble">
        <summary>{L('Shiko kodin', 'View the code')}</summary>
        <pre className="rfid-code">{firmwareSource}</pre>
      </details>
    </>
  )
}

function MonitorStep({ lang }: { lang: Lang }) {
  const L = (sq: string, en: string) => (lang === 'en' ? en : sq)
  return (
    <>
      <ol>
        <li>
          {L('Hap', 'Open')} <strong>Tools → Serial Monitor</strong> {L('dhe zgjidh', 'and choose')} <code>9600 baud</code>.
        </li>
        <li>{L('Shtyp butonin RESET të Arduino-s. Duhet të shohësh:', 'Press the Arduino RESET button. You should see:')}</li>
      </ol>
      <pre className="rfid-code">{`READY LabTrack v2
RC522:OK 0x92`}</pre>
      <ol start={3}>
        <li>{L('Afro kartën e bardhë te lexuesi. Shfaqet një rresht si:', 'Bring the white card to the reader. A line like this appears:')}</li>
      </ol>
      <pre className="rfid-code">UID:A3F29C1B</pre>
      <ol start={4}>
        <li>{L('Provo edhe etiketën blu: duhet të ketë UID tjetër.', 'Try the blue tag too: it must have a different UID.')}</li>
        <li className="warning">
          <strong>{L('Mbyll Serial Monitor-in para hapit tjetër.', 'Close the Serial Monitor before the next step.')}</strong>{' '}
          {L('Vetëm një program mund ta përdorë portin USB në një kohë.', 'Only one program can use the USB port at a time.')}
        </li>
      </ol>
      <details className="rfid-trouble" open>
        <summary>{L('Nëse nuk funksionon', 'If it does not work')}</summary>
        <table className="pin-table rfid-table">
          <tbody>
            <tr>
              <td>
                <code>RC522:NOT_FOUND 0x00</code> {L('ose', 'or')} <code>0xFF</code>
              </td>
              <td>
                {L(
                  'Arduino nuk flet me RC522. Kontrollo SDA→D10, SCK→D13, MOSI→D11, MISO→D12, 3.3V dhe GND. Pinat e saldimit të RC522 duhet të jenë të salduar mirë: telat thjesht të futur në vrima nuk mjaftojnë.',
                  'The Arduino cannot talk to the RC522. Check SDA→D10, SCK→D13, MOSI→D11, MISO→D12, 3.3V and GND. The RC522 header must be properly soldered: wires just pushed through the holes are not enough.',
                )}
              </td>
            </tr>
            <tr>
              <td>{L('Nuk shfaqet asgjë', 'Nothing shows')}</td>
              <td>{L('Kontrollo që shpejtësia është 9600 baud dhe porti i duhur; shtyp RESET.', 'Check the speed is 9600 baud and the port is right; press RESET.')}</td>
            </tr>
            <tr>
              <td>{L('Shkronja të çuditshme', 'Garbled characters')}</td>
              <td>{L('Shpejtësia e gabuar: zgjidh 9600 baud.', 'Wrong speed: choose 9600 baud.')}</td>
            </tr>
            <tr>
              <td>{L('RC522:OK, por asnjë UID', 'RC522:OK but no UID')}</td>
              <td>
                {L(
                  'Mbaje kartën të sheshtë, 1–3 cm mbi pllakë, për një sekondë. Largo metalet. Sigurohu që karta është 13.56 MHz (jo 125 kHz).',
                  'Hold the card flat, 1–3 cm above the board, for a second. Keep metal away. Make sure the card is 13.56 MHz (not 125 kHz).',
                )}
              </td>
            </tr>
            <tr>
              <td>{L('Funksionon një herë, pastaj ndalet', 'Works once, then stops')}</td>
              <td>{L('Zakonisht rryma: përdor 3.3V (jo 5V) dhe kontrollo GND.', 'Usually power: use 3.3V (not 5V) and check GND.')}</td>
            </tr>
          </tbody>
        </table>
      </details>
    </>
  )
}

function ReaderChips({ lang, status, diag }: { lang: Lang; status: string; diag: ReturnType<typeof useLabTrack>['readerDiag'] }) {
  const L = (sq: string, en: string) => (lang === 'en' ? en : sq)
  const port = status === 'connected'
  return (
    <ul className="rfid-chips">
      <li className={port ? 'ok' : status === 'error' ? 'bad' : ''}>
        {port ? '✓' : '○'} {L('Porti USB', 'USB port')}
      </li>
      <li className={diag.firmware ? 'ok' : ''}>
        {diag.firmware ? '✓' : '○'} {L('Sketch-i', 'Sketch')} {diag.firmware ? `(${diag.firmware})` : ''}
      </li>
      <li className={diag.chip === 'ok' ? 'ok' : diag.chip === 'missing' ? 'bad' : ''}>
        {diag.chip === 'ok' ? '✓' : diag.chip === 'missing' ? '✕' : '○'} RC522 {diag.chipVersion ? `(${diag.chipVersion})` : ''}
      </li>
    </ul>
  )
}

function ConnectStep({
  lang,
  status,
  diag,
  onConnect,
  onDisconnect,
  onCommand,
}: {
  lang: Lang
  status: string
  diag: ReturnType<typeof useLabTrack>['readerDiag']
  onConnect: () => void
  onDisconnect: () => void
  onCommand: (c: 'OK' | 'ALERT' | 'PING' | 'TEST') => void
}) {
  const L = (sq: string, en: string) => (lang === 'en' ? en : sq)
  if (status === 'unsupported') {
    return (
      <p className="warning">
        {L(
          'Ky shfletues nuk e ka Web Serial. Hape këtë faqe në Google Chrome ose Microsoft Edge në kompjuter (jo në telefon).',
          'This browser has no Web Serial. Open this page in Google Chrome or Microsoft Edge on a computer (not a phone).',
        )}
      </p>
    )
  }
  return (
    <>
      <ol>
        <li>{L('Sigurohu që Serial Monitor në Arduino IDE është i mbyllur.', 'Make sure the Serial Monitor in the Arduino IDE is closed.')}</li>
        <li>
          {L('Shtyp “Lidh lexuesin”, zgjidh portin e Arduino-s në dritaren e shfletuesit', 'Press “Connect reader”, pick the Arduino port in the browser window')} (
          {L('p.sh.', 'e.g.')} <code>USB-SERIAL CH340</code>, <code>Arduino Uno</code>) {L('dhe shtyp “Connect”.', 'and press “Connect”.')}
        </li>
        <li>{L('Pas ~2 sekondash duhet të ndizen të tri shenjat më poshtë.', 'After ~2 seconds all three marks below should turn green.')}</li>
      </ol>
      <div className="lt-row" style={{ flexWrap: 'wrap' }}>
        {status === 'connected' ? (
          <button type="button" className="btn btn-secondary btn-sm" onClick={onDisconnect}>
            {L('Shkëput', 'Disconnect')}
          </button>
        ) : (
          <button type="button" className="btn btn-primary btn-sm" onClick={onConnect} disabled={status === 'connecting'}>
            🔌 {L('Lidh lexuesin', 'Connect reader')}
          </button>
        )}
        <button type="button" className="btn btn-secondary btn-sm" disabled={status !== 'connected'} onClick={() => onCommand('OK')}>
          🔔 {L('Provo bip-in', 'Test beep')}
        </button>
        <button type="button" className="btn btn-secondary btn-sm" disabled={status !== 'connected'} onClick={() => onCommand('ALERT')}>
          🚨 {L('Provo alarmin', 'Test alarm')}
        </button>
        <button type="button" className="btn btn-secondary btn-sm" disabled={status !== 'connected'} onClick={() => onCommand('TEST')}>
          {L('Rikontrollo RC522', 'Re-check RC522')}
        </button>
      </div>
      <ReaderChips lang={lang} status={status} diag={diag} />
      <details className="rfid-trouble">
        <summary>{L('Nëse nuk lidhet', 'If it does not connect')}</summary>
        <ul>
          <li>
            <code>Failed to open serial port</code> → {L('porti është i zënë: mbyll Serial Monitor-in ose një skedë tjetër që e përdor.', 'the port is busy: close the Serial Monitor or another tab using it.')}
          </li>
          <li>{L('Porti nuk shfaqet në listë → kabllo/driver (shih hapin 3).', 'The port is not in the list → cable/driver (see step 3).')}</li>
          <li>
            {L('Porti ✓ por Sketch-i ○ → sketch-i nuk është ngarkuar, ose është versioni i vjetër: ngarko sërish hapin 4.', 'Port ✓ but Sketch ○ → the sketch is not uploaded, or it is the old version: upload step 4 again.')}
          </li>
          <li>{L('RC522 ✕ → problem me telat (shih hapin 5).', 'RC522 ✕ → a wiring problem (see step 5).')}</li>
          <li>
            {L('Faqja duhet të hapet me https:// (si në Vercel) ose localhost; përndryshe shfletuesi e bllokon USB-në.', 'The page must be on https:// (like Vercel) or localhost; otherwise the browser blocks USB.')}
          </li>
        </ul>
      </details>
    </>
  )
}

function TagLinker({
  lang,
  current,
  currentReal,
  lastUid,
  targetLabel,
  onLink,
}: {
  lang: Lang
  current: string
  currentReal: boolean
  lastUid: string | null
  targetLabel: string
  onLink: (uid: string) => boolean
}) {
  const L = (sq: string, en: string) => (lang === 'en' ? en : sq)
  return (
    <div className="rfid-linker">
      <p>
        {L('Etiketa tani', 'Current tag')}: <code>{current}</code>{' '}
        {currentReal ? <span className="rfid-ok">✓ {L('reale', 'real')}</span> : <span className="muted">({L('placeholder', 'placeholder')})</span>}
      </p>
      {lastUid && lastUid !== current.toUpperCase() ? (
        <button type="button" className="btn btn-primary btn-sm" onClick={() => onLink(lastUid)}>
          🔗 {L('Lidh', 'Link')} <code>{lastUid}</code> {L('me', 'to')} {targetLabel}
        </button>
      ) : (
        <p className="muted">
          {currentReal
            ? L('Gati. Për ta ndërruar, skano një etiketë tjetër.', 'Done. To change it, scan another tag.')
            : L('Skano etiketën me lexues (ose shkruaj UID-në djathtas te “Pa lexues?”).', 'Scan the tag with the reader (or type the UID on the right under “No reader?”).')}
        </p>
      )}
    </div>
  )
}

function LoanStep(props: {
  lang: Lang
  itemName: string
  zoneCode: string
  mode: StationMode
  setMode: (m: StationMode) => void
  created: boolean
  checkedOut: boolean
  returned: boolean
  backOnShelf: boolean
  demo: boolean
  onAlert: () => void
  readerConnected: boolean
}) {
  const { lang, itemName, zoneCode, mode, setMode, created, checkedOut, returned, backOnShelf, demo } = props
  const L = (sq: string, en: string) => (lang === 'en' ? en : sq)
  const Check = ({ ok, children }: { ok: boolean; children: ReactNode }) => (
    <li className={ok ? 'rfid-sub done' : 'rfid-sub'}>
      <span>{ok ? '✓' : '○'}</span>
      <div>{children}</div>
    </li>
  )
  return (
    <ul className="rfid-subs">
      <Check ok={created}>
        <strong>{L('a) Krijo huazimin', 'a) Create the loan')}</strong>
        <p>
          {L(
            `Mënyra më e shpejtë: te Paneli i profesoreshës → “Huazim i ri”, zgjidh ${itemName} dhe një student. Ose provo rrugën e studentit: dil, hyr si student (p.sh. jeta.krasniqi@uni-pr.edu / demo1234), kërko ${itemName}, pastaj hyr sërish si profesoreshë dhe prano kërkesën.`,
            `Quickest: in the Professor dashboard → “New loan”, pick ${itemName} and a student. Or try the student path: sign out, sign in as a student (e.g. jeta.krasniqi@uni-pr.edu / demo1234), request ${itemName}, then sign in again as the professor and approve the request.`,
          )}
          {demo && ` ${L('Në demo bëje në të njëjtin shfletues (jo incognito).', 'In demo mode use the same browser (not incognito).')}`}
        </p>
        <Link className="btn btn-secondary btn-sm" to="/labtrack/admin">
          {L('Hap panelin →', 'Open dashboard →')}
        </Link>
      </Check>
      <Check ok={checkedOut}>
        <strong>{L('b) Dorëzoje studentit', 'b) Hand it to the student')}</strong>
        <p>{L('Kalo stacionin në “Huazim” dhe skano etiketën blu. Huazimi bëhet aktiv dhe fillon afati.', 'Switch the station to “Checkout” and scan the blue tag. The loan becomes active and the due date starts.')}</p>
        {created && !checkedOut && <ModeButton lang={lang} mode={mode} target="checkout" setMode={setMode} />}
      </Check>
      <Check ok={returned}>
        <strong>{L('c) Merre mbrapsht', 'c) Take it back')}</strong>
        <p>{L('Kalo në “Kthim” dhe skano etiketën blu sërish.', 'Switch to “Return” and scan the blue tag again.')}</p>
        {checkedOut && !returned && <ModeButton lang={lang} mode={mode} target="return" setMode={setMode} />}
      </Check>
      <Check ok={backOnShelf}>
        <strong>{L(`d) Ktheje në raftin ${zoneCode}`, `d) Put it back on shelf ${zoneCode}`)}</strong>
        <p>
          {L(
            'Kalo në “Vendos në zonë”, skano kartën e bardhë, pastaj etiketën blu. Tani harta tregon që pajisja është sërish në raft.',
            'Switch to “Place in zone”, scan the white card, then the blue tag. The map now shows the item back on the shelf.',
          )}
        </p>
        {returned && !backOnShelf && <ModeButton lang={lang} mode={mode} target="zone" setMode={setMode} />}
      </Check>
      <li className="rfid-sub">
        <span>🚨</span>
        <div>
          <strong>{L('Alarmi i vonesës', 'The overdue alarm')}</strong>
          <p>
            {L(
              'Kur skanohet një pajisje me afat të kaluar, faqja i dërgon Arduino-s ALERT: buzzer-i bie 3 herë dhe LED-i i kuq ndizet. Provoje tani pa pritur:',
              'When an overdue item is scanned, the page sends ALERT to the Arduino: the buzzer sounds 3 times and the red LED lights. Try it now without waiting:',
            )}
          </p>
          <button type="button" className="btn btn-secondary btn-sm" disabled={!props.readerConnected} onClick={props.onAlert}>
            🚨 {L('Dërgo ALERT', 'Send ALERT')}
          </button>
        </div>
      </li>
    </ul>
  )
}

function NextStep({ lang, demo }: { lang: Lang; demo: boolean }) {
  const L = (sq: string, en: string) => (lang === 'en' ? en : sq)
  return (
    <ol>
      <li>
        <strong>{L('Më shumë etiketa', 'More tags')}:</strong>{' '}
        {L(
          'një etiketë për çdo pajisje dhe një kartë për çdo raft (6 rafte + tavolina). Etiketa ngjitëse NTAG213 ose MIFARE 1K, 13.56 MHz. Përsërit hapat 7 dhe 8 për secilën, ose përdor “Lidh” te tabela e inventarit në panel.',
          'one tag per item and one card per shelf (6 shelves + the bench). NTAG213 or MIFARE 1K stickers, 13.56 MHz. Repeat steps 7 and 8 for each, or use “Link” in the inventory table on the dashboard.',
        )}
      </li>
      <li>
        <strong>{L('Databaza e përbashkët', 'Shared database')}:</strong>{' '}
        {demo
          ? L(
              'tani je në demo: të dhënat janë vetëm në këtë shfletues. Që studentët të shohin huazimet nga telefonat e tyre, instalo versionin PHP + MySQL (npm run zip, shih DEPLOY-PHP.md) ose lidh Supabase (README → Supabase). Pastaj lidh përsëri etiketat (ose ripërdor UID-të që ke shënuar).',
              'you are in demo mode: data lives only in this browser. For students to see loans from their own phones, install the PHP + MySQL version (npm run zip, see DEPLOY-PHP.md) or connect Supabase (README → Supabase). Then link the tags again (or reuse the UIDs you wrote down).',
            )
          : L('databaza e përbashkët është aktive: çdo skanim shihet nga të gjithë.', 'the shared database is active: every scan is seen by everyone.')}
      </li>
      <li>
        <strong>{L('Stacioni', 'The station')}:</strong>{' '}
        {L(
          'lëre lexuesin dhe laptopin te tavolina e huazimit. Hap LabTrack → Paneli dhe shtyp “Lidh lexuesin” çdo herë që hap faqen (shfletuesi e kërkon lejen për çdo sesion).',
          'keep the reader and laptop at the checkout desk. Open LabTrack → Dashboard and press “Connect reader” each time you open the page (the browser asks permission every session).',
        )}
      </li>
      <li>
        <strong>{L('Etiketat QR si rezervë', 'QR labels as backup')}:</strong>{' '}
        {L('te “Etiketat” mund të printosh kode QR; kamera i lexon kur lexuesi nuk është afër.', 'in “Labels” you can print QR codes; the camera reads them when the reader is not around.')}{' '}
        <Link to="/labtrack/labels">{L('Etiketat →', 'Labels →')}</Link>
      </li>
    </ol>
  )
}

function SerialLog({ lang, lines }: { lang: Lang; lines: { id: number; dir: 'in' | 'out'; text: string }[] }) {
  return (
    <pre className="sim-serial rfid-log">
      {lines.length ? (
        lines.slice(-40).map((l) => (
          <div key={l.id} className={l.dir}>
            {l.dir === 'out' ? '→ ' : '← '}
            {l.text}
          </div>
        ))
      ) : (
        <span className="muted">{lang === 'en' ? 'Nothing yet. Connect the reader.' : 'Asgjë ende. Lidh lexuesin.'}</span>
      )}
    </pre>
  )
}
