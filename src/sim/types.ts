import type { Bilingual } from '../types/labtrack'

/**
 * A point a wire can plug into:
 * - `ard:D13`, `ard:5V`, `ard:GND1`, `ard:A0` … (Arduino header)
 * - `bb:a12` (breadboard hole, rows a–j, columns 1–30)
 * - `bb:tp5`, `bb:tn5`, `bb:bp5`, `bb:bn5` (power rails: top/bottom, plus/negative)
 * - `<partId>:<pin>` for modules that sit off the breadboard (e.g. `flame:DO`)
 */
export type PointId = string

export type PartKind = 'led' | 'resistor' | 'buzzer' | 'button' | 'flame'

export interface PartDef {
  id: string
  kind: PartKind
  label: Bilingual
  /** Leg name → point it sits in. Modules list their own header pins here. */
  legs: Record<string, PointId>
  /** LED colour. */
  color?: 'red' | 'blue' | 'green' | 'yellow'
  /** Resistor value shown in labels, e.g. 220 Ω. */
  ohms?: number
  /** Position of off-breadboard modules (mm, table plane). */
  at?: { x: number; z: number }
}

export interface Wire {
  id: string
  a: PointId
  b: PointId
  color: string
}

export interface LessonStep {
  title: Bilingual
  text: Bilingual
  /** Solution wires that appear in this step. */
  wires?: string[]
  /** Points/parts that glow during this step. */
  focus?: PointId[]
}

export interface Lesson {
  id: string
  order: number
  level: 'beginner' | 'intermediate'
  minutes: number
  title: Bilingual
  summary: Bilingual
  goal: Bilingual
  parts: PartDef[]
  solution: Wire[]
  steps: LessonStep[]
  code: Bilingual
  /** How the code works, line by line. */
  explain: Bilingual[]
  /** Things to try once it works. */
  challenges: Bilingual[]
  inputs?: { flame?: boolean; button?: boolean }
  /** Link to a project page that builds the same thing for real. */
  projectId?: string
}

export interface PartVisual {
  /** LED glow / buzzer sound strength 0–1. */
  on: number
  /** Tone frequency for buzzers. */
  freq?: number
  burned?: boolean
  reversed?: boolean
  /** Flame module on-board LEDs. */
  powerLed?: boolean
  signalLed?: boolean
  pressed?: boolean
}
