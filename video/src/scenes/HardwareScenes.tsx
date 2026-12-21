import React from 'react'
import { AbsoluteFill, useCurrentFrame } from 'remotion'
import { C, FONT } from '../theme'
import { Backdrop, Fade, KenBurns, Kicker, Media, TechLabel, easeOut, prog, window01 } from '../components/ui'
import { Architecture, CodePanel, Panel, SerialMonitor } from '../components/overlays'
import { HardwareStage } from '../three/HardwareStage'
import { WIRING, lerpCam, type Cam } from '../three/Hardware'

const STEP0 = 220
const STEP = 50
// order of connection: SDA, SCK, MOSI, MISO, IRQ (left free), RST, GND, 3.3V
const ORDER = [0, 1, 2, 3, 4, 6, 5, 7]

function keyCam(frame: number, keys: [number, Cam][]): Cam {
  if (frame <= keys[0][0]) return keys[0][1]
  for (let i = 0; i < keys.length - 1; i++) {
    const [fa, a] = keys[i]
    const [fb, b] = keys[i + 1]
    if (frame <= fb) return lerpCam(a, b, prog(frame, fa, fb - fa))
  }
  return keys[keys.length - 1][1]
}

const WiringTable: React.FC<{ active: number; done: Set<number>; start: number }> = ({ active, done, start }) => {
  const frame = useCurrentFrame()
  const o = window01(frame, start, 640, 16)
  return (
    <div
      style={{
        position: 'absolute',
        right: 60,
        top: 150,
        width: 470,
        opacity: o,
        background: 'rgba(4,28,30,.9)',
        borderRadius: 16,
        border: '1px solid rgba(255,255,255,.08)',
        padding: '16px 20px',
        fontFamily: FONT.mono,
      }}
    >
      <div style={{ display: 'flex', fontSize: 15, letterSpacing: 2, color: C.teal100, opacity: 0.7, marginBottom: 8 }}>
        <span style={{ width: 170 }}>RC522</span>
        <span>ARDUINO UNO</span>
      </div>
      {WIRING.map((w, i) => {
        const isActive = active === i
        const isDone = done.has(i)
        return (
          <div
            key={w.rc}
            style={{
              display: 'flex',
              alignItems: 'center',
              height: 46,
              fontSize: 24,
              color: isActive ? C.white : isDone ? '#cfe9ea' : '#5f8487',
              background: isActive ? 'rgba(217,119,6,.22)' : 'transparent',
              borderRadius: 8,
              padding: '0 8px',
            }}
          >
            <span style={{ width: 16, height: 16, borderRadius: 8, background: w.color, marginRight: 14, opacity: isDone || isActive ? 1 : 0.4 }} />
            <span style={{ width: 110 }}>{w.rc}</span>
            <span style={{ width: 200, whiteSpace: 'nowrap', color: w.rc === '3.3V' && (isActive || isDone) ? '#fca5a5' : undefined }}>{w.side ? w.uno : 'not connected'}</span>
            <span style={{ color: C.ok }}>{isDone ? '✓' : ''}</span>
          </div>
        )
      })}
      <div style={{ fontFamily: FONT.body, fontSize: 18, color: C.teal100, marginTop: 10, opacity: 0.8 }}>
        wire colours as on the website's RFID setup page
      </div>
    </div>
  )
}

/** 02:00–02:30 · Jeta · building the RFID hardware */
export const S05: React.FC = () => {
  const frame = useCurrentFrame()
  const assemble = prog(frame, 110, 90, easeOut)
  const wires = WIRING.map((_, i) => {
    const step = ORDER.indexOf(i)
    return i === 4 ? 0 : prog(frame, STEP0 + step * STEP, 40)
  })
  const stepNow = Math.floor((frame - STEP0) / STEP)
  const active = frame >= STEP0 && stepNow < ORDER.length ? ORDER[stepNow] : null
  const done = new Set(ORDER.filter((_, k) => frame >= STEP0 + k * STEP + 40))
  const cam = keyCam(frame, [
    [0, { pos: [14, 12, 20], target: [3, 0, 0], fov: 35 }],
    [200, { pos: [7, 9, 13], target: [3, 0.6, 0], fov: 35 }],
    [260, { pos: [4.5, 6.5, 9.5], target: [3.4, 0.9, -0.4], fov: 35 }],
    [520, { pos: [3.5, 6.5, 10.5], target: [3.0, 0.9, 0.6], fov: 35 }],
    [640, { pos: [3.5, 6.5, 10.5], target: [3.0, 0.9, 0.6], fov: 35 }],
    [770, { pos: [-1, 15, 27], target: [-3, 0, 0], fov: 38 }],
    [900, { pos: [0, 16, 29], target: [-3, 0, 0], fov: 38 }],
  ])
  return (
    <AbsoluteFill style={{ background: C.night }}>
      <HardwareStage
        cam={cam}
        assemble={assemble}
        wires={wires}
        highlight={active}
        pinLabels={active !== null ? 1 : 0}
        partLabels={1 - prog(frame, 150, 30)}
        usb={prog(frame, 650, 110)}
        laptop={prog(frame, 640, 40)}
        laptopScreen="footage/counter-0.png"
      />
      <WiringTable active={active ?? -1} done={done} start={210} />
      <TechLabel text="EXPLODED VIEW · ARDUINO UNO + RC522" start={10} end={200} align="center" y={56} />
      <TechLabel text="SPI COMMUNICATION" start={230} end={630} x={96} y={150} accent="#7c3aed" />
      {/* 3.3 V warning */}
      <Fade a={560} b={720} f={12}>
        <div style={{ position: 'absolute', left: 96, top: 230, display: 'flex' }}>
          <div
            style={{
              fontFamily: FONT.display,
              fontWeight: 800,
              fontSize: 44,
              color: C.white,
              background: 'rgba(127,29,29,.92)',
              border: '3px solid #f87171',
              borderRadius: 14,
              padding: '14px 26px',
              boxShadow: '0 0 50px rgba(248,113,113,.45)',
            }}
          >
            RC522 POWER SUPPLY: 3.3 V — NOT 5 V
          </div>
        </div>
      </Fade>
      <TechLabel text="USB SERIAL · DATA CABLE TO THE LAPTOP" start={660} end={905} align="center" y={56} />
      <Fade a={770} b={905} f={16}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 130, display: 'flex', justifyContent: 'center' }}>
          <div style={{ fontFamily: FONT.body, fontSize: 30, color: C.teal100, background: 'rgba(4,28,30,.8)', padding: '10px 22px', borderRadius: 10 }}>
            The Uno has no Wi-Fi in this setup: the laptop's browser is the bridge to the platform.
          </div>
        </div>
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 880,
            textAlign: 'center',
            fontFamily: FONT.mono,
            fontSize: 16,
            color: '#9fc9cc',
          }}
        >
          SDA is the SPI chip-select (SS), not I²C · signal lines connect directly, as in our setup guide; the MFRC522 is a 3.3 V chip,
          so a logic-level shifter is advisable for long-term use
        </div>
      </Fade>
      <Kicker n="05" title="RFID hardware" start={10} end={860} />
    </AbsoluteFill>
  )
}

/** 02:30–03:00 · Armelë · firmware and data flow */
export const S06: React.FC = () => {
  const frame = useCurrentFrame()
  const cam = keyCam(frame, [
    [0, { pos: [15, 7.5, 9], target: [8, 0.8, 0], fov: 35 }],
    [180, { pos: [12, 8.5, 12], target: [6, 0.8, 0], fov: 35 }],
    [300, { pos: [0, 15, 26], target: [-3, 0, 0], fov: 38 }],
  ])
  return (
    <AbsoluteFill style={{ background: C.night }}>
      <Fade a={0} b={315} f={16}>
        <HardwareStage
          cam={cam}
          tag={{ kind: 'fob', p: prog(frame, 25, 90, easeOut) }}
          field={1}
          dataFlow={prog(frame, 125, 170)}
          laptopScreen="footage/counter-0.png"
        />
        <TechLabel text="13.56 MHz FIELD · PASSIVE TAG IS POWERED" start={30} end={130} align="center" y={60} />
        <TechLabel text="RFID IDENTIFICATION · UID → RC522 → SPI (MISO)" start={130} end={225} align="center" y={60} accent="#7c3aed" />
        <TechLabel text="USB SERIAL → LAPTOP" start={225} end={315} align="center" y={60} />
      </Fade>
      <Fade a={300} b={615} f={16}>
        <Backdrop>
          <Panel x={70} y={110} w={1060} h={760} title="labtrack_reader.ino · firmware" delay={300}>
            <CodePanel start={305} />
          </Panel>
          <Panel x={1170} y={110} w={680} h={330} title="SERIAL MONITOR · 9600 baud" accent={C.copper} delay={320}>
            <SerialMonitor
              start={320}
              lines={[
                { t: 'READY LabTrack v2', at: 20 },
                { t: 'RC522:OK 0x92', at: 50 },
                { t: 'UID:04•• •• ••', at: 140 },
                { t: 'UID:A1•• •• ••', at: 190 },
              ]}
            />
          </Panel>
          <Panel x={1170} y={470} w={680} h={400} title="BROWSER · WEB SERIAL" delay={430}>
            <KenBurns from={2.0} to={2.15} dur={180} start={430} origin="80% 25%">
              <Media src="footage/counter-0.png" />
            </KenBurns>
          </Panel>
          <div
            style={{
              position: 'absolute',
              left: 1170,
              top: 880,
              width: 680,
              fontFamily: FONT.body,
              fontSize: 21,
              color: C.teal100,
              opacity: prog(frame, 460, 20),
            }}
          >
            Close the Arduino IDE's Serial Monitor first, then “Connect reader” in Chrome or Edge.
          </div>
        </Backdrop>
      </Fade>
      <Fade a={600} b={905} f={16}>
        <Backdrop>
          <Architecture start={605} />
          <TechLabel text="FROM A RADIO SIGNAL TO A RECORDED EVENT" start={610} end={905} align="center" y={150} />
        </Backdrop>
      </Fade>
      <Kicker n="06" title="Firmware & data flow" start={10} end={880} />
      <div
        style={{
          position: 'absolute',
          right: 40,
          top: 40,
          fontFamily: FONT.mono,
          fontSize: 15,
          color: '#9fc9cc',
          opacity: 0.8 * window01(frame, 0, 300),
        }}
      >
        3D animation · UIDs masked
      </div>
    </AbsoluteFill>
  )
}
