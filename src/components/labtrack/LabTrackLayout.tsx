import { Outlet } from 'react-router-dom'
import { PlaceholderBadge } from './PlaceholderBadge'
import { useLabTrack } from '../../hooks/useLabTrack'

export function LabTrackBar() {
  const { t, canResetDemo, resetDemo } = useLabTrack()

  return (
    <div className="lt-bar">
      <div className="container lt-bar-inner">
        <div>
          <p className="eyebrow" style={{ marginBottom: 0 }}>
            LabTrack
          </p>
          <p className="muted" style={{ margin: 0 }}>
            {t('lt_subtitle')}
          </p>
        </div>
        {canResetDemo && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              if (window.confirm(t('reset_confirm'))) resetDemo()
            }}
          >
            {t('reset_demo')}
          </button>
        )}
      </div>
      <div className="container">
        <p className="lt-ph-note">
          <PlaceholderBadge /> {t('placeholder_note')}
        </p>
      </div>
    </div>
  )
}

export function LabTrackLayout() {
  return (
    <>
      <LabTrackBar />
      <Outlet />
    </>
  )
}
