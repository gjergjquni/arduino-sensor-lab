import type { Lang } from '../types/labtrack'
import type { PartDef, PointId } from './types'

/** All sizes in millimetres. The table is the plane y = 0. */
export const PITCH = 2.54

// ---------- Arduino Uno ----------
export const ARD = {
  x0: -122,
  x1: -53.4,
  z0: -26.7,
  z1: 26.7,
  /** Top of the PCB. */
  top: 4.6,
  /** Top of the female headers (where jumper wires go in). */
  headerTop: 13.1,
  digitalZ: -24.2,
  powerZ: 24.2,
}

interface HeaderPin {
  id: string
  label: string
  x: number
  z: number
  /** Only these accept wires. */
  usable: boolean
}

function buildArduinoPins(): HeaderPin[] {
  const pins: HeaderPin[] = []
  const top1 = ['SCL', 'SDA', 'AREF', 'GND1', 'D13', 'D12', 'D11', 'D10', 'D9', 'D8']
  const top2 = ['D7', 'D6', 'D5', 'D4', 'D3', 'D2', 'D1', 'D0']
  let x = -103
  top1.forEach((id, i) => {
    pins.push({ id, label: id.replace('GND1', 'GND'), x: x + i * PITCH, z: ARD.digitalZ, usable: !['SCL', 'SDA', 'AREF'].includes(id) })
  })
  x = x + 9 * PITCH + 4.06
  top2.forEach((id, i) => {
    pins.push({ id, label: id, x: x + i * PITCH, z: ARD.digitalZ, usable: true })
  })
  const bot1 = ['NC', 'IOREF', 'RESET', '3V3', '5V', 'GND2', 'GND3', 'VIN']
  const bot2 = ['A0', 'A1', 'A2', 'A3', 'A4', 'A5']
  x = -98
  bot1.forEach((id, i) => {
    pins.push({
      id,
      label: id.replace(/GND\d/, 'GND'),
      x: x + i * PITCH,
      z: ARD.powerZ,
      usable: ['3V3', '5V', 'GND2', 'GND3', 'VIN'].includes(id),
    })
  })
  x = x + 7 * PITCH + 4.06
  bot2.forEach((id, i) => {
    pins.push({ id, label: id, x: x + i * PITCH, z: ARD.powerZ, usable: true })
  })
  return pins
}

export const ARDUINO_PINS = buildArduinoPins()
const ardById = new Map(ARDUINO_PINS.map((p) => [p.id, p]))

// ---------- Breadboard (half size, 30 columns) ----------
export const BB = {
  cols: 30,
  x0: -36,
  top: 8.5,
  rows: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'],
  /** z of each row a–j; the channel runs between e and f. */
  rowZ: [-13.97, -11.43, -8.89, -6.35, -3.81, 3.81, 6.35, 8.89, 11.43, 13.97],
  rails: {
    tp: { z: -21.6, sign: '+' as const },
    tn: { z: -19.06, sign: '-' as const },
    bn: { z: 19.06, sign: '-' as const },
    bp: { z: 21.6, sign: '+' as const },
  },
  bodyX0: -41,
  bodyX1: 44,
  bodyZ0: -25,
  bodyZ1: 25,
}

export function colX(col: number) {
  return BB.x0 + (col - 1) * PITCH
}

export type RailKey = keyof typeof BB.rails

export function allBreadboardPoints(): PointId[] {
  const out: PointId[] = []
  for (let c = 1; c <= BB.cols; c++) {
    for (const r of BB.rows) out.push(`bb:${r}${c}`)
    for (const k of Object.keys(BB.rails)) out.push(`bb:${k}${c}`)
  }
  return out
}

interface ParsedHole {
  kind: 'hole'
  row: string
  col: number
}
interface ParsedRail {
  kind: 'rail'
  rail: RailKey
  col: number
}

export function parseBB(id: PointId): ParsedHole | ParsedRail | null {
  const m = /^bb:([a-j])(\d+)$/.exec(id)
  if (m) return { kind: 'hole', row: m[1], col: Number(m[2]) }
  const r = /^bb:(tp|tn|bp|bn)(\d+)$/.exec(id)
  if (r) return { kind: 'rail', rail: r[1] as RailKey, col: Number(r[2]) }
  return null
}

// ---------- Off-board modules ----------
export const FLAME_PINS = ['AO', 'G', '+', 'DO'] as const

/** Flame module: PCB lies flat, header pins point towards the viewer (+z). */
export function flamePinPos(part: PartDef, pin: string) {
  const at = part.at ?? { x: 0, z: -50 }
  const i = FLAME_PINS.indexOf(pin as (typeof FLAME_PINS)[number])
  return { x: at.x + (i - 1.5) * PITCH, y: 4.2, z: at.z + 21 }
}

// ---------- Shared helpers ----------

/** 3D position (mm) of the top of a point, where a wire end goes. */
export function pointPosition(id: PointId, parts: PartDef[]): { x: number; y: number; z: number } | null {
  if (id.startsWith('ard:')) {
    const p = ardById.get(id.slice(4))
    return p ? { x: p.x, y: ARD.headerTop, z: p.z } : null
  }
  const bb = parseBB(id)
  if (bb) {
    const x = colX(bb.col)
    if (bb.kind === 'hole') return { x, y: BB.top, z: BB.rowZ[BB.rows.indexOf(bb.row)] }
    return { x, y: BB.top, z: BB.rails[bb.rail].z }
  }
  const [partId, pin] = id.split(':')
  const part = parts.find((p) => p.id === partId)
  if (part?.kind === 'flame') return flamePinPos(part, pin)
  return null
}

/** Electrical node a point belongs to before any wires are added. */
export function pointNode(id: PointId): string {
  if (id.startsWith('ard:')) {
    const pin = id.slice(4)
    if (pin.startsWith('GND')) return 'GND'
    return pin
  }
  const bb = parseBB(id)
  if (bb) {
    if (bb.kind === 'hole') return `col${bb.col}${'abcde'.includes(bb.row) ? 'T' : 'B'}`
    return `rail_${bb.rail}`
  }
  return id
}

const railNames: Record<RailKey, Record<Lang, string>> = {
  tp: { sq: 'shina + lart', en: 'top + rail' },
  tn: { sq: 'shina − lart', en: 'top − rail' },
  bp: { sq: 'shina + poshtë', en: 'bottom + rail' },
  bn: { sq: 'shina − poshtë', en: 'bottom − rail' },
}

/** Short human name for a point, e.g. "D13", "a12", "top − rail". */
export function pointLabel(id: PointId, lang: Lang, parts: PartDef[] = []): string {
  if (id.startsWith('ard:')) {
    const p = ardById.get(id.slice(4))
    return p ? `${p.label}` : id
  }
  const bb = parseBB(id)
  if (bb) {
    if (bb.kind === 'hole') return `${bb.row}${bb.col}`
    return `${railNames[bb.rail][lang]} (${bb.col})`
  }
  const [partId, pin] = id.split(':')
  const part = parts.find((p) => p.id === partId)
  return part ? `${part.label[lang]} ${pin}` : id
}

export function isUsableArduinoPin(id: PointId) {
  const p = ardById.get(id.slice(4))
  return !!p?.usable
}
