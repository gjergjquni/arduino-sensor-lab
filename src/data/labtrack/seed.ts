import type { LabEvent } from '../../types/labtrack'
import { equipment } from './equipment'
import { PROFESSOR_ID } from './people'
import { DESK_ZONE_ID } from './zones'

const DAY = 24 * 60 * 60 * 1000

function daysFrom(now: number, days: number, hour = 10): string {
  const d = new Date(now + days * DAY)
  d.setHours(hour, 0, 0, 0)
  return d.toISOString()
}

/**
 * Demo history, built relative to "now" so the overdue loan stays overdue
 * whenever the demo is reset.
 */
export function buildSeedEvents(now = Date.now()): LabEvent[] {
  const events: LabEvent[] = equipment.map((item, i) => ({
    id: `seed-scan-${item.id}`,
    type: 'zone_scan',
    at: daysFrom(now, -10, 9 + (i % 6)),
    by: PROFESSOR_ID,
    equipmentId: item.id,
    zoneId: item.homeZoneId,
    source: 'simulated',
  }))

  events.push(
    {
      id: 'seed-loan-overdue',
      type: 'loan_created',
      at: daysFrom(now, -8, 11),
      by: PROFESSOR_ID,
      loanId: 'loan-demo-overdue',
      equipmentId: 'eq-ky040',
      studentId: 'stu-1',
      dueDate: daysFrom(now, -2, 17),
    },
    {
      id: 'seed-checkout-overdue',
      type: 'checkout_scan',
      at: daysFrom(now, -8, 12),
      by: PROFESSOR_ID,
      loanId: 'loan-demo-overdue',
      equipmentId: 'eq-ky040',
      zoneId: DESK_ZONE_ID,
      source: 'simulated',
    },
    {
      id: 'seed-loan-active',
      type: 'loan_created',
      at: daysFrom(now, -1, 11),
      by: PROFESSOR_ID,
      loanId: 'loan-demo-active',
      equipmentId: 'eq-tablet-1',
      studentId: 'stu-2',
      dueDate: daysFrom(now, 4, 17),
    },
    {
      id: 'seed-checkout-active',
      type: 'checkout_scan',
      at: daysFrom(now, -1, 12),
      by: PROFESSOR_ID,
      loanId: 'loan-demo-active',
      equipmentId: 'eq-tablet-1',
      zoneId: DESK_ZONE_ID,
      source: 'simulated',
    },
  )

  return events
}
