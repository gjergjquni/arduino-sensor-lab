import type { Bilingual, Equipment } from '../../types/labtrack'
import { sensors } from '../sensors'

const same = (s: string): Bilingual => ({ sq: s, en: s })

const kitCat: Bilingual = { sq: 'Kite', en: 'Kits' }
const tabletCat: Bilingual = { sq: 'Tableta', en: 'Tablets' }
const boardCat: Bilingual = { sq: 'Mikrokontrollerë', en: 'Microcontrollers' }

/** Every Sensor Kit holds the whole library: the 37 modules. */
export const KIT_CONTENTS: string[] = sensors.map((s) => s.slug)

export const KIT_COUNT = 10
export const IPAD_COUNT = 15

/**
 * Spreads `count` items over three shelves, top shelf first:
 * 10 → 4 / 3 / 3, 15 → 5 / 5 / 5.
 */
function shelfFor(door: 'A' | 'B', index: number, count: number): string {
  const base = Math.floor(count / 3)
  const extra = count % 3
  let left = index
  for (let shelf = 1; shelf <= 3; shelf++) {
    const size = base + (shelf <= extra ? 1 : 0)
    if (left < size) return `${door}${shelf}`
    left -= size
  }
  return `${door}3`
}

const pad = (n: number) => String(n).padStart(2, '0')

/**
 * The cabinet: Sensor Kits behind the left door (A), iPads behind the right
 * door (B). Item #1 of each keeps its original id, so tags already linked
 * to it stay linked. Tag IDs starting with `PH-` are placeholders until real
 * tags are scanned.
 */
const kits: Equipment[] = Array.from({ length: KIT_COUNT }, (_, i) => ({
  id: i === 0 ? 'eq-sensor-kit' : `eq-sensor-kit-${pad(i + 1)}`,
  name: { sq: `Kit me 37 sensorë #${i + 1}`, en: `37 Sensor Kit #${i + 1}` },
  category: kitCat,
  // Kit #1 carries the blue key fob, read on the lab's RC522.
  tagUid: i === 0 ? '8310B989' : `PH-K${pad(i + 1)}`,
  homeZoneId: shelfFor('A', i, KIT_COUNT),
  contents: KIT_CONTENTS,
  placeholder: false,
}))

const ipads: Equipment[] = Array.from({ length: IPAD_COUNT }, (_, i) => ({
  id: i === 0 ? 'eq-ipad' : `eq-ipad-${pad(i + 1)}`,
  name: same(`iPad #${i + 1}`),
  category: tabletCat,
  // iPad #1 carries the white card, read on the lab's RC522.
  tagUid: i === 0 ? 'ECF2AE89' : `PH-I${pad(i + 1)}`,
  homeZoneId: shelfFor('B', i, IPAD_COUNT),
  placeholder: false,
}))

const boards: Equipment[] = [1, 2].map((n) => ({
  id: `eq-uno-${n}`,
  name: same(`Arduino Uno #${n}`),
  category: boardCat,
  tagUid: `PH-${String(8 + n).padStart(4, '0')}`,
  homeZoneId: 'W1',
  placeholder: false,
}))

export const equipment: Equipment[] = [...kits, ...ipads, ...boards]

/** The kits that hold this library sensor. */
export function kitsWithSensor(slug: string): Equipment[] {
  return equipment.filter((e) => e.contents?.includes(slug))
}

export function getEquipment(id: string): Equipment | undefined {
  return equipment.find((e) => e.id === id)
}

export function isPlaceholderTag(uid: string): boolean {
  return uid.startsWith('PH-')
}
