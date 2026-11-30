import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import type {
  Equipment,
  LabEvent,
  Lang,
  Loan,
  Role,
  ScanSource,
  Sighting,
  StationMode,
} from '../../types/labtrack'
import { buildSeedEvents } from '../../data/labtrack/seed'
import { getPerson, PROFESSOR_ID, students } from '../../data/labtrack/people'
import { DESK_ZONE_ID, getZone } from '../../data/labtrack/zones'
import { formatDate, pick, translate, type TKey } from '../../data/labtrack/i18n'
import {
  deriveLoans,
  findZoneByTag,
  lastSightings,
  loadEvents,
  newId,
  openLoanFor,
  saveEvents,
  tagIndex,
} from '../../lib/labtrack'
import { useRfidReader, type ReaderStatus } from '../../hooks/useRfidReader'

const PREFS_KEY = 'asl-labtrack-prefs-v1'
const DAY = 24 * 60 * 60 * 1000

interface Prefs {
  lang: Lang
  role: Role
  studentId: string
}

export interface StationMessage {
  id: string
  ok: boolean
  text: string
}

export interface LabTrackContextValue {
  lang: Lang
  role: Role
  studentId: string
  setLang: (lang: Lang) => void
  setRole: (role: Role) => void
  setStudentId: (id: string) => void
  t: (key: TKey, vars?: Record<string, string | number>) => string

  events: LabEvent[]
  loans: Loan[]
  sightings: Map<string, Sighting>
  tags: Map<string, Equipment>

  mode: StationMode
  setMode: (mode: StationMode) => void
  zoneId: string | null
  setZoneId: (id: string | null) => void
  messages: StationMessage[]
  lastUnknownUid: string | null
  auditIds: string[]
  clearAudit: () => void
  finishAudit: () => number

  handleScan: (uid: string, source: ScanSource) => void
  createLoan: (equipmentId: string, studentId: string, days: number) => void
  linkTag: (equipmentId: string, uid: string) => void
  resetDemo: () => void

  readerStatus: ReaderStatus
  connectReader: () => void
  disconnectReader: () => void
}

export const LabTrackContext = createContext<LabTrackContextValue | null>(null)

function loadPrefs(): Prefs {
  const fallback: Prefs = { lang: 'sq', role: 'professor', studentId: students[0].id }
  try {
    const raw = localStorage.getItem(PREFS_KEY)
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback
  } catch {
    return fallback
  }
}

export function LabTrackProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>(loadPrefs)
  const [events, setEvents] = useState<LabEvent[]>(loadEvents)
  const [mode, setMode] = useState<StationMode>('zone')
  const [zoneId, setZoneIdState] = useState<string | null>(null)
  const [messages, setMessages] = useState<StationMessage[]>([])
  const [lastUnknownUid, setLastUnknownUid] = useState<string | null>(null)
  const [auditScans, setAuditScans] = useState<{ equipmentId: string; source: ScanSource }[]>([])
  const auditIds = useMemo(() => auditScans.map((s) => s.equipmentId), [auditScans])

  useEffect(() => {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs))
  }, [prefs])

  useEffect(() => {
    saveEvents(events)
  }, [events])

  const { lang, role, studentId } = prefs

  const t = useCallback(
    (key: TKey, vars?: Record<string, string | number>) => translate(lang, key, vars),
    [lang],
  )

  const loans = useMemo(() => deriveLoans(events), [events])
  const sightings = useMemo(() => lastSightings(events), [events])
  const tags = useMemo(() => tagIndex(events), [events])

  const say = useCallback((ok: boolean, text: string) => {
    setMessages((prev) => [{ id: newId('msg'), ok, text }, ...prev].slice(0, 6))
  }, [])

  const append = useCallback((ev: LabEvent) => {
    setEvents((prev) => [...prev, ev])
  }, [])

  const setZoneId = useCallback((id: string | null) => {
    setZoneIdState(id)
    setAuditScans([])
  }, [])

  const handleScan = useCallback(
    (rawUid: string, source: ScanSource) => {
      const uid = rawUid.trim().toUpperCase()
      if (!uid) return
      if (role !== 'professor') {
        say(false, t('professor_only'))
        return
      }
      const at = new Date().toISOString()

      const zone = findZoneByTag(uid)
      if (zone) {
        if (mode === 'zone' || mode === 'audit') {
          setZoneId(zone.id)
          say(true, t('msg_zone_set', { zone: zone.code }))
        } else {
          say(false, t('msg_zone_wrong_mode'))
        }
        return
      }

      const item = tags.get(uid)
      if (!item) {
        setLastUnknownUid(uid)
        say(false, t('msg_unknown_tag', { uid }))
        return
      }
      const itemName = pick(lang, item.name)
      const loan = openLoanFor(loans, item.id)

      if (mode === 'zone') {
        const current = zoneId ? getZone(zoneId) : undefined
        if (!current) {
          say(false, t('msg_need_zone'))
          return
        }
        append({
          id: newId('ev'),
          type: 'zone_scan',
          at,
          by: PROFESSOR_ID,
          equipmentId: item.id,
          zoneId: current.id,
          source,
        })
        say(true, t('msg_placed', { item: itemName, zone: current.code }))
      } else if (mode === 'checkout') {
        if (loan?.status !== 'awaiting_scan') {
          say(false, t('msg_no_pending', { item: itemName }))
          return
        }
        append({
          id: newId('ev'),
          type: 'checkout_scan',
          at,
          by: PROFESSOR_ID,
          loanId: loan.id,
          equipmentId: item.id,
          zoneId: DESK_ZONE_ID,
          source,
        })
        say(
          true,
          t('msg_checked_out', {
            item: itemName,
            name: getPerson(loan.studentId)?.name ?? '?',
            due: formatDate(lang, loan.dueDate),
          }),
        )
      } else if (mode === 'return') {
        if (loan?.status !== 'active') {
          say(false, t('msg_not_on_loan', { item: itemName }))
          return
        }
        append({
          id: newId('ev'),
          type: 'return_scan',
          at,
          by: PROFESSOR_ID,
          loanId: loan.id,
          equipmentId: item.id,
          zoneId: DESK_ZONE_ID,
          source,
        })
        say(true, t('msg_returned', { item: itemName, name: getPerson(loan.studentId)?.name ?? '?' }))
      } else {
        if (!zoneId) {
          say(false, t('msg_need_zone'))
          return
        }
        if (auditIds.includes(item.id)) {
          say(false, t('msg_audit_repeat', { item: itemName }))
          return
        }
        setAuditScans((prev) => [...prev, { equipmentId: item.id, source }])
        say(true, t('msg_audit_found', { item: itemName }))
      }
    },
    [role, mode, zoneId, tags, loans, lang, auditIds, t, say, append, setZoneId],
  )

  const createLoan = useCallback(
    (equipmentId: string, forStudent: string, days: number) => {
      const now = Date.now()
      const due = new Date(now + Math.max(1, days) * DAY)
      due.setHours(17, 0, 0, 0)
      append({
        id: newId('ev'),
        type: 'loan_created',
        at: new Date(now).toISOString(),
        by: PROFESSOR_ID,
        loanId: newId('loan'),
        equipmentId,
        studentId: forStudent,
        dueDate: due.toISOString(),
      })
      setMode('checkout')
      const item = [...tags.values()].find((e) => e.id === equipmentId)
      say(true, t('msg_loan_created', { item: item ? pick(lang, item.name) : '?' }))
    },
    [append, tags, lang, t, say],
  )

  const linkTag = useCallback(
    (equipmentId: string, uid: string) => {
      append({
        id: newId('ev'),
        type: 'tag_assigned',
        at: new Date().toISOString(),
        by: PROFESSOR_ID,
        equipmentId,
        tagUid: uid,
      })
      setLastUnknownUid(null)
      const item = [...tags.values()].find((e) => e.id === equipmentId)
      say(true, t('msg_tag_linked', { uid, item: item ? pick(lang, item.name) : '?' }))
    },
    [append, tags, lang, t, say],
  )

  const finishAudit = useCallback(() => {
    if (!zoneId) return 0
    const at = new Date().toISOString()
    const scans: LabEvent[] = auditScans.map(({ equipmentId, source }) => ({
      id: newId('ev'),
      type: 'zone_scan',
      at,
      by: PROFESSOR_ID,
      equipmentId,
      zoneId,
      source,
    }))
    setEvents((prev) => [...prev, ...scans])
    setAuditScans([])
    return scans.length
  }, [zoneId, auditScans])

  const resetDemo = useCallback(() => {
    setEvents(buildSeedEvents())
    setZoneIdState(null)
    setAuditScans([])
    setMessages([])
    setLastUnknownUid(null)
    setMode('zone')
  }, [])

  const onReaderUid = useCallback((uid: string) => handleScan(uid, 'reader'), [handleScan])
  const reader = useRfidReader(onReaderUid)

  const value: LabTrackContextValue = {
    lang,
    role,
    studentId,
    setLang: (l) => setPrefs((p) => ({ ...p, lang: l })),
    setRole: (r) => setPrefs((p) => ({ ...p, role: r })),
    setStudentId: (id) => setPrefs((p) => ({ ...p, studentId: id })),
    t,
    events,
    loans,
    sightings,
    tags,
    mode,
    setMode,
    zoneId,
    setZoneId,
    messages,
    lastUnknownUid,
    auditIds,
    clearAudit: () => setAuditScans([]),
    finishAudit,
    handleScan,
    createLoan,
    linkTag,
    resetDemo,
    readerStatus: reader.status,
    connectReader: () => void reader.connect(),
    disconnectReader: () => void reader.disconnect(),
  }

  return <LabTrackContext.Provider value={value}>{children}</LabTrackContext.Provider>
}
