import type { Lang } from '../types/labtrack'
import { pointLabel, pointNode } from './board'
import { wireUnion } from './circuit'
import type { Lesson, PointId, Wire } from './types'

interface Terminal {
  key: string
  node: string
  label: (lang: Lang) => string
  /** Point to highlight for this terminal. */
  point: PointId
}

const legNames: Record<string, Record<Lang, string>> = {
  anode: { sq: '+ anoda', en: '+ anode' },
  cathode: { sq: '− katoda', en: '− cathode' },
  plus: { sq: '+', en: '+' },
  minus: { sq: '−', en: '−' },
}

export interface CheckIssue {
  kind: 'missing' | 'extra'
  a: Terminal
  b: Terminal
}

export interface CheckResult {
  ok: boolean
  issues: CheckIssue[]
}

function terminals(lesson: Lesson, wires: Wire[]): Terminal[] {
  const out: Terminal[] = []
  for (const part of lesson.parts) {
    for (const [leg, point] of Object.entries(part.legs)) {
      out.push({
        key: `${part.id}.${leg}`,
        node: pointNode(point),
        point,
        label: (lang) => {
          const name = legNames[leg]?.[lang] ?? (part.kind === 'flame' ? leg : pointLabel(point, lang))
          return `${part.label[lang]} (${name})`
        },
      })
    }
  }
  const ardNodes = new Map<string, PointId>()
  for (const w of [...lesson.solution, ...wires]) {
    for (const p of [w.a, w.b]) if (p.startsWith('ard:') && !ardNodes.has(pointNode(p))) ardNodes.set(pointNode(p), p)
  }
  for (const [node, point] of ardNodes) {
    out.push({ key: `ard.${node}`, node, point, label: () => `Arduino ${node}` })
  }
  return out
}

/** Groups terminals by net, then splits each group by the other circuit's nets. */
function diff(groupsOf: (t: Terminal) => string, splitBy: (t: Terminal) => string, ts: Terminal[], kind: CheckIssue['kind']) {
  const issues: CheckIssue[] = []
  const groups = new Map<string, Terminal[]>()
  for (const t of ts) {
    const g = groupsOf(t)
    if (!groups.has(g)) groups.set(g, [])
    groups.get(g)!.push(t)
  }
  for (const list of groups.values()) {
    const parts = new Map<string, Terminal[]>()
    for (const t of list) {
      const s = splitBy(t)
      if (!parts.has(s)) parts.set(s, [])
      parts.get(s)!.push(t)
    }
    if (parts.size < 2) continue
    // Prefer an Arduino pin as the anchor: "connect D13 with …" reads best.
    const reps = [...parts.values()].map((p) => p.find((t) => t.key.startsWith('ard.')) ?? p[0])
    reps.sort((x, y) => Number(y.key.startsWith('ard.')) - Number(x.key.startsWith('ard.')))
    for (let i = 1; i < reps.length; i++) issues.push({ kind, a: reps[0], b: reps[i] })
  }
  return issues
}

export function checkWiring(lesson: Lesson, wires: Wire[]): CheckResult {
  const ts = terminals(lesson, wires)
  const sol = wireUnion(lesson.solution)
  const mine = wireUnion(wires)
  const missing = diff((t) => sol.find(t.node), (t) => mine.find(t.node), ts, 'missing')
  const extra = diff((t) => mine.find(t.node), (t) => sol.find(t.node), ts, 'extra')
  const issues = [...missing, ...extra]
  return { ok: issues.length === 0, issues }
}
