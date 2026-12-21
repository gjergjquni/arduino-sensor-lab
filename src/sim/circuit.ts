import { pointNode } from './board'
import type { PartDef, PartVisual, Wire } from './types'

export type PinMode = 'INPUT' | 'OUTPUT' | 'INPUT_PULLUP'

export interface PinState {
  mode: PinMode
  /** Digital level written by the sketch. */
  level: 0 | 1
  /** analogWrite duty 0–1 (null when not used). */
  duty: number | null
  /** tone() frequency in Hz, 0 = none. */
  freq: number
}

export interface CircuitInput {
  parts: PartDef[]
  wires: Wire[]
  pins: Record<string, PinState>
  pressed: Record<string, boolean>
  /** Flame strength near the sensor 0–1. */
  flame: number
}

export type Level = 'H' | 'L' | 'Z' | 'X'

export type CircuitWarning = 'short' | 'burned' | 'reversed' | 'floating' | 'weak'

/** Brightness an LED gets from an internal pull-up (digitalWrite without pinMode OUTPUT). */
export const PULLUP_DUTY = 0.07

export interface CircuitResult {
  parts: Record<string, PartVisual>
  warnings: Set<CircuitWarning>
  /** Level seen by an Arduino pin (D2, A0 …). */
  level: (pin: string) => Level
  analog: (pin: string) => number
  /** Arduino nodes (D13, GND …) that share a net with nothing but themselves are left out. */
  netOf: (node: string) => string
}

class UnionFind {
  private parent = new Map<string, string>()
  find(a: string): string {
    let p = this.parent.get(a)
    if (p === undefined) {
      this.parent.set(a, a)
      return a
    }
    if (p === a) return a
    p = this.find(p)
    this.parent.set(a, p)
    return p
  }
  union(a: string, b: string) {
    const ra = this.find(a)
    const rb = this.find(b)
    if (ra !== rb) this.parent.set(ra, rb)
  }
}

interface Source {
  level: 'H' | 'L'
  duty: number
  freq: number
}

export const FLAME_THRESHOLD = 0.45

/** Nodes connected by wires (and the breadboard strips they plug into). */
export function wireUnion(wires: Wire[], extra: [string, string][] = []) {
  const uf = new UnionFind()
  for (const w of wires) uf.union(pointNode(w.a), pointNode(w.b))
  for (const [a, b] of extra) uf.union(a, b)
  return uf
}

export function evaluateCircuit(input: CircuitInput): CircuitResult {
  const { parts, wires, pins, pressed, flame } = input

  const buttonLinks: [string, string][] = []
  const resistorLinks: [string, string][] = []
  for (const p of parts) {
    if (p.kind === 'button' && pressed[p.id]) buttonLinks.push([pointNode(p.legs.a), pointNode(p.legs.b)])
    if (p.kind === 'resistor') resistorLinks.push([pointNode(p.legs.a), pointNode(p.legs.b)])
  }

  /** Hard nets: wires, breadboard strips, pressed buttons. */
  const hard = wireUnion(wires, buttonLinks)
  /** Soft nets: hard nets joined through resistors. */
  const soft = wireUnion(wires, [...buttonLinks, ...resistorLinks])

  const hardSources = new Map<string, Source[]>()
  const softSources = new Map<string, Source[]>()
  const addSource = (node: string, s: Source) => {
    const h = hard.find(node)
    const sf = soft.find(node)
    if (!hardSources.has(h)) hardSources.set(h, [])
    hardSources.get(h)!.push(s)
    if (!softSources.has(sf)) softSources.set(sf, [])
    softSources.get(sf)!.push(s)
  }

  // Power pins
  addSource('5V', { level: 'H', duty: 1, freq: 0 })
  addSource('3V3', { level: 'H', duty: 1, freq: 0 })
  addSource('GND', { level: 'L', duty: 0, freq: 0 })

  // Sketch outputs. An internal pull-up is a weak HIGH: it only shows through soft nets.
  for (const [pin, st] of Object.entries(pins)) {
    if (st.mode === 'INPUT_PULLUP') {
      const sf = soft.find(pin)
      if (!softSources.has(sf)) softSources.set(sf, [])
      softSources.get(sf)!.push({ level: 'H', duty: PULLUP_DUTY, freq: 0 })
      continue
    }
    if (st.mode !== 'OUTPUT') continue
    if (st.freq > 0) addSource(pin, { level: 'H', duty: 0.5, freq: st.freq })
    else if (st.duty !== null) addSource(pin, st.duty > 0 ? { level: 'H', duty: st.duty, freq: 0 } : { level: 'L', duty: 0, freq: 0 })
    else addSource(pin, st.level ? { level: 'H', duty: 1, freq: 0 } : { level: 'L', duty: 0, freq: 0 })
  }

  const resolveFrom = (node: string): Level => {
    const hs = hardSources.get(hard.find(node)) ?? []
    const hH = hs.some((s) => s.level === 'H')
    const hL = hs.some((s) => s.level === 'L')
    if (hH && hL) return 'X'
    if (hH) return 'H'
    if (hL) return 'L'
    const ss = softSources.get(soft.find(node)) ?? []
    const sH = ss.some((s) => s.level === 'H')
    const sL = ss.some((s) => s.level === 'L')
    if (sH && sL) return 'X'
    if (sH) return 'H'
    if (sL) return 'L'
    return 'Z'
  }

  // Modules are powered from the nets built so far, then drive their outputs.
  const visuals: Record<string, PartVisual> = {}
  const warnings = new Set<CircuitWarning>()
  const analogNodes = new Map<string, number>()
  for (const p of parts) {
    if (p.kind !== 'flame') continue
    const powered = resolveFrom(pointNode(p.legs['+'])) === 'H' && resolveFrom(pointNode(p.legs.G)) === 'L'
    const detected = powered && flame >= FLAME_THRESHOLD
    visuals[p.id] = { on: 0, powerLed: powered, signalLed: detected }
    if (powered) {
      // KY-026 digital output is active LOW: flame → LOW.
      addSource(pointNode(p.legs.DO), detected ? { level: 'L', duty: 0, freq: 0 } : { level: 'H', duty: 1, freq: 0 })
      analogNodes.set(soft.find(pointNode(p.legs.AO)), Math.round(1000 - flame * 880 + Math.random() * 6))
    }
  }

  // Shorts: a strong HIGH and LOW on the same hard net.
  for (const list of hardSources.values()) {
    if (list.some((s) => s.level === 'H') && list.some((s) => s.level === 'L')) warnings.add('short')
  }

  const sourceDuty = (node: string) => {
    const list = softSources.get(soft.find(node)) ?? []
    let duty = 0
    let freq = 0
    for (const s of list) {
      if (s.level === 'H') {
        duty = Math.max(duty, s.duty)
        freq = Math.max(freq, s.freq)
      }
    }
    return { duty, freq }
  }

  for (const p of parts) {
    if (p.kind === 'led' || p.kind === 'buzzer') {
      const plus = pointNode(p.kind === 'led' ? p.legs.anode : p.legs.plus)
      const minus = pointNode(p.kind === 'led' ? p.legs.cathode : p.legs.minus)
      const a = resolveFrom(plus)
      const c = resolveFrom(minus)
      const v: PartVisual = { on: 0 }
      if (soft.find(plus) !== soft.find(minus)) {
        if (a === 'H' && c === 'L') {
          const { duty, freq } = sourceDuty(plus)
          v.on = duty
          if (p.kind === 'buzzer') {
            v.freq = freq || 2300
            // A pull-up cannot drive a buzzer.
            if (duty <= PULLUP_DUTY) v.on = 0
          }
          if (p.kind === 'led' && duty <= PULLUP_DUTY) warnings.add('weak')
          // An LED wired straight between a HIGH source and GND with no resistor.
          if (p.kind === 'led') {
            const directH = (hardSources.get(hard.find(plus)) ?? []).some((s) => s.level === 'H')
            const directL = (hardSources.get(hard.find(minus)) ?? []).some((s) => s.level === 'L')
            if (directH && directL) {
              v.burned = true
              warnings.add('burned')
            }
          }
        } else if (a === 'L' && c === 'H') {
          v.reversed = true
          warnings.add('reversed')
        }
      }
      visuals[p.id] = v
    }
    if (p.kind === 'button') visuals[p.id] = { on: 0, pressed: !!pressed[p.id] }
    if (p.kind === 'resistor') visuals[p.id] = { on: 0 }
  }

  return {
    parts: visuals,
    warnings,
    level: (pin) => {
      const st = pins[pin]
      if (st?.mode === 'OUTPUT') return st.level ? 'H' : 'L'
      return resolveFrom(pin)
    },
    analog: (pin) => {
      const v = analogNodes.get(soft.find(pin))
      if (v !== undefined) return v
      const l = resolveFrom(pin)
      if (l === 'H') return 1023
      if (l === 'L') return 0
      return 280 + Math.round(Math.random() * 120)
    },
    netOf: (node) => hard.find(node),
  }
}
