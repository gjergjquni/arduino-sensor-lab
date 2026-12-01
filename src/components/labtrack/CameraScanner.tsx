import { useEffect, useRef, useState } from 'react'
import jsQR from 'jsqr'
import { useI18n } from '../../hooks/useI18n'

/** Same code again within this window counts as one scan, like the RFID reader. */
const REPEAT_WINDOW_MS = 1500

export function CameraScanner({ onCode }: { onCode: (code: string) => void }) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const [error, setError] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const onCodeRef = useRef(onCode)
  onCodeRef.current = onCode

  useEffect(() => {
    if (!open) return
    let stream: MediaStream | null = null
    let frame = 0
    let cancelled = false
    let last = { code: '', at: 0 }
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d', { willReadFrequently: true })

    const tick = () => {
      const video = videoRef.current
      if (cancelled || !video || !ctx) return
      if (video.readyState >= video.HAVE_ENOUGH_DATA && video.videoWidth > 0) {
        canvas.width = video.videoWidth
        canvas.height = video.videoHeight
        ctx.drawImage(video, 0, 0)
        const image = ctx.getImageData(0, 0, canvas.width, canvas.height)
        const result = jsQR(image.data, image.width, image.height, { inversionAttempts: 'dontInvert' })
        const now = Date.now()
        if (result?.data && (result.data !== last.code || now - last.at > REPEAT_WINDOW_MS)) {
          onCodeRef.current(result.data)
          navigator.vibrate?.(60)
        }
        if (result?.data) last = { code: result.data, at: now }
      }
      frame = requestAnimationFrame(tick)
    }

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'environment' } })
      .then((s) => {
        if (cancelled) {
          s.getTracks().forEach((tr) => tr.stop())
          return
        }
        stream = s
        const video = videoRef.current
        if (video) {
          video.srcObject = s
          void video.play()
        }
        frame = requestAnimationFrame(tick)
      })
      .catch(() => {
        setError(true)
        setOpen(false)
      })

    return () => {
      cancelled = true
      cancelAnimationFrame(frame)
      stream?.getTracks().forEach((tr) => tr.stop())
    }
  }, [open])

  if (!navigator.mediaDevices?.getUserMedia) return null

  return (
    <div className="lt-camera">
      {open ? (
        <>
          <video ref={videoRef} className="lt-camera-video" muted playsInline />
          <p className="muted" style={{ margin: '0.4rem 0' }}>
            {t('camera_hint')}
          </p>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setOpen(false)}>
            {t('camera_stop')}
          </button>
        </>
      ) : (
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => {
            setError(false)
            setOpen(true)
          }}
        >
          {t('camera_start')}
        </button>
      )}
      {error && <p className="lt-late-text" style={{ margin: '0.4rem 0 0' }}>{t('camera_denied')}</p>}
    </div>
  )
}
