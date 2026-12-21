import React, { useEffect, useMemo, useState } from 'react'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { continueRender, delayRender, staticFile } from 'remotion'

/**
 * Arduino Uno + RC522 (MFRC522) + tags + USB cable + laptop, modelled to
 * scale in centimetres (Uno 6.86 × 5.34 cm). Wiring follows
 * firmware/labtrack_reader/labtrack_reader.ino and the colours of the
 * website's RFID setup page.
 */

export const PITCH = 0.254
const UNO_TOP = 0.08
const HEADER_H = 0.85
export const HEADER_TOP = UNO_TOP + HEADER_H

// Digital header (far side, z = -2.35), right to left: D0 … D7 | D8 … D13, GND, AREF, SDA, SCL
const digitalX: Record<string, number> = {}
;['D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7'].forEach((p, i) => (digitalX[p] = 3.1 - i * PITCH))
;['D8', 'D9', 'D10', 'D11', 'D12', 'D13', 'GND', 'AREF', 'SDA', 'SCL'].forEach((p, i) => (digitalX[p] = 0.916 - i * PITCH))
// Power + analog header (near side, z = +2.35)
const powerX: Record<string, number> = {}
;['NC', 'IOREF', 'RESET', '3.3V', '5V', 'GND', 'GND2', 'VIN'].forEach((p, i) => (powerX[p] = -0.354 + i * PITCH))
;['A0', 'A1', 'A2', 'A3', 'A4', 'A5'].forEach((p, i) => (powerX[p] = 1.83 + i * PITCH))

export const DIGITAL_Z = -2.35
export const POWER_Z = 2.35

// RC522: board centred at x = 8.6, pins along its left edge (x = 5.95)
export const RC_X = 8.6
const RC_PIN_X = 5.95
const RC_TOP = 0.08
export const RC_PINS = ['SDA', 'SCK', 'MOSI', 'MISO', 'IRQ', 'GND', 'RST', '3.3V'] as const
const rcPinZ = (i: number) => (i - 3.5) * PITCH * 1.0

export const WIRING: { rc: (typeof RC_PINS)[number]; uno: string; color: string; side: 'digital' | 'power' | null }[] = [
  { rc: 'SDA', uno: 'D10', color: '#eab308', side: 'digital' },
  { rc: 'SCK', uno: 'D13', color: '#16a34a', side: 'digital' },
  { rc: 'MOSI', uno: 'D11', color: '#2563eb', side: 'digital' },
  { rc: 'MISO', uno: 'D12', color: '#7c3aed', side: 'digital' },
  { rc: 'IRQ', uno: '—', color: '#cbd5e1', side: null },
  { rc: 'GND', uno: 'GND', color: '#1f2937', side: 'power' },
  { rc: 'RST', uno: 'D9', color: '#f97316', side: 'digital' },
  { rc: '3.3V', uno: '3.3V', color: '#dc2626', side: 'power' },
]

export function unoPinPos(pin: string, side: 'digital' | 'power'): THREE.Vector3 {
  const x = side === 'digital' ? digitalX[pin] : powerX[pin]
  return new THREE.Vector3(x, HEADER_TOP, side === 'digital' ? DIGITAL_Z : POWER_Z)
}

export function rcPinPos(i: number, lift = 0): THREE.Vector3 {
  return new THREE.Vector3(RC_PIN_X, RC_TOP + 0.75 + lift, rcPinZ(i))
}

export function wireCurve(i: number): THREE.CatmullRomCurve3 | null {
  const w = WIRING[i]
  if (!w.side) return null
  const a = rcPinPos(i, 0.35)
  const b = unoPinPos(w.uno, w.side).add(new THREE.Vector3(0, 0.5, 0))
  const h = 2.3 + (w.side === 'digital' ? i * 0.16 : 0.35 + i * 0.08)
  const pts = [
    a,
    a.clone().add(new THREE.Vector3(-0.2, 0.9, 0)),
    new THREE.Vector3(THREE.MathUtils.lerp(a.x, b.x, 0.38), h, THREE.MathUtils.lerp(a.z, b.z, 0.3)),
    new THREE.Vector3(THREE.MathUtils.lerp(a.x, b.x, 0.75), h * 0.85, THREE.MathUtils.lerp(a.z, b.z, 0.78)),
    b.clone().add(new THREE.Vector3(0, 0.9, 0)),
    b,
  ]
  return new THREE.CatmullRomCurve3(pts, false, 'centripetal')
}

export const USB_START = new THREE.Vector3(-4.2, 0.63, -1.5)
export const LAPTOP_POS = new THREE.Vector3(-15, -0.6, 1.5)
export function usbCurve(): THREE.CatmullRomCurve3 {
  return new THREE.CatmullRomCurve3(
    [
      USB_START,
      new THREE.Vector3(-5.6, 0.55, -1.5),
      new THREE.Vector3(-7.5, -0.4, -0.6),
      new THREE.Vector3(-9.8, -0.55, 1.6),
      new THREE.Vector3(-11.2, -0.45, 2.2),
      new THREE.Vector3(-12.0, -0.25, 2.2),
    ],
    false,
    'centripetal',
  )
}

/** Loads a texture from public/ and holds the render until it is ready. */
export function useStaticTexture(path: string | null | undefined): THREE.Texture | null {
  const [tex, setTex] = useState<THREE.Texture | null>(null)
  const [handle] = useState(() => (path ? delayRender(`texture ${path}`) : null))
  useEffect(() => {
    if (!path || handle === null) return
    new THREE.TextureLoader().load(
      staticFile(path),
      (t) => {
        t.colorSpace = THREE.SRGBColorSpace
        t.anisotropy = 8
        setTex(t)
        continueRender(handle)
      },
      undefined,
      () => continueRender(handle),
    )
  }, [path, handle])
  return tex
}

/** Text painted on a canvas: for silkscreen, chip markings and floating labels. */
export function textTexture(
  text: string,
  opts: { w?: number; h?: number; font?: string; color?: string; bg?: string; align?: CanvasTextAlign; radius?: number; border?: string } = {},
) {
  const { w = 512, h = 128, font = '600 64px Inter, DejaVu Sans, sans-serif', color = '#fff', bg, align = 'center', radius = 24, border } = opts
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')!
  if (bg) {
    g.fillStyle = bg
    g.beginPath()
    g.roundRect(4, 4, w - 8, h - 8, radius)
    g.fill()
    if (border) {
      g.strokeStyle = border
      g.lineWidth = 6
      g.stroke()
    }
  }
  g.fillStyle = color
  g.font = font
  g.textAlign = align
  g.textBaseline = 'middle'
  const lines = text.split('\n')
  const lh = h / (lines.length + 0.4)
  lines.forEach((l, i) => g.fillText(l, align === 'center' ? w / 2 : 24, h / 2 + (i - (lines.length - 1) / 2) * lh))
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

export const Label3D: React.FC<{
  text: string
  position: THREE.Vector3 | [number, number, number]
  scale?: number
  opacity?: number
  bg?: string
  color?: string
  border?: string
  w?: number
}> = ({ text, position, scale = 1, opacity = 1, bg = 'rgba(4,28,30,0.88)', color = '#ffffff', border = '#00979d', w = 640 }) => {
  const tex = useMemo(
    () => textTexture(text, { w, h: 128, bg, color, border, font: '600 56px Inter, DejaVu Sans, sans-serif' }),
    [text, bg, color, border, w],
  )
  if (opacity <= 0.001) return null
  return (
    <sprite position={position as never} scale={[scale * (w / 128), scale, 1]} renderOrder={10}>
      <spriteMaterial map={tex} transparent opacity={opacity} depthTest={false} />
    </sprite>
  )
}

const Mat = {
  pcb: new THREE.MeshStandardMaterial({ color: '#00878f', roughness: 0.55, metalness: 0.05 }),
  pcbBlue: new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.5, metalness: 0.05 }),
  black: new THREE.MeshStandardMaterial({ color: '#141617', roughness: 0.6 }),
  chip: new THREE.MeshStandardMaterial({ color: '#1b1d1f', roughness: 0.35, metalness: 0.2 }),
  metal: new THREE.MeshStandardMaterial({ color: '#cfd6da', roughness: 0.25, metalness: 0.9 }),
  gold: new THREE.MeshStandardMaterial({ color: '#e2b04a', roughness: 0.3, metalness: 0.9 }),
  copper: new THREE.MeshStandardMaterial({ color: '#c9803a', roughness: 0.35, metalness: 0.7 }),
  white: new THREE.MeshStandardMaterial({ color: '#f5f7f8', roughness: 0.45 }),
  cap: new THREE.MeshStandardMaterial({ color: '#ca8a04', roughness: 0.5 }),
  laptop: new THREE.MeshStandardMaterial({ color: '#9aa4ab', roughness: 0.35, metalness: 0.6 }),
  laptopDark: new THREE.MeshStandardMaterial({ color: '#2a2f33', roughness: 0.5 }),
}

const Header: React.FC<{ x0: number; n: number; z: number; dir?: 1 | -1 }> = ({ x0, n, z, dir = 1 }) => {
  const len = n * PITCH
  const cx = x0 + (dir * (len - PITCH)) / 2
  return (
    <group>
      <mesh position={[cx, UNO_TOP + HEADER_H / 2, z]} material={Mat.black}>
        <boxGeometry args={[len, HEADER_H, 0.25]} />
      </mesh>
      {Array.from({ length: n }, (_, i) => (
        <mesh key={i} position={[x0 + dir * i * PITCH, HEADER_TOP + 0.002, z]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.1, 0.1]} />
          <meshBasicMaterial color="#000000" />
        </mesh>
      ))}
    </group>
  )
}

export const ArduinoUno: React.FC = () => {
  const silk = useMemo(() => textTexture('UNO', { w: 512, h: 256, font: '800 170px Inter, DejaVu Sans, sans-serif', color: '#e8fbfb' }), [])
  const brand = useMemo(() => textTexture('ARDUINO', { w: 512, h: 128, font: '700 80px Inter, DejaVu Sans, sans-serif', color: '#e8fbfb' }), [])
  const mcu = useMemo(() => textTexture('ATMEGA328P', { w: 512, h: 96, font: '600 52px DejaVu Sans Mono, monospace', color: '#9ca3af' }), [])
  const dLabels = useMemo(
    () =>
      textTexture('SCL SDA AREF GND 13 12 ~11 ~10 ~9 8     7 ~6 ~5 4 ~3 2 TX1 RX0', {
        w: 2048,
        h: 64,
        font: '600 34px DejaVu Sans Mono, monospace',
        color: '#ffffff',
      }),
    [],
  )
  const pLabels = useMemo(
    () =>
      textTexture('IOREF RESET 3.3V 5V GND GND VIN   A0 A1 A2 A3 A4 A5', {
        w: 2048,
        h: 64,
        font: '600 34px DejaVu Sans Mono, monospace',
        color: '#ffffff',
      }),
    [],
  )
  return (
    <group>
      {/* PCB */}
      <mesh position={[0, 0, 0]} material={Mat.pcb}>
        <boxGeometry args={[6.86, 0.16, 5.34]} />
      </mesh>
      {[
        [-3.0, -2.2],
        [3.1, -2.0],
        [3.1, 2.1],
        [-2.3, 2.3],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, UNO_TOP + 0.001, z]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.1, 0.17, 24]} />
          <meshStandardMaterial color="#d8dde0" metalness={0.8} roughness={0.3} />
        </mesh>
      ))}
      {/* silkscreen */}
      <mesh position={[1.2, UNO_TOP + 0.002, 0.55]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.0, 1.0]} />
        <meshBasicMaterial map={silk} transparent />
      </mesh>
      <mesh position={[1.25, UNO_TOP + 0.002, 1.25]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.8, 0.45]} />
        <meshBasicMaterial map={brand} transparent />
      </mesh>
      <mesh position={[0.7, UNO_TOP + 0.002, DIGITAL_Z + 0.33]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[5.4, 0.17]} />
        <meshBasicMaterial map={dLabels} transparent />
      </mesh>
      <mesh position={[1.1, UNO_TOP + 0.002, POWER_Z - 0.33]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[4.3, 0.15]} />
        <meshBasicMaterial map={pLabels} transparent />
      </mesh>
      {/* USB-B and barrel jack */}
      <mesh position={[-3.43 + 0.25, UNO_TOP + 0.55, -1.5]} material={Mat.metal}>
        <boxGeometry args={[1.6, 1.1, 1.2]} />
      </mesh>
      <mesh position={[-3.43 + 0.3, UNO_TOP + 0.55, 1.75]} material={Mat.black}>
        <boxGeometry args={[1.4, 1.1, 0.9]} />
      </mesh>
      {/* ATmega328P DIP-28 */}
      <mesh position={[1.0, UNO_TOP + 0.3, -0.55]} material={Mat.chip}>
        <boxGeometry args={[3.55, 0.36, 0.75]} />
      </mesh>
      <mesh position={[1.0, UNO_TOP + 0.481, -0.55]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.4, 0.45]} />
        <meshBasicMaterial map={mcu} transparent />
      </mesh>
      {Array.from({ length: 14 }, (_, i) =>
        [-0.42, 0.42].map((dz) => (
          <mesh key={`${i}${dz}`} position={[1.0 - 1.65 + i * PITCH, UNO_TOP + 0.12, -0.55 + dz]} material={Mat.metal}>
            <boxGeometry args={[0.06, 0.24, 0.1]} />
          </mesh>
        )),
      )}
      <mesh position={[-0.6, UNO_TOP + 0.15, -1.6]} material={Mat.chip}>
        <boxGeometry args={[0.7, 0.1, 0.7]} />
      </mesh>
      {/* crystal, reset button, capacitors, LEDs */}
      <mesh position={[-1.2, UNO_TOP + 0.18, 0.4]} rotation={[0, 0, Math.PI / 2]} material={Mat.metal}>
        <capsuleGeometry args={[0.16, 0.45, 6, 16]} />
      </mesh>
      <group position={[-2.55, UNO_TOP, -2.25]}>
        <mesh position={[0, 0.12, 0]} material={Mat.metal}>
          <boxGeometry args={[0.55, 0.22, 0.55]} />
        </mesh>
        <mesh position={[0, 0.3, 0]}>
          <cylinderGeometry args={[0.15, 0.15, 0.12, 20]} />
          <meshStandardMaterial color="#d43b3b" roughness={0.5} />
        </mesh>
      </group>
      {[
        [-2.1, 1.0],
        [-1.6, 1.0],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, UNO_TOP + 0.4, z]} material={Mat.metal}>
          <cylinderGeometry args={[0.28, 0.28, 0.8, 24]} />
        </mesh>
      ))}
      {[
        ['#facc15', -1.9],
        ['#facc15', -1.65],
        ['#facc15', -1.4],
        ['#22c55e', 2.6],
      ].map(([c, x], i) => (
        <mesh key={i} position={[x as number, UNO_TOP + 0.05, i < 3 ? -1.4 : 1.3]}>
          <boxGeometry args={[0.12, 0.08, 0.2]} />
          <meshStandardMaterial color={c as string} emissive={c as string} emissiveIntensity={i === 3 ? 1.4 : 0.2} />
        </mesh>
      ))}
      {/* headers */}
      <Header x0={3.1} n={8} z={DIGITAL_Z} dir={-1} />
      <Header x0={0.916} n={10} z={DIGITAL_Z} dir={-1} />
      <Header x0={-0.354} n={8} z={POWER_Z} />
      <Header x0={1.83} n={6} z={POWER_Z} />
      {/* ICSP */}
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} position={[3.0 + (i % 2) * PITCH, UNO_TOP + 0.3, -0.25 + Math.floor(i / 2) * PITCH]} material={Mat.gold}>
          <boxGeometry args={[0.06, 0.6, 0.06]} />
        </mesh>
      ))}
    </group>
  )
}

export const RC522: React.FC<{ glow?: number }> = ({ glow = 0 }) => {
  const label = useMemo(() => textTexture('RFID-RC522', { w: 512, h: 96, font: '700 56px Inter, DejaVu Sans, sans-serif', color: '#e0e7ff' }), [])
  const pinText = useMemo(
    () => textTexture('SDA SCK MOSI MISO IRQ GND RST 3.3V', { w: 1024, h: 64, font: '600 30px DejaVu Sans Mono, monospace', color: '#ffffff' }),
    [],
  )
  const coil = useMemo(() => {
    const g = new THREE.Group()
    for (let k = 0; k < 4; k++) {
      const w = 4.1 - k * 0.32
      const h = 3.2 - k * 0.32
      const shape = new THREE.Shape()
      shape.moveTo(-w / 2, -h / 2)
      shape.lineTo(w / 2, -h / 2)
      shape.lineTo(w / 2, h / 2)
      shape.lineTo(-w / 2, h / 2)
      shape.lineTo(-w / 2, -h / 2)
      const hole = new THREE.Path()
      const t = 0.07
      hole.moveTo(-w / 2 + t, -h / 2 + t)
      hole.lineTo(w / 2 - t, -h / 2 + t)
      hole.lineTo(w / 2 - t, h / 2 - t)
      hole.lineTo(-w / 2 + t, h / 2 - t)
      hole.lineTo(-w / 2 + t, -h / 2 + t)
      shape.holes.push(hole)
      const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), Mat.copper)
      m.rotation.x = -Math.PI / 2
      g.add(m)
    }
    return g
  }, [])
  return (
    <group position={[RC_X, 0, 0]}>
      <mesh material={Mat.pcbBlue}>
        <boxGeometry args={[6.0, 0.16, 4.0]} />
      </mesh>
      <primitive object={coil} position={[0.75, RC_TOP + 0.003, 0]} />
      <mesh position={[0.75, RC_TOP + 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[4.0, 3.1]} />
        <meshBasicMaterial color="#38e1e8" transparent opacity={0.35 * glow} />
      </mesh>
      {/* MFRC522 chip, crystal, passives */}
      <mesh position={[-1.95, RC_TOP + 0.08, -0.4]} rotation={[0, Math.PI / 4, 0]} material={Mat.chip}>
        <boxGeometry args={[0.55, 0.12, 0.55]} />
      </mesh>
      <mesh position={[-1.95, RC_TOP + 0.1, 0.75]} rotation={[0, 0, Math.PI / 2]} material={Mat.metal}>
        <capsuleGeometry args={[0.12, 0.35, 6, 14]} />
      </mesh>
      {[
        [-1.5, -1.2],
        [-1.3, 1.3],
        [-2.3, 1.4],
        [-2.3, -1.4],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, RC_TOP + 0.05, z]} material={Mat.cap}>
          <boxGeometry args={[0.18, 0.1, 0.1]} />
        </mesh>
      ))}
      <mesh position={[0.8, RC_TOP + 0.004, 1.82]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.8, 0.33]} />
        <meshBasicMaterial map={label} transparent />
      </mesh>
      {/* 8-pin header on the left edge */}
      <mesh position={[RC_PIN_X - RC_X, RC_TOP + 0.13, 0]} material={Mat.black}>
        <boxGeometry args={[0.25, 0.25, 8 * PITCH]} />
      </mesh>
      {RC_PINS.map((_, i) => (
        <mesh key={i} position={[RC_PIN_X - RC_X, RC_TOP + 0.4, rcPinZ(i)]} material={Mat.gold}>
          <boxGeometry args={[0.064, 0.7, 0.064]} />
        </mesh>
      ))}
      <mesh position={[RC_PIN_X - RC_X + 0.45, RC_TOP + 0.003, 0]} rotation={[-Math.PI / 2, 0, -Math.PI / 2]}>
        <planeGeometry args={[2.1, 0.13]} />
        <meshBasicMaterial map={pinText} transparent />
      </mesh>
    </group>
  )
}

/** One jumper wire, drawn from the RC522 pin to the Uno header as `p` goes 0 → 1. */
export const Wire: React.FC<{ i: number; p: number; glow?: number }> = ({ i, p, glow = 0 }) => {
  const curve = useMemo(() => wireCurve(i), [i])
  const geo = useMemo(() => (curve ? new THREE.TubeGeometry(curve, 160, 0.055, 10, false) : null), [curve])
  const color = WIRING[i].color
  if (!curve || !geo || p <= 0) return null
  const segs = Math.floor(160 * Math.min(1, p))
  geo.setDrawRange(0, segs * 10 * 6)
  const a = rcPinPos(i, 0.35)
  const b = curve.getPoint(1)
  const plug = THREE.MathUtils.clamp((p - 0.92) / 0.08, 0, 1)
  return (
    <group>
      <mesh geometry={geo}>
        <meshStandardMaterial color={color} roughness={0.45} emissive={color} emissiveIntensity={0.15 + glow * 0.9} />
      </mesh>
      {/* female housing on the RC522 pin */}
      <mesh position={[a.x, a.y - 0.05, a.z]} material={Mat.black}>
        <boxGeometry args={[0.24, 0.55, 0.24]} />
      </mesh>
      {/* male end dropping into the Uno socket */}
      {plug > 0 && (
        <mesh position={[b.x, b.y - 0.25 + (1 - plug) * 0.6, b.z]} material={Mat.black}>
          <boxGeometry args={[0.22, 0.5, 0.22]} />
        </mesh>
      )}
    </group>
  )
}

export const UsbCable: React.FC<{ p: number; glow?: number }> = ({ p, glow = 0 }) => {
  const curve = useMemo(() => usbCurve(), [])
  const geo = useMemo(() => new THREE.TubeGeometry(curve, 200, 0.16, 12, false), [curve])
  if (p <= 0) return null
  geo.setDrawRange(0, Math.floor(200 * Math.min(1, p)) * 12 * 6)
  return (
    <group>
      <mesh geometry={geo}>
        <meshStandardMaterial color="#2b2f33" roughness={0.6} emissive="#38e1e8" emissiveIntensity={glow * 0.5} />
      </mesh>
      <mesh position={[USB_START.x - 0.55, USB_START.y, USB_START.z]} material={Mat.laptopDark}>
        <boxGeometry args={[0.9, 0.85, 0.95]} />
      </mesh>
    </group>
  )
}

export const Laptop: React.FC<{ screen?: string | null; opacity?: number }> = ({ screen, opacity = 1 }) => {
  const tex = useStaticTexture(screen)
  if (opacity <= 0) return null
  return (
    <group position={LAPTOP_POS} rotation={[0, 0.55, 0]}>
      <mesh position={[0, 0.17, 0]} material={Mat.laptop}>
        <boxGeometry args={[11, 0.34, 7.4]} />
      </mesh>
      <mesh position={[0, 0.35, 0.6]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[9.6, 4.4]} />
        <meshStandardMaterial color="#1f2427" roughness={0.8} />
      </mesh>
      <group position={[0, 0.34, -3.65]} rotation={[-0.28, 0, 0]}>
        <mesh position={[0, 3.6, -0.1]} material={Mat.laptop}>
          <boxGeometry args={[11, 7.2, 0.22]} />
        </mesh>
        <mesh position={[0, 3.6, 0.02]}>
          <planeGeometry args={[10.4, 6.6]} />
          <meshBasicMaterial color="#0b1415" />
        </mesh>
        {tex && (
          <mesh position={[0, 3.6, 0.03]}>
            <planeGeometry args={[10.2, 5.74]} />
            <meshBasicMaterial map={tex} toneMapped={false} />
          </mesh>
        )}
      </group>
    </group>
  )
}

/** Blue key fob (Sensor Kit tag) or white MIFARE card (iPad tag). */
export const Tag: React.FC<{ kind: 'fob' | 'card'; position: [number, number, number]; glow?: number; label?: string }> = ({
  kind,
  position,
  glow = 0,
  label,
}) => {
  const cardTex = useMemo(
    () => textTexture(label ?? 'MIFARE 13.56 MHz', { w: 1024, h: 640, bg: '#f8fafc', color: '#0f1c1d', font: '700 84px Inter, DejaVu Sans, sans-serif', radius: 40 }),
    [label],
  )
  if (kind === 'card') {
    return (
      <group position={position} rotation={[0, 0.15, 0]}>
        <mesh>
          <boxGeometry args={[8.56, 0.08, 5.4]} />
          <meshStandardMaterial color="#f5f7f8" roughness={0.4} emissive="#38e1e8" emissiveIntensity={glow * 0.6} />
        </mesh>
        <mesh position={[0, 0.042, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[8.4, 5.25]} />
          <meshBasicMaterial map={cardTex} transparent />
        </mesh>
      </group>
    )
  }
  return (
    <group position={position} rotation={[0, -0.5, 0]}>
      <mesh scale={[1, 1, 1.25]}>
        <cylinderGeometry args={[1.25, 1.25, 0.5, 40]} />
        <meshStandardMaterial color="#1e5bd6" roughness={0.35} emissive="#38e1e8" emissiveIntensity={glow * 0.8} />
      </mesh>
      <mesh position={[0, 0, -1.75]}>
        <torusGeometry args={[0.38, 0.13, 12, 32]} />
        <meshStandardMaterial color="#1e5bd6" roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.26, 0.1]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.7, 32]} />
        <meshStandardMaterial color="#3b82f6" roughness={0.2} />
      </mesh>
    </group>
  )
}

/** 13.56 MHz field: rings rising from the antenna. */
export const RfField: React.FC<{ frame: number; intensity: number }> = ({ frame, intensity }) => {
  if (intensity <= 0) return null
  return (
    <group position={[RC_X + 0.75, RC_TOP + 0.05, 0]}>
      {Array.from({ length: 5 }, (_, k) => {
        const t = ((frame / 45 + k / 5) % 1 + 1) % 1
        return (
          <mesh key={k} position={[0, t * 3.2, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1 + t * 0.6, 0.8 + t * 0.5, 1]}>
            <ringGeometry args={[1.8, 1.9, 64]} />
            <meshBasicMaterial color="#5eead4" transparent opacity={(1 - t) * 0.55 * intensity} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
        )
      })}
    </group>
  )
}

/** Glowing data packets travelling along a curve. */
export const Packets: React.FC<{ curve: THREE.Curve<THREE.Vector3>; t: number; count?: number; color?: string; reverse?: boolean; size?: number }> = ({
  curve,
  t,
  count = 4,
  color = '#5eead4',
  reverse,
  size = 0.12,
}) => {
  if (t <= 0 || t >= 1) return null
  return (
    <group>
      {Array.from({ length: count }, (_, k) => {
        const u = t * 1.4 - k * 0.1
        if (u < 0 || u > 1) return null
        const pt = curve.getPoint(reverse ? 1 - u : u)
        return (
          <mesh key={k} position={pt}>
            <sphereGeometry args={[size, 16, 16]} />
            <meshBasicMaterial color={color} toneMapped={false} />
          </mesh>
        )
      })}
    </group>
  )
}

export interface Cam {
  pos: [number, number, number]
  target: [number, number, number]
  fov?: number
}

export function lerpCam(a: Cam, b: Cam, k: number): Cam {
  const l = (x: number, y: number) => x + (y - x) * k
  return {
    pos: [l(a.pos[0], b.pos[0]), l(a.pos[1], b.pos[1]), l(a.pos[2], b.pos[2])],
    target: [l(a.target[0], b.target[0]), l(a.target[1], b.target[1]), l(a.target[2], b.target[2])],
    fov: l(a.fov ?? 35, b.fov ?? 35),
  }
}

export const CameraRig: React.FC<{ cam: Cam }> = ({ cam }) => {
  const { camera } = useThree()
  camera.position.set(...cam.pos)
  ;(camera as THREE.PerspectiveCamera).fov = cam.fov ?? 35
  camera.lookAt(new THREE.Vector3(...cam.target))
  camera.updateProjectionMatrix()
  return null
}

export const Lights: React.FC = () => (
  <>
    <ambientLight intensity={0.55} />
    <hemisphereLight args={['#dff7f8', '#0b2a2c', 0.6]} />
    <directionalLight position={[6, 14, 10]} intensity={1.5} />
    <directionalLight position={[-10, 6, -8]} intensity={0.6} color="#7dd3d8" />
    <pointLight position={[8, 5, 4]} intensity={8} distance={18} color="#fde68a" />
  </>
)

export const Ground: React.FC<{ color?: string }> = ({ color = '#0a2426' }) => {
  const tex = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 512
    const g = c.getContext('2d')!
    const r = g.createRadialGradient(256, 256, 10, 256, 256, 256)
    r.addColorStop(0, '#16494c')
    r.addColorStop(1, color)
    g.fillStyle = r
    g.fillRect(0, 0, 512, 512)
    g.strokeStyle = 'rgba(120,220,225,0.12)'
    g.lineWidth = 1
    for (let i = 0; i <= 512; i += 32) {
      g.beginPath()
      g.moveTo(i, 0)
      g.lineTo(i, 512)
      g.moveTo(0, i)
      g.lineTo(512, i)
      g.stroke()
    }
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [color])
  return (
    <mesh position={[0, -0.6, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[80, 80]} />
      <meshStandardMaterial map={tex} roughness={0.95} />
    </mesh>
  )
}
