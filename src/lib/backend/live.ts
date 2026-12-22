import { isStaff, type LabEvent } from '../../types/labtrack'
import { initialPlacementEvents } from '../../data/labtrack/seed'
import { fetchHistory, onPacket, publishEvents, publishReset, type LivePacket } from '../liveRelay'
import { createDemoBackend } from './demo'
import { studentMayAppend } from '../labtrack'
import type { Backend } from './types'

const CACHE_KEY = 'asl-live-events-v1'
const OUTBOX_KEY = 'asl-live-outbox-v1'
/** Fixed so every device builds the same starting inventory (same event ids). */
const BASE_AT = Date.parse('2026-12-01T08:00:00Z')

function read(key: string): LabEvent[] {
  try {
    return JSON.parse(localStorage.getItem(key) ?? '[]') as LabEvent[]
  } catch {
    return []
  }
}
const write = (key: string, v: LabEvent[]) => localStorage.setItem(key, JSON.stringify(v))

/**
 * Accounts stay local like the demo (use the demo accounts on every device),
 * but the lab events are shared live between devices through the relay.
 * Inventory starts as the real catalog, every item on its home shelf, with
 * no invented loans or scans.
 */
export function createLiveBackend(): Backend {
  const local = createDemoBackend()
  const base = initialPlacementEvents('system', BASE_AT)
  let remote: LabEvent[] = read(CACHE_KEY)
  const seen = new Set(remote.map((e) => e.id))

  /** Returns the events this packet adds; a reset wipes the shared history. */
  function apply(p: LivePacket): LabEvent[] | 'reset' {
    if (p.kind === 'reset') {
      remote = []
      seen.clear()
      write(OUTBOX_KEY, [])
      return 'reset'
    }
    if (p.kind !== 'events') return []
    const fresh = p.events.filter((e) => !seen.has(e.id))
    fresh.forEach((e) => seen.add(e.id))
    remote.push(...fresh)
    return fresh
  }

  let flushing = false
  async function flushOutbox() {
    const outbox = read(OUTBOX_KEY)
    if (!outbox.length || flushing) return
    flushing = true
    try {
      await publishEvents(outbox)
      write(OUTBOX_KEY, [])
    } catch {
      /* stays in the outbox; retried later */
    } finally {
      flushing = false
    }
  }
  window.setInterval(() => void flushOutbox(), 10_000)

  return {
    ...local,
    mode: 'live',

    async loadEvents() {
      try {
        const packets = await fetchHistory()
        remote = []
        seen.clear()
        packets.forEach(apply)
        // Our own events that never reached the relay.
        for (const e of read(OUTBOX_KEY)) if (!seen.has(e.id)) apply({ v: 1, kind: 'events', events: [e] })
        write(CACHE_KEY, remote)
      } catch {
        /* offline: keep the cached copy */
      }
      void flushOutbox()
      return [...base, ...remote]
    },

    async appendEvents(events) {
      const me = await local.getCurrentProfile()
      if (!me) throw new Error('Not signed in')
      const allowed = isStaff(me.role) || studentMayAppend(me.id, events, [...base, ...remote])
      if (!allowed) throw new Error('Not allowed')
      apply({ v: 1, kind: 'events', events })
      write(CACHE_KEY, remote)
      try {
        await publishEvents(events)
      } catch {
        write(OUTBOX_KEY, [...read(OUTBOX_KEY), ...events])
      }
    },

    subscribeEvents(onEvent, onReload) {
      return onPacket((p) => {
        const result = apply(p)
        if (result === 'reset') {
          write(CACHE_KEY, remote)
          onReload()
          return
        }
        if (result.length) {
          write(CACHE_KEY, remote)
          result.forEach(onEvent)
        }
      })
    },

    async resetDemo() {
      await publishReset()
      remote = []
      seen.clear()
      write(CACHE_KEY, [])
      write(OUTBOX_KEY, [])
    },
  }
}
