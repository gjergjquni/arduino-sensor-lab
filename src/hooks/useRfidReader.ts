import { useCallback, useEffect, useRef, useState } from 'react'

// Web Serial is not in the TypeScript DOM lib yet.
interface SerialPortLike {
  open(options: { baudRate: number }): Promise<void>
  close(): Promise<void>
  readable: ReadableStream<Uint8Array> | null
  writable: WritableStream<Uint8Array> | null
}

interface SerialLike {
  requestPort(): Promise<SerialPortLike>
}

export type ReaderStatus = 'unsupported' | 'disconnected' | 'connecting' | 'connected' | 'error'

/** What the sketch reported about the RC522: ok, not answering, or nothing yet. */
export type ChipStatus = 'unknown' | 'ok' | 'missing'

export type ReaderCommand = 'ALERT' | 'OK' | 'PING' | 'TEST'

export interface ReaderLogLine {
  id: number
  at: number
  dir: 'in' | 'out'
  text: string
}

export interface ReaderDiagnostics {
  /** Firmware banner, e.g. "LabTrack v2", once READY or PONG was seen. */
  firmware: string | null
  chip: ChipStatus
  chipVersion: string | null
  log: ReaderLogLine[]
}

const EMPTY_DIAG: ReaderDiagnostics = { firmware: null, chip: 'unknown', chipVersion: null, log: [] }

const BAUD_RATE = 9600
const REPEAT_WINDOW_MS = 1500

function getSerial(): SerialLike | undefined {
  return (navigator as Navigator & { serial?: SerialLike }).serial
}

/**
 * Reads lines like `UID:04A1B2C3` (or `UID: 04 A1 B2 C3`) from the Arduino sketch in
 * `firmware/labtrack_reader` over USB, and can send `ALERT` / `OK` back.
 */
export function useRfidReader(onUid: (uid: string) => void) {
  const [status, setStatus] = useState<ReaderStatus>(() =>
    typeof navigator !== 'undefined' && getSerial() ? 'disconnected' : 'unsupported',
  )
  const portRef = useRef<SerialPortLike | null>(null)
  const readerRef = useRef<ReadableStreamDefaultReader<Uint8Array> | null>(null)
  const writerRef = useRef<WritableStreamDefaultWriter<Uint8Array> | null>(null)
  const onUidRef = useRef(onUid)
  const lastRef = useRef<{ uid: string; at: number }>({ uid: '', at: 0 })
  const [diag, setDiag] = useState<ReaderDiagnostics>(EMPTY_DIAG)
  const logId = useRef(0)

  const pushLog = useCallback((dir: 'in' | 'out', text: string, patch: Partial<ReaderDiagnostics> = {}) => {
    setDiag((d) => ({
      ...d,
      ...patch,
      log: [...d.log, { id: ++logId.current, at: Date.now(), dir, text }].slice(-80),
    }))
  }, [])

  useEffect(() => {
    onUidRef.current = onUid
  }, [onUid])

  const handleLine = useCallback((raw: string) => {
    const line = raw.trim()
    if (!line) return
    const ready = /^READY\s*(.*)$/.exec(line)
    const chip = /^RC522:(OK|NOT_FOUND)\s*(\S*)/.exec(line)
    if (ready) pushLog('in', line, { firmware: ready[1] || 'LabTrack v1' })
    else if (line === 'PONG') {
      setDiag((d) => ({ ...d, firmware: d.firmware ?? 'LabTrack v2' }))
      pushLog('in', line)
    } else if (chip) pushLog('in', line, { chip: chip[1] === 'OK' ? 'ok' : 'missing', chipVersion: chip[2] || null })
    else pushLog('in', line)
    // "UID:ECF2AE89" from our sketch, or "UID: EC F2 AE 89" from common example sketches.
    const match = /^UID\s*:\s*((?:[0-9A-Fa-f]{2}[\s:-]?){4,10})$/.exec(line)
    if (!match) return
    // Firmware v1 never reports the chip: a UID proves it works.
    setDiag((d) => (d.chip === 'ok' ? d : { ...d, chip: 'ok' }))
    const uid = match[1].replace(/[\s:-]/g, '').toUpperCase()
    const now = Date.now()
    const same = lastRef.current.uid === uid && now - lastRef.current.at < REPEAT_WINDOW_MS
    // A card held on the reader keeps repeating: it counts once until it is taken away.
    lastRef.current = { uid, at: now }
    if (same) return
    onUidRef.current(uid)
  }, [pushLog])

  const sendCommand = useCallback(async (command: ReaderCommand) => {
    const writer = writerRef.current
    if (!writer) return
    try {
      pushLog('out', command)
      await writer.write(new TextEncoder().encode(`${command}\n`))
    } catch {
      /* port closed */
    }
  }, [pushLog])

  const disconnect = useCallback(async () => {
    try {
      await readerRef.current?.cancel()
    } catch {
      /* already closed */
    }
  }, [])

  const connect = useCallback(async () => {
    const serial = getSerial()
    if (!serial || portRef.current) return
    setStatus('connecting')
    let port: SerialPortLike
    try {
      port = await serial.requestPort()
      await port.open({ baudRate: BAUD_RATE })
    } catch (err) {
      const cancelled = err instanceof DOMException && err.name === 'NotFoundError'
      setStatus(cancelled ? 'disconnected' : 'error')
      return
    }
    if (!port.readable) {
      setStatus('error')
      return
    }
    portRef.current = port
    const reader = port.readable.getReader()
    readerRef.current = reader
    if (port.writable) {
      writerRef.current = port.writable.getWriter()
    }
    setStatus('connected')
    setDiag(EMPTY_DIAG)
    // Opening the port resets the Uno: it prints READY after ~2 s. Ask anyway,
    // in case the board does not reset (some clones) and READY was missed.
    const pingTimer = window.setTimeout(() => void sendCommand('PING'), 2500)

    let failed = false
    try {
      const decoder = new TextDecoder()
      let buffer = ''
      for (;;) {
        const { value, done } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        let nl = buffer.indexOf('\n')
        while (nl >= 0) {
          handleLine(buffer.slice(0, nl))
          buffer = buffer.slice(nl + 1)
          nl = buffer.indexOf('\n')
        }
      }
    } catch {
      failed = true
    } finally {
      window.clearTimeout(pingTimer)
      try {
        writerRef.current?.releaseLock()
      } catch {
        /* already released */
      }
      writerRef.current = null
      reader.releaseLock()
      await port.close().catch(() => undefined)
      readerRef.current = null
      portRef.current = null
      setStatus(failed ? 'error' : 'disconnected')
    }
  }, [handleLine, sendCommand])

  useEffect(() => {
    return () => {
      void readerRef.current?.cancel().catch(() => undefined)
    }
  }, [])

  return { status, connect, disconnect, sendCommand, diag }
}
