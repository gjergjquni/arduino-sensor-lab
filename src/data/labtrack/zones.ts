import type { Zone } from '../../types/labtrack'

/**
 * The lab cabinet: two doors, three shelves. A = behind the left door,
 * B = behind the right door, the number is the shelf counted from the top.
 * W1 (workbench) and D1 (checkout desk) stand next to the cabinet.
 */
export const WALL_PHOTO_URL: string | null = null

export const DESK_ZONE_ID = 'D1'

const shelfName = {
  1: { sq: 'Rafti i sipërm', en: 'Top shelf' },
  2: { sq: 'Rafti i mesëm', en: 'Middle shelf' },
  3: { sq: 'Rafti i poshtëm', en: 'Bottom shelf' },
} as const

function shelfZone(door: 'left' | 'right', shelf: 1 | 2 | 3): Zone {
  const letter = door === 'left' ? 'A' : 'B'
  const id = `${letter}${shelf}`
  const side = door === 'left' ? { sq: 'majtas', en: 'left' } : { sq: 'djathtas', en: 'right' }
  return {
    id,
    code: id,
    name: { sq: `${shelfName[shelf].sq} · ${side.sq}`, en: `${shelfName[shelf].en} · ${side.en}` },
    kind: 'shelf',
    tagUid: `PH-Z-${id}`,
    door,
    shelf,
    x: door === 'left' ? 40 : 330,
    y: 40 + (shelf - 1) * 165,
    w: 280,
    h: 150,
  }
}

export const zones: Zone[] = [
  shelfZone('left', 1),
  shelfZone('right', 1),
  shelfZone('left', 2),
  shelfZone('right', 2),
  shelfZone('left', 3),
  shelfZone('right', 3),
  {
    id: 'W1',
    code: 'W1',
    name: { sq: 'Tavolina e punës', en: 'Workbench' },
    kind: 'bench',
    tagUid: 'PH-Z-W1',
    x: 650,
    y: 40,
    w: 310,
    h: 230,
  },
  {
    id: DESK_ZONE_ID,
    code: 'D1',
    name: { sq: 'Pika e huazimit', en: 'Checkout desk' },
    kind: 'desk',
    tagUid: 'PH-Z-D1',
    x: 650,
    y: 300,
    w: 310,
    h: 220,
  },
]

/** Zones from the first layout (U = upper, L = lower cabinets), kept so old scans still resolve. */
const LEGACY_ZONE_IDS: Record<string, string> = {
  U1: 'A1',
  U2: 'B1',
  U3: 'A2',
  U4: 'B2',
  L1: 'A3',
  L2: 'B3',
}

export function canonicalZoneId(id: string): string {
  const upper = id.toUpperCase()
  return LEGACY_ZONE_IDS[upper] ?? upper
}

export function getZone(id: string): Zone | undefined {
  const canonical = canonicalZoneId(id)
  return zones.find((z) => z.id === canonical)
}

export function findZoneByTagUid(uid: string): Zone | undefined {
  const key = uid.toUpperCase()
  const direct = zones.find((z) => z.tagUid.toUpperCase() === key)
  if (direct) return direct
  const legacy = /^PH-Z-(.+)$/.exec(key)
  return legacy ? getZone(legacy[1]) : undefined
}
