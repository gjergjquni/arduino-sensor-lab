import type { LabEvent } from '../types/labtrack'

/**
 * Live sync through ntfy.sh: a free public relay that needs no account.
 * Every device posts packets to one topic and listens to it. ntfy keeps
 * messages for about 12 hours, so a device that opens the site later still
 * gets today's history. The topic name is the only "password": anyone who
 * knows it can read and post, which is fine for a class demo.
 */
const BASE = 'https://ntfy.sh'
export const LIVE_TOPIC: string =
  (import.meta.env.VITE_LIVE_TOPIC ?? '').trim() || 'asl-labtrack-uni-pr-q7k3v9x2m4'

export interface PresencePacket {
  v: 1
  kind: 'presence'
  device: string
  reader: 'connected' | 'disconnected'
  at: string
}

export type LivePacket =
  | { v: 1; kind: 'events'; events: LabEvent[] }
  | { v: 1; kind: 'reset'; at: string }
  | PresencePacket

/** ntfy turns messages over 4096 bytes into attachments, so stay well under. */
const MAX_BYTES = 3500

function parsePacket(raw: unknown): LivePacket | null {
  if (typeof raw !== 'string') return null
  try {
    const p = JSON.parse(raw) as LivePacket
    if (!p || p.v !== 1) return null
    if (p.kind === 'events' && Array.isArray(p.events)) {
      const events = p.events.filter(
        (e) => e && typeof e.id === 'string' && typeof e.type === 'string' && typeof e.at === 'string',
      )
      return { ...p, events }
    }
    if (p.kind === 'reset' && typeof p.at === 'string') return p
    if (p.kind === 'presence' && typeof p.device === 'string') return p
  } catch {
    /* not ours */
  }
  return null
}

async function post(packet: LivePacket) {
  const res = await fetch(`${BASE}/${LIVE_TOPIC}`, { method: 'POST', body: JSON.stringify(packet) })
  if (!res.ok) throw new Error(`relay ${res.status}`)
}

export async function publishEvents(events: LabEvent[]) {
  let chunk: LabEvent[] = []
  for (const ev of events) {
    const next = [...chunk, ev]
    if (chunk.length && JSON.stringify(next).length > MAX_BYTES) {
      await post({ v: 1, kind: 'events', events: chunk })
      chunk = [ev]
    } else {
      chunk = next
    }
  }
  if (chunk.length) await post({ v: 1, kind: 'events', events: chunk })
}

export const publishReset = () => post({ v: 1, kind: 'reset', at: new Date().toISOString() })

export const publishPresence = (device: string, reader: PresencePacket['reader']) =>
  post({ v: 1, kind: 'presence', device, reader, at: new Date().toISOString() })

/** Every packet still cached on the relay, oldest first. */
export async function fetchHistory(): Promise<LivePacket[]> {
  const res = await fetch(`${BASE}/${LIVE_TOPIC}/json?poll=1&since=all`)
  if (!res.ok) throw new Error(`relay ${res.status}`)
  const text = await res.text()
  const out: LivePacket[] = []
  for (const line of text.split('\n')) {
    if (!line.trim()) continue
    try {
      const msg = JSON.parse(line) as { event?: string; message?: string }
      if (msg.event !== 'message') continue
      const p = parsePacket(msg.message)
      if (p) out.push(p)
    } catch {
      /* skip */
    }
  }
  return out
}

type Listener = (p: LivePacket) => void
const listeners = new Set<Listener>()
let source: EventSource | null = null

/** One shared stream per page; packets older than ~1 minute are skipped by the caller's dedupe. */
export function onPacket(cb: Listener): () => void {
  listeners.add(cb)
  if (!source && typeof EventSource !== 'undefined') {
    const since = Math.floor(Date.now() / 1000) - 60
    source = new EventSource(`${BASE}/${LIVE_TOPIC}/sse?since=${since}`)
    source.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data as string) as { event?: string; message?: string }
        if (msg.event !== 'message') return
        const p = parsePacket(msg.message)
        if (p) listeners.forEach((l) => l(p))
      } catch {
        /* skip */
      }
    }
  }
  return () => {
    listeners.delete(cb)
    if (!listeners.size && source) {
      source.close()
      source = null
    }
  }
}
