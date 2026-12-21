/**
 * A tiny Arduino runtime for teaching. The sketch (a subset of Arduino C/C++)
 * is rewritten into JavaScript generator functions: every delay() becomes a
 * `yield`, so the simulator can run it in simulated time without blocking the page.
 *
 * Supported: setup/loop, own functions, int/long/float/bool/byte/char/String
 * variables and arrays, #define, if/else, for, while, do, switch, pinMode,
 * digitalWrite, digitalRead, analogRead, analogWrite, tone, noTone, delay,
 * delayMicroseconds, millis, micros, map, constrain, random, min, max, abs,
 * Serial.begin / print / println.
 */
import { evaluateCircuit, type CircuitInput, type CircuitResult, type CircuitWarning, type PinState } from './circuit'
import type { PartVisual } from './types'

const TYPES =
  'unsigned\\s+long|unsigned\\s+int|unsigned\\s+char|long\\s+long|unsigned|int|long|short|float|double|bool|boolean|byte|char|String|word|size_t|uint8_t|uint16_t|uint32_t|int8_t|int16_t|int32_t'

interface YieldMsg {
  d: number
  l: number
}

export class SketchError extends Error {
  line?: number
  constructor(message: string, line?: number) {
    super(message)
    this.line = line
  }
}

/** Removes comments, keeping line breaks so line numbers stay the same. */
function stripComments(src: string): string {
  let out = ''
  let i = 0
  while (i < src.length) {
    const c = src[i]
    const n = src[i + 1]
    if (c === '"' || c === "'") {
      const q = c
      out += c
      i++
      while (i < src.length && src[i] !== q && src[i] !== '\n') {
        if (src[i] === '\\') {
          out += src[i] + (src[i + 1] ?? '')
          i += 2
          continue
        }
        out += src[i++]
      }
      if (i < src.length) out += src[i++]
      continue
    }
    if (c === '/' && n === '/') {
      while (i < src.length && src[i] !== '\n') i++
      continue
    }
    if (c === '/' && n === '*') {
      i += 2
      while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) {
        if (src[i] === '\n') out += '\n'
        i++
      }
      i += 2
      continue
    }
    out += c
    i++
  }
  return out
}

/** Index of the parenthesis that closes the one at `open`, skipping strings. */
function matchParen(s: string, open: number): number {
  let depth = 0
  for (let i = open; i < s.length; i++) {
    const c = s[i]
    if (c === '"' || c === "'") {
      const q = c
      i++
      while (i < s.length && s[i] !== q) {
        if (s[i] === '\\') i++
        i++
      }
      continue
    }
    if (c === '(') depth++
    else if (c === ')') {
      depth--
      if (depth === 0) return i
    }
  }
  return -1
}

function lineAt(s: string, index: number) {
  let line = 1
  for (let i = 0; i < index; i++) if (s[i] === '\n') line++
  return line
}

/** Wraps delay() and calls to the sketch's own functions so they can pause. */
function rewriteCalls(s: string, userFns: Set<string>, baseOffset: number, full: string): string {
  const re = /\b([A-Za-z_]\w*)\s*\(/g
  let out = ''
  let last = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(s))) {
    const name = m[1]
    const isDelay = name === 'delay' || name === 'delayMicroseconds'
    if (!isDelay && !userFns.has(name)) continue
    const before = s.slice(0, m.index)
    if (/\.\s*$/.test(before) || /function\*\s*$/.test(before)) continue
    const open = m.index + m[0].length - 1
    const close = matchParen(s, open)
    if (close < 0) continue
    const inner = rewriteCalls(s.slice(open + 1, close), userFns, baseOffset + open + 1, full)
    const line = lineAt(full, baseOffset + m.index)
    out += s.slice(last, m.index)
    if (name === 'delay') out += `(yield { d: Number(${inner || 0}), l: ${line} })`
    else if (name === 'delayMicroseconds') out += `(yield { d: Number(${inner || 0}) / 1000, l: ${line} })`
    else out += `(yield* ${name}(${inner}))`
    last = close + 1
    re.lastIndex = close + 1
  }
  return out + s.slice(last)
}

/** Lets the simulator breathe inside loops that never call delay(). */
function addLoopYields(s: string): string {
  const re = /\b(while|for)\s*\(|\bdo\s*\{/g
  const inserts: { at: number; text: string }[] = []
  let m: RegExpExecArray | null
  while ((m = re.exec(s))) {
    const line = lineAt(s, m.index)
    if (m[0].startsWith('do')) {
      inserts.push({ at: m.index + m[0].length, text: ` yield { d: 0, l: ${line} };` })
      continue
    }
    const close = matchParen(s, m.index + m[0].length - 1)
    if (close < 0) continue
    let j = close + 1
    while (j < s.length && /\s/.test(s[j])) j++
    if (s[j] === '{') inserts.push({ at: j + 1, text: ` yield { d: 0, l: ${line} };` })
  }
  let out = s
  for (const ins of inserts.sort((a, b) => b.at - a.at)) out = out.slice(0, ins.at) + ins.text + out.slice(ins.at)
  return out
}

export function transpile(source: string): string {
  let s = stripComments(source)

  s = s
    .split('\n')
    .map((line) => {
      if (/^\s*#\s*include\b/.test(line)) return ''
      const def = /^\s*#\s*define\s+(\w+)\s+(.+?)\s*$/.exec(line)
      if (def) return `const ${def[1]} = ${def[2]};`
      return line
    })
    .join('\n')

  // Function definitions → generator functions.
  const userFns = new Set<string>()
  const fnRe = new RegExp(`\\b(?:static\\s+)?(?:inline\\s+)?(?:void|${TYPES})\\s+(\\w+)\\s*\\(([^)]*)\\)\\s*\\{`, 'g')
  s = s.replace(fnRe, (_all, name: string, params: string) => {
    userFns.add(name)
    const names = params
      .split(',')
      .map((p) => p.trim())
      .filter((p) => p && p !== 'void')
      .map((p) => {
        const parts = p.replace(/[&*]/g, ' ').split(/\s+/).filter(Boolean)
        return parts[parts.length - 1].replace(/\[.*\]/, '')
      })
    return `function* ${name}(${names.join(', ')}) {`
  })

  // Casts like (int) or (float).
  s = s.replace(new RegExp(`\\(\\s*(?:${TYPES})\\s*\\)`, 'g'), '')

  // Variable declarations → let.
  s = s.replace(new RegExp(`\\b(?:static\\s+)?(?:const\\s+)?(?:volatile\\s+)?(?:${TYPES})\\s+(?=[A-Za-z_])`, 'g'), 'let ')
  s = s.replace(/\bconst\s+let\b/g, 'let')
  // Arrays.
  s = s.replace(/\blet\s+(\w+)\s*\[\s*\w*\s*\]\s*=\s*\{([^}]*)\}/g, 'let $1 = [$2]')
  s = s.replace(/\blet\s+(\w+)\s*\[\s*(\w+)\s*\]\s*;/g, 'let $1 = new Array($2).fill(0);')
  s = s.replace(/\blet\s+(\w+)\s*\[\s*\]\s*=\s*("[^"]*")/g, 'let $1 = $2')
  // Uninitialised variables start at 0 like Arduino globals.
  s = s.replace(/\blet\s+([A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\s*;/g, (_a, list: string) =>
    `let ${list
      .split(',')
      .map((v) => `${v.trim()} = 0`)
      .join(', ')};`,
  )

  s = rewriteCalls(s, userFns, 0, s)
  s = addLoopYields(s)
  return s
}

// ---------- Runtime ----------

export const PIN_NAMES = [
  'D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10', 'D11', 'D12', 'D13',
  'A0', 'A1', 'A2', 'A3', 'A4', 'A5',
]

function pinName(pin: unknown): string {
  const n = Number(pin)
  if (!Number.isInteger(n) || n < 0 || n > 19) throw new SketchError(`Pin ${String(pin)}?`)
  return PIN_NAMES[n]
}

type Program = { setup: () => Generator<YieldMsg>; loop: () => Generator<YieldMsg> }

export interface SimSnapshot {
  running: boolean
  time: number
  line: number | null
  parts: Record<string, PartVisual>
  warnings: CircuitWarning[]
  pins: Record<string, PinState>
  serial: string[]
  error: string | null
  errorLine: number | null
  floating: string[]
  builtinLed: boolean
}

export type CircuitEnv = Omit<CircuitInput, 'pins'>

export class SimRunner {
  private env: () => CircuitEnv
  private program: Program | null = null
  private gen: Generator<YieldMsg> | null = null
  private wakeAt = 0
  private toneStop = new Map<string, number>()
  private cache: CircuitResult | null = null
  private serialLines: string[] = []
  private serialPartial = ''
  private burned = new Set<string>()
  private floating = new Set<string>()
  running = false
  time = 0
  line: number | null = null
  pins: Record<string, PinState> = {}
  error: string | null = null
  errorLine: number | null = null
  speed = 1

  constructor(env: () => CircuitEnv) {
    this.env = env
    this.resetPins()
  }

  private resetPins() {
    this.pins = {}
    for (const p of PIN_NAMES) this.pins[p] = { mode: 'INPUT', level: 0, duty: null, freq: 0 }
  }

  /** Call when wires, buttons or the flame change. */
  invalidate() {
    this.cache = null
  }

  circuit(): CircuitResult {
    if (!this.cache) {
      const env = this.env()
      this.cache = evaluateCircuit({ ...env, pins: this.pins })
      for (const [id, v] of Object.entries(this.cache.parts)) if (v.burned) this.burned.add(id)
    }
    return this.cache
  }

  /** Compiles the sketch. Returns an error message, or null when it is fine. */
  load(code: string): string | null {
    this.stop()
    this.reset()
    let js: string
    try {
      js = transpile(code)
    } catch (e) {
      return this.setError(e)
    }
    const api = this.api()
    const names = Object.keys(api)
    try {
      const factory = new Function(
        ...names,
        `"use strict";\n${js}\n;return { setup: typeof setup === 'function' ? setup : null, loop: typeof loop === 'function' ? loop : null };`,
      ) as (...args: unknown[]) => { setup: Program['setup'] | null; loop: Program['loop'] | null }
      const prog = factory(...names.map((n) => api[n]))
      if (!prog.setup || !prog.loop) return this.setError(new SketchError('MISSING_SETUP_LOOP'))
      this.program = { setup: prog.setup, loop: prog.loop }
    } catch (e) {
      return this.setError(e)
    }
    return null
  }

  private setError(e: unknown) {
    this.running = false
    const err = e as SketchError
    this.error = err?.message ?? String(e)
    this.errorLine = err?.line ?? null
    return this.error
  }

  start() {
    if (!this.program) return
    this.running = true
    this.gen = this.program.setup()
    this.wakeAt = this.time
  }

  stop() {
    this.running = false
    this.line = null
  }

  /** Back to power-on: pins, time, serial, burned LEDs. */
  reset() {
    this.running = false
    this.gen = null
    this.time = 0
    this.wakeAt = 0
    this.line = null
    this.error = null
    this.errorLine = null
    this.serialLines = []
    this.serialPartial = ''
    this.burned.clear()
    this.floating.clear()
    this.toneStop.clear()
    this.resetPins()
    this.invalidate()
  }

  tick(realDtMs: number) {
    if (!this.running || !this.gen || !this.program) return
    const target = this.time + Math.min(realDtMs, 100) * this.speed
    let guard = 0
    while (this.wakeAt <= target) {
      if (++guard > 20000) break
      this.time = Math.max(this.time, this.wakeAt)
      for (const [pin, until] of this.toneStop) {
        if (this.time >= until) {
          this.pins[pin].freq = 0
          this.toneStop.delete(pin)
          this.invalidate()
        }
      }
      let r: IteratorResult<YieldMsg>
      try {
        r = this.gen.next()
      } catch (e) {
        this.setError(e)
        return
      }
      if (r.done) {
        this.gen = this.program.loop()
        this.wakeAt = this.time + 0.004
      } else {
        const msg = r.value
        this.line = msg.l
        this.wakeAt = this.time + (msg.d > 0 ? msg.d : 0.002)
      }
    }
    this.time = Math.max(this.time, target)
  }

  snapshot(): SimSnapshot {
    const c = this.circuit()
    const parts: Record<string, PartVisual> = {}
    for (const [id, v] of Object.entries(c.parts)) {
      parts[id] = this.burned.has(id) ? { ...v, on: 0, burned: true } : v
    }
    const warnings = new Set(c.warnings)
    if (this.burned.size) warnings.add('burned')
    if (this.floating.size) warnings.add('floating')
    return {
      running: this.running,
      time: this.time,
      line: this.running ? this.line : null,
      parts,
      warnings: [...warnings],
      pins: this.pins,
      serial: this.serialPartial ? [...this.serialLines, this.serialPartial] : this.serialLines,
      error: this.error,
      errorLine: this.errorLine,
      floating: [...this.floating],
      builtinLed: this.pins.D13.mode === 'OUTPUT' && this.pins.D13.level === 1,
    }
  }

  private print(text: string, newline: boolean) {
    const all = this.serialPartial + text
    const parts = all.split('\n')
    this.serialPartial = parts.pop() ?? ''
    this.serialLines.push(...parts)
    if (newline) {
      this.serialLines.push(this.serialPartial)
      this.serialPartial = ''
    }
    if (this.serialLines.length > 400) this.serialLines.splice(0, this.serialLines.length - 400)
  }

  private api(): Record<string, unknown> {
    const fmt = (v: unknown, base?: unknown) => {
      if (typeof v === 'number' && base === 16) return Math.trunc(v).toString(16).toUpperCase()
      if (typeof v === 'number' && base === 2) return Math.trunc(v).toString(2)
      if (typeof v === 'number' && typeof base === 'number' && base < 10 && !Number.isInteger(v)) return v.toFixed(base)
      if (typeof v === 'number' && !Number.isInteger(v)) return v.toFixed(2)
      if (typeof v === 'boolean') return v ? '1' : '0'
      return String(v)
    }
    const touch = () => this.invalidate()
    return {
      HIGH: 1,
      LOW: 0,
      INPUT: 'INPUT',
      OUTPUT: 'OUTPUT',
      INPUT_PULLUP: 'INPUT_PULLUP',
      LED_BUILTIN: 13,
      A0: 14,
      A1: 15,
      A2: 16,
      A3: 17,
      A4: 18,
      A5: 19,
      DEC: 10,
      HEX: 16,
      BIN: 2,
      PI: Math.PI,
      pinMode: (pin: number, mode: string) => {
        const p = this.pins[pinName(pin)]
        p.mode = mode === 'OUTPUT' ? 'OUTPUT' : mode === 'INPUT_PULLUP' ? 'INPUT_PULLUP' : 'INPUT'
        if (p.mode !== 'OUTPUT') {
          p.level = 0
          p.duty = null
        }
        touch()
      },
      digitalWrite: (pin: number, value: unknown) => {
        const name = pinName(pin)
        const p = this.pins[name]
        const v: 0 | 1 = value ? 1 : 0
        if (p.mode === 'OUTPUT') {
          p.level = v
          p.duty = null
          p.freq = 0
        } else {
          // Like a real Uno: writing HIGH to an input turns on the internal pull-up.
          p.mode = v ? 'INPUT_PULLUP' : 'INPUT'
        }
        touch()
      },
      digitalRead: (pin: number) => {
        const name = pinName(pin)
        const l = this.circuit().level(name)
        if (l === 'Z') {
          this.floating.add(name)
          return Math.random() < 0.5 ? 1 : 0
        }
        return l === 'H' ? 1 : 0
      },
      analogRead: (pin: number) => {
        const n = Number(pin)
        return this.circuit().analog(pinName(n < 14 ? n + 14 : n))
      },
      analogWrite: (pin: number, value: number) => {
        const p = this.pins[pinName(pin)]
        p.mode = 'OUTPUT'
        p.duty = Math.max(0, Math.min(255, Number(value))) / 255
        p.level = p.duty > 0.5 ? 1 : 0
        touch()
      },
      tone: (pin: number, freq: number, duration?: number) => {
        const name = pinName(pin)
        const p = this.pins[name]
        p.mode = 'OUTPUT'
        p.freq = Number(freq)
        if (duration) this.toneStop.set(name, this.time + Number(duration))
        else this.toneStop.delete(name)
        touch()
      },
      noTone: (pin: number) => {
        const name = pinName(pin)
        this.pins[name].freq = 0
        this.toneStop.delete(name)
        touch()
      },
      millis: () => Math.floor(this.time),
      micros: () => Math.floor(this.time * 1000),
      map: (x: number, inMin: number, inMax: number, outMin: number, outMax: number) =>
        Math.trunc(((x - inMin) * (outMax - outMin)) / (inMax - inMin) + outMin),
      constrain: (x: number, a: number, b: number) => Math.min(Math.max(x, a), b),
      random: (a: number, b?: number) => {
        const lo = b === undefined ? 0 : a
        const hi = b === undefined ? a : b
        return Math.floor(lo + Math.random() * (hi - lo))
      },
      randomSeed: () => {},
      min: Math.min,
      max: Math.max,
      abs: Math.abs,
      sqrt: Math.sqrt,
      pow: Math.pow,
      sq: (x: number) => x * x,
      Serial: {
        begin: () => {},
        print: (v: unknown, base?: unknown) => this.print(fmt(v, base), false),
        println: (v: unknown = '', base?: unknown) => this.print(fmt(v, base), true),
        available: () => 0,
        read: () => -1,
      },
    }
  }
}
