import React from 'react'
import { AbsoluteFill, useCurrentFrame } from 'remotion'
import { C, FONT } from '../theme'
import { Backdrop, BrowserFrame, Fade, KenBurns, Kicker, LowerThird, Media, TechLabel, easeOut, prog } from '../components/ui'
import { Panel } from '../components/overlays'
import { HardwareStage } from '../three/HardwareStage'
import { lerpCam } from '../three/Hardware'

const Callout: React.FC<{ text: string; start: number; x: number; y: number }> = ({ text, start, x, y }) => {
  const frame = useCurrentFrame()
  const p = prog(frame, start, 16, easeOut)
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        opacity: p,
        transform: `translateX(${(1 - p) * 20}px)`,
        fontFamily: FONT.display,
        fontWeight: 600,
        fontSize: 30,
        color: C.white,
        background: 'rgba(4,28,30,.88)',
        borderLeft: `5px solid ${C.copper}`,
        padding: '10px 18px',
        borderRadius: 8,
      }}
    >
      {text}
    </div>
  )
}

/** 01:00–01:30 · Armelë · learning through exploration */
export const S03: React.FC = () => {
  const frame = useCurrentFrame()
  return (
    <Backdrop>
      <Fade a={0} b={290} f={18}>
        <div style={{ position: 'absolute', left: 230, top: 120 }}>
          <BrowserFrame route="/sensors · library" width={1460}>
            <Media src="footage/sensors-library.mp4" playbackRate={0.62} />
          </BrowserFrame>
        </div>
        <TechLabel text="37 SENSOR MODULES" start={20} end={290} align="center" y={44} />
      </Fade>
      <Fade a={275} b={590} f={18}>
        <div style={{ position: 'absolute', left: 120, top: 120 }}>
          <BrowserFrame route="/sensors/ky-026-flame" width={1260}>
            <Media src="footage/sensor-detail.mp4" playbackRate={0.85} at={265} />
          </BrowserFrame>
        </div>
        <Callout text="Purpose" start={320} x={1420} y={200} />
        <Callout text="How it works" start={360} x={1420} y={280} />
        <Callout text="Pins & wiring" start={410} x={1420} y={360} />
        <Callout text="Code example" start={460} x={1420} y={440} />
        <Callout text="Applications" start={500} x={1420} y={520} />
      </Fade>
      <Fade a={575} b={905} f={18}>
        <Panel x={90} y={120} w={850} h={330} title="LEARN · IoT & Arduino" delay={575}>
          <KenBurns from={1} to={1.06} dur={330} start={575} origin="30% 30%">
            <Media src="footage/learn.png" style={{ objectPosition: 'top' }} />
          </KenBurns>
        </Panel>
        <Panel x={980} y={120} w={850} h={330} title="QUIZ" accent={C.copper} delay={600}>
          <KenBurns from={1.3} to={1.38} dur={330} start={600} origin="15% 30%">
            <Media src="footage/quiz-answered.png" style={{ objectPosition: 'top' }} />
          </KenBurns>
        </Panel>
        <Panel x={90} y={480} w={850} h={330} title="FLASHCARDS" accent={C.copper} delay={625}>
          <KenBurns from={1.25} to={1.3} dur={330} start={625} origin="50% 40%">
            <Media src="footage/flashcards.mp4" at={610} />
          </KenBurns>
        </Panel>
        <Panel x={980} y={480} w={850} h={330} title="MINI-PROJECTS" delay={650}>
          <KenBurns from={1.05} to={1.12} dur={330} start={650} origin="40% 30%">
            <Media src="footage/projects.png" style={{ objectPosition: 'top' }} />
          </KenBurns>
        </Panel>
        <div
          style={{
            position: 'absolute',
            top: 840,
            left: 0,
            right: 0,
            textAlign: 'center',
            fontFamily: FONT.mono,
            fontSize: 17,
            color: C.teal100,
            opacity: 0.75 * prog(frame, 700, 20),
          }}
        >
          learning content is written in Albanian for our students · interface available in SQ / EN
        </div>
      </Fade>
      <LowerThird name="Armelë Thaçi" start={30} dur={170} />
      <Kicker n="03" title="Learning through exploration" start={590} end={880} />
    </Backdrop>
  )
}

/** 01:30–02:00 · Gjergj · interactive 3D simulator → our real circuit */
export const S04: React.FC = () => {
  const frame = useCurrentFrame()
  return (
    <Backdrop>
      <Fade a={0} b={170} f={18}>
        <div style={{ position: 'absolute', left: 230, top: 120 }}>
          <BrowserFrame route="/simulator" width={1460}>
            <KenBurns from={1.0} to={1.08} dur={170} origin="30% 40%">
              <Media src="footage/simulator-list.png" style={{ objectPosition: 'top' }} />
            </KenBurns>
          </BrowserFrame>
        </div>
        <TechLabel text="ARDUINO 3D SIMULATOR" start={10} end={170} align="center" y={44} />
      </Fade>
      <Fade a={155} b={420} f={18}>
        <div style={{ position: 'absolute', left: 230, top: 120 }}>
          <BrowserFrame route="/simulator/led-5-sekonda · guided wiring" width={1460}>
            <Media src="footage/simulator-guide.mp4" at={145} />
          </BrowserFrame>
        </div>
        <TechLabel text="FOLLOW THE WIRING, STEP BY STEP" start={170} end={420} align="center" y={44} />
      </Fade>
      <Fade a={405} b={760} f={18}>
        <div style={{ position: 'absolute', left: 230, top: 120 }}>
          <BrowserFrame route="/simulator/led-5-sekonda · run" width={1460}>
            <KenBurns from={1.0} to={1.06} dur={350} start={405} origin="30% 40%">
              <Media src="footage/simulator-run.mp4" at={395} />
            </KenBurns>
          </BrowserFrame>
        </div>
        <TechLabel text="CODE RUNS · VIRTUAL LED RESPONDS" start={420} end={760} align="center" y={44} />
      </Fade>
      <Fade a={745} b={905} f={20}>
        <AbsoluteFill>
          <HardwareStage
            cam={lerpCam({ pos: [26, 20, 30], target: [3, 0, 0], fov: 35 }, { pos: [14, 12, 20], target: [3, 0, 0], fov: 35 }, prog(frame, 745, 155))}
            assemble={0}
            usb={0}
            laptop={0}
            wires={[0, 0, 0, 0, 0, 0, 0, 0]}
            partLabels={prog(frame, 800, 30)}
          />
          <TechLabel text="FROM SIMULATION TO OUR REAL RFID CIRCUIT" start={770} end={905} align="center" y={60} accent={C.copper} />
        </AbsoluteFill>
      </Fade>
      <Kicker n="04" title="Interactive 3D learning" start={10} end={740} />
    </Backdrop>
  )
}
