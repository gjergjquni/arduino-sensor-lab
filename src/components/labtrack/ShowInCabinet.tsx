import { Link } from 'react-router-dom'
import { useLabTrack } from '../../hooks/useLabTrack'

const cabinetHref = (equipmentId: string) => `/labtrack?item=${encodeURIComponent(equipmentId)}`

/** Opens the 3D lab map with the doors open and this item pointed out. */
export function ShowInCabinet({
  equipmentId,
  primary = false,
  className = '',
}: {
  equipmentId: string
  primary?: boolean
  className?: string
}) {
  const { t } = useLabTrack()
  return (
    <Link
      className={`btn ${primary ? 'btn-primary' : 'btn-secondary'} btn-sm lt-cabinet-btn ${className}`.trim()}
      to={cabinetHref(equipmentId)}
    >
      <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="4" y="3" width="16" height="18" rx="1.5" />
        <path d="M12 3v18M4 9.5h16M4 15h16" />
      </svg>
      {t('show_in_cabinet')}
    </Link>
  )
}
