import type { Equipment, LabEvent, Loan, LoanRequest, Sighting, Zone } from '../types/labtrack'
import { equipment } from '../data/labtrack/equipment'
import { canonicalZoneId, findZoneByTagUid, getZone, zones } from '../data/labtrack/zones'

const DAY = 24 * 60 * 60 * 1000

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
  return findZoneByTagUid(uid)
}

/** Zone id → the tag UID that marks it now (a placeholder until a real tag is linked). */
export function zoneTagIndex(events: LabEvent[]): Map<string, string> {
  const index = new Map(zones.map((z) => [z.id, z.tagUid]))
  for (const ev of sortEvents(events)) {
    if (ev.type === 'zone_tag_assigned') index.set(canonicalZoneId(ev.zoneId), ev.tagUid.toUpperCase())
  }
  return index
}

export type TagOwner = { kind: 'item'; item: Equipment } | { kind: 'zone'; zone: Zone }

/** Who a tag UID belongs to right now, if anyone. */
export function tagOwner(uid: string, tags: Map<string, Equipment>, zoneTags: Map<string, string>): TagOwner | null {
  const key = uid.trim().toUpperCase()
  const item = tags.get(key)
  if (item) return { kind: 'item', item }
  for (const [zoneId, zoneUid] of zoneTags) {
    if (zoneUid.toUpperCase() === key) {
      const zone = getZone(zoneId)
      if (zone) return { kind: 'zone', zone }
    }
  }
  return null
}

/**
 * QR labels carry the item or zone id rather than the RFID UID, so a printed
 * label stays valid after a real RFID tag is linked.
 */
export const qrPayload = {
  item: (id: string) => `LT-ITEM:${id}`,
  zone: (id: string) => `LT-ZONE:${id}`,
}

export type ResolvedCode =
  | { kind: 'zone'; zone: Zone }
  | { kind: 'item'; item: Equipment }
  | { kind: 'unknown'; uid: string }

export function resolveCode(
  raw: string,
  tags: Map<string, Equipment>,
  zoneTags: Map<string, string> = new Map(),
): ResolvedCode {
  const code = raw.trim()
  const upper = code.toUpperCase()
  if (upper.startsWith('LT-ZONE:')) {
    const zone = getZone(upper.slice('LT-ZONE:'.length))
    if (zone) return { kind: 'zone', zone }
  } else if (upper.startsWith('LT-ITEM:')) {
    const id = code.slice('LT-ITEM:'.length).toLowerCase()
    const item = [...tags.values()].find((e) => e.id.toLowerCase() === id)
    if (item) return { kind: 'item', item }
  } else {
    const owner = tagOwner(upper, tags, zoneTags)
    if (owner?.kind === 'zone') return { kind: 'zone', zone: owner.zone }
    const zone = findZoneByTag(upper)
    if (zone) return { kind: 'zone', zone }
    const item = tags.get(upper)
    if (item) return { kind: 'item', item }
  }
  return { kind: 'unknown', uid: upper }
}

/** Last place a scan proved the item was. Independent of who holds it. */
export function lastSightings(events: LabEvent[]): Map<string, Sighting> {
  const seen = new Map<string, Sighting>()
  for (const ev of sortEvents(events)) {
    if (ev.type === 'zone_scan' || ev.type === 'checkout_scan' || ev.type === 'return_scan') {
      seen.set(ev.equipmentId, { zoneId: canonicalZoneId(ev.zoneId), at: ev.at })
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

export function deriveRequests(events: LabEvent[]): LoanRequest[] {
  const requests = new Map<string, LoanRequest>()
  for (const ev of sortEvents(events)) {
    if (ev.type === 'loan_requested') {
      requests.set(ev.requestId, {
        id: ev.requestId,
        equipmentId: ev.equipmentId,
        studentId: ev.studentId,
        days: ev.days,
        note: ev.note,
        createdAt: ev.at,
        status: 'pending',
      })
    } else if (ev.type === 'request_declined') {
      const req = requests.get(ev.requestId)
      if (req?.status === 'pending') {
        req.status = 'declined'
        req.decidedAt = ev.at
        req.reason = ev.reason
      }
    } else if (ev.type === 'loan_created' && ev.requestId) {
      const req = requests.get(ev.requestId)
      if (req?.status === 'pending') {
        req.status = 'approved'
        req.decidedAt = ev.at
        req.loanId = ev.loanId
      }
    }
  }
  return [...requests.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export function eventsForItem(events: LabEvent[], equipmentId: string): LabEvent[] {
  return sortEvents(events)
    .filter((ev) => 'equipmentId' in ev && ev.equipmentId === equipmentId)
    .reverse()
}

/**
 * What a student may write without the professor: requests, and taking or
 * returning an item in their own name by scanning its tag. The servers
 * (PHP, Supabase) apply the same rule.
 */
export function studentMayAppend(meId: string, batch: LabEvent[], history: LabEvent[]): boolean {
  const myLoans = new Set(
    [...history, ...batch]
      .filter((e) => e.type === 'loan_created' && e.studentId === meId)
      .map((e) => (e as { loanId: string }).loanId),
  )
  return batch.every((ev) => {
    if (ev.by !== meId) return false
    switch (ev.type) {
      case 'loan_requested':
      case 'loan_created':
        return ev.studentId === meId
      case 'checkout_scan':
      case 'return_scan':
        return myLoans.has(ev.loanId)
      case 'zone_scan':
        // Only the shelf placement that goes with their own return.
        return batch.some((r) => r.type === 'return_scan' && r.equipmentId === ev.equipmentId)
      default:
        return false
    }
  })
}

export function dueDateIn(days: number, from = Date.now()): string {
  const due = new Date(from + Math.max(1, days) * DAY)
  due.setHours(17, 0, 0, 0)
  return due.toISOString()
}

function startOfDay(iso: string | number): number {
  const d = new Date(iso)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
}

/** Calendar days between the due date and today (or the return date). */
export function daysLate(loan: Loan, now = Date.now()): number {
  const end = loan.returnedAt ? startOfDay(loan.returnedAt) : startOfDay(now)
  return Math.max(0, Math.round((end - startOfDay(loan.dueDate)) / DAY))
}

export function returnedLate(loan: Loan): boolean {
  return !!loan.returnedAt && loan.returnedAt > loan.dueDate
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
