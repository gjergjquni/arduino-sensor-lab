import { createContext, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type {
  Equipment,
  LabEvent,
  Lang,
  Loan,
  LoanRequest,
  Profile,
  Role,
  ScanSource,
  Sighting,
  StationMode,
} from '../../types/labtrack'
import { isStaff } from '../../types/labtrack'
import { DESK_ZONE_ID, getZone } from '../../data/labtrack/zones'
import { formatDate, pick, type TKey } from '../../data/labtrack/i18n'
import { initialPlacementEvents } from '../../data/labtrack/seed'
import {
  deriveLoans,
  deriveRequests,
  dueDateIn,
  lastSightings,
  newId,
  openLoanFor,
  resolveCode,
  tagIndex,
  tagOwner,
  zoneTagIndex,
} from '../../lib/labtrack'
import { backend } from '../../lib/backend'
import { publishPresence } from '../../lib/liveRelay'
import { equipment } from '../../data/labtrack/equipment'
import {
  useRfidReader,
  type ReaderCommand,
  type ReaderDiagnostics,
  type ReaderError,
  type ReaderStatus,
} from '../../hooks/useRfidReader'
import { useI18n } from '../../hooks/useI18n'
import { useAuth } from '../../hooks/useAuth'

export interface StationMessage {
  id: string
  ok: boolean
  text: string
}

export interface LabTrackContextValue {
  lang: Lang
  t: (key: TKey, vars?: Record<string, string | number>) => string
  me: Profile
  role: Role
  /** Display name for any person id; other students show as a generic label. */
  nameOf: (id: string) => string

  ready: boolean
  events: LabEvent[]
  loans: Loan[]
  requests: LoanRequest[]
  sightings: Map<string, Sighting>
  tags: Map<string, Equipment>
  /** Zone id → the tag UID marking it now. */
  zoneTags: Map<string, string>

  mode: StationMode
  setMode: (mode: StationMode) => void
  /** Quick mode: who gets the item on the next scan, and for how many days. */
  quickBorrowerId: string
  setQuickBorrowerId: (id: string) => void
  quickDays: number
  setQuickDays: (days: number) => void
  zoneId: string | null
  setZoneId: (id: string | null) => void
  messages: StationMessage[]
  lastUnknownUid: string | null
  /** The last code scanned by any means, known or not, with when it was scanned. */
  lastScan: { uid: string; at: number; source: ScanSource } | null
  auditIds: string[]
  clearAudit: () => void
  finishAudit: () => number

  handleScan: (code: string, source: ScanSource) => void
  createLoan: (equipmentId: string, studentId: string, days: number, requestId?: string) => void
  approveRequest: (request: LoanRequest) => void
  declineRequest: (request: LoanRequest, reason?: string) => void
  requestLoan: (equipmentId: string, days: number, note?: string) => Promise<boolean>
  /** Returns false (and says why) when the tag already belongs to something else. */
  linkTag: (equipmentId: string, uid: string) => boolean
  linkZoneTag: (zoneId: string, uid: string) => boolean
  initInventory: () => void
  canResetDemo: boolean
  resetDemo: () => void

  readerStatus: ReaderStatus
  readerError: ReaderError
  /** Opens the USB port; 9600 baud unless the sketch uses another speed. */
  connectReader: (baudRate?: number) => void
  disconnectReader: () => void
  /** Sends ALERT / OK to the Arduino buzzer when the reader is connected. */
  signalReader: (kind: 'ALERT' | 'OK') => void
  sendReaderCommand: (command: ReaderCommand) => void
  readerDiag: ReaderDiagnostics
}

/** How long a student keeps an item they took themselves. */
const STUDENT_DAYS = 7

export const LabTrackContext = createContext<LabTrackContextValue | null>(null)

export function LabTrackProvider({ me, children }: { me: Profile; children: ReactNode }) {
  const { lang, t } = useI18n()
  const { nameOf: profileName, refreshProfiles, students } = useAuth()
  const role = me.role

  const [events, setEvents] = useState<LabEvent[]>([])
  const [ready, setReady] = useState(false)
  const [mode, setMode] = useState<StationMode>('quick')
  const [pickedBorrowerId, setQuickBorrowerId] = useState('')
  const quickBorrowerId = students.some((s) => s.id === pickedBorrowerId) ? pickedBorrowerId : (students[0]?.id ?? '')
  const [quickDays, setQuickDays] = useState(7)
  const [zoneId, setZoneIdState] = useState<string | null>(null)
  const [messages, setMessages] = useState<StationMessage[]>([])
  const [lastUnknownUid, setLastUnknownUid] = useState<string | null>(null)
  const [lastScan, setLastScan] = useState<LabTrackContextValue['lastScan']>(null)
  const [auditScans, setAuditScans] = useState<{ equipmentId: string; source: ScanSource }[]>([])
  const auditIds = useMemo(() => auditScans.map((s) => s.equipmentId), [auditScans])

  const profileNameRef = useRef(profileName)
  profileNameRef.current = profileName
  const langRef = useRef(lang)
  langRef.current = lang
  const tRef = useRef(t)
  tRef.current = t
  const wasConnectedRef = useRef(false)
  const sayRef = useRef<(ok: boolean, text: string) => void>(() => undefined)
  const signalReaderRef = useRef<(kind: 'ALERT' | 'OK') => void>(() => undefined)

  const reload = useCallback(async () => {
    try {
      setEvents(await backend.loadEvents())
    } finally {
      setReady(true)
    }
  }, [])

  useEffect(() => {
    void reload()
    return backend.subscribeEvents((ev) => {
      setEvents((prev) => (prev.some((e) => e.id === ev.id) ? prev : [...prev, ev]))
      // Scans made on another device (the laptop with the reader).
      if (ev.type === 'checkout_scan' || ev.type === 'return_scan') {
        const item = equipment.find((e) => e.id === ev.equipmentId)
        const name = item ? pick(langRef.current, item.name) : '?'
        sayRef.current(true, tRef.current(ev.type === 'checkout_scan' ? 'msg_live_out' : 'msg_live_in', { item: name }))
      }
      if ('studentId' in ev && !profileNameRef.current(ev.studentId)) void refreshProfiles()
    }, () => void reload())
  }, [reload, refreshProfiles])

  const nameOf = useCallback((id: string) => profileName(id) ?? t('another_student'), [profileName, t])

  const loans = useMemo(() => deriveLoans(events), [events])
  const requests = useMemo(() => deriveRequests(events), [events])
  const sightings = useMemo(() => lastSightings(events), [events])
  const tags = useMemo(() => tagIndex(events), [events])
  const zoneTags = useMemo(() => zoneTagIndex(events), [events])

  const say = useCallback((ok: boolean, text: string) => {
    setMessages((prev) => [{ id: newId('msg'), ok, text }, ...prev].slice(0, 6))
  }, [])
  sayRef.current = say

  /** Shows the change at once and rolls it back if the backend refuses it. */
  const append = useCallback(
    async (newEvents: LabEvent[]): Promise<boolean> => {
      setEvents((prev) => [...prev, ...newEvents])
      try {
        await backend.appendEvents(newEvents)
        return true
      } catch {
        const ids = new Set(newEvents.map((e) => e.id))
        setEvents((prev) => prev.filter((e) => !ids.has(e.id)))
        say(false, t('save_failed'))
        return false
      }
    },
    [say, t],
  )

  const setZoneId = useCallback((id: string | null) => {
    setZoneIdState(id)
    setAuditScans([])
  }, [])

  const itemName = useCallback(
    (equipmentId: string) => {
      const item = [...tags.values()].find((e) => e.id === equipmentId)
      return item ? pick(lang, item.name) : '?'
    },
    [tags, lang],
  )

  const handleScan = useCallback(
    (code: string, source: ScanSource) => {
      if (!code.trim()) return
      const at = new Date().toISOString()
      setLastScan({ uid: code.trim().toUpperCase(), at: Date.now(), source })
      const resolved = resolveCode(code, tags, zoneTags)

      // Students: one scan takes the item in their own name, the next scan returns it.
      if (!isStaff(role)) {
        if (resolved.kind !== 'item') {
          if (resolved.kind === 'unknown') setLastUnknownUid(resolved.uid)
          say(false, resolved.kind === 'unknown' ? t('msg_unknown_tag', { uid: resolved.uid }) : t('professor_only'))
          return
        }
        const item = resolved.item
        const name = pick(lang, item.name)
        const loan = openLoanFor(loans, item.id)
        if (loan && loan.studentId !== me.id) {
          say(false, t('msg_self_other', { item: name }))
          return
        }
        if (loan?.status === 'active') {
          const home = getZone(item.homeZoneId) ?? getZone(DESK_ZONE_ID)
          void append([
            { id: newId('ev'), type: 'return_scan', at, by: me.id, loanId: loan.id, equipmentId: item.id, zoneId: DESK_ZONE_ID, source },
            {
              id: newId('ev'),
              type: 'zone_scan',
              at: new Date(Date.parse(at) + 1).toISOString(),
              by: me.id,
              equipmentId: item.id,
              zoneId: home?.id ?? DESK_ZONE_ID,
              source,
            },
          ])
          signalReaderRef.current('OK')
          say(true, t('msg_self_returned', { item: name, zone: home?.code ?? '—' }))
          return
        }
        let loanId = loan?.status === 'awaiting_scan' ? loan.id : ''
        const due = loan?.status === 'awaiting_scan' ? loan.dueDate : dueDateIn(STUDENT_DAYS)
        const batch: LabEvent[] = []
        if (!loanId) {
          loanId = newId('loan')
          batch.push({ id: newId('ev'), type: 'loan_created', at, by: me.id, loanId, equipmentId: item.id, studentId: me.id, dueDate: due })
        }
        batch.push({
          id: newId('ev'),
          type: 'checkout_scan',
          at: new Date(Date.parse(at) + 1).toISOString(),
          by: me.id,
          loanId,
          equipmentId: item.id,
          zoneId: DESK_ZONE_ID,
          source,
        })
        void append(batch)
        signalReaderRef.current('OK')
        say(true, t('msg_self_taken', { item: name, due: formatDate(lang, due) }))
        return
      }

      if (resolved.kind === 'zone') {
        if (mode === 'zone' || mode === 'audit') {
          setZoneId(resolved.zone.id)
          say(true, t('msg_zone_set', { zone: resolved.zone.code }))
        } else {
          say(false, t('msg_zone_wrong_mode'))
        }
        return
      }
      if (resolved.kind === 'unknown') {
        setLastUnknownUid(resolved.uid)
        say(false, t('msg_unknown_tag', { uid: resolved.uid }))
        return
      }

      const item = resolved.item
      const name = pick(lang, item.name)
      const loan = openLoanFor(loans, item.id)
      if (loan?.overdue) signalReaderRef.current('ALERT')

      if (mode === 'quick') {
        if (loan?.status === 'active') {
          const home = getZone(item.homeZoneId) ?? getZone(DESK_ZONE_ID)
          void append([
            { id: newId('ev'), type: 'return_scan', at, by: me.id, loanId: loan.id, equipmentId: item.id, zoneId: DESK_ZONE_ID, source },
            {
              id: newId('ev'),
              type: 'zone_scan',
              at: new Date(Date.parse(at) + 1).toISOString(),
              by: me.id,
              equipmentId: item.id,
              zoneId: home?.id ?? DESK_ZONE_ID,
              source,
            },
          ])
          signalReaderRef.current('OK')
          say(true, t('msg_quick_back', { item: name, name: nameOf(loan.studentId), zone: home?.code ?? '—' }))
          return
        }
        let loanId = loan?.status === 'awaiting_scan' ? loan.id : ''
        const studentId = loan?.status === 'awaiting_scan' ? loan.studentId : quickBorrowerId
        const due = loan?.status === 'awaiting_scan' ? loan.dueDate : dueDateIn(quickDays)
        const batch: LabEvent[] = []
        if (!loanId) {
          if (!studentId) {
            say(false, t('msg_quick_need_borrower'))
            return
          }
          loanId = newId('loan')
          batch.push({ id: newId('ev'), type: 'loan_created', at, by: me.id, loanId, equipmentId: item.id, studentId, dueDate: due })
        }
        batch.push({
          id: newId('ev'),
          type: 'checkout_scan',
          at: new Date(Date.parse(at) + 1).toISOString(),
          by: me.id,
          loanId,
          equipmentId: item.id,
          zoneId: DESK_ZONE_ID,
          source,
        })
        void append(batch)
        signalReaderRef.current('OK')
        say(true, t('msg_checked_out', { item: name, name: nameOf(studentId), due: formatDate(lang, due) }))
      } else if (mode === 'zone') {
        const current = zoneId ? getZone(zoneId) : undefined
        if (!current) {
          say(false, t('msg_need_zone'))
          return
        }
        void append([
          { id: newId('ev'), type: 'zone_scan', at, by: me.id, equipmentId: item.id, zoneId: current.id, source },
        ])
        say(true, t('msg_placed', { item: name, zone: current.code }))
      } else if (mode === 'checkout') {
        if (loan?.status !== 'awaiting_scan') {
          say(false, t('msg_no_pending', { item: name }))
          return
        }
        void append([
          {
            id: newId('ev'),
            type: 'checkout_scan',
            at,
            by: me.id,
            loanId: loan.id,
            equipmentId: item.id,
            zoneId: DESK_ZONE_ID,
            source,
          },
        ])
        say(
          true,
          t('msg_checked_out', { item: name, name: nameOf(loan.studentId), due: formatDate(lang, loan.dueDate) }),
        )
      } else if (mode === 'return') {
        if (loan?.status !== 'active') {
          say(false, t('msg_not_on_loan', { item: name }))
          return
        }
        void append([
          {
            id: newId('ev'),
            type: 'return_scan',
            at,
            by: me.id,
            loanId: loan.id,
            equipmentId: item.id,
            zoneId: DESK_ZONE_ID,
            source,
          },
        ])
        say(true, t('msg_returned', { item: name, name: nameOf(loan.studentId) }))
      } else {
        if (!zoneId) {
          say(false, t('msg_need_zone'))
          return
        }
        if (auditIds.includes(item.id)) {
          say(false, t('msg_audit_repeat', { item: name }))
          return
        }
        setAuditScans((prev) => [...prev, { equipmentId: item.id, source }])
        say(true, t('msg_audit_found', { item: name }))
      }
    },
    [role, mode, zoneId, tags, zoneTags, loans, lang, auditIds, me.id, t, say, append, setZoneId, nameOf, quickBorrowerId, quickDays],
  )

  const createLoan = useCallback(
    (equipmentId: string, studentId: string, days: number, requestId?: string) => {
      void append([
        {
          id: newId('ev'),
          type: 'loan_created',
          at: new Date().toISOString(),
          by: me.id,
          loanId: newId('loan'),
          equipmentId,
          studentId,
          dueDate: dueDateIn(days),
          ...(requestId ? { requestId } : {}),
        },
      ])
      setMode('checkout')
      if (!requestId) say(true, t('msg_loan_created', { item: itemName(equipmentId) }))
    },
    [append, me.id, say, t, itemName],
  )

  const approveRequest = useCallback(
    (request: LoanRequest) => {
      createLoan(request.equipmentId, request.studentId, request.days, request.id)
      say(
        true,
        t('msg_request_approved', { item: itemName(request.equipmentId), name: nameOf(request.studentId) }),
      )
    },
    [createLoan, say, t, itemName, nameOf],
  )

  const declineRequest = useCallback(
    (request: LoanRequest, reason?: string) => {
      void append([
        {
          id: newId('ev'),
          type: 'request_declined',
          at: new Date().toISOString(),
          by: me.id,
          requestId: request.id,
          ...(reason?.trim() ? { reason: reason.trim() } : {}),
        },
      ])
      say(true, t('msg_request_declined'))
    },
    [append, me.id, say, t],
  )

  const requestLoan = useCallback(
    (equipmentId: string, days: number, note?: string) =>
      append([
        {
          id: newId('ev'),
          type: 'loan_requested',
          at: new Date().toISOString(),
          by: me.id,
          requestId: newId('req'),
          equipmentId,
          studentId: me.id,
          days: Math.max(1, days),
          ...(note?.trim() ? { note: note.trim() } : {}),
        },
      ]),
    [append, me.id],
  )

  /** A tag can belong to one item or zone only; says who has it when it is taken. */
  const tagTaken = useCallback(
    (uid: string, self: { itemId?: string; zoneId?: string }) => {
      const owner = tagOwner(uid, tags, zoneTags)
      if (!owner) return false
      if (owner.kind === 'item' && owner.item.id !== self.itemId) {
        say(false, t('msg_tag_taken_item', { uid, item: pick(lang, owner.item.name) }))
        return true
      }
      if (owner.kind === 'zone' && owner.zone.id !== self.zoneId) {
        say(false, t('msg_tag_taken_zone', { uid, zone: owner.zone.code }))
        return true
      }
      return false
    },
    [tags, zoneTags, say, t, lang],
  )

  const linkTag = useCallback(
    (equipmentId: string, raw: string) => {
      const uid = raw.trim().toUpperCase()
      if (!uid || tagTaken(uid, { itemId: equipmentId })) return false
      void append([
        { id: newId('ev'), type: 'tag_assigned', at: new Date().toISOString(), by: me.id, equipmentId, tagUid: uid },
      ])
      setLastUnknownUid(null)
      say(true, t('msg_tag_linked', { uid, item: itemName(equipmentId) }))
      return true
    },
    [append, me.id, say, t, itemName, tagTaken],
  )

  const linkZoneTag = useCallback(
    (zoneId: string, raw: string) => {
      const uid = raw.trim().toUpperCase()
      const zone = getZone(zoneId)
      if (!uid || !zone || tagTaken(uid, { zoneId: zone.id })) return false
      void append([
        { id: newId('ev'), type: 'zone_tag_assigned', at: new Date().toISOString(), by: me.id, zoneId: zone.id, tagUid: uid },
      ])
      setLastUnknownUid(null)
      say(true, t('msg_zone_tag_linked', { uid, zone: zone.code }))
      return true
    },
    [append, me.id, say, t, tagTaken],
  )

  const initInventory = useCallback(() => {
    void append(initialPlacementEvents(me.id))
  }, [append, me.id])

  const finishAudit = useCallback(() => {
    if (!zoneId) return 0
    const at = new Date().toISOString()
    const scans: LabEvent[] = auditScans.map(({ equipmentId, source }) => ({
      id: newId('ev'),
      type: 'zone_scan',
      at,
      by: me.id,
      equipmentId,
      zoneId,
      source,
    }))
    void append(scans)
    setAuditScans([])
    return scans.length
  }, [zoneId, auditScans, me.id, append])

  const resetDemo = useCallback(() => {
    void backend.resetDemo?.().then(reload)
    setZoneIdState(null)
    setAuditScans([])
    setMessages([])
    setLastUnknownUid(null)
    setLastScan(null)
    setMode('zone')
  }, [reload])

  const onReaderUid = useCallback((uid: string) => handleScan(uid, 'reader'), [handleScan])
  const reader = useRfidReader(onReaderUid)

  // Live mode: tell other devices whether this laptop's reader is connected.
  useEffect(() => {
    if (backend.mode !== 'live' || !isStaff(role)) return
    const connected = reader.status === 'connected'
    const send = () => void publishPresence(me.id, connected ? 'connected' : 'disconnected').catch(() => undefined)
    if (!connected) {
      if (wasConnectedRef.current) send()
      wasConnectedRef.current = false
      return
    }
    wasConnectedRef.current = true
    send()
    const timer = window.setInterval(send, 60_000)
    return () => window.clearInterval(timer)
  }, [reader.status, role, me.id])
  const signalReader = useCallback((kind: 'ALERT' | 'OK') => void reader.sendCommand(kind), [reader.sendCommand])
  signalReaderRef.current = signalReader

  const value: LabTrackContextValue = {
    lang,
    t,
    me,
    role,
    nameOf,
    ready,
    events,
    loans,
    requests,
    sightings,
    tags,
    zoneTags,
    mode,
    setMode,
    zoneId,
    setZoneId,
    messages,
    lastUnknownUid,
    lastScan,
    quickBorrowerId,
    setQuickBorrowerId,
    quickDays,
    setQuickDays,
    auditIds,
    clearAudit: () => setAuditScans([]),
    finishAudit,
    handleScan,
    createLoan,
    approveRequest,
    declineRequest,
    requestLoan,
    linkTag,
    linkZoneTag,
    initInventory,
    canResetDemo: (backend.mode === 'demo' || backend.mode === 'live') && isStaff(role),
    resetDemo,
    readerStatus: reader.status,
    readerError: reader.error,
    connectReader: (baudRate?: number) => void reader.connect(baudRate),
    disconnectReader: () => void reader.disconnect(),
    signalReader,
    sendReaderCommand: (command: ReaderCommand) => void reader.sendCommand(command),
    readerDiag: reader.diag,
  }

  return <LabTrackContext.Provider value={value}>{children}</LabTrackContext.Provider>
}
