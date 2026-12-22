import { WALL_PHOTO_URL, zones } from '../../data/labtrack/zones'
import { pick } from '../../data/labtrack/i18n'
import { useLabTrack } from '../../hooks/useLabTrack'
import { asset } from '../../lib/base'

interface LabMapProps {
  selectedZoneId: string | null
  onSelect: (zoneId: string) => void
  counts: Map<string, number>
  matchZoneIds?: Set<string>
  overdueZoneIds?: Set<string>
}

export function LabMap({
  selectedZoneId,
  onSelect,
  counts,
  matchZoneIds,
  overdueZoneIds,
}: LabMapProps) {
  const { lang, t } = useLabTrack()

  return (
    <div className="lt-map">
      <svg viewBox="0 0 1000 560" role="img" aria-label={t('map_heading')}>
        {WALL_PHOTO_URL ? (
          <image href={asset(WALL_PHOTO_URL)} x="0" y="0" width="1000" height="560" preserveAspectRatio="xMidYMid slice" />
        ) : (
          <>
            <rect x="0" y="0" width="1000" height="560" rx="18" className="lt-map-wall" />
            <text x="980" y="540" textAnchor="end" className="lt-map-ph">
              PLACEHOLDER
            </text>
          </>
        )}

        {zones.map((z) => {
          const count = counts.get(z.id) ?? 0
          const classes = [
            'lt-zone',
            `lt-zone-${z.kind}`,
            selectedZoneId === z.id && 'is-selected',
            matchZoneIds?.has(z.id) && 'is-match',
            overdueZoneIds?.has(z.id) && 'is-overdue',
          ]
            .filter(Boolean)
            .join(' ')
          return (
            <g
              key={z.id}
              className={classes}
              role="button"
              tabIndex={0}
              aria-label={`${z.code} ${pick(lang, z.name)}`}
              onClick={() => onSelect(z.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onSelect(z.id)
                }
              }}
            >
              <rect x={z.x} y={z.y} width={z.w} height={z.h} rx="12" />
              <text x={z.x + 14} y={z.y + 30} className="lt-zone-code">
                {z.code}
              </text>
              <text x={z.x + 14} y={z.y + 52} className="lt-zone-name">
                {pick(lang, z.name)}
              </text>
              <text x={z.x + z.w - 14} y={z.y + z.h - 14} textAnchor="end" className="lt-zone-count">
                {t(count === 1 ? 'zone_item_one' : 'zone_items', { n: count })}
              </text>
              {overdueZoneIds?.has(z.id) && (
                <circle cx={z.x + z.w - 20} cy={z.y + 22} r="8" className="lt-zone-alert" />
              )}
            </g>
          )
        })}
      </svg>
      <div className="lt-legend">
        <span>
          <i className="lt-dot lt-dot-match" /> {t('legend_match')}
        </span>
        <span>
          <i className="lt-dot lt-dot-late" /> {t('legend_overdue')}
        </span>
        {!WALL_PHOTO_URL && <span className="muted">{t('map_photo_missing')}</span>}
      </div>
    </div>
  )
}
