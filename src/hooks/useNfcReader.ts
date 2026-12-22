import { useCallback, useEffect, useRef, useState } from 'react'

// Web NFC is not in the TypeScript DOM lib yet.
interface NdefReadingEventLike extends Event {
  serialNumber: string
}

interface NdefReaderLike extends EventTarget {
  scan(options?: { signal?: AbortSignal }): Promise<void>
}

type NdefReaderCtor = new () => NdefReaderLike

export type NfcStatus = 'unsupported' | 'idle' | 'starting' | 'scanning' | 'denied' | 'error'

function getNdefReader(): NdefReaderCtor | undefined {
  return (window as Window & { NDEFReader?: NdefReaderCtor }).NDEFReader
}

/** "ec:f2:ae:89" (Web NFC) → "ECF2AE89" (what the RC522 sketch prints). */
export function nfcSerialToUid(serial: string): string {
  return serial.replace(/[^0-9a-fA-F]/g, '').toUpperCase()
}

/**
 * Reads tag ids with the phone's own NFC (Chrome on Android, over HTTPS).
 * iPhones and desktop browsers do not have Web NFC. Some phones cannot read
 * MIFARE Classic cards; those report `unreadable`.
 */
export function useNfcReader(onUid: (uid: string) => void) {
  const [status, setStatus] = useState<NfcStatus>(() =>
    typeof window !== 'undefined' && getNdefReader() ? 'idle' : 'unsupported',
  )
  const [unreadable, setUnreadable] = useState(0)
  const abortRef = useRef<AbortController | null>(null)
  const onUidRef = useRef(onUid)
  const lastRef = useRef<{ uid: string; at: number }>({ uid: '', at: 0 })

  useEffect(() => {
    onUidRef.current = onUid
  }, [onUid])

  const stop = useCallback(() => {
    abortRef.current?.abort()
    abortRef.current = null
    setStatus((s) => (s === 'unsupported' ? s : 'idle'))
  }, [])

  const start = useCallback(async () => {
    const Ctor = getNdefReader()
    if (!Ctor || abortRef.current) return
    setStatus('starting')
    const abort = new AbortController()
    abortRef.current = abort
    try {
      const reader = new Ctor()
      reader.addEventListener('reading', (e) => {
        const uid = nfcSerialToUid((e as NdefReadingEventLike).serialNumber ?? '')
        if (!uid) return
        const now = Date.now()
        // The phone keeps reading while the card stays on it: count it once.
        const same = lastRef.current.uid === uid && now - lastRef.current.at < 2000
        lastRef.current = { uid, at: now }
        if (!same) onUidRef.current(uid)
      })
      reader.addEventListener('readingerror', () => setUnreadable((n) => n + 1))
      await reader.scan({ signal: abort.signal })
      setStatus('scanning')
    } catch (err) {
      abortRef.current = null
      const name = err instanceof DOMException ? err.name : ''
      setStatus(name === 'NotAllowedError' ? 'denied' : 'error')
    }
  }, [])

  useEffect(() => () => abortRef.current?.abort(), [])

  return { status, start, stop, unreadable }
}
