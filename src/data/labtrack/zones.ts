import type { Zone } from '../../types/labtrack'

/**
 * PLACEHOLDER layout. Replace the positions once the photo of the real
 * cabinet wall is in `public/labtrack/`. Codes follow the lab plan:
 * U = upper cabinet, W = workbench, L = lower storage, D = checkout desk.
 */
export const WALL_PHOTO_URL: string | null = null

export const DESK_ZONE_ID = 'D1'

export const zones: Zone[] = [
  {
    id: 'U1',
    code: 'U1',
    name: { sq: 'Kabineti i sipërm 1', en: 'Upper cabinet 1' },
    kind: 'cabinet',
    tagUid: 'PH-Z-U1',
    x: 40,
    y: 40,
    w: 210,
    h: 150,
  },
  {
    id: 'U2',
    code: 'U2',
    name: { sq: 'Kabineti i sipërm 2', en: 'Upper cabinet 2' },
    kind: 'cabinet',
    tagUid: 'PH-Z-U2',
    x: 270,
    y: 40,
    w: 210,
    h: 150,
  },
  {
    id: 'U3',
    code: 'U3',
    name: { sq: 'Kabineti i sipërm 3', en: 'Upper cabinet 3' },
    kind: 'cabinet',
    tagUid: 'PH-Z-U3',
    x: 500,
    y: 40,
    w: 210,
    h: 150,
  },
  {
    id: 'U4',
    code: 'U4',
    name: { sq: 'Kabineti i sipërm 4', en: 'Upper cabinet 4' },
    kind: 'cabinet',
    tagUid: 'PH-Z-U4',
    x: 730,
    y: 40,
    w: 210,
    h: 150,
  },
  {
    id: 'W1',
    code: 'W1',
    name: { sq: 'Tavolina e punës', en: 'Workbench' },
    kind: 'bench',
    tagUid: 'PH-Z-W1',
    x: 40,
    y: 230,
    w: 670,
    h: 90,
  },
  {
    id: DESK_ZONE_ID,
    code: 'D1',
    name: { sq: 'Pika e huazimit', en: 'Checkout desk' },
    kind: 'desk',
    tagUid: 'PH-Z-D1',
    x: 730,
    y: 230,
    w: 210,
    h: 90,
  },
  {
    id: 'L1',
    code: 'L1',
    name: { sq: 'Kabineti i poshtëm 1', en: 'Lower cabinet 1' },
    kind: 'lower',
    tagUid: 'PH-Z-L1',
    x: 40,
    y: 360,
    w: 325,
    h: 150,
  },
  {
    id: 'L2',
    code: 'L2',
    name: { sq: 'Kabineti i poshtëm 2', en: 'Lower cabinet 2' },
    kind: 'lower',
    tagUid: 'PH-Z-L2',
    x: 385,
    y: 360,
    w: 325,
    h: 150,
  },
]

export function getZone(id: string): Zone | undefined {
  return zones.find((z) => z.id === id)
}
