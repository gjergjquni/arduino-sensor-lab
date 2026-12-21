import React from 'react'
import { AbsoluteFill, Easing, Img, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { C, FONT } from '../theme'

export const ease = Easing.bezier(0.33, 0, 0.2, 1)
export const easeOut = Easing.bezier(0.16, 1, 0.3, 1)

export const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

/** 0→1 over [start, start+dur], eased. */
export function prog(frame: number, start: number, dur: number, e = ease) {
  return interpolate(frame, [start, start + dur], [0, 1], { ...clamp, easing: e })
}

/** Opacity that fades in at `a` and out at `b` (fade length f). */
export function window01(frame: number, a: number, b: number, f = 12) {
  return Math.min(prog(frame, a, f), 1 - prog(frame, b - f, f))
}

export const Backdrop: React.FC<{ light?: boolean; children?: React.ReactNode }> = ({ light, children }) => {
  const frame = useCurrentFrame()
  const drift = (frame * 0.15) % 64
  return (
    <AbsoluteFill
      style={{
        background: light
          ? `radial-gradient(1200px 700px at 20% 0%, ${C.teal50}, ${C.surface} 60%, #e6f2f3)`
          : `radial-gradient(1400px 900px at 30% 10%, #0b3a3d, ${C.night} 70%)`,
      }}
    >
      <AbsoluteFill
        style={{
          opacity: light ? 0.35 : 0.18,
          backgroundImage: `linear-gradient(${light ? 'rgba(0,114,119,.12)' : 'rgba(120,220,225,.14)'} 1px, transparent 1px), linear-gradient(90deg, ${light ? 'rgba(0,114,119,.12)' : 'rgba(120,220,225,.14)'} 1px, transparent 1px)`,
          backgroundSize: '64px 64px',
          backgroundPosition: `${drift}px ${drift}px`,
          maskImage: 'radial-gradient(circle at 50% 40%, black, transparent 75%)',
        }}
      />
      {children}
    </AbsoluteFill>
  )
}

/** An image or a clip from public/, chosen by file extension. */
export const Media: React.FC<{ src: string; style?: React.CSSProperties; startFrom?: number; playbackRate?: number; at?: number }> = ({
  src,
  style,
  startFrom,
  playbackRate,
  at = 0,
}) => {
  const s: React.CSSProperties = { width: '100%', height: '100%', objectFit: 'cover', display: 'block', ...style }
  if (src.endsWith('.mp4')) {
    // `at`: frame of the parent scene where the clip starts playing
    return (
      <Sequence from={at} layout="none">
        <OffthreadVideo src={staticFile(src)} style={s} muted startFrom={startFrom} playbackRate={playbackRate} />
      </Sequence>
    )
  }
  return <Img src={staticFile(src)} style={s} />
}

/**
 * A browser window holding real website footage. The URL bar shows the
 * route only: the footage is a local build of the same code (demo mode).
 */
export const BrowserFrame: React.FC<{
  route: string
  width: number
  children: React.ReactNode
  style?: React.CSSProperties
  dark?: boolean
}> = ({ route, width, children, style, dark }) => {
  const height = (width * 9) / 16
  return (
    <div
      style={{
        width,
        borderRadius: 18,
        overflow: 'hidden',
        background: dark ? '#0c2426' : C.white,
        boxShadow: '0 40px 120px rgba(0,20,22,.45), 0 0 0 1px rgba(255,255,255,.08)',
        ...style,
      }}
    >
      <div
        style={{
          height: 40,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '0 16px',
          background: dark ? '#0f2e31' : '#e8f0f1',
          borderBottom: '1px solid rgba(0,0,0,.06)',
        }}
      >
        {['#ef4444', '#f59e0b', '#10b981'].map((c) => (
          <span key={c} style={{ width: 12, height: 12, borderRadius: 6, background: c, opacity: 0.85 }} />
        ))}
        <div
          style={{
            marginLeft: 18,
            flex: 1,
            height: 24,
            borderRadius: 12,
            background: dark ? '#0a2224' : C.white,
            display: 'flex',
            alignItems: 'center',
            padding: '0 14px',
            fontFamily: FONT.mono,
            fontSize: 14,
            color: C.muted,
          }}
        >
          Arduino Sensor Lab&nbsp;&nbsp;
          <span style={{ color: C.teal700 }}>{route}</span>
        </div>
      </div>
      <div style={{ width, height, position: 'relative', overflow: 'hidden' }}>{children}</div>
    </div>
  )
}

/** Slow push-in / pan on a media element. Transform-origin in % of the frame. */
export const KenBurns: React.FC<{
  from?: number
  to?: number
  dur: number
  origin?: string
  start?: number
  children: React.ReactNode
}> = ({ from = 1, to = 1.06, dur, origin = '50% 50%', start = 0, children }) => {
  const frame = useCurrentFrame()
  const s = interpolate(frame, [start, start + dur], [from, to], { ...clamp, easing: ease })
  return (
    <AbsoluteFill style={{ transform: `scale(${s})`, transformOrigin: origin }}>{children}</AbsoluteFill>
  )
}

export const LowerThird: React.FC<{ name: string; role?: string; start: number; dur?: number }> = ({
  name,
  role = 'Team member · Arduino Sensor Lab',
  start,
  dur = 150,
}) => {
  const frame = useCurrentFrame()
  const p = prog(frame, start, 18, easeOut)
  const out = prog(frame, start + dur - 15, 15)
  const bar = prog(frame, start + 4, 22, easeOut)
  if (frame < start || frame > start + dur) return null
  return (
    <div
      style={{
        position: 'absolute',
        left: 96,
        bottom: 190,
        opacity: p * (1 - out),
        transform: `translateX(${(1 - p) * -40}px)`,
        display: 'flex',
        alignItems: 'stretch',
        gap: 18,
      }}
    >
      <div style={{ width: 6, borderRadius: 3, background: C.copper, transform: `scaleY(${bar})`, transformOrigin: 'top' }} />
      <div
        style={{
          background: 'rgba(4,28,30,.82)',
          backdropFilter: 'blur(10px)',
          padding: '16px 26px 16px 22px',
          borderRadius: 14,
          border: '1px solid rgba(255,255,255,.08)',
        }}
      >
        <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 40, color: C.white, letterSpacing: -0.5 }}>{name}</div>
        <div style={{ fontFamily: FONT.body, fontSize: 22, color: C.teal100, marginTop: 2 }}>{role}</div>
      </div>
    </div>
  )
}

export const TechLabel: React.FC<{
  text: string
  start: number
  end?: number
  x?: number
  y?: number
  accent?: string
  align?: 'left' | 'center'
  size?: number
}> = ({ text, start, end = 1e9, x = 96, y = 96, accent = C.teal500, align = 'left', size = 26 }) => {
  const frame = useCurrentFrame()
  const o = window01(frame, start, end, 12)
  if (o <= 0) return null
  const chars = Math.round(interpolate(frame, [start, start + 18], [0, text.length], clamp))
  return (
    <div
      style={{
        position: 'absolute',
        left: align === 'center' ? 0 : x,
        right: align === 'center' ? 0 : undefined,
        top: y,
        display: 'flex',
        justifyContent: align === 'center' ? 'center' : 'flex-start',
        opacity: o,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          fontFamily: FONT.mono,
          fontWeight: 500,
          fontSize: size,
          letterSpacing: 4,
          color: C.white,
          background: 'rgba(4,28,30,.78)',
          border: `1px solid ${accent}`,
          borderRadius: 10,
          padding: '10px 18px',
        }}
      >
        <span style={{ width: 10, height: 10, borderRadius: 5, background: accent, boxShadow: `0 0 14px ${accent}` }} />
        {text.slice(0, chars)}
      </div>
    </div>
  )
}

/** Shown whenever a scan in the footage was triggered with the app's own "Simulate a scan" control. */
export const SimBadge: React.FC<{ start?: number; end?: number; text?: string; top?: number; right?: number }> = ({
  start = 0,
  end = 1e9,
  text = "SIMULATED SCAN · triggered with the app's “Simulate a scan” button",
  top = 40,
  right = 40,
}) => {
  const frame = useCurrentFrame()
  const o = window01(frame, start, end, 10)
  return (
    <div
      style={{
        position: 'absolute',
        top,
        right,
        opacity: o,
        fontFamily: FONT.mono,
        fontSize: 17,
        letterSpacing: 1,
        color: '#1f1300',
        background: C.copperSoft,
        borderRadius: 8,
        padding: '8px 14px',
        boxShadow: '0 8px 30px rgba(0,0,0,.25)',
      }}
    >
      {text}
    </div>
  )
}

export const Kicker: React.FC<{ n: string; title: string; start?: number; end?: number; light?: boolean }> = ({
  n,
  title,
  start = 0,
  end = 1e9,
  light,
}) => {
  const frame = useCurrentFrame()
  const o = window01(frame, start, end, 14)
  return (
    <div style={{ position: 'absolute', left: 96, top: 64, opacity: o, display: 'flex', alignItems: 'baseline', gap: 16 }}>
      <span style={{ fontFamily: FONT.mono, fontSize: 20, color: C.copper, letterSpacing: 3 }}>{n}</span>
      <span
        style={{
          fontFamily: FONT.display,
          fontWeight: 600,
          fontSize: 26,
          letterSpacing: 3,
          textTransform: 'uppercase',
          color: light ? C.teal800 : C.teal100,
        }}
      >
        {title}
      </span>
    </div>
  )
}

/** Cross-fades children in at `a` and out at `b` (frames relative to the scene). */
export const Fade: React.FC<{ a: number; b: number; f?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({
  a,
  b,
  f = 15,
  children,
  style,
}) => {
  const frame = useCurrentFrame()
  if (frame < a - 1 || frame > b + 1) return null
  return <AbsoluteFill style={{ opacity: window01(frame, a, b, f), ...style }}>{children}</AbsoluteFill>
}
