import React from 'react'
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion'
import cues from '../data/cues.json'
import { C, FONT } from '../theme'
import { clamp, easeOut, prog, window01 } from './ui'

/** Burned-in English subtitles (same cues as the SRT file). */
export const Captions: React.FC = () => {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const t = frame / fps
  const cue = (cues as { start: number; end: number; text: string }[]).find((c) => t >= c.start && t <= c.end)
  if (!cue) return null
  const o = Math.min(1, (t - cue.start) * 8, (cue.end - t) * 8)
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 40, display: 'flex', justifyContent: 'center', opacity: o }}>
      <div
        style={{
          maxWidth: 1320,
          textAlign: 'center',
          whiteSpace: 'pre-line',
          fontFamily: FONT.body,
          fontWeight: 600,
          fontSize: 36,
          lineHeight: 1.28,
          color: C.white,
          background: 'rgba(3,18,20,.74)',
          padding: '10px 26px 12px',
          borderRadius: 12,
          textShadow: '0 1px 2px rgba(0,0,0,.4)',
        }}
      >
        {cue.text}
      </div>
    </div>
  )
}

export const Panel: React.FC<{
  x: number
  y: number
  w: number
  h: number
  title: string
  accent?: string
  delay?: number
  children: React.ReactNode
}> = ({ x, y, w, h, title, accent = C.teal500, delay = 0, children }) => {
  const frame = useCurrentFrame()
  const p = prog(frame, delay, 20, easeOut)
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: w,
        height: h,
        opacity: p,
        transform: `translateY(${(1 - p) * 30}px)`,
        borderRadius: 18,
        overflow: 'hidden',
        background: '#0b2426',
        boxShadow: '0 30px 80px rgba(0,0,0,.45)',
        border: `1px solid rgba(255,255,255,.08)`,
      }}
    >
      <div
        style={{
          height: 44,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '0 16px',
          fontFamily: FONT.mono,
          fontSize: 17,
          letterSpacing: 2.5,
          color: C.teal100,
          background: 'rgba(255,255,255,.04)',
          borderBottom: `2px solid ${accent}`,
        }}
      >
        <span style={{ width: 9, height: 9, borderRadius: 5, background: accent }} />
        {title}
      </div>
      <div style={{ position: 'absolute', top: 44, left: 0, right: 0, bottom: 0, overflow: 'hidden' }}>{children}</div>
    </div>
  )
}

/** A short event banner, e.g. REGISTERED CHECKOUT · 37 Sensor Kit #1. */
export const EventChip: React.FC<{ start: number; end?: number; kind: 'out' | 'in'; item: string; detail: string; y?: number }> = ({
  start,
  end = 1e9,
  kind,
  item,
  detail,
  y = 800,
}) => {
  const frame = useCurrentFrame()
  const o = window01(frame, start, end, 10)
  if (o <= 0) return null
  const s = interpolate(frame, [start, start + 12], [0.9, 1], { ...clamp, easing: easeOut })
  const color = kind === 'out' ? C.copper : C.ok
  return (
    <div style={{ position: 'absolute', top: y, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: o }}>
      <div
        style={{
          transform: `scale(${s})`,
          display: 'flex',
          alignItems: 'center',
          gap: 22,
          background: 'rgba(4,28,30,.92)',
          border: `2px solid ${color}`,
          borderRadius: 16,
          padding: '14px 28px',
          boxShadow: `0 0 40px ${color}55`,
        }}
      >
        <span style={{ fontFamily: FONT.mono, fontSize: 24, letterSpacing: 4, color }}>
          {kind === 'out' ? 'REGISTERED CHECKOUT' : 'REGISTERED RETURN'}
        </span>
        <span style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 30, color: C.white }}>{item}</span>
        <span style={{ fontFamily: FONT.body, fontSize: 24, color: C.teal100 }}>{detail}</span>
      </div>
    </div>
  )
}

/** Highlight rectangle drawn over footage (coordinates in the 1920×1080 footage space, scaled). */
export const Highlight: React.FC<{ x: number; y: number; w: number; h: number; start: number; end?: number; color?: string; scale?: number }> = ({
  x,
  y,
  w,
  h,
  start,
  end = 1e9,
  color = C.copper,
  scale = 1,
}) => {
  const frame = useCurrentFrame()
  const o = window01(frame, start, end, 10)
  if (o <= 0) return null
  const pulse = 0.5 + 0.5 * Math.sin((frame - start) / 6)
  return (
    <div
      style={{
        position: 'absolute',
        left: x * scale,
        top: y * scale,
        width: w * scale,
        height: h * scale,
        borderRadius: 14 * scale,
        border: `${4 * scale}px solid ${color}`,
        boxShadow: `0 0 ${20 + pulse * 20}px ${color}`,
        opacity: o,
      }}
    />
  )
}

const FIRMWARE: { t: string; k?: 'c' | 'h' }[] = [
  { t: '#include <SPI.h>' },
  { t: '#include <MFRC522.h>   // "MFRC522" by GithubCommunity 1.4.x' },
  { t: '' },
  { t: 'const byte SS_PIN = 10;   // RC522 SDA = SPI chip select', k: 'h' },
  { t: 'const byte RST_PIN = 9;', k: 'h' },
  { t: 'MFRC522 rfid(SS_PIN, RST_PIN);' },
  { t: '' },
  { t: 'void setup() {' },
  { t: '  Serial.begin(9600);', k: 'h' },
  { t: '  SPI.begin();', k: 'h' },
  { t: '  rfid.PCD_Init();' },
  { t: '  Serial.println("READY LabTrack v2");' },
  { t: '  checkChip(true);        // prints RC522:OK 0x92' },
  { t: '}' },
  { t: '' },
  { t: 'void loop() {' },
  { t: '  if (!rfid.PICC_IsNewCardPresent() ||', k: 'h' },
  { t: '      !rfid.PICC_ReadCardSerial()) return;', k: 'h' },
  { t: '  String uid = "";' },
  { t: '  for (byte i = 0; i < rfid.uid.size; i++) { … }', k: 'h' },
  { t: '  Serial.print("UID:");', k: 'h' },
  { t: '  Serial.println(uid);', k: 'h' },
  { t: '  rfid.PICC_HaltA();' },
  { t: '}' },
]

const KW = /\b(const|byte|void|if|return|for|String)\b/g

function codeLine(s: string) {
  const parts: React.ReactNode[] = []
  const commentAt = s.indexOf('//')
  const code = commentAt >= 0 ? s.slice(0, commentAt) : s
  const comment = commentAt >= 0 ? s.slice(commentAt) : ''
  let last = 0
  code.replace(/"[^"]*"|\b(const|byte|void|if|return|for|String)\b|#include/g, (m, _g, off: number) => {
    parts.push(code.slice(last, off))
    const color = m.startsWith('"') ? '#fbbf24' : '#5eead4'
    parts.push(
      <span key={off} style={{ color }}>
        {m}
      </span>,
    )
    last = off + m.length
    return m
  })
  parts.push(code.slice(last))
  if (comment) parts.push(<span key="c" style={{ color: '#6b8f93' }}>{comment}</span>)
  void KW
  return parts
}

/** The real sketch (firmware/labtrack_reader/labtrack_reader.ino), shortened, with the key lines lit in order. */
export const CodePanel: React.FC<{ start: number; litFrom?: number }> = ({ start, litFrom = 30 }) => {
  const frame = useCurrentFrame() - start
  const lit = FIRMWARE.map((l, i) => l.k === 'h' && frame > litFrom + i * 9)
  return (
    <div style={{ fontFamily: FONT.mono, fontSize: 21, lineHeight: 1.55, color: '#d8eef0', padding: '18px 22px' }}>
      {FIRMWARE.map((l, i) => {
        const o = prog(frame, i * 2, 8)
        return (
          <div
            key={i}
            style={{
              opacity: o,
              whiteSpace: 'pre',
              background: lit[i] ? 'rgba(217,119,6,.18)' : 'transparent',
              borderLeft: lit[i] ? `3px solid ${C.copper}` : '3px solid transparent',
              paddingLeft: 10,
            }}
          >
            <span style={{ color: '#4c6e72', display: 'inline-block', width: 36 }}>{i + 1}</span>
            {codeLine(l.t)}
          </div>
        )
      })}
    </div>
  )
}

export const SerialMonitor: React.FC<{ start: number; lines: { t: string; at: number }[] }> = ({ start, lines }) => {
  const frame = useCurrentFrame() - start
  return (
    <div style={{ fontFamily: FONT.mono, fontSize: 26, lineHeight: 1.7, color: '#a7f3d0', padding: '18px 24px' }}>
      {lines.map((l, i) => {
        if (frame < l.at) return null
        const chars = Math.floor(interpolate(frame, [l.at, l.at + 14], [0, l.t.length], clamp))
        return <div key={i}>{l.t.slice(0, chars)}</div>
      })}
      <span style={{ opacity: Math.floor(frame / 15) % 2 ? 1 : 0, color: '#a7f3d0' }}>▍</span>
    </div>
  )
}

/** RFID Tag → RC522 → SPI → Arduino Uno → USB Serial → Browser → Event log → Counter + Map */
export const Architecture: React.FC<{ start: number }> = ({ start }) => {
  const frame = useCurrentFrame() - start
  const nodes = [
    { t: 'RFID tag', s: 'passive · UID', c: '#fde68a' },
    { t: 'RC522', s: '13.56 MHz reader', c: '#93c5fd' },
    { t: 'SPI', s: 'SCK · MOSI · MISO · SS', c: '#c4b5fd' },
    { t: 'Arduino Uno', s: 'firmware v2', c: '#5eead4' },
    { t: 'USB serial', s: '9600 baud · "UID:…"', c: '#5eead4' },
    { t: 'Browser', s: 'Web Serial · Chrome / Edge', c: '#99f6e4' },
    { t: 'Scan event log', s: 'checkout · return · zone', c: '#fbbf24' },
  ]
  const W = 1700
  const x0 = 110
  const gap = W / nodes.length
  const y = 330
  const flow = (frame % 120) / 120
  return (
    <AbsoluteFill>
      <svg width={1920} height={1080} style={{ position: 'absolute' }}>
        {nodes.slice(0, -1).map((_, i) => {
          const a = x0 + i * gap + 200
          const b = x0 + (i + 1) * gap + 8
          const p = prog(frame, 20 + i * 14, 14)
          return <line key={i} x1={a} y1={y + 60} x2={a + (b - a) * p} y2={y + 60} stroke="#2dd4bf" strokeWidth={3} strokeDasharray="8 8" opacity={0.7} />
        })}
        {frame > 120 &&
          nodes.slice(0, -1).map((_, i) => {
            const a = x0 + i * gap + 200
            const b = x0 + (i + 1) * gap + 8
            return <circle key={i} cx={a + (b - a) * flow} cy={y + 60} r={7} fill="#5eead4" />
          })}
        {/* fan-out to counter and map */}
        {[0, 1].map((k) => {
          const p = prog(frame, 130 + k * 10, 20)
          const sx = x0 + 6 * gap + 100
          const ex = k === 0 ? 700 : 1220
          return (
            <path
              key={k}
              d={`M ${sx} ${y + 130} C ${sx} ${y + 230}, ${ex} ${y + 200}, ${ex} ${y + 300}`}
              stroke="#fbbf24"
              strokeWidth={3}
              fill="none"
              pathLength={1}
              strokeDasharray="1"
              strokeDashoffset={1 - p}
            />
          )
        })}
      </svg>
      {nodes.map((n, i) => {
        const p = prog(frame, 10 + i * 14, 16, easeOut)
        return (
          <div
            key={n.t}
            style={{
              position: 'absolute',
              left: x0 + i * gap,
              top: y,
              width: 200,
              height: 130,
              opacity: p,
              transform: `translateY(${(1 - p) * 20}px)`,
              borderRadius: 16,
              background: 'rgba(4,28,30,.92)',
              border: `2px solid ${n.c}`,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center',
              textAlign: 'center',
              padding: 10,
            }}
          >
            <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 28, color: C.white }}>{n.t}</div>
            <div style={{ fontFamily: FONT.mono, fontSize: 15, color: n.c, marginTop: 6 }}>{n.s}</div>
          </div>
        )
      })}
      {[
        { t: 'Live counter', x: 560 },
        { t: 'Lab map · 3D / 2D', x: 1080 },
      ].map((n, k) => {
        const p = prog(frame, 150 + k * 10, 16, easeOut)
        return (
          <div
            key={n.t}
            style={{
              position: 'absolute',
              left: n.x,
              top: y + 300,
              width: 280,
              height: 96,
              opacity: p,
              borderRadius: 16,
              background: C.teal700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: FONT.display,
              fontWeight: 700,
              fontSize: 30,
              color: C.white,
              boxShadow: '0 20px 50px rgba(0,0,0,.4)',
            }}
          >
            {n.t}
          </div>
        )
      })}
      <div
        style={{
          position: 'absolute',
          top: y + 420,
          left: 0,
          right: 0,
          textAlign: 'center',
          fontFamily: FONT.body,
          fontSize: 24,
          color: C.teal100,
          opacity: prog(frame, 175, 20),
        }}
      >
        Counter and map are both computed from the same scan events · live sharing between devices goes through a relay (ntfy.sh)
      </div>
    </AbsoluteFill>
  )
}
