import type { LabEvent } from '../../types/labtrack'
import { equipment } from './equipment'
import { DESK_ZONE_ID } from './zones'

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
 * Demo history, built relative to "now" so the overdue loan stays overdue
 * whenever the demo is reset. Ids match `demoAccounts`.
 */
export function buildSeedEvents(now = Date.now()): LabEvent[] {
  const prof = 'demo-prof'
  const events: LabEvent[] = equipment.map((item, i) => ({
    id: `seed-scan-${item.id}`,
    type: 'zone_scan',
    at: daysFrom(now, -10, 9 + (i % 6)),
    by: prof,
    equipmentId: item.id,
    zoneId: item.homeZoneId,
    source: 'simulated',
  }))

  events.push(
    {
      id: 'seed-loan-overdue',
      type: 'loan_created',
      at: daysFrom(now, -8, 11),
      by: prof,
      loanId: 'loan-demo-overdue',
      equipmentId: 'eq-ky040',
      studentId: 'demo-jeta',
      dueDate: daysFrom(now, -2, 17),
    },
    {
      id: 'seed-checkout-overdue',
      type: 'checkout_scan',
      at: daysFrom(now, -8, 12),
      by: prof,
      loanId: 'loan-demo-overdue',
      equipmentId: 'eq-ky040',
      zoneId: DESK_ZONE_ID,
      source: 'simulated',
    },
    {
      id: 'seed-loan-active',
      type: 'loan_created',
      at: daysFrom(now, -1, 11),
      by: prof,
      loanId: 'loan-demo-active',
      equipmentId: 'eq-tablet-1',
      studentId: 'demo-armele',
      dueDate: daysFrom(now, 4, 17),
    },
    {
      id: 'seed-checkout-active',
      type: 'checkout_scan',
      at: daysFrom(now, -1, 12),
      by: prof,
      loanId: 'loan-demo-active',
      equipmentId: 'eq-tablet-1',
      zoneId: DESK_ZONE_ID,
      source: 'simulated',
    },
    {
      id: 'seed-request-pending',
      type: 'loan_requested',
      at: daysFrom(now, 0, 8),
      by: 'demo-gjergj',
      requestId: 'req-demo-pending',
      equipmentId: 'eq-ky018',
      studentId: 'demo-gjergj',
      days: 3,
      note: 'Për projektin me dritën automatike.',
    },
  )

  return events
}
