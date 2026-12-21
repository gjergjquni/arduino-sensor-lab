import React from 'react'
import { ThreeCanvas } from '@remotion/three'
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion'
import { C, FONT } from '../theme'
import { CREDITS } from '../config'
import { Backdrop, BrowserFrame, Fade, KenBurns, Kicker, LowerThird, Media, TechLabel, clamp, ease, easeOut, prog, window01 } from '../components/ui'
import { Panel } from '../components/overlays'
import { Cabinet } from '../three/Cabinet'
import { CameraRig, Ground, Lights, lerpCam, type Cam } from '../three/Hardware'

const Question: React.FC<{ text: string; start: number; y: number }> = ({ text, start, y }) => {
  const frame = useCurrentFrame()
  const p = prog(frame, start, 20, easeOut)
  const o = p * (1 - prog(frame, 520, 20))
  return (
    <div
      style={{
        position: 'absolute',
        left: 110,
        top: y,
        opacity: o,
        transform: `translateX(${(1 - p) * -30}px)`,
        fontFamily: FONT.display,
        fontWeight: 600,
        fontSize: 50,
        color: C.white,
        textShadow: '0 4px 30px rgba(0,0,0,.6)',
      }}
    >
      <span style={{ color: C.copperSoft }}>?</span> {text}
    </div>
  )
}

/** 00:00–00:30 · Gjergj · the problem */
export const S01: React.FC = () => {
  const frame = useCurrentFrame()
  const k = interpolate(frame, [0, 560], [0, 1], { ...clamp, easing: ease })
  const camA: Cam = { pos: [16, 9, 26], target: [0, 5, 0], fov: 38 }
  const camB: Cam = { pos: [-5, 7, 18], target: [0, 5, 0], fov: 38 }
  const doors = prog(frame, 200, 70)
  const out = prog(frame, 540, 40)
  return (
    <AbsoluteFill style={{ background: C.night }}>
      <Fade a={0} b={600} f={20}>
        <ThreeCanvas width={1920} height={1080} gl={{ antialias: true, preserveDrawingBuffer: true }}>
          <color attach="background" args={['#061a1c']} />
          <fog attach="fog" args={['#061a1c', 30, 70]} />
          <CameraRig cam={lerpCam(camA, camB, k)} />
          <Lights />
          <spotLight position={[0, 18, 10]} intensity={260} angle={0.6} penumbra={0.8} color="#fff4dd" />
          <Ground color="#081d1f" />
          <group position={[0, -0.6, 0]}>
            <Cabinet doors={doors} zoneLabels={prog(frame, 300, 30) * (1 - out)} />
          </group>
        </ThreeCanvas>
        <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(3,18,20,.85), rgba(3,18,20,0) 55%)' }} />
        <Question text="Which kits are available?" start={150} y={300} />
        <Question text="Where is each iPad?" start={250} y={380} />
        <Question text="Who has it, and since when?" start={350} y={460} />
        <div
          style={{
            position: 'absolute',
            right: 60,
            top: 40,
            fontFamily: FONT.mono,
            fontSize: 16,
            color: C.teal100,
            opacity: 0.7 * window01(frame, 20, 560),
          }}
        >
          stylised model of the cabinet · 10 sensor kits (A) · 15 iPads (B)
        </div>
      </Fade>

      {/* the digital counterpart */}
      <Fade a={560} b={740} f={24}>
        <Backdrop>
          <div style={{ position: 'absolute', left: 260, top: 110 }}>
            <BrowserFrame route="/labtrack · Lab map" width={1400}>
              <KenBurns from={1.0} to={1.1} dur={180} start={560} origin="35% 55%">
                <Media src="footage/map3d-open.mp4" startFrom={20} at={545} />
              </KenBurns>
            </BrowserFrame>
          </div>
          <TechLabel text="ITS DIGITAL COUNTERPART" start={580} end={740} align="center" y={44} />
        </Backdrop>
      </Fade>

      {/* title */}
      <Fade a={730} b={905} f={24}>
        <Backdrop>
          <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', flexDirection: 'column', paddingBottom: 80 }}>
            <div
              style={{
                fontFamily: FONT.mono,
                fontSize: 24,
                letterSpacing: 6,
                color: C.copperSoft,
                opacity: prog(frame, 745, 20),
              }}
            >
              {CREDITS.university.toUpperCase()} · {CREDITS.course.toUpperCase()}
            </div>
            <div
              style={{
                fontFamily: FONT.display,
                fontWeight: 800,
                fontSize: 150,
                letterSpacing: -4,
                color: C.white,
                marginTop: 18,
                opacity: prog(frame, 755, 24),
                transform: `translateY(${(1 - prog(frame, 755, 30, easeOut)) * 30}px)`,
              }}
            >
              {CREDITS.title}
            </div>
            <div
              style={{
                height: 4,
                width: 520 * prog(frame, 775, 30, easeOut),
                background: `linear-gradient(90deg, ${C.teal500}, ${C.copper})`,
                borderRadius: 2,
                margin: '10px 0 22px',
              }}
            />
            <div style={{ fontFamily: FONT.display, fontWeight: 500, fontSize: 64, color: C.teal100, opacity: prog(frame, 785, 24) }}>
              {CREDITS.subtitle}
            </div>
            <div style={{ fontFamily: FONT.body, fontSize: 30, color: '#9fc9cc', marginTop: 26, opacity: prog(frame, 805, 24) }}>
              {CREDITS.project}
            </div>
          </AbsoluteFill>
        </Backdrop>
      </Fade>

      <LowerThird name="Gjergj Çuni" start={40} dur={170} />
      <Kicker n="01" title="The challenge" start={10} end={540} />
    </AbsoluteFill>
  )
}

/** 00:30–01:00 · Jeta · the integrated solution */
export const S02: React.FC = () => {
  const frame = useCurrentFrame()
  const pillars = prog(frame, 300, 30, easeOut)
  return (
    <Backdrop>
      <Fade a={0} b={320} f={20}>
        <div style={{ position: 'absolute', left: 260, top: 130 }}>
          <BrowserFrame route="/ · sign in" width={1400}>
            <KenBurns from={1.02} to={1.12} dur={320} origin="30% 40%">
              <Media src="footage/landing.png" />
            </KenBurns>
          </BrowserFrame>
        </div>
        <TechLabel text="ARDUINO SENSOR LAB · ONE PLATFORM" start={30} end={320} align="center" y={50} />
      </Fade>

      <Fade a={300} b={905} f={20}>
        <Panel x={90} y={150} w={820} h={520} title="LEARN · students" accent={C.teal500} delay={300}>
          <KenBurns from={1} to={1.08} dur={300} start={320} origin="50% 20%">
            <Media src="footage/sensors-library.mp4" startFrom={30} playbackRate={0.5} at={285} />
          </KenBurns>
        </Panel>
        <Panel x={1010} y={150} w={820} h={520} title="MANAGE · educators" accent={C.copper} delay={330}>
          <KenBurns from={1} to={1.08} dur={300} start={340} origin="50% 30%">
            <Media src="footage/dashboard.png" />
          </KenBurns>
        </Panel>
        {/* connector */}
        <div
          style={{
            position: 'absolute',
            left: 860,
            top: 380,
            width: 200,
            height: 64,
            opacity: pillars,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              background: C.teal700,
              color: C.white,
              fontFamily: FONT.mono,
              fontSize: 18,
              letterSpacing: 2,
              padding: '12px 16px',
              borderRadius: 32,
              boxShadow: `0 0 30px ${C.teal500}`,
              whiteSpace: 'nowrap',
            }}
          >
            ⇄ CONNECTED
          </div>
        </div>
        <div
          style={{
            position: 'absolute',
            top: 720,
            left: 0,
            right: 0,
            display: 'flex',
            justifyContent: 'center',
            gap: 60,
            fontFamily: FONT.display,
            fontSize: 34,
            fontWeight: 600,
            color: C.teal100,
            opacity: prog(frame, 560, 30),
          }}
        >
          <span>37 sensor modules</span>
          <span style={{ color: C.copperSoft }}>·</span>
          <span>3D simulator</span>
          <span style={{ color: C.copperSoft }}>·</span>
          <span>RFID inventory</span>
          <span style={{ color: C.copperSoft }}>·</span>
          <span>lab map</span>
        </div>
      </Fade>
      <LowerThird name="Jeta Krasniqi" start={30} dur={170} />
      <Kicker n="02" title="One integrated solution" start={240} end={880} />
    </Backdrop>
  )
}
