import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useI18n } from '../hooks/useI18n'
import { Sim3D } from '../components/sim/Sim3D'
import { CodeEditor } from '../components/sim/CodeEditor'
import { getLesson, WIRE_COLORS } from '../sim/lessons'
import { SimRunner, type SimSnapshot } from '../sim/arduino'
import { BuzzerAudio } from '../sim/audio'
import { checkWiring, type CheckResult } from '../sim/check'
import { pointLabel, pointNode } from '../sim/board'
import { markDone, st, type SimKey } from '../sim/strings'
import type { Lesson, PointId, Wire } from '../sim/types'
import type { Lang } from '../types/labtrack'

type Mode = 'guide' | 'build'

const STORE = (id: string) => `asl-sim-v1:${id}`

interface Saved {
  wires: Wire[]
  code: string | null
}

function loadSaved(id: string): Saved {
  try {
    const v = JSON.parse(localStorage.getItem(STORE(id)) ?? 'null') as Saved | null
    if (v && Array.isArray(v.wires)) return { wires: v.wires, code: typeof v.code === 'string' ? v.code : null }
  } catch {
    /* ignore */
  }
  return { wires: [], code: null }
}

function autoColor(a: PointId, b: PointId, chosen: string) {
  if (chosen !== 'auto') return chosen
  const nodes = [pointNode(a), pointNode(b)]
  const pins = [a, b]
  if (nodes.includes('GND') || pins.some((p) => /^bb:(tn|bn)/.test(p) || p.endsWith(':G'))) return WIRE_COLORS.black
  if (nodes.includes('5V') || nodes.includes('3V3') || pins.some((p) => /^bb:(tp|bp)/.test(p) || p.endsWith(':+')))
    return WIRE_COLORS.red
  return WIRE_COLORS.yellow
}

function errorText(lang: Lang, raw: string) {
  if (raw === 'MISSING_SETUP_LOOP') return st(lang, 'e_missing')
  const undef = /^(\w+) is not defined/.exec(raw)
  if (undef) return st(lang, 'e_undefined', { name: undef[1] })
  const pin = /^Pin (.+)\?$/.exec(raw)
  if (pin) return st(lang, 'e_pin', { pin: pin[1] })
  if (/Unexpected|missing|expected|Invalid|Unterminated/i.test(raw)) return st(lang, 'e_syntax', { msg: raw })
  return st(lang, 'e_other', { msg: raw })
}

const EMPTY_SNAPSHOT: SimSnapshot = {
  running: false,
  time: 0,
  line: null,
  parts: {},
  warnings: [],
  pins: {},
  serial: [],
  error: null,
  errorLine: null,
  floating: [],
  builtinLed: false,
}

export function SimulatorLessonPage() {
  const { id } = useParams()
  const lesson = getLesson(id)
  const { lang } = useI18n()
  if (!lesson) {
    return (
      <div className="container page-title">
        <div className="panel empty">
          <h1>404</h1>
          <Link className="btn btn-primary" to="/simulator">
            {st(lang, 'back')}
          </Link>
        </div>
      </div>
    )
  }
  return <LessonWorkspace key={lesson.id} lesson={lesson} lang={lang} />
}

function LessonWorkspace({ lesson, lang }: { lesson: Lesson; lang: Lang }) {
  const t = useCallback((k: SimKey, v?: Record<string, string | number>) => st(lang, k, v), [lang])
  const hasSolution = lesson.solution.length > 0

  const [mode, setMode] = useState<Mode>(hasSolution ? 'guide' : 'build')
  const [step, setStep] = useState(0)
  const saved = useMemo(() => loadSaved(lesson.id), [lesson.id])
  const [myWires, setMyWires] = useState<Wire[]>(saved.wires)
  const [customCode, setCustomCode] = useState<string | null>(saved.code)
  const code = customCode ?? lesson.code[lang]
  const [loadedCode, setLoadedCode] = useState<string | null>(null)
  const [pending, setPending] = useState<PointId | null>(null)
  const [selectedWire, setSelectedWire] = useState<string | null>(null)
  const [wireColor, setWireColor] = useState('auto')
  const [pressed, setPressed] = useState<Record<string, boolean>>({})
  const [flame, setFlame] = useState(0)
  const [speed, setSpeed] = useState(1)
  const [sound, setSound] = useState(true)
  const [snap, setSnap] = useState<SimSnapshot>(EMPTY_SNAPSHOT)
  const [check, setCheck] = useState<CheckResult | null>(null)
  const [issueFocus, setIssueFocus] = useState<PointId[] | null>(null)
  const [justDone, setJustDone] = useState(false)

  useEffect(() => {
    localStorage.setItem(STORE(lesson.id), JSON.stringify({ wires: myWires, code: customCode }))
  }, [lesson.id, myWires, customCode])

  // Wires shown and simulated.
  const stepWireIds = useMemo(() => {
    const ids = new Set<string>()
    lesson.steps.slice(0, step + 1).forEach((s) => s.wires?.forEach((w) => ids.add(w)))
    // Past the last wiring step the whole solution is in place.
    const lastWireStep = lesson.steps.reduce((acc, s, i) => (s.wires?.length ? i : acc), -1)
    if (step >= lastWireStep) lesson.solution.forEach((w) => ids.add(w.id))
    return ids
  }, [lesson, step])
  const guideWires = useMemo(() => lesson.solution.filter((w) => stepWireIds.has(w.id)), [lesson, stepWireIds])
  const activeWires = mode === 'guide' ? guideWires : myWires
  const current = lesson.steps[Math.min(step, lesson.steps.length - 1)]

  // ----- Runner -----
  const envRef = useRef({ parts: lesson.parts, wires: activeWires, pressed, flame })
  envRef.current = { parts: lesson.parts, wires: activeWires, pressed, flame }
  const runnerRef = useRef<SimRunner | null>(null)
  if (!runnerRef.current) runnerRef.current = new SimRunner(() => envRef.current)
  const runner = runnerRef.current
  const audioRef = useRef<BuzzerAudio | null>(null)
  if (!audioRef.current) audioRef.current = new BuzzerAudio()
  const audio = audioRef.current

  useEffect(() => {
    runner.invalidate()
  }, [runner, activeWires, pressed, flame])

  useEffect(() => {
    runner.speed = speed
  }, [runner, speed])

  useEffect(() => {
    audio.enabled = sound
    if (sound) audio.unlock()
  }, [audio, sound])

  useEffect(() => () => audio.close(), [audio])

  // Simulation clock + snapshot to React when something visible changed.
  useEffect(() => {
    let frame = 0
    let last = performance.now()
    let sig = ''
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop)
      runner.tick(now - last)
      last = now
      const s = runner.snapshot()
      const next = JSON.stringify([
        s.parts,
        s.line,
        s.warnings,
        s.serial.length,
        s.serial[s.serial.length - 1],
        s.error,
        s.builtinLed,
        s.running,
        Math.floor(s.time / 100),
        s.floating,
      ])
      if (next !== sig) {
        sig = next
        setSnap(s)
        const tones: Record<string, number> = {}
        for (const part of envRef.current.parts) {
          const v = s.parts[part.id]
          if (part.kind === 'buzzer' && v?.on) tones[part.id] = v.freq ?? 2300
        }
        audio.set(tones)
      }
    }
    frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
  }, [runner, audio])

  const run = () => {
    audio.unlock()
    const err = runner.load(code)
    setLoadedCode(code)
    if (!err) runner.start()
    setSnap(runner.snapshot())
  }
  const stop = () => {
    runner.reset()
    setLoadedCode(null)
    audio.stopAll()
    setSnap(runner.snapshot())
  }

  // ----- Build mode -----
  const onPoint = (p: PointId) => {
    setSelectedWire(null)
    setCheck(null)
    if (!pending) {
      setPending(p)
      return
    }
    if (pending === p) {
      setPending(null)
      return
    }
    const exists = myWires.some((w) => (w.a === pending && w.b === p) || (w.a === p && w.b === pending))
    if (!exists) {
      setMyWires((ws) => [...ws, { id: `u${Date.now().toString(36)}`, a: pending, b: p, color: autoColor(pending, p, wireColor) }])
    }
    setPending(null)
  }
  const onWire = (wid: string) => {
    setPending(null)
    setSelectedWire((cur) => (cur === wid ? null : wid))
  }
  const deleteSelected = useCallback(() => {
    if (!selectedWire) return
    setMyWires((ws) => ws.filter((w) => w.id !== selectedWire))
    setSelectedWire(null)
    setCheck(null)
  }, [selectedWire])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'TEXTAREA') return
      if (e.key === 'Escape') {
        setPending(null)
        setSelectedWire(null)
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedWire) {
        e.preventDefault()
        deleteSelected()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selectedWire, deleteSelected])

  const runCheck = () => {
    const res = checkWiring(lesson, myWires)
    setCheck(res)
    setIssueFocus(null)
    if (res.ok) {
      markDone(lesson.id)
      setJustDone(true)
    }
  }

  const switchMode = (m: Mode) => {
    setMode(m)
    setPending(null)
    setSelectedWire(null)
    setIssueFocus(null)
  }

  const focus = issueFocus ?? (mode === 'guide' ? (current?.focus ?? []) : [])
  const pulseWires = mode === 'guide' ? (current?.wires ?? []) : []
  const codeStale = snap.running && loadedCode !== null && loadedCode !== code

  const warningText = (w: string) => {
    if (w === 'floating') return t('w_floating', { pins: snap.floating.join(', ') })
    return t(`w_${w}` as SimKey)
  }

  return (
    <div className="container sim-page">
      <p className="breadcrumbs">
        <Link to="/simulator">{t('back')}</Link> / {lesson.title[lang]}
      </p>
      <div className="sim-head">
        <div>
          <div className="meta-row" style={{ margin: '0 0 0.4rem' }}>
            <span className="badge">{t(lesson.level)}</span>
            <span className="badge">{t('minutes', { n: lesson.minutes })}</span>
          </div>
          <h1>{lesson.title[lang]}</h1>
          <p className="muted">
            <strong>{t('goal')}:</strong> {lesson.goal[lang]}
          </p>
        </div>
        {lesson.projectId && (
          <Link className="btn btn-secondary btn-sm" to={`/projects/${lesson.projectId}`}>
            {t('realProject')} →
          </Link>
        )}
      </div>

      {hasSolution && (
        <div className="sim-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={mode === 'guide'} className={mode === 'guide' ? 'active' : ''} onClick={() => switchMode('guide')}>
            📘 {t('modeGuide')}
          </button>
          <button type="button" role="tab" aria-selected={mode === 'build'} className={mode === 'build' ? 'active' : ''} onClick={() => switchMode('build')}>
            🛠 {t('modeBuild')}
          </button>
        </div>
      )}

      <div className="sim-layout">
        <div className="sim-main">
          {mode === 'guide' && current && (
            <div className="sim-step panel">
              <div className="sim-step-head">
                <span className="sim-step-count">{t('step', { n: step + 1, total: lesson.steps.length })}</span>
                <div className="sim-step-dots">
                  {lesson.steps.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      aria-label={t('step', { n: i + 1, total: lesson.steps.length })}
                      className={i === step ? 'on' : i < step ? 'past' : ''}
                      onClick={() => setStep(i)}
                    />
                  ))}
                </div>
              </div>
              <h2>{current.title[lang]}</h2>
              <p>{current.text[lang]}</p>
              <div className="sim-step-nav">
                <button type="button" className="btn btn-secondary btn-sm" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
                  {t('prev')}
                </button>
                {step < lesson.steps.length - 1 ? (
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => setStep((s) => s + 1)}>
                    {t('next')}
                  </button>
                ) : (
                  <button type="button" className="btn btn-copper btn-sm" onClick={() => switchMode('build')}>
                    {t('tryYourself')}
                  </button>
                )}
              </div>
            </div>
          )}

          {mode === 'build' && (
            <div className="sim-build panel">
              <div className="sim-toolbar">
                <span className="sim-colors" aria-label={t('wireColor')}>
                  <button type="button" className={`sim-color auto ${wireColor === 'auto' ? 'on' : ''}`} onClick={() => setWireColor('auto')}>
                    {t('auto')}
                  </button>
                  {Object.entries(WIRE_COLORS).map(([name, c]) => (
                    <button
                      key={name}
                      type="button"
                      title={name}
                      aria-label={name}
                      className={`sim-color ${wireColor === c ? 'on' : ''}`}
                      style={{ background: c }}
                      onClick={() => setWireColor(c)}
                    />
                  ))}
                </span>
                <span className="sim-toolbar-sep" />
                <button type="button" className="btn btn-secondary btn-sm" disabled={!myWires.length} onClick={() => setMyWires((ws) => ws.slice(0, -1))}>
                  ↶ {t('undo')}
                </button>
                <button type="button" className="btn btn-secondary btn-sm" disabled={!selectedWire} onClick={deleteSelected}>
                  ✕ {t('deleteWire')}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={!myWires.length}
                  onClick={() => window.confirm(t('clearConfirm')) && (setMyWires([]), setCheck(null))}
                >
                  {t('clearWires')}
                </button>
                {hasSolution && (
                  <>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        if (myWires.length && !window.confirm(t('solutionConfirm'))) return
                        setMyWires(lesson.solution.map((w) => ({ ...w })))
                        setCheck(null)
                      }}
                    >
                      {t('loadSolution')}
                    </button>
                    <button type="button" className="btn btn-primary btn-sm" onClick={runCheck}>
                      ✓ {t('check')}
                    </button>
                  </>
                )}
                <span className="muted sim-count">{t('wiresCount', { n: myWires.length })}</span>
              </div>
              {myWires.length > 0 && (
                <ul className="sim-wire-list">
                  {myWires.map((w) => (
                    <li key={w.id} className={selectedWire === w.id ? 'on' : ''}>
                      <button type="button" className="linkish" onClick={() => onWire(w.id)}>
                        <span className="sim-wire-dot" style={{ background: w.color }} />
                        {pointLabel(w.a, lang, lesson.parts)} ↔ {pointLabel(w.b, lang, lesson.parts)}
                      </button>
                      <button
                        type="button"
                        className="sim-wire-x"
                        aria-label={t('deleteWire')}
                        onClick={() => {
                          setMyWires((ws) => ws.filter((x) => x.id !== w.id))
                          if (selectedWire === w.id) setSelectedWire(null)
                          setCheck(null)
                        }}
                      >
                        ✕
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {check && (
                <div className={`sim-check ${check.ok ? 'ok' : 'bad'}`}>
                  {check.ok ? (
                    <p>
                      ✓ {t('checkOk')} {justDone && <strong>{t('completed')}</strong>}
                    </p>
                  ) : (
                    <>
                      <p>{t('checkIssues', { n: check.issues.length })}</p>
                      <ul>
                        {check.issues.map((iss, i) => (
                          <li key={i}>
                            <button type="button" className="linkish" onClick={() => setIssueFocus([iss.a.point, iss.b.point])}>
                              {iss.kind === 'missing' ? '➕' : '✂'} {t(iss.kind)}: <strong>{iss.a.label(lang)}</strong> ↔{' '}
                              <strong>{iss.b.label(lang)}</strong>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </div>
              )}
              {!hasSolution && <p className="muted" style={{ margin: 0 }}>{t('noCheck')}</p>}
            </div>
          )}

          <div className="sim3d-wrap">
          {mode === 'build' && (
            <p className={`sim-hint ${pending ? 'pending' : ''}`}>
              {pending ? t('pendingHint', { p: pointLabel(pending, lang, lesson.parts) }) : t('buildHint')}
            </p>
          )}
          <Sim3D
            lesson={lesson}
            wires={activeWires}
            visuals={snap.parts}
            builtinLed={snap.builtinLed}
            flame={flame}
            editable={mode === 'build'}
            pending={pending}
            selectedWire={selectedWire}
            focus={focus}
            pulseWires={pulseWires}
            lang={lang}
            onPoint={onPoint}
            onWire={onWire}
            onButton={(pid, down) => setPressed((p) => ({ ...p, [pid]: down }))}
            labels={{ resetView: t('resetView'), topView: t('topView'), unsupported: t('unsupported'), wire: t('wire') }}
          />
          </div>
          <p className="sim-legend muted">{t('legend')}</p>

          <div className="sim-controls panel">
            {snap.running ? (
              <button type="button" className="btn btn-secondary" onClick={stop}>
                ■ {t('stop')}
              </button>
            ) : (
              <button type="button" className="btn btn-primary" onClick={run}>
                ▶ {t('run')}
              </button>
            )}
            <button type="button" className="btn btn-secondary btn-sm" onClick={run}>
              ↻ {t('restart')}
            </button>
            <label className="sim-field">
              {t('speed')}
              <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>
                {[0.25, 1, 2, 5, 10].map((s) => (
                  <option key={s} value={s}>
                    ×{s}
                  </option>
                ))}
              </select>
            </label>
            <label className="sim-field">
              <input type="checkbox" checked={sound} onChange={(e) => setSound(e.target.checked)} /> 🔊 {t('sound')}
            </label>
            <span className={`sim-status ${snap.running ? 'on' : ''}`}>
              ● {snap.running ? t('running') : t('stopped')} · {t('time')} {(snap.time / 1000).toFixed(1)} s
            </span>

            {lesson.inputs?.button &&
              lesson.parts
                .filter((p) => p.kind === 'button')
                .map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={`btn btn-sm sim-press ${pressed[p.id] ? 'on' : ''}`}
                    onPointerDown={() => setPressed((s) => ({ ...s, [p.id]: true }))}
                    onPointerUp={() => setPressed((s) => ({ ...s, [p.id]: false }))}
                    onPointerLeave={() => setPressed((s) => ({ ...s, [p.id]: false }))}
                  >
                    👆 {t('pressButton')}
                  </button>
                ))}
            {lesson.inputs?.flame && (
              <label className="sim-field sim-flame">
                🔥 {t('flame')}
                <span className="muted">{t('flameFar')}</span>
                <input type="range" min={0} max={1} step={0.01} value={flame} onChange={(e) => setFlame(Number(e.target.value))} />
                <span className="muted">{t('flameNear')}</span>
              </label>
            )}
          </div>

          {(snap.error || snap.warnings.length > 0) && (
            <div className="sim-alerts">
              {snap.error && <div className="sim-alert error">⛔ {errorText(lang, snap.error)}</div>}
              {snap.warnings.map((w) => (
                <div key={w} className={`sim-alert ${w === 'short' || w === 'burned' ? 'error' : 'warn'}`}>
                  ⚠ {warningText(w)}
                </div>
              ))}
            </div>
          )}
        </div>

        <aside className="sim-side">
          <section className="panel">
            <div className="sim-side-head">
              <h2>{t('code')}</h2>
              {customCode !== null && (
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setCustomCode(null)}>
                  {t('resetCode')}
                </button>
              )}
            </div>
            {codeStale && <p className="sim-stale">{t('codeChanged')}</p>}
            <CodeEditor
              value={code}
              onChange={(v) => setCustomCode(v)}
              activeLine={snap.running && !codeStale ? snap.line : null}
              errorLine={snap.errorLine}
              ariaLabel={t('code')}
            />
          </section>

          <section className="panel">
            <div className="sim-side-head">
              <h2>{t('serial')}</h2>
              <span className="muted">9600 baud</span>
            </div>
            <SerialMonitor lines={snap.serial} empty={t('serialEmpty')} />
          </section>

          <section className="panel">
            <h2>{t('explain')}</h2>
            <ul className="sim-list">
              {lesson.explain.map((e, i) => (
                <li key={i}>{e[lang]}</li>
              ))}
            </ul>
            <h3>{t('challenges')}</h3>
            <ol className="sim-list">
              {lesson.challenges.map((c, i) => (
                <li key={i}>{c[lang]}</li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
    </div>
  )
}

function SerialMonitor({ lines, empty }: { lines: string[]; empty: string }) {
  const ref = useRef<HTMLPreElement>(null)
  useEffect(() => {
    const el = ref.current
    if (el) el.scrollTop = el.scrollHeight
  }, [lines])
  return (
    <pre ref={ref} className="sim-serial">
      {lines.length ? lines.slice(-200).join('\n') : <span className="muted">{empty}</span>}
    </pre>
  )
}
