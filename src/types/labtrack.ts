export type Lang = 'sq' | 'en'

export type Role = 'student' | 'professor'

export interface Bilingual {
  sq: string
  en: string
}

export type ZoneKind = 'cabinet' | 'bench' | 'lower' | 'desk'

export interface Zone {
  id: string
  code: string
  name: Bilingual
  kind: ZoneKind
  tagUid: string
  /** Position on the map, in viewBox units (1000 x 560). */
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
  placeholder: boolean
}

export interface Person {
  id: string
  name: string
  role: Role
  placeholder: boolean
}

export type ScanSource = 'reader' | 'simulated' | 'manual'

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

export type LabEvent =
  | ZoneScanEvent
  | LoanCreatedEvent
  | CheckoutScanEvent
  | ReturnScanEvent
  | TagAssignedEvent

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

export type StationMode = 'zone' | 'checkout' | 'return' | 'audit'
