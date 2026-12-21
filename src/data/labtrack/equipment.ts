import type { Bilingual, Equipment } from '../../types/labtrack'
import { sensors } from '../sensors'

const same = (s: string): Bilingual => ({ sq: s, en: s })

const sensorCat: Bilingual = { sq: 'Sensorë', en: 'Sensors' }
const boardCat: Bilingual = { sq: 'Mikrokontrollerë', en: 'Microcontrollers' }

/**
 * Kit sensors are real items from the 37 Sensor Kit. Everything marked
 * `placeholder: true` stands in for inventory we have not listed yet.
 * Tag IDs starting with `PH-` are placeholders until real tags are scanned.
 */
const listed: Equipment[] = [
  {
    id: 'eq-sensor-kit',
    name: { sq: 'Kit me 37 sensorë', en: '37 Sensor Kit' },
    category: { sq: 'Kite', en: 'Kits' },
    tagUid: 'PH-0101',
    homeZoneId: 'B3',
    placeholder: false,
  },
  {
    id: 'eq-ipad',
    name: same('iPad'),
    category: { sq: 'Tableta', en: 'Tablets' },
    tagUid: 'PH-0102',
    homeZoneId: 'A3',
    placeholder: false,
  },
  {
    id: 'eq-ky023',
    name: same('KY-023 Joystick'),
    category: sensorCat,
    tagUid: 'PH-0001',
    homeZoneId: 'A1',
    sensorSlug: 'ky-023-joystick',
    placeholder: false,
  },
  {
    id: 'eq-ky015',
    name: same('KY-015 DHT11'),
    category: sensorCat,
    tagUid: 'PH-0002',
    homeZoneId: 'A1',
    sensorSlug: 'ky-015-temp-and-humidity-dht11',
    placeholder: false,
  },
  {
    id: 'eq-ky018',
    name: same('KY-018 Photoresistor'),
    category: sensorCat,
    tagUid: 'PH-0003',
    homeZoneId: 'A1',
    sensorSlug: 'ky-018-photoresistor',
    placeholder: false,
  },
  {
    id: 'eq-ky040',
    name: same('KY-040 Rotary Encoder'),
    category: sensorCat,
    tagUid: 'PH-0004',
    homeZoneId: 'B1',
    sensorSlug: 'ky-040-rotary-encoder',
    placeholder: false,
  },
  {
    id: 'eq-ky022',
    name: same('KY-022 IR Receiver'),
    category: sensorCat,
    tagUid: 'PH-0005',
    homeZoneId: 'B1',
    sensorSlug: 'ky-022-ir-receiver',
    placeholder: false,
  },
  {
    id: 'eq-ky012',
    name: same('KY-012 Active Buzzer'),
    category: sensorCat,
    tagUid: 'PH-0006',
    homeZoneId: 'B1',
    sensorSlug: 'ky-012-buzzer-aktiv',
    placeholder: false,
  },
  {
    id: 'eq-ky019',
    name: same('KY-019 Relay'),
    category: sensorCat,
    tagUid: 'PH-0007',
    homeZoneId: 'A2',
    sensorSlug: 'ky-019-relay',
    placeholder: false,
  },
  {
    id: 'eq-ky001',
    name: same('KY-001 DS18B20'),
    category: sensorCat,
    tagUid: 'PH-0008',
    homeZoneId: 'A2',
    sensorSlug: 'ky-001-ds18b20-temp',
    placeholder: false,
  },
  {
    id: 'eq-uno-1',
    name: same('Arduino Uno #1'),
    category: boardCat,
    tagUid: 'PH-0009',
    homeZoneId: 'W1',
    placeholder: false,
  },
  {
    id: 'eq-uno-2',
    name: same('Arduino Uno #2'),
    category: boardCat,
    tagUid: 'PH-0010',
    homeZoneId: 'A3',
    placeholder: false,
  },
  {
    id: 'eq-tablet-1',
    name: { sq: 'Tablet #1', en: 'Tablet #1' },
    category: { sq: 'Pajisje mobile', en: 'Mobile devices' },
    tagUid: 'PH-0011',
    homeZoneId: 'B2',
    placeholder: true,
  },
  {
    id: 'eq-tablet-2',
    name: { sq: 'Tablet #2', en: 'Tablet #2' },
    category: { sq: 'Pajisje mobile', en: 'Mobile devices' },
    tagUid: 'PH-0012',
    homeZoneId: 'B2',
    placeholder: true,
  },
  {
    id: 'eq-robot-1',
    name: { sq: 'Kit robotik', en: 'Robotics kit' },
    category: { sq: 'Robotikë', en: 'Robotics' },
    tagUid: 'PH-0013',
    homeZoneId: 'B3',
    placeholder: true,
  },
  {
    id: 'eq-cables-1',
    name: { sq: 'Set kabllosh USB', en: 'USB cable set' },
    category: { sq: 'Kabllo', en: 'Cables' },
    tagUid: 'PH-0014',
    homeZoneId: 'A3',
    placeholder: true,
  },
]

const SHELVES = ['A1', 'B1', 'A2', 'B2', 'A3', 'B3']

/**
 * The rest of the kit, one item per library sensor, each put on the emptiest
 * shelf so the cabinet stays balanced. Order follows the library, so ids,
 * tags and shelves stay the same between builds.
 */
function withRestOfKit(items: Equipment[]): Equipment[] {
  const all = [...items]
  const perShelf = new Map(SHELVES.map((id) => [id, all.filter((e) => e.homeZoneId === id).length]))
  let tag = all.length
  for (const sensor of sensors) {
    if (all.some((e) => e.sensorSlug === sensor.slug)) continue
    const shelf = SHELVES.reduce((a, b) => (perShelf.get(b)! < perShelf.get(a)! ? b : a))
    perShelf.set(shelf, perShelf.get(shelf)! + 1)
    tag += 1
    all.push({
      id: `eq-${sensor.code.replace('-', '').toLowerCase()}`,
      name: same(sensor.name),
      category: sensorCat,
      tagUid: `PH-${String(tag).padStart(4, '0')}`,
      homeZoneId: shelf,
      sensorSlug: sensor.slug,
      placeholder: false,
    })
  }
  return all
}

export const equipment: Equipment[] = withRestOfKit(listed)

export function getEquipment(id: string): Equipment | undefined {
  return equipment.find((e) => e.id === id)
}

export function isPlaceholderTag(uid: string): boolean {
  return uid.startsWith('PH-')
}
