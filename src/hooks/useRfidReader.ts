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

const BAUD_RATE = 9600
const REPEAT_WINDOW_MS = 1500

function getSerial(): SerialLike | undefined {
  return (navigator as Navigator & { serial?: SerialLike }).serial
}

/**
 * Reads lines like `UID:04A1B2C3` from the Arduino sketch in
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

  useEffect(() => {
    onUidRef.current = onUid
  }, [onUid])

  const handleLine = useCallback((line: string) => {
    const match = /^UID:([0-9A-Fa-f]+)$/.exec(line.trim())
    if (!match) return
    const uid = match[1].toUpperCase()
    const now = Date.now()
    if (lastRef.current.uid === uid && now - lastRef.current.at < REPEAT_WINDOW_MS) return
    lastRef.current = { uid, at: now }
    onUidRef.current(uid)
  }, [])

  const sendCommand = useCallback(async (command: 'ALERT' | 'OK') => {
    const writer = writerRef.current
    if (!writer) return
    try {
      await writer.write(new TextEncoder().encode(`${command}\n`))
    } catch {
      /* port closed */
    }
  }, [])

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
  }, [handleLine])

  useEffect(() => {
    return () => {
      void readerRef.current?.cancel().catch(() => undefined)
    }
  }, [])

  return { status, connect, disconnect, sendCommand }
}
