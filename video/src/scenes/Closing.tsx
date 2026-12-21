import React from 'react'
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from 'remotion'
import { C, FONT } from '../theme'
import { CREDITS } from '../config'
import { Backdrop, BrowserFrame, Fade, KenBurns, Kicker, Media, TechLabel, easeOut, prog } from '../components/ui'
import { Panel } from '../components/overlays'
import { HardwareStage } from '../three/HardwareStage'

const Tile: React.FC<{ label: string; i: number; children: React.ReactNode; start: number }> = ({ label, i, children, start }) => {
  const cols = 3
  const w = 560
  const h = 315
  const x = 90 + (i % cols) * (w + 25)
  const y = 120 + Math.floor(i / cols) * (h + 60)
  return (
    <Panel x={x} y={y} w={w} h={h + 44} title={label} delay={start + i * 8}>
      {children}
    </Panel>
  )
}

/** 05:00–05:30 · Jeta · management and practical value */
export const S11: React.FC = () => {
  const frame = useCurrentFrame()
  const shots: { src: string; route: string; label: string; origin: string }[] = [
    { src: 'footage/dashboard-after.png', route: '/labtrack/admin', label: 'PROFESSOR DASHBOARD · loans and requests', origin: '30% 40%' },
    { src: 'footage/reports.png', route: '/labtrack/reports', label: 'REPORTS · CSV export', origin: '30% 40%' },
    { src: 'footage/item-history.png', route: '/labtrack/item/eq-sensor-kit', label: 'EQUIPMENT HISTORY', origin: '30% 40%' },
    { src: 'footage/audit.png', route: '/labtrack/audit', label: 'CABINET AUDIT', origin: '30% 40%' },
    { src: 'footage/labels.png', route: '/labtrack/labels', label: 'QR LABELS FOR ITEMS AND ZONES', origin: '40% 40%' },
    { src: 'footage/setup-top.png', route: '/labtrack/setup', label: 'RFID SETUP GUIDE', origin: '30% 40%' },
  ]
  const per = 100
  return (
    <Backdrop>
      {shots.map((s, i) => (
        <Fade key={s.src} a={i * per} b={i * per + per + 14} f={14}>
          <div style={{ position: 'absolute', left: 230, top: 120 }}>
            <BrowserFrame route={s.route} width={1460}>
              <KenBurns from={1.02} to={1.12} dur={per + 14} start={i * per} origin={s.origin}>
                <Media src={s.src} />
              </KenBurns>
            </BrowserFrame>
          </div>
          <TechLabel text={s.label} start={i * per + 6} end={i * per + per + 10} align="center" y={44} />
        </Fade>
      ))}
      <Fade a={600} b={905} f={16}>
        <Panel x={90} y={140} w={840} h={560} title="STUDENT INTERFACE · my loans, requests" delay={600}>
          <KenBurns from={1.15} to={1.22} dur={300} start={600} origin="30% 30%">
            <Media src="footage/student-home.png" />
          </KenBurns>
        </Panel>
        <Panel x={990} y={140} w={840} h={560} title="PROFESSOR INTERFACE · RFID station, loans" accent={C.copper} delay={620}>
          <KenBurns from={1.15} to={1.22} dur={300} start={620} origin="30% 30%">
            <Media src="footage/dashboard-after.png" />
          </KenBurns>
        </Panel>
        <div
          style={{
            position: 'absolute',
            top: 745,
            left: 0,
            right: 0,
            textAlign: 'center',
            fontFamily: FONT.display,
            fontWeight: 600,
            fontSize: 34,
            color: C.teal100,
            opacity: prog(frame, 680, 20),
          }}
        >
          Every state is derived from one recorded scan log.
        </div>
      </Fade>
      <Kicker n="11" title="Management & value" start={590} end={880} />
    </Backdrop>
  )
}

const NameCard: React.FC<{ name: string; i: number; start: number }> = ({ name, i, start }) => {
  const frame = useCurrentFrame()
  const p = prog(frame, start + i * 6, 24, easeOut)
  return (
    <div
      style={{
        width: 470,
        padding: '26px 0',
        textAlign: 'center',
        opacity: p,
        transform: `translateY(${(1 - p) * 24}px)`,
        borderTop: `3px solid ${C.teal500}`,
        background: 'rgba(255,255,255,.03)',
        borderRadius: 6,
      }}
    >
      <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 50, color: C.white }}>{name}</div>
    </div>
  )
}

/** 05:30–06:00 · Armelë · outcome and team */
export const S12: React.FC = () => {
  const frame = useCurrentFrame()
  return (
    <Backdrop>
      <Fade a={0} b={560} f={18}>
        <Tile label="RFID HARDWARE" i={0} start={0}>
          <HardwareStage
            cam={{ pos: [10 + Math.sin(frame / 90) * 3, 9, 13], target: [3, 0.5, 0], fov: 38 }}
            width={560}
            height={315}
            laptop={0}
            field={0.7}
          />
        </Tile>
        <Tile label="ARDUINO FIRMWARE" i={1} start={0}>
          <Img src={staticFile('footage/setup-scroll-0.png')} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: '30% 20%' }} />
        </Tile>
        <Tile label="3D SIMULATOR" i={2} start={0}>
          <Media src="footage/simulator-run.mp4" startFrom={90} at={0} />
        </Tile>
        <Tile label="SENSOR LIBRARY" i={3} start={0}>
          <Media src="footage/sensors-library.mp4" playbackRate={0.5} />
        </Tile>
        <Tile label="LIVE COUNTER" i={4} start={0}>
          <KenBurns from={1.4} to={1.5} dur={560} origin="50% 55%">
            <Media src="footage/counter-final.png" />
          </KenBurns>
        </Tile>
        <Tile label="DIGITAL CABINET" i={5} start={0}>
          <Media src="footage/map3d-open.mp4" startFrom={60} />
        </Tile>
      </Fade>
      <Fade a={545} b={910} f={22}>
        <AbsoluteFill style={{ alignItems: 'center', paddingTop: 70 }}>
          <Img src={staticFile('University_of_Prishtina_logo.svg')} style={{ width: 120, height: 120, opacity: prog(frame, 555, 20) }} />
          <div style={{ fontFamily: FONT.display, fontWeight: 800, fontSize: 92, color: C.white, marginTop: 14, opacity: prog(frame, 560, 20) }}>
            {CREDITS.title} <span style={{ color: C.teal100, fontWeight: 500 }}>— {CREDITS.subtitle}</span>
          </div>
          <div style={{ fontFamily: FONT.body, fontSize: 32, color: '#9fc9cc', marginTop: 4, opacity: prog(frame, 570, 20) }}>
            {CREDITS.project}
          </div>
          <div style={{ display: 'flex', gap: 40, marginTop: 46 }}>
            {CREDITS.team.map((n, i) => (
              <NameCard key={n} name={n} i={i} start={590} />
            ))}
          </div>
          <div
            style={{
              marginTop: 46,
              textAlign: 'center',
              fontFamily: FONT.body,
              fontSize: 30,
              lineHeight: 1.55,
              color: C.teal100,
              opacity: prog(frame, 630, 24),
            }}
          >
            {CREDITS.course} · {CREDITS.university} · {CREDITS.academicUnit}
            <br />
            Mentor: {CREDITS.professor}
            <br />
            Real-world setting: {CREDITS.lab}
          </div>
          <div style={{ marginTop: 30, fontFamily: FONT.mono, fontSize: 24, color: C.copperSoft, opacity: prog(frame, 660, 24) }}>
            {CREDITS.website} · {CREDITS.github}
          </div>
        </AbsoluteFill>
      </Fade>
      <TechLabel text="TOGETHER, WE BUILT IT" start={20} end={540} align="center" y={44} />
      <Kicker n="12" title="Outcome" start={10} end={540} />
    </Backdrop>
  )
}
