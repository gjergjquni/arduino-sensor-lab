import React from 'react'
import { AbsoluteFill } from 'remotion'
import { C, FONT } from './theme'
import { CREDITS } from './config'
import { Media } from './components/ui'
import { HardwareStage } from './three/HardwareStage'

/** Presentation thumbnail: the RFID hardware (left) and the website's digital cabinet (right). */
export const Thumbnail: React.FC = () => (
  <AbsoluteFill style={{ background: C.night }}>
    <AbsoluteFill>
      <HardwareStage
        cam={{ pos: [17, 9.5, 14], target: [10.5, 0.8, 1.6], fov: 50 }}
        width={1920}
        height={1080}
        tag={{ kind: 'fob', p: 1 }}
        field={1}
        laptop={0}
      />
    </AbsoluteFill>
    <div
      style={{
        position: 'absolute',
        right: 60,
        top: 300,
        width: 780,
        height: 520,
        borderRadius: 22,
        overflow: 'hidden',
        boxShadow: '0 40px 120px rgba(0,0,0,.6)',
        border: `3px solid ${C.teal500}`,
        transform: 'perspective(1600px) rotateY(-8deg)',
      }}
    >
      <div style={{ position: 'absolute', left: -430 * 1.75, top: -440 * 1.75, width: 1920 * 1.75, height: 1080 * 1.75 }}>
        <Media src="footage/map-after-2.png" />
      </div>
    </div>
    <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(6,26,28,.95) 0%, rgba(6,26,28,.2) 32%, rgba(6,26,28,0) 70%, rgba(6,26,28,.8) 100%)' }} />
    <div style={{ position: 'absolute', left: 80, top: 60 }}>
      <div style={{ fontFamily: FONT.mono, fontSize: 28, letterSpacing: 6, color: C.copperSoft }}>IoT · RFID · ARDUINO</div>
      <div style={{ fontFamily: FONT.display, fontWeight: 800, fontSize: 132, color: C.white, letterSpacing: -3, lineHeight: 1.0, marginTop: 10 }}>
        {CREDITS.title}
      </div>
      <div style={{ fontFamily: FONT.display, fontWeight: 500, fontSize: 62, color: C.teal100, marginTop: 6 }}>{CREDITS.subtitle}</div>
    </div>
    <div style={{ position: 'absolute', left: 80, bottom: 54, fontFamily: FONT.body, fontSize: 34, color: C.teal100 }}>
      {CREDITS.team.join('  ·  ')}
    </div>
    <div style={{ position: 'absolute', right: 70, bottom: 58, fontFamily: FONT.mono, fontSize: 24, color: '#9fc9cc' }}>
      {CREDITS.project}
    </div>
  </AbsoluteFill>
)
