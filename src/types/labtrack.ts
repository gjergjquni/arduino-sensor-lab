export type Lang = 'sq' | 'en'

export type Role = 'student' | 'professor' | 'admin'

export const ROLES: Role[] = ['student', 'professor', 'admin']

/** Professors and admins run the lab; admins also manage users and settings. */
export function isStaff(role: Role | undefined): boolean {
  return role === 'professor' || role === 'admin'
}

export interface Bilingual {
  sq: string
  en: string
}

export type ZoneKind = 'shelf' | 'bench' | 'desk'

export interface Zone {
  id: string
  code: string
  name: Bilingual
  kind: ZoneKind
  tagUid: string
  /** Shelf zones only: which door it sits behind and which shelf (1 = top). */
  door?: 'left' | 'right'
  shelf?: 1 | 2 | 3
  /** Position on the 2D map, in viewBox units (1000 x 560). */
  x: number
  y: number
  w: number
  h: number
}

export interface Equipment {
  id: string
  name: Bilingual
  category: Bilingual
  tagUid: string
  homeZoneId: string
  /** Links the item to its lesson in the sensor library. */
  sensorSlug?: string
  /** Kits only: the library sensors (slugs) inside the box. */
  contents?: string[]
  placeholder: boolean
}

export interface Profile {
  id: string
  email: string
  firstName: string
  lastName: string
  role: Role
}

/** nfc: a student's own phone (Web NFC, Chrome on Android). */
export type ScanSource = 'reader' | 'camera' | 'simulated' | 'manual' | 'nfc'

interface EventBase {
  id: string
  at: string
  by: string
}

export interface ZoneScanEvent extends EventBase {
  type: 'zone_scan'
  equipmentId: string
  zoneId: string
  source: ScanSource
}

export interface LoanCreatedEvent extends EventBase {
  type: 'loan_created'
  loanId: string
  equipmentId: string
  studentId: string
  dueDate: string
  requestId?: string
}

export interface LoanRequestedEvent extends EventBase {
  type: 'loan_requested'
  requestId: string
  equipmentId: string
  studentId: string
  days: number
  note?: string
}

export interface RequestDeclinedEvent extends EventBase {
  type: 'request_declined'
  requestId: string
  reason?: string
}

export interface CheckoutScanEvent extends EventBase {
  type: 'checkout_scan'
  loanId: string
  equipmentId: string
  zoneId: string
  source: ScanSource
}

export interface ReturnScanEvent extends EventBase {
  type: 'return_scan'
  loanId: string
  equipmentId: string
  zoneId: string
  source: ScanSource
}

export interface TagAssignedEvent extends EventBase {
  type: 'tag_assigned'
  equipmentId: string
  tagUid: string
}

/** A real RFID tag (e.g. the white card) now marks a cabinet shelf or table. */
export interface ZoneTagAssignedEvent extends EventBase {
  type: 'zone_tag_assigned'
  zoneId: string
  tagUid: string
}

export type LabEvent =
  | ZoneScanEvent
  | ZoneTagAssignedEvent
  | LoanCreatedEvent
  | CheckoutScanEvent
  | ReturnScanEvent
  | TagAssignedEvent
  | LoanRequestedEvent
  | RequestDeclinedEvent

export type RequestStatus = 'pending' | 'approved' | 'declined'

export interface LoanRequest {
  id: string
  equipmentId: string
  studentId: string
  days: number
  note?: string
  createdAt: string
  status: RequestStatus
  decidedAt?: string
  reason?: string
  loanId?: string
}

export type LoanStatus = 'awaiting_scan' | 'active' | 'returned'

export interface Loan {
  id: string
  equipmentId: string
  studentId: string
  createdAt: string
  dueDate: string
  checkedOutAt?: string
  returnedAt?: string
  status: LoanStatus
  overdue: boolean
}

export interface Sighting {
  zoneId: string
  at: string
}

/** quick: one scan lends the item, the next scan brings it back to its shelf. */
export type StationMode = 'quick' | 'zone' | 'checkout' | 'return' | 'audit'
