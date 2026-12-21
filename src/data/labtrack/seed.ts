import type { LabEvent } from '../../types/labtrack'
import { equipment } from './equipment'

const DAY = 24 * 60 * 60 * 1000

function daysFrom(now: number, days: number, hour = 10): string {
  const d = new Date(now + days * DAY)
  d.setHours(hour, 0, 0, 0)
  return d.toISOString()
}

/** Every item scanned into its usual place. Used to start a real inventory. */
export function initialPlacementEvents(by: string, now = Date.now()): LabEvent[] {
  const at = new Date(now).toISOString()
  return equipment.map((item) => ({
    id: `init-${item.id}-${now}`,
    type: 'zone_scan',
    at,
    by,
    equipmentId: item.id,
    zoneId: item.homeZoneId,
    source: 'manual',
  }))
}

/**
 * Starting state: the real catalog, every item on its home shelf, with no
 * invented loans, requests or scans. Everything after this comes from real
 * scans and real actions on the site.
 */
export function buildSeedEvents(now = Date.now()): LabEvent[] {
  return equipment.map((item) => ({
    id: `seed-scan-${item.id}`,
    type: 'zone_scan',
    at: daysFrom(now, -1, 9),
    by: 'demo-prof',
    equipmentId: item.id,
    zoneId: item.homeZoneId,
    source: 'manual',
  }))
}
