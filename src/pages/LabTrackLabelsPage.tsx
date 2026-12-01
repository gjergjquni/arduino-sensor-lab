import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { useLabTrack } from '../hooks/useLabTrack'
import { zones } from '../data/labtrack/zones'
import { pick } from '../data/labtrack/i18n'
import { qrPayload } from '../lib/labtrack'

interface Label {
  key: string
  payload: string
  title: string
  subtitle: string
  zone: boolean
}

function QrLabel({ label }: { label: Label }) {
  const [src, setSrc] = useState('')

  useEffect(() => {
    let alive = true
    void QRCode.toDataURL(label.payload, { margin: 1, width: 240, errorCorrectionLevel: 'M' }).then((url) => {
      if (alive) setSrc(url)
    })
    return () => {
      alive = false
    }
  }, [label.payload])

  return (
    <figure className={`lt-label ${label.zone ? 'is-zone' : ''}`}>
      {src ? <img src={src} alt={label.payload} /> : <div className="lt-label-ph" />}
      <figcaption>
        <strong>{label.title}</strong>
        <span>{label.subtitle}</span>
      </figcaption>
    </figure>
  )
}

export function LabTrackLabelsPage() {
  const { t, lang, tags } = useLabTrack()

  const zoneLabels: Label[] = zones.map((z) => ({
    key: z.id,
    payload: qrPayload.zone(z.id),
    title: z.code,
    subtitle: pick(lang, z.name),
    zone: true,
  }))
  const itemLabels: Label[] = [...tags.values()].map((e) => ({
    key: e.id,
    payload: qrPayload.item(e.id),
    title: pick(lang, e.name),
    subtitle: e.tagUid,
    zone: false,
  }))

  return (
    <div className="container lt-page">
      <div className="lt-head no-print">
        <div>
          <h1 style={{ fontSize: '1.6rem', margin: 0 }}>{t('nav_labels')}</h1>
          <p className="muted" style={{ margin: '0.25rem 0 0', maxWidth: 640 }}>
            {t('labels_intro')}
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => window.print()}>
          {t('labels_print')}
        </button>
      </div>

      <h2 className="lt-sim-title">{t('group_zones')}</h2>
      <div className="lt-labels">
        {zoneLabels.map((l) => (
          <QrLabel key={l.key} label={l} />
        ))}
      </div>

      <h2 className="lt-sim-title" style={{ marginTop: '1.25rem' }}>
        {t('group_items')}
      </h2>
      <div className="lt-labels">
        {itemLabels.map((l) => (
          <QrLabel key={l.key} label={l} />
        ))}
      </div>
    </div>
  )
}
