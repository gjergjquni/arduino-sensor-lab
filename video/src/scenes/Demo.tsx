import React from 'react'
import { AbsoluteFill, Sequence, useCurrentFrame } from 'remotion'
import { C, FONT } from '../theme'
import { REAL_FOOTAGE } from '../config'
import { Backdrop, BrowserFrame, Fade, KenBurns, Kicker, Media, SimBadge, TechLabel, easeOut, prog, window01 } from '../components/ui'
import { EventChip, Highlight, Panel } from '../components/overlays'
import { HardwareStage } from '../three/HardwareStage'
import type { Cam } from '../three/Hardware'

/** Shows the rectangle (x, y, w, h) of a 1920×1080 footage file, scaled to fill a w×h box. */
export const Crop: React.FC<{ src: string; rect: [number, number, number, number]; w: number; h: number; startFrom?: number; zoom?: number }> = ({
  src,
  rect,
  w,
  h,
  startFrom,
  zoom = 1,
}) => {
  const [x, y, cw] = rect
  const s = (w / cw) * zoom
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: C.white }}>
      <div style={{ position: 'absolute', left: -x * s, top: -y * s, width: 1920 * s, height: 1080 * s }}>
        <Media src={src} startFrom={startFrom} />
      </div>
    </div>
  )
}

const KIT_CARD: [number, number, number, number] = [950, 360, 770, 716]
const IPAD_CARD: [number, number, number, number] = [200, 360, 770, 716]
const CABINET: [number, number, number, number] = [430, 440, 450, 424]

const PW = 588
const PH = 560
const PY = 150
const PX = [56, 666, 1276]

interface ScanSpec {
  real: string | null
  tag: 'fob' | 'card'
  tagLabel?: string
  /** scene frame at which the tag reaches the reader */
  at: number
  counterBefore: string
  counterClip: string
  counterAfter: string
  card: [number, number, number, number]
  mapBefore: string
  mapAfter: string
}

const READER_CAM: Cam = { pos: [14.5, 6.2, 8.5], target: [8.2, 0.6, 0], fov: 36 }

/** LEFT physical scan · CENTER live counter · RIGHT 3D cabinet. Frames are relative to the parent sequence. */
const SplitScan: React.FC<{ s: ScanSpec; from: number; to: number; titles?: [string, string, string] }> = ({
  s,
  from,
  to,
  titles = ['PHYSICAL SCAN', 'LIVE EQUIPMENT COUNTER', 'DIGITAL LABORATORY MAP'],
}) => {
  const frame = useCurrentFrame()
  const clipStart = s.at - 36 // the click happens 1.2 s into the clip
  const approach = prog(frame, s.at - 100, 100, easeOut) * (1 - prog(frame, s.at + 90, 50))
  const field = 0.5 + 0.5 * window01(frame, s.at - 10, s.at + 70, 10)
  return (
    <Fade a={from} b={to} f={14}>
      <Panel x={PX[0]} y={PY} w={PW} h={PH} title={titles[0]} accent={C.copper} delay={from}>
        {s.real ? (
          <Media src={s.real} />
        ) : (
          <>
            <HardwareStage
              cam={READER_CAM}
              width={PW}
              height={PH - 44}
              tag={{ kind: s.tag, p: approach, label: s.tagLabel }}
              field={field}
              dataFlow={prog(frame, s.at, 40) < 1 ? prog(frame, s.at, 40) * 0.55 : 0}
              usb={1}
              laptop={0}
            />
            <div
              style={{
                position: 'absolute',
                left: 12,
                bottom: 12,
                fontFamily: FONT.mono,
                fontSize: 14,
                color: '#1f1300',
                background: C.copperSoft,
                borderRadius: 6,
                padding: '4px 8px',
              }}
            >
              3D ANIMATION · real footage to be recorded
            </div>
          </>
        )}
      </Panel>
      <Panel x={PX[1]} y={PY} w={PW} h={PH} title={titles[1]} delay={from + 6}>
        {frame < clipStart ? (
          <Crop src={s.counterBefore} rect={s.card} w={PW} h={PH - 44} />
        ) : frame < clipStart + 150 ? (
          <Sequence from={clipStart} layout="none">
            <Crop src={s.counterClip} rect={s.card} w={PW} h={PH - 44} />
          </Sequence>
        ) : (
          <Crop src={s.counterAfter} rect={s.card} w={PW} h={PH - 44} />
        )}
      </Panel>
      <Panel x={PX[2]} y={PY} w={PW} h={PH} title={titles[2]} delay={from + 12}>
        <Crop src={s.mapBefore} rect={CABINET} w={PW} h={PH - 44} />
        <AbsoluteFill style={{ opacity: prog(frame, s.at + 45, 15) }}>
          <Crop src={s.mapAfter} rect={CABINET} w={PW} h={PH - 44} />
        </AbsoluteFill>
      </Panel>
      {/* causal arrows between panels */}
      {[0, 1].map((k) => {
        const p = prog(frame, s.at + 10 + k * 30, 14)
        return (
          <div
            key={k}
            style={{
              position: 'absolute',
              left: PX[k] + PW - 6,
              top: PY + PH / 2 - 18,
              width: 34,
              height: 36,
              opacity: p,
              color: C.copperSoft,
              fontSize: 34,
              fontFamily: FONT.display,
              textShadow: `0 0 18px ${C.copper}`,
            }}
          >
            ▶
          </div>
        )
      })}
    </Fade>
  )
}

const DemoHeader: React.FC<{ text: string; start?: number; end?: number }> = ({ text, start = 0, end = 1e9 }) => {
  const frame = useCurrentFrame()
  return (
    <div
      style={{
        position: 'absolute',
        top: 62,
        left: 0,
        right: 0,
        textAlign: 'center',
        fontFamily: FONT.display,
        fontWeight: 700,
        fontSize: 44,
        color: C.white,
        opacity: window01(frame, start, end, 14),
      }}
    >
      {text}
    </div>
  )
}

/** Full-frame view of a counter still with highlighted results. */
const CounterResult: React.FC<{ src: string; from: number; to: number; boxes: [number, number, number, number][]; origin: string; label: string }> = ({
  src,
  from,
  to,
  boxes,
  origin,
  label,
}) => {
  const W = 1500
  const sc = W / 1920
  return (
    <Fade a={from} b={to} f={16}>
      <Backdrop>
        <div style={{ position: 'absolute', left: (1920 - W) / 2, top: 120 }}>
          <BrowserFrame route="/labtrack/counter" width={W}>
            <KenBurns from={1} to={1.18} dur={to - from} start={from} origin={origin}>
              <Media src={src} />
              {boxes.map((b, i) => (
                <Highlight key={i} x={b[0]} y={b[1]} w={b[2]} h={b[3]} start={from + 30 + i * 25} scale={sc} />
              ))}
            </KenBurns>
          </BrowserFrame>
        </div>
        <TechLabel text={label} start={from + 10} end={to} align="center" y={44} />
      </Backdrop>
    </Fade>
  )
}

const SIM_NOTE = "SIMULATED SCANS · triggered with the app's “Simulate a scan” button · demo data, no real records changed"

/** 03:00–03:30 · Gjergj · Sensor Kit leaves */
export const S07: React.FC = () => (
  <Backdrop>
    <DemoHeader text="Live demonstration · Scan 1 · Sensor Kit leaves the lab" start={0} end={560} />
    <SplitScan
      from={0}
      to={560}
      s={{
        real: REAL_FOOTAGE.scan1,
        tag: 'fob',
        at: 250,
        counterBefore: 'footage/counter-0.png',
        counterClip: 'footage/scan1-kit-out.mp4',
        counterAfter: 'footage/scan1-kit-out-after.png',
        card: KIT_CARD,
        mapBefore: 'footage/map-before.png',
        mapAfter: 'footage/map-after-1.png',
      }}
    />
    <EventChip start={300} end={560} kind="out" item="37 Sensor Kit #1" detail="OUT · times out 0 → 1" y={745} />
    <CounterResult
      src="footage/scan1-kit-out-after.png"
      from={545}
      to={905}
      origin="70% 60%"
      label="REGISTERED CHECKOUT"
      boxes={[
        [995, 583, 248, 50],
        [1345, 643, 338, 135],
        [995, 790, 205, 34],
      ]}
    />
    <SimBadge text={SIM_NOTE} top={16} right={16} />
    <Kicker n="07" title="Scan 1" start={10} end={540} />
  </Backdrop>
)

/** 03:30–04:00 · Jeta · iPad leaves */
export const S08: React.FC = () => (
  <Backdrop>
    <DemoHeader text="Scan 2 · a second tag: the iPad leaves the lab" start={0} end={560} />
    <SplitScan
      from={0}
      to={560}
      s={{
        real: REAL_FOOTAGE.scan2,
        tag: 'card',
        tagLabel: 'MIFARE · iPad tag',
        at: 230,
        counterBefore: 'footage/scan1-kit-out-after.png',
        counterClip: 'footage/scan2-ipad-out.mp4',
        counterAfter: 'footage/scan2-ipad-out-after.png',
        card: IPAD_CARD,
        mapBefore: 'footage/map-after-1.png',
        mapAfter: 'footage/map-after-2.png',
      }}
    />
    <EventChip start={280} end={560} kind="out" item="iPad #1" detail="OUT · its own counter 0 → 1" y={745} />
    <CounterResult
      src="footage/scan2-ipad-out-after.png"
      from={545}
      to={905}
      origin="50% 60%"
      label="TWO TAGS · TWO INDEPENDENT RECORDS"
      boxes={[
        [590, 643, 330, 135],
        [1345, 643, 338, 135],
      ]}
    />
    <SimBadge text={SIM_NOTE} top={16} right={16} />
    <Kicker n="08" title="Scan 2" start={10} end={540} />
  </Backdrop>
)

/** 04:00–04:30 · Armelë · the interactive digital laboratory */
export const S09: React.FC = () => {
  const frame = useCurrentFrame()
  return (
    <Backdrop>
      <Fade a={0} b={330} f={16}>
        <div style={{ position: 'absolute', left: 230, top: 120 }}>
          <BrowserFrame route="/labtrack · 3D cabinet" width={1460}>
            <Media src="footage/map3d-open.mp4" />
          </BrowserFrame>
        </div>
        <TechLabel text="DIGITAL LABORATORY MAP" start={10} end={330} align="center" y={44} />
      </Fade>
      <Fade a={315} b={620} f={16}>
        <div style={{ position: 'absolute', left: 230, top: 120 }}>
          <BrowserFrame route="/labtrack?item=eq-ipad" width={1460}>
            <KenBurns from={1.0} to={1.45} dur={300} start={315} origin="33% 62%">
              <Media src="footage/map-after-2-focus.png" />
            </KenBurns>
          </BrowserFrame>
        </div>
        <TechLabel text="ITEMS ON LOAN ARE NOT SHOWN ON THEIR SHELF" start={330} end={620} align="center" y={44} />
      </Fade>
      <Fade a={605} b={905} f={16}>
        <Panel x={80} y={130} w={1000} h={600} title="2D MAP · zones, workbench W1, checkout desk D1" delay={605}>
          <KenBurns from={1.25} to={1.32} dur={300} start={605} origin="30% 45%">
            <Media src="footage/map-after-2-2d.png" />
          </KenBurns>
        </Panel>
        <Panel x={1120} y={130} w={720} h={600} title="ITEM HISTORY · same scan log" accent={C.copper} delay={630}>
          <KenBurns from={1.35} to={1.42} dur={300} start={630} origin="20% 30%">
            <Media src="footage/item-history.png" />
          </KenBurns>
        </Panel>
        <div
          style={{
            position: 'absolute',
            top: 770,
            left: 0,
            right: 0,
            textAlign: 'center',
            fontFamily: FONT.body,
            fontSize: 30,
            color: C.teal100,
            opacity: prog(frame, 680, 20),
          }}
        >
          Location comes from the last recorded scan, not from GPS or indoor positioning.
        </div>
      </Fade>
      <SimBadge text="map state after the two simulated checkouts" start={315} end={905} top={16} right={16} />
      <Kicker n="09" title="The digital laboratory" start={10} end={880} />
    </Backdrop>
  )
}

/** 04:30–05:00 · Gjergj · both devices return */
export const S10: React.FC = () => (
  <Backdrop>
    <DemoHeader text="Scan 3 · the Sensor Kit returns" start={0} end={380} />
    <SplitScan
      from={0}
      to={380}
      s={{
        real: REAL_FOOTAGE.scan3,
        tag: 'fob',
        at: 160,
        counterBefore: 'footage/scan2-ipad-out-after.png',
        counterClip: 'footage/scan3-kit-in.mp4',
        counterAfter: 'footage/scan3-kit-in-after.png',
        card: KIT_CARD,
        mapBefore: 'footage/map-after-2.png',
        mapAfter: 'footage/map-after-3.png',
      }}
    />
    <EventChip start={205} end={380} kind="in" item="37 Sensor Kit #1" detail="IN · back on home shelf A1" y={745} />
    <Sequence from={380} durationInFrames={340} layout="none">
      <DemoHeader text="Scan 4 · the iPad returns" start={0} end={340} />
      <SplitScan
        from={0}
        to={340}
        s={{
          real: REAL_FOOTAGE.scan4,
          tag: 'card',
          tagLabel: 'MIFARE · iPad tag',
          at: 140,
          counterBefore: 'footage/scan3-kit-in-after.png',
          counterClip: 'footage/scan4-ipad-in.mp4',
          counterAfter: 'footage/scan4-ipad-in-after.png',
          card: IPAD_CARD,
          mapBefore: 'footage/map-after-3.png',
          mapAfter: 'footage/map-after-4.png',
        }}
      />
      <EventChip start={185} end={340} kind="in" item="iPad #1" detail="IN · back on home shelf B1" y={745} />
    </Sequence>
    <CounterResult
      src="footage/counter-final.png"
      from={705}
      to={905}
      origin="50% 70%"
      label="ONE COMPLETE CYCLE · 1 OUT + 1 IN EACH"
      boxes={[
        [240, 552, 682, 140],
        [998, 552, 682, 140],
      ]}
    />
    <SimBadge text={SIM_NOTE} top={16} right={16} />
    <Kicker n="10" title="Returns" start={10} end={700} />
  </Backdrop>
)
