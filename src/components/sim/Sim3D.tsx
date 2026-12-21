import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import type { Lang } from '../../types/labtrack'
import {
  ARD,
  ARDUINO_PINS,
  BB,
  FLAME_PINS,
  PITCH,
  allBreadboardPoints,
  colX,
  pointLabel,
  pointPosition,
} from '../../sim/board'
import type { Lesson, PartDef, PartVisual, PointId, Wire } from '../../sim/types'

export interface Sim3DProps {
  lesson: Lesson
  wires: Wire[]
  visuals: Record<string, PartVisual>
  builtinLed: boolean
  flame: number
  /** Build mode: clicking points makes wires. */
  editable: boolean
  pending: PointId | null
  selectedWire: string | null
  focus: PointId[]
  /** Wires added in the current guide step: they pulse. */
  pulseWires: string[]
  lang: Lang
  onPoint: (id: PointId) => void
  onWire: (id: string) => void
  onButton: (partId: string, pressed: boolean) => void
  labels: { resetView: string; topView: string; unsupported: string; wire: string }
}

const LED_COLORS: Record<NonNullable<PartDef['color']>, string> = {
  red: '#ef4444',
  blue: '#3b82f6',
  green: '#22c55e',
  yellow: '#facc15',
}

const HOME_POS = new THREE.Vector3(-42, 185, 175)
const HOME_TARGET = new THREE.Vector3(-42, 0, -8)
const TOP_POS = new THREE.Vector3(-42, 270, 4)

function mat(color: string, opts: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...opts })
}

function box(w: number, h: number, d: number, m: THREE.Material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

function cyl(rTop: number, rBot: number, h: number, m: THREE.Material, seg = 20) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg), m)
  mesh.castShadow = true
  return mesh
}

function disposeObject(obj: THREE.Object3D) {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh
    if (!mesh.isMesh && !(child as THREE.Line).isLine) return
    mesh.geometry?.dispose()
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
    for (const m of mats) {
      if (!m) continue
      ;(m as THREE.MeshBasicMaterial).map?.dispose()
      m.dispose()
    }
  })
}

/** A flat canvas texture laid on a surface, drawn in mm with `scale` px per mm. */
function canvasPlane(w: number, d: number, scale: number, draw: (ctx: CanvasRenderingContext2D, s: number) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(w * scale)
  canvas.height = Math.round(d * scale)
  const ctx = canvas.getContext('2d')
  if (ctx) draw(ctx, scale)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.8 }),
  )
  plane.rotation.x = -Math.PI / 2
  plane.receiveShadow = true
  return plane
}

// ---------- Builders ----------

function buildArduino(pickables: THREE.Object3D[]) {
  const g = new THREE.Group()
  const w = ARD.x1 - ARD.x0
  const d = ARD.z1 - ARD.z0
  const cx = (ARD.x0 + ARD.x1) / 2

  // Acrylic case plate + PCB
  const acrylic = box(w + 6, 3, d + 6, new THREE.MeshPhysicalMaterial({ color: '#dfeff5', transparent: true, opacity: 0.45, roughness: 0.1 }))
  acrylic.position.set(cx, 1.5, 0)
  g.add(acrylic)
  const pcb = box(w, 1.6, d, mat('#155e9c', { roughness: 0.45 }))
  pcb.position.set(cx, ARD.top - 0.8, 0)
  g.add(pcb)

  // Silkscreen
  const silk = canvasPlane(w, d, 20, (ctx, s) => {
    ctx.fillStyle = 'rgba(255,255,255,0.92)'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const toX = (x: number) => (x - ARD.x0) * s
    const toY = (z: number) => (z - ARD.z0) * s
    ctx.font = `700 ${1.7 * s}px system-ui, sans-serif`
    for (const p of ARDUINO_PINS) {
      const label = p.label.replace(/^D/, '')
      ctx.save()
      const y = p.z < 0 ? toY(p.z + 5.2) : toY(p.z - 5.2)
      ctx.translate(toX(p.x), y)
      ctx.rotate(-Math.PI / 2)
      ctx.fillText(label, 0, 0)
      ctx.restore()
    }
    ctx.font = `800 ${5 * s}px system-ui, sans-serif`
    ctx.fillText('UNO', toX(cx + 8), toY(-2))
    ctx.font = `600 ${2.2 * s}px system-ui, sans-serif`
    ctx.fillText('DIGITAL (PWM ~)', toX(-80), toY(-13))
    ctx.fillText('POWER', toX(-88), toY(15))
    ctx.fillText('ANALOG IN', toX(-67), toY(15))
    ctx.fillText('L', toX(-97), toY(-11))
    ctx.fillText('ON', toX(-60), toY(4))
    ctx.fillText('TX RX', toX(-103), toY(-5))
  })
  silk.position.set(cx, ARD.top + 0.02, 0)
  g.add(silk)

  // Headers: black strips with a hole per pin.
  const headerMat = mat('#151515', { roughness: 0.8 })
  const holeMat = new THREE.MeshBasicMaterial({ color: '#000000' })
  const pickMat = new THREE.MeshBasicMaterial({ visible: false })
  for (const p of ARDUINO_PINS) {
    const seg = box(PITCH, ARD.headerTop - ARD.top, PITCH, headerMat)
    seg.position.set(p.x, (ARD.headerTop + ARD.top) / 2, p.z)
    g.add(seg)
    const hole = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), holeMat)
    hole.rotation.x = -Math.PI / 2
    hole.position.set(p.x, ARD.headerTop + 0.02, p.z)
    g.add(hole)
    if (p.usable) {
      const pick = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2, 2.4), pickMat)
      pick.position.set(p.x, ARD.headerTop, p.z)
      pick.userData.point = `ard:${p.id}`
      g.add(pick)
      pickables.push(pick)
    }
  }

  // USB-B, DC jack, chip, crystal, reset
  const usb = box(16, 11, 12, mat('#c0c6cc', { metalness: 0.8, roughness: 0.3 }))
  usb.position.set(ARD.x0 + 4, ARD.top + 5.5, -12)
  g.add(usb)
  const jack = box(14, 11, 9, mat('#111111'))
  jack.position.set(ARD.x0 + 3, ARD.top + 5.5, 16)
  g.add(jack)
  const chip = box(35, 3.5, 8, mat('#1b1b1b'))
  chip.position.set(-72, ARD.top + 1.75, 9)
  g.add(chip)
  const crystal = box(10, 3.2, 4.5, mat('#d1d5db', { metalness: 0.7 }))
  crystal.position.set(-96, ARD.top + 1.6, 4)
  g.add(crystal)
  const reset = box(6, 2.5, 6, mat('#cbd5e1'))
  reset.position.set(ARD.x0 + 6, ARD.top + 1.25, -22)
  g.add(reset)
  const resetCap = cyl(1.6, 1.6, 1.4, mat('#dc2626'))
  resetCap.position.set(ARD.x0 + 6, ARD.top + 3, -22)
  g.add(resetCap)

  // Status LEDs
  const lMat = mat('#7c2d12', { emissive: new THREE.Color('#fb923c'), emissiveIntensity: 0 })
  const lLed = box(2, 1, 1.2, lMat)
  lLed.position.set(-97, ARD.top + 0.5, -14)
  g.add(lLed)
  const onMat = mat('#14532d', { emissive: new THREE.Color('#4ade80'), emissiveIntensity: 2 })
  const onLed = box(2, 1, 1.2, onMat)
  onLed.position.set(-60, ARD.top + 0.5, 1)
  g.add(onLed)

  // USB cable running off the table edge
  const cable = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(ARD.x0 - 4, ARD.top + 5.5, -12),
        new THREE.Vector3(ARD.x0 - 30, 4, -20),
        new THREE.Vector3(ARD.x0 - 60, 2, -60),
        new THREE.Vector3(ARD.x0 - 90, 2, -140),
      ]),
      40,
      2.2,
      10,
    ),
    mat('#2563eb', { roughness: 0.4 }),
  )
  cable.castShadow = true
  g.add(cable)
  const plug = box(10, 9, 11, mat('#60a5fa', { transparent: true, opacity: 0.85 }))
  plug.position.set(ARD.x0 - 8, ARD.top + 5.5, -12)
  g.add(plug)

  return { group: g, lLed: lMat }
}

function buildBreadboard(pickables: THREE.Object3D[]) {
  const g = new THREE.Group()
  const w = BB.bodyX1 - BB.bodyX0
  const d = BB.bodyZ1 - BB.bodyZ0
  const cx = (BB.bodyX0 + BB.bodyX1) / 2
  const body = box(w, BB.top, d, mat('#f4f4ef', { roughness: 0.9 }))
  body.position.set(cx, BB.top / 2, 0)
  g.add(body)

  const top = canvasPlane(w, d, 16, (ctx, s) => {
    const toX = (x: number) => (x - BB.bodyX0) * s
    const toY = (z: number) => (z - BB.bodyZ0) * s
    // Centre channel
    ctx.fillStyle = '#dcdcd5'
    ctx.fillRect(0, toY(-1.4), w * s, 2.8 * s)
    // Rail lines
    const line = (z: number, color: string) => {
      ctx.fillStyle = color
      ctx.fillRect(toX(BB.x0 - 2), toY(z) - 0.2 * s, (BB.cols * PITCH + 2) * s, 0.4 * s)
    }
    line(-23.6, '#dc2626')
    line(-17.2, '#2563eb')
    line(17.2, '#2563eb')
    line(23.6, '#dc2626')
    // Holes
    ctx.fillStyle = '#3f3f46'
    const hole = (x: number, z: number) => ctx.fillRect(toX(x) - 0.55 * s, toY(z) - 0.55 * s, 1.1 * s, 1.1 * s)
    for (let c = 1; c <= BB.cols; c++) {
      for (const z of BB.rowZ) hole(colX(c), z)
      for (const r of Object.values(BB.rails)) hole(colX(c), r.z)
    }
    // Labels
    ctx.fillStyle = '#6b7280'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = `600 ${1.5 * s}px system-ui, sans-serif`
    for (let c = 1; c <= BB.cols; c++) {
      if (c === 1 || c % 5 === 0) {
        ctx.fillText(String(c), toX(colX(c)), toY(-15.9))
        ctx.fillText(String(c), toX(colX(c)), toY(15.9))
      }
    }
    BB.rows.forEach((r, i) => {
      ctx.fillText(r, toX(BB.x0 - 2.8), toY(BB.rowZ[i]))
      ctx.fillText(r, toX(colX(BB.cols) + 2.8), toY(BB.rowZ[i]))
    })
    ctx.font = `800 ${2.2 * s}px system-ui, sans-serif`
    for (const [, r] of Object.entries(BB.rails)) {
      ctx.fillStyle = r.sign === '+' ? '#dc2626' : '#2563eb'
      ctx.fillText(r.sign === '+' ? '+' : '−', toX(BB.x0 - 3), toY(r.z))
      ctx.fillText(r.sign === '+' ? '+' : '−', toX(colX(BB.cols) + 3), toY(r.z))
    }
  })
  top.position.set(cx, BB.top + 0.02, 0)
  g.add(top)

  const pickMat = new THREE.MeshBasicMaterial({ visible: false })
  const pickGeo = new THREE.BoxGeometry(2.3, 1.5, 2.3)
  for (const id of allBreadboardPoints()) {
    const pos = pointPosition(id, [])
    if (!pos) continue
    const pick = new THREE.Mesh(pickGeo, pickMat)
    pick.position.set(pos.x, pos.y, pos.z)
    pick.userData.point = id
    g.add(pick)
    pickables.push(pick)
  }
  return g
}

const legMat = () => mat('#cbd5e1', { metalness: 0.9, roughness: 0.25 })

/** A metal leg from a breadboard hole straight up to `height` mm. */
function leg(p: { x: number; y: number; z: number }, height: number, m: THREE.Material) {
  const l = cyl(0.25, 0.25, height, m, 8)
  l.position.set(p.x, p.y + height / 2 - 1, p.z)
  return l
}

type Updater = (v: PartVisual | undefined, t: number) => void

function buildPart(part: PartDef, parts: PartDef[], pickables: THREE.Object3D[]): { group: THREE.Group; update: Updater } {
  const g = new THREE.Group()
  const P = (pt: string) => pointPosition(pt, parts) ?? { x: 0, y: BB.top, z: 0 }
  const lm = legMat()

  if (part.kind === 'led') {
    const a = P(part.legs.anode)
    const c = P(part.legs.cathode)
    const cx = (a.x + c.x) / 2
    const cz = (a.z + c.z) / 2
    const base = BB.top + 4
    g.add(leg(a, 5, lm), leg(c, 5, lm))
    const color = LED_COLORS[part.color ?? 'red']
    const m = new THREE.MeshPhysicalMaterial({
      color,
      transparent: true,
      opacity: 0.88,
      roughness: 0.15,
      emissive: new THREE.Color(color),
      emissiveIntensity: 0,
    })
    const rim = cyl(2.9, 2.9, 1, m)
    rim.position.set(cx, base + 0.5, cz)
    const bodyM = cyl(2.5, 2.5, 4.8, m)
    bodyM.position.set(cx, base + 3.4, cz)
    const dome = new THREE.Mesh(new THREE.SphereGeometry(2.5, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), m)
    dome.position.set(cx, base + 5.8, cz)
    dome.castShadow = true
    g.add(rim, bodyM, dome)
    const light = new THREE.PointLight(color, 0, 70, 1.4)
    light.position.set(cx, base + 6, cz)
    g.add(light)
    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(6, 16, 12),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false }),
    )
    halo.position.set(cx, base + 4.5, cz)
    g.add(halo)
    const baseColor = new THREE.Color(color)
    const burnt = new THREE.Color('#3f3f46')
    return {
      group: g,
      update: (v) => {
        const on = v?.on ?? 0
        m.color.copy(v?.burned ? burnt : baseColor)
        m.emissiveIntensity = v?.burned ? 0 : on * 2.2
        light.intensity = v?.burned ? 0 : on * 350
        ;(halo.material as THREE.MeshBasicMaterial).opacity = v?.burned ? 0 : on * 0.22
      },
    }
  }

  if (part.kind === 'resistor') {
    const a = P(part.legs.a)
    const b = P(part.legs.b)
    const h = 3
    g.add(leg(a, h + 1, lm), leg(b, h + 1, lm))
    const lead = new THREE.Mesh(
      new THREE.CylinderGeometry(0.25, 0.25, Math.hypot(b.x - a.x, b.z - a.z), 8),
      lm,
    )
    lead.position.set((a.x + b.x) / 2, BB.top + h, (a.z + b.z) / 2)
    lead.rotation.z = Math.PI / 2
    lead.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x)
    g.add(lead)
    const body = new THREE.Group()
    const core = cyl(1.25, 1.25, 6.4, mat('#e0c9a0'))
    body.add(core)
    const bands = ['#dc2626', '#dc2626', '#7c2d12', '#d4a017']
    bands.forEach((c, i) => {
      const band = cyl(1.32, 1.32, 0.6, mat(c), 16)
      band.position.y = -2.2 + i * 1.3 + (i === 3 ? 0.6 : 0)
      body.add(band)
    })
    body.position.set((a.x + b.x) / 2, BB.top + h, (a.z + b.z) / 2)
    body.rotation.z = Math.PI / 2
    body.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x)
    g.add(body)
    return { group: g, update: () => {} }
  }

  if (part.kind === 'buzzer') {
    const a = P(part.legs.plus)
    const c = P(part.legs.minus)
    const cx = (a.x + c.x) / 2
    const cz = (a.z + c.z) / 2
    g.add(leg(a, 2, lm), leg(c, 2, lm))
    const body = new THREE.Group()
    const shell = cyl(6, 6, 9, mat('#18181b', { roughness: 0.5 }), 32)
    shell.position.y = 4.5
    body.add(shell)
    const topHole = cyl(1, 1, 0.3, new THREE.MeshBasicMaterial({ color: '#000' }))
    topHole.position.y = 9.05
    body.add(topHole)
    const plus = canvasPlane(4, 4, 30, (ctx, s) => {
      ctx.fillStyle = '#f8fafc'
      ctx.font = `800 ${3 * s}px system-ui`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('+', 2 * s, 2 * s)
    })
    plus.position.set(a.x - cx + 0.5, 9.1, -3)
    body.add(plus)
    body.position.set(cx, BB.top, cz)
    g.add(body)
    const waves: THREE.Mesh[] = []
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(7, 0.25, 8, 40),
        new THREE.MeshBasicMaterial({ color: '#f59e0b', transparent: true, opacity: 0 }),
      )
      ring.rotation.x = Math.PI / 2
      ring.position.set(cx, BB.top + 10, cz)
      g.add(ring)
      waves.push(ring)
    }
    return {
      group: g,
      update: (v, t) => {
        const on = v?.on ?? 0
        body.position.x = cx + (on ? Math.sin(t * 0.9) * 0.15 : 0)
        waves.forEach((ring, i) => {
          const phase = ((t / 600 + i / 3) % 1 + 1) % 1
          ring.scale.setScalar(1 + phase * 1.6)
          ;(ring.material as THREE.MeshBasicMaterial).opacity = on ? (1 - phase) * 0.7 : 0
        })
      },
    }
  }

  if (part.kind === 'button') {
    const a = P(part.legs.a)
    const b = P(part.legs.b)
    const cx = (a.x + b.x) / 2
    const cz = (a.z + b.z) / 2
    g.add(leg(a, 2, lm), leg(b, 2, lm))
    const base = box(6.2, 3.4, 6.2, mat('#27272a'))
    base.position.set(cx, BB.top + 1.7, cz)
    g.add(base)
    const capMat = mat('#0f172a', { emissive: new THREE.Color('#14b8a6'), emissiveIntensity: 0 })
    const cap = cyl(1.9, 1.9, 2.6, capMat)
    cap.position.set(cx, BB.top + 4.6, cz)
    cap.userData.button = part.id
    g.add(cap)
    const pick = new THREE.Mesh(new THREE.BoxGeometry(8, 8, 8), new THREE.MeshBasicMaterial({ visible: false }))
    pick.position.set(cx, BB.top + 3, cz)
    pick.userData.button = part.id
    g.add(pick)
    pickables.push(pick)
    return {
      group: g,
      update: (v) => {
        cap.position.y = BB.top + (v?.pressed ? 3.7 : 4.6)
        capMat.emissiveIntensity = v?.pressed ? 0.6 : 0
      },
    }
  }

  // Flame module (KY-026)
  const at = part.at ?? { x: 0, z: -50 }
  const pcbM = mat('#b91c1c', { roughness: 0.5 })
  const pcb = box(15, 1.6, 34, pcbM)
  pcb.position.set(at.x, 2.4, at.z)
  g.add(pcb)
  for (const [dx, dz] of [
    [-6, -15],
    [6, -15],
    [-6, 14],
    [6, 14],
  ]) {
    const st = cyl(1, 1, 1.6, mat('#d1d5db'))
    st.position.set(at.x + dx, 0.8, at.z + dz)
    g.add(st)
  }
  const silk = canvasPlane(15, 8, 30, (ctx, s) => {
    ctx.fillStyle = '#fff'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = `700 ${1.7 * s}px system-ui`
    FLAME_PINS.forEach((p, i) => ctx.fillText(p, (7.5 + (i - 1.5) * PITCH) * s, 5.5 * s))
    ctx.font = `700 ${1.5 * s}px system-ui`
    ctx.fillText('KY-026', 7.5 * s, 2 * s)
  })
  silk.position.set(at.x, 3.22, at.z + 11)
  g.add(silk)
  // Header: black spacer + horizontal gold pins.
  const spacer = box(4 * PITCH, 2.5, 2.5, mat('#111'))
  spacer.position.set(at.x, 4.2, at.z + 16.5)
  g.add(spacer)
  const pinM = mat('#eab308', { metalness: 0.9, roughness: 0.3 })
  FLAME_PINS.forEach((_p, i) => {
    const pin = cyl(0.32, 0.32, 6, pinM, 8)
    pin.rotation.x = Math.PI / 2
    pin.position.set(at.x + (i - 1.5) * PITCH, 4.2, at.z + 19)
    g.add(pin)
  })
  // IR receiver, pot, comparator
  const irM = mat('#0b0b0f', { roughness: 0.2 })
  const ir = cyl(2.5, 2.5, 6, irM)
  ir.rotation.x = Math.PI / 2
  ir.position.set(at.x, 6, at.z - 19)
  g.add(ir)
  const irDome = new THREE.Mesh(new THREE.SphereGeometry(2.5, 16, 12), irM)
  irDome.position.set(at.x, 6, at.z - 22)
  g.add(irDome)
  const irLegs = box(3, 0.4, 5, mat('#cbd5e1', { metalness: 0.8 }))
  irLegs.position.set(at.x, 3.6, at.z - 14)
  g.add(irLegs)
  const pot = box(6.5, 5, 6.5, mat('#2563eb'))
  pot.position.set(at.x - 2, 5.7, at.z - 4)
  g.add(pot)
  const screw = cyl(1.4, 1.4, 0.8, mat('#e5e7eb', { metalness: 0.8 }))
  screw.position.set(at.x - 2, 8.6, at.z - 4)
  g.add(screw)
  const ic = box(4, 1.6, 5, mat('#111'))
  ic.position.set(at.x + 3.5, 4, at.z + 4)
  g.add(ic)
  const pwrM = mat('#7f1d1d', { emissive: new THREE.Color('#ff2d2d'), emissiveIntensity: 0 })
  const sigM = mat('#7f1d1d', { emissive: new THREE.Color('#ff2d2d'), emissiveIntensity: 0 })
  const pwr = box(1.6, 0.8, 1, pwrM)
  pwr.position.set(at.x - 4.5, 3.6, at.z + 8)
  const sig = box(1.6, 0.8, 1, sigM)
  sig.position.set(at.x + 4.5, 3.6, at.z + 8)
  g.add(pwr, sig)

  const pickMat = new THREE.MeshBasicMaterial({ visible: false })
  for (const p of FLAME_PINS) {
    const pos = P(`${part.id}:${p}`)
    const pick = new THREE.Mesh(new THREE.BoxGeometry(2.3, 3, 4), pickMat)
    pick.position.set(pos.x, pos.y, pos.z - 1)
    pick.userData.point = `${part.id}:${p}`
    g.add(pick)
    pickables.push(pick)
  }

  return {
    group: g,
    update: (v) => {
      pwrM.emissiveIntensity = v?.powerLed ? 2.5 : 0
      sigM.emissiveIntensity = v?.signalLed ? 2.5 : 0
    },
  }
}

/** Candle in front of the flame sensor; distance and flame size follow the slider. */
function buildCandle(part: PartDef) {
  const at = part.at ?? { x: 0, z: -50 }
  const g = new THREE.Group()
  const wax = cyl(4, 4.3, 16, mat('#fef3c7', { roughness: 0.9 }))
  wax.position.y = 8
  g.add(wax)
  const wick = cyl(0.3, 0.3, 2, mat('#111'))
  wick.position.y = 17
  g.add(wick)
  const flameMat = new THREE.MeshBasicMaterial({ color: '#fb923c', transparent: true, opacity: 0.95 })
  const flameMesh = new THREE.Mesh(new THREE.SphereGeometry(1.6, 16, 12), flameMat)
  flameMesh.scale.set(1, 2.4, 1)
  flameMesh.position.y = 20.5
  g.add(flameMesh)
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.8, 12, 8),
    new THREE.MeshBasicMaterial({ color: '#fef08a' }),
  )
  core.scale.set(1, 2, 1)
  core.position.y = 19.6
  g.add(core)
  const light = new THREE.PointLight('#fb923c', 0, 90, 1.3)
  light.position.y = 22
  g.add(light)
  return {
    group: g,
    update: (strength: number, t: number) => {
      const lit = strength > 0.02
      flameMesh.visible = lit
      core.visible = lit
      light.intensity = lit ? 1200 * (0.85 + Math.sin(t / 70) * 0.1) : 0
      const flick = 1 + Math.sin(t / 55) * 0.08 + Math.sin(t / 23) * 0.05
      flameMesh.scale.set(flick, 2.4 * flick, flick)
      g.position.set(at.x, 0, at.z - 26 - (1 - strength) * 50)
    },
  }
}

function wireCurve(a: THREE.Vector3, b: THREE.Vector3) {
  const dist = a.distanceTo(b)
  const lift = Math.max(a.y, b.y) + 6 + Math.min(dist * 0.22, 30)
  const mid = a.clone().lerp(b, 0.5)
  mid.y = lift
  return new THREE.CatmullRomCurve3(
    [a, new THREE.Vector3(a.x, a.y + 7, a.z), mid, new THREE.Vector3(b.x, b.y + 7, b.z), b],
    false,
    'centripetal',
  )
}

// ---------- Component ----------

export function Sim3D(props: Sim3DProps) {
  const mountRef = useRef<HTMLDivElement>(null)
  const tipRef = useRef<HTMLDivElement>(null)
  const [unsupported, setUnsupported] = useState(false)
  const propsRef = useRef(props)
  propsRef.current = props

  const sceneRef = useRef<{
    scene: THREE.Scene
    wiresGroup: THREE.Group
    markers: THREE.Group
    wirePicks: THREE.Object3D[]
    updaters: Map<string, Updater>
    lLed: THREE.MeshStandardMaterial
    candle: ReturnType<typeof buildCandle> | null
    previewLine: THREE.Line
    hoverPoint: { current: PointId | null }
    setView: (pos: THREE.Vector3) => void
  } | null>(null)

  // Scene: rebuilt per lesson.
  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return
    const lesson = propsRef.current.lesson

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true })
    } catch {
      setUnsupported(true)
      return
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    mount.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#e9efef')
    const camera = new THREE.PerspectiveCamera(40, 1, 1, 2000)
    camera.position.copy(HOME_POS)
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.target.copy(HOME_TARGET)
    controls.enableDamping = true
    controls.minDistance = 35
    controls.maxDistance = 420
    controls.maxPolarAngle = Math.PI / 2 - 0.08
    controls.update()

    scene.add(new THREE.HemisphereLight(0xffffff, 0xb8c4c4, 1.6))
    const sun = new THREE.DirectionalLight(0xffffff, 1.6)
    sun.position.set(60, 220, 120)
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    Object.assign(sun.shadow.camera, { left: -180, right: 140, top: 120, bottom: -120, near: 10, far: 600 })
    sun.shadow.bias = -0.0005
    scene.add(sun)

    const table = new THREE.Mesh(new THREE.PlaneGeometry(900, 600), mat('#b9bdbf', { roughness: 0.95 }))
    table.rotation.x = -Math.PI / 2
    table.receiveShadow = true
    scene.add(table)

    const pickables: THREE.Object3D[] = []
    const ard = buildArduino(pickables)
    scene.add(ard.group)
    scene.add(buildBreadboard(pickables))

    const updaters = new Map<string, Updater>()
    let candle: ReturnType<typeof buildCandle> | null = null
    for (const part of lesson.parts) {
      const built = buildPart(part, lesson.parts, pickables)
      scene.add(built.group)
      updaters.set(part.id, built.update)
      if (part.kind === 'flame' && lesson.inputs?.flame) {
        candle = buildCandle(part)
        scene.add(candle.group)
      }
    }

    const wiresGroup = new THREE.Group()
    scene.add(wiresGroup)
    const markers = new THREE.Group()
    scene.add(markers)
    const previewLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
      new THREE.LineDashedMaterial({ color: '#0f766e', dashSize: 2, gapSize: 1.5 }),
    )
    previewLine.visible = false
    scene.add(previewLine)

    const hover = new THREE.Mesh(
      new THREE.TorusGeometry(1.7, 0.35, 8, 24),
      new THREE.MeshBasicMaterial({ color: '#0d9488' }),
    )
    hover.rotation.x = Math.PI / 2
    hover.visible = false
    scene.add(hover)

    let fly: { pos: THREE.Vector3; target: THREE.Vector3 } | null = null
    const stopFly = () => {
      fly = null
    }
    controls.addEventListener('start', stopFly)

    const hoverPoint = { current: null as PointId | null }
    const wirePicks: THREE.Object3D[] = []
    sceneRef.current = {
      scene,
      wiresGroup,
      markers,
      wirePicks,
      updaters,
      lLed: ard.lLed,
      candle,
      previewLine,
      hoverPoint,
      setView: (pos) => {
        fly = { pos: pos.clone(), target: HOME_TARGET.clone() }
      },
    }

    const resize = () => {
      const w = mount.clientWidth
      const h = mount.clientHeight
      if (!w || !h) return
      renderer.setSize(w, h)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(mount)

    // ----- Picking -----
    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()
    type Hit = { point: PointId } | { wire: string } | { button: string } | null
    const pick = (ev: PointerEvent): Hit => {
      const rect = renderer.domElement.getBoundingClientRect()
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1
      raycaster.setFromCamera(pointer, camera)
      const hits = raycaster.intersectObjects([...pickables, ...wirePicks], false)
      // A pin or hole under the cursor always wins over a wire arching above it,
      // so wires never block placing new ones. Wires are picked where no point is.
      const point = hits.find((h) => h.object.userData.point)
      if (point) return { point: point.object.userData.point as string }
      for (const h of hits) {
        const u = h.object.userData
        if (u.button) return { button: u.button as string }
        if (u.wire) return { wire: u.wire as string }
      }
      return null
    }

    let downAt: { x: number; y: number } | null = null
    let pressing: string | null = null
    const release = () => {
      if (pressing) {
        propsRef.current.onButton(pressing, false)
        pressing = null
        controls.enabled = true
      }
    }
    const onDown = (ev: PointerEvent) => {
      downAt = { x: ev.clientX, y: ev.clientY }
      const hit = pick(ev)
      if (hit && 'button' in hit) {
        pressing = hit.button
        controls.enabled = false
        propsRef.current.onButton(hit.button, true)
      }
    }
    const onUp = (ev: PointerEvent) => {
      if (pressing) {
        release()
        downAt = null
        return
      }
      if (!downAt) return
      const moved = Math.hypot(ev.clientX - downAt.x, ev.clientY - downAt.y)
      downAt = null
      if (moved > 6) return
      const p = propsRef.current
      if (!p.editable) return
      const hit = pick(ev)
      if (!hit) return
      if ('point' in hit) p.onPoint(hit.point)
      else if ('wire' in hit) p.onWire(hit.wire)
    }

    const tip = tipRef.current
    const onMove = (ev: PointerEvent) => {
      const p = propsRef.current
      const hit = downAt ? null : pick(ev)
      hoverPoint.current = hit && 'point' in hit ? hit.point : null
      if (hit && 'point' in hit) {
        const pos = pointPosition(hit.point, p.lesson.parts)
        if (pos) {
          hover.position.set(pos.x, pos.y + 0.3, pos.z)
          hover.visible = true
        }
      } else hover.visible = false
      renderer.domElement.style.cursor = hit ? (p.editable || 'button' in hit ? 'pointer' : 'help') : 'grab'
      if (!tip) return
      if (!hit || 'button' in hit) {
        tip.style.opacity = '0'
        return
      }
      let text = ''
      if ('point' in hit) {
        text = pointLabel(hit.point, p.lang, p.lesson.parts)
        if (hit.point.startsWith('ard:')) text = `Arduino ${text}`
        const occupant = p.lesson.parts.find((part) => part.kind !== 'flame' && Object.values(part.legs).includes(hit.point))
        if (occupant) {
          const legName = Object.entries(occupant.legs).find(([, v]) => v === hit.point)?.[0] ?? ''
          const sign = legName === 'anode' || legName === 'plus' ? ' (+)' : legName === 'cathode' || legName === 'minus' ? ' (−)' : ''
          text += ` · ${occupant.label[p.lang]}${sign}`
        }
      } else {
        const w = p.wires.find((x) => x.id === hit.wire)
        if (w) text = `${p.labels.wire}: ${pointLabel(w.a, p.lang, p.lesson.parts)} ↔ ${pointLabel(w.b, p.lang, p.lesson.parts)}`
      }
      const rect = mount.getBoundingClientRect()
      tip.textContent = text
      tip.style.opacity = text ? '1' : '0'
      tip.style.transform = `translate(${ev.clientX - rect.left + 14}px, ${ev.clientY - rect.top + 14}px)`
    }
    const onLeave = () => {
      hover.visible = false
      hoverPoint.current = null
      if (tip) tip.style.opacity = '0'
      release()
    }
    renderer.domElement.addEventListener('pointerdown', onDown)
    window.addEventListener('pointerup', onUp)
    renderer.domElement.addEventListener('pointermove', onMove)
    renderer.domElement.addEventListener('pointerleave', onLeave)

    // ----- Render loop -----
    let frame = 0
    const tmpA = new THREE.Vector3()
    const tmpB = new THREE.Vector3()
    const loop = () => {
      frame = requestAnimationFrame(loop)
      const t = performance.now()
      const p = propsRef.current
      for (const [id, up] of updaters) up(p.visuals[id], t)
      ard.lLed.emissiveIntensity = p.builtinLed ? 2.5 : 0
      candle?.update(p.flame, t)
      // Markers pulse
      const pulse = 0.5 + Math.sin(t / 180) * 0.5
      markers.children.forEach((m) => {
        const k = m.userData.kind as string
        if (k === 'focus') {
          m.scale.setScalar(1 + pulse * 0.5)
          ;((m as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.4 + pulse * 0.5
        }
      })
      wiresGroup.children.forEach((m) => {
        if (m.userData.pulse) {
          ;((m as THREE.Mesh).material as THREE.MeshStandardMaterial).emissiveIntensity = 0.15 + pulse * 0.6
        }
      })
      // Rubber band from the pending point to the cursor's point.
      if (p.pending && p.editable && hoverPoint.current && hoverPoint.current !== p.pending) {
        const a = pointPosition(p.pending, p.lesson.parts)
        const b = pointPosition(hoverPoint.current, p.lesson.parts)
        if (a && b) {
          const pts = wireCurve(tmpA.set(a.x, a.y, a.z).clone(), tmpB.set(b.x, b.y, b.z).clone()).getPoints(30)
          previewLine.geometry.setFromPoints(pts)
          previewLine.computeLineDistances()
          previewLine.visible = true
        }
      } else previewLine.visible = false
      if (fly) {
        camera.position.lerp(fly.pos, 0.1)
        controls.target.lerp(fly.target, 0.1)
        if (camera.position.distanceTo(fly.pos) < 0.5) fly = null
      }
      controls.update()
      renderer.render(scene, camera)
    }
    loop()

    return () => {
      cancelAnimationFrame(frame)
      ro.disconnect()
      controls.removeEventListener('start', stopFly)
      renderer.domElement.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      renderer.domElement.removeEventListener('pointermove', onMove)
      renderer.domElement.removeEventListener('pointerleave', onLeave)
      controls.dispose()
      disposeObject(scene)
      renderer.dispose()
      renderer.domElement.remove()
      sceneRef.current = null
    }
  }, [props.lesson.id])

  // Wires
  useEffect(() => {
    const s = sceneRef.current
    if (!s) return
    for (const child of [...s.wiresGroup.children]) {
      s.wiresGroup.remove(child)
      disposeObject(child)
    }
    s.wirePicks.length = 0
    const parts = props.lesson.parts
    for (const w of props.wires) {
      const pa = pointPosition(w.a, parts)
      const pb = pointPosition(w.b, parts)
      if (!pa || !pb) continue
      const a = new THREE.Vector3(pa.x, pa.y + 4.5, pa.z)
      const b = new THREE.Vector3(pb.x, pb.y + 4.5, pb.z)
      const selected = props.selectedWire === w.id
      const m = mat(w.color, {
        roughness: 0.45,
        emissive: new THREE.Color(selected ? '#ffffff' : w.color),
        emissiveIntensity: selected ? 0.55 : 0,
      })
      const tube = new THREE.Mesh(new THREE.TubeGeometry(wireCurve(a, b), 48, selected ? 0.75 : 0.6, 8), m)
      tube.castShadow = true
      tube.userData.wire = w.id
      tube.userData.pulse = props.pulseWires.includes(w.id)
      s.wiresGroup.add(tube)
      s.wirePicks.push(tube)
      // Dupont plugs at both ends
      for (const p of [pa, pb]) {
        const plug = box(1.9, 5, 1.9, mat('#111827'))
        plug.position.set(p.x, p.y + 2.3, p.z)
        s.wiresGroup.add(plug)
      }
    }
  }, [props.wires, props.selectedWire, props.pulseWires, props.lesson])

  // Focus + pending markers
  useEffect(() => {
    const s = sceneRef.current
    if (!s) return
    for (const child of [...s.markers.children]) {
      s.markers.remove(child)
      disposeObject(child)
    }
    const parts = props.lesson.parts
    const add = (pt: PointId, color: string, kind: string, r: number) => {
      const pos = pointPosition(pt, parts)
      if (!pos) return
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.4, 8, 28),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthTest: false }),
      )
      ring.rotation.x = Math.PI / 2
      ring.position.set(pos.x, pos.y + 0.4, pos.z)
      ring.userData.kind = kind
      ring.renderOrder = 10
      s.markers.add(ring)
    }
    for (const pt of props.focus) add(pt, '#f59e0b', 'focus', 2.2)
    if (props.pending) add(props.pending, '#e11d48', 'pending', 2.0)
  }, [props.focus, props.pending, props.lesson])

  return (
    <div className="sim3d">
      <div ref={mountRef} className="sim3d-mount" />
      <div ref={tipRef} className="sim3d-tip" />
      {unsupported ? (
        <div className="sim3d-unsupported">{props.labels.unsupported}</div>
      ) : (
        <div className="sim3d-views">
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => sceneRef.current?.setView(HOME_POS)}>
            ⟲ {props.labels.resetView}
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => sceneRef.current?.setView(TOP_POS)}>
            ⬇ {props.labels.topView}
          </button>
        </div>
      )}
    </div>
  )
}
