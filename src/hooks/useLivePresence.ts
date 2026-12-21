import { useEffect, useState } from 'react'
import { backend } from '../lib/backend'
import { onPacket } from '../lib/liveRelay'

/** Latest reader heartbeat seen from any device (live mode only). Online = heartbeat in the last 150 s. */
export function useLivePresence() {
  const [last, setLast] = useState<{ reader: 'connected' | 'disconnected'; at: number } | null>(null)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (backend.mode !== 'live') return
    const off = onPacket((p) => {
      if (p.kind === 'presence') setLast({ reader: p.reader, at: Date.parse(p.at) || Date.now() })
    })
    const timer = window.setInterval(() => setNow(Date.now()), 15_000)
    return () => {
      off()
      window.clearInterval(timer)
    }
  }, [])

  return {
    enabled: backend.mode === 'live',
    online: !!last && last.reader === 'connected' && now - last.at < 150_000,
    lastAt: last?.at ?? null,
  }
}
