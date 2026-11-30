import type { Equipment, LabEvent, Loan, Sighting } from '../types/labtrack'
import { equipment } from '../data/labtrack/equipment'
import { zones } from '../data/labtrack/zones'
import { buildSeedEvents } from '../data/labtrack/seed'

const KEY = 'asl-labtrack-v1'

export function loadEvents(): LabEvent[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return buildSeedEvents()
    const parsed = JSON.parse(raw) as LabEvent[]
    return Array.isArray(parsed) ? parsed : buildSeedEvents()
  } catch {
    return buildSeedEvents()
  }
}

export function saveEvents(events: LabEvent[]) {
  localStorage.setItem(KEY, JSON.stringify(events))
}

export function newId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
  return `${prefix}-${rand}`
}

/** Events in time order. Offline or late scans keep their original time. */
export function sortEvents(events: LabEvent[]): LabEvent[] {
  return [...events].sort((a, b) => a.at.localeCompare(b.at))
}

export function tagIndex(events: LabEvent[]): Map<string, Equipment> {
  const uidByItem = new Map(equipment.map((e) => [e.id, e.tagUid]))
  for (const ev of sortEvents(events)) {
    if (ev.type === 'tag_assigned') uidByItem.set(ev.equipmentId, ev.tagUid)
  }
  const index = new Map<string, Equipment>()
  for (const item of equipment) {
    const uid = uidByItem.get(item.id) ?? item.tagUid
    index.set(uid.toUpperCase(), { ...item, tagUid: uid })
  }
  return index
}

export function currentTag(events: LabEvent[], equipmentId: string): string {
  for (const item of tagIndex(events).values()) {
    if (item.id === equipmentId) return item.tagUid
  }
  return ''
}

export function findZoneByTag(uid: string) {
  const key = uid.toUpperCase()
  return zones.find((z) => z.tagUid.toUpperCase() === key)
}

/** Last place a scan proved the item was. Independent of who holds it. */
export function lastSightings(events: LabEvent[]): Map<string, Sighting> {
  const seen = new Map<string, Sighting>()
  for (const ev of sortEvents(events)) {
    if (ev.type === 'zone_scan' || ev.type === 'checkout_scan' || ev.type === 'return_scan') {
      seen.set(ev.equipmentId, { zoneId: ev.zoneId, at: ev.at })
    }
  }
  return seen
}

export function deriveLoans(events: LabEvent[], now = Date.now()): Loan[] {
  const loans = new Map<string, Loan>()
  for (const ev of sortEvents(events)) {
    if (ev.type === 'loan_created') {
      loans.set(ev.loanId, {
        id: ev.loanId,
        equipmentId: ev.equipmentId,
        studentId: ev.studentId,
        createdAt: ev.at,
        dueDate: ev.dueDate,
        status: 'awaiting_scan',
        overdue: false,
      })
    } else if (ev.type === 'checkout_scan') {
      const loan = loans.get(ev.loanId)
      if (loan) {
        loan.status = 'active'
        loan.checkedOutAt = ev.at
      }
    } else if (ev.type === 'return_scan') {
      const loan = loans.get(ev.loanId)
      if (loan) {
        loan.status = 'returned'
        loan.returnedAt = ev.at
      }
    }
  }
  for (const loan of loans.values()) {
    loan.overdue = loan.status === 'active' && new Date(loan.dueDate).getTime() < now
  }
  return [...loans.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

/** Open loan for an item: either waiting for the desk scan or with the student. */
export function openLoanFor(loans: Loan[], equipmentId: string): Loan | undefined {
  return loans.find((l) => l.equipmentId === equipmentId && l.status !== 'returned')
}

export function eventsForItem(events: LabEvent[], equipmentId: string): LabEvent[] {
  return sortEvents(events)
    .filter((ev) => ev.equipmentId === equipmentId)
    .reverse()
}

export interface AuditResult {
  found: Equipment[]
  missing: { item: Equipment; onLoan: boolean }[]
  unexpected: { item: Equipment; expectedZoneId?: string }[]
}

export function auditZone(
  events: LabEvent[],
  zoneId: string,
  scannedIds: string[],
): AuditResult {
  const seen = lastSightings(events)
  const loans = deriveLoans(events)
  const scanned = new Set(scannedIds)
  const expected = equipment.filter((e) => {
    const loan = openLoanFor(loans, e.id)
    if (loan?.status === 'active') return e.homeZoneId === zoneId
    return seen.get(e.id)?.zoneId === zoneId
  })
  const expectedIds = new Set(expected.map((e) => e.id))
  return {
    found: expected.filter((e) => scanned.has(e.id)),
    missing: expected
      .filter((e) => !scanned.has(e.id))
      .map((item) => ({ item, onLoan: openLoanFor(loans, item.id)?.status === 'active' })),
    unexpected: equipment
      .filter((e) => scanned.has(e.id) && !expectedIds.has(e.id))
      .map((item) => ({ item, expectedZoneId: seen.get(item.id)?.zoneId })),
  }
}
