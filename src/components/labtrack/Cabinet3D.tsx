import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import type { Zone } from '../../types/labtrack'

export interface CabinetItem {
  id: string
  label: string
  match: boolean
  /** Gets a bouncing arrow above it. */
  focus?: boolean
}

export interface Cabinet3DProps {
  zones: Zone[]
  itemsByZone: Map<string, CabinetItem[]>
  selectedZoneId: string | null
  matchZoneIds: Set<string>
  overdueZoneIds: Set<string>
  /** The camera flies to this zone; null flies back to the overview. */
  focusZoneId?: string | null
  doorsOpen: boolean
  onToggleDoors: () => void
  onSelectZone: (zoneId: string) => void
  onOpenItem: (equipmentId: string) => void
  ariaLabel: string
  unsupportedText: string
}

// Sizes in metres.
const CAB_W = 1.6
const CAB_H = 1.05
const CAB_D = 0.36
const T = 0.03
const PLINTH = 0.02
/** Height of the cabinet's underside: it hangs on the wall above the tables. */
const MOUNT_Y = 1.32
const INNER_TOP = CAB_H - T
const INNER_BOTTOM = PLINTH + T
const SHELF_H = (INNER_TOP - INNER_BOTTOM) / 3
const HALF_INNER = CAB_W / 2 - T
const DOOR_W = CAB_W / 2 - 0.004
const DOOR_OPEN_ANGLE = 1.6

const TABLE_H = 0.78
const HOME_CAMERA = new THREE.Vector3(0.5, 2.0, 5.6)
const HOME_TARGET = new THREE.Vector3(0, 1.2, 0.2)
/** Where the camera sits relative to a zone it flies to. */
const FOCUS_OFFSET = new THREE.Vector3(0.3, 0.3, 1.7)
const WALL_Z = -CAB_D / 2 - 0.005

const COLORS = {
  background: '#f3f8f8',
  floor: '#e3eeee',
  wall: '#eef2ef',
  skirting: '#cfd8d6',
  decorBody: '#ddd6cb',
  decorFront: '#cbc2b3',
  body: '#e8dccb',
  door: '#d6c1a0',
  handle: '#7d848d',
  back: '#f6f0e6',
  selected: '#9fdde1',
  match: '#fde68a',
  overdue: '#fecaca',
  item: '#0f8a8f',
  itemMatch: '#eab308',
  bench: '#b48b5f',
  desk: '#f0c48a',
  alert: '#dc2626',
  focus: '#e11d48',
}

interface ZoneLayout {
  /** Centre of the surface items stand on. */
  cx: number
  cz: number
  baseY: number
  width: number
  depth: number
  cols: number
  labelPos: THREE.Vector3
  alertPos: THREE.Vector3
  highlight: THREE.MeshBasicMaterial | THREE.MeshStandardMaterial
  defaultColor: string
}

function textTexture(text: string, fg: string, bg: string | null, width: number, height: number, fontPx: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (ctx) {
    if (bg) {
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, width, height)
    }
    ctx.fillStyle = fg
    ctx.font = `700 ${fontPx}px system-ui, -apple-system, "Segoe UI", sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, width / 2, height / 2, width - 12)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function labelPlane(text: string, width: number, height: number, fg = '#0b4f52', bg: string | null = 'rgba(255,255,255,0.92)') {
  const tex = textTexture(text, fg, bg, 512, Math.round((512 * height) / width), Math.round((512 * height) / width) * 0.62)
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true })
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat)
}

function disposeObject(obj: THREE.Object3D) {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh
    if (!mesh.isMesh) return
    mesh.geometry.dispose()
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
    for (const m of mats) {
      const map = (m as THREE.MeshBasicMaterial).map
      map?.dispose()
      m.dispose()
    }
  })
}

function box(w: number, h: number, d: number, color: string, opts: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...opts }),
  )
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

function buildTable(width: number, depth: number, color: string) {
  const group = new THREE.Group()
  const top = box(width, 0.04, depth, color)
  top.position.y = TABLE_H - 0.02
  group.add(top)
  const legW = 0.05
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = box(legW, TABLE_H - 0.04, legW, '#8c6a46')
      leg.position.set(sx * (width / 2 - legW), (TABLE_H - 0.04) / 2, sz * (depth / 2 - legW))
      group.add(leg)
    }
  }
  return { group, top }
}

/** Closed, non-interactive cabinet against the wall. */
function buildDecorCabinet(width: number, height: number, depth: number, kind: 'doors' | 'drawers') {
  const group = new THREE.Group()
  const body = box(width, height, depth, COLORS.decorBody)
  body.position.y = height / 2
  group.add(body)
  const front = depth / 2 + 0.011
  const gap = 0.008
  if (kind === 'doors') {
    const doorW = width / 2 - gap
    for (const sign of [-1, 1]) {
      const door = box(doorW, height - PLINTH - 0.02, 0.02, COLORS.decorFront)
      door.position.set((sign * width) / 4, PLINTH + (height - PLINTH) / 2, front)
      group.add(door)
      const handle = box(0.022, 0.2, 0.026, COLORS.handle, { metalness: 0.6, roughness: 0.35 })
      handle.position.set(sign * 0.06, PLINTH + (height - PLINTH) / 2, front + 0.022)
      group.add(handle)
    }
  } else {
    const count = 3
    const drawerH = (height - PLINTH - 0.02) / count - gap
    for (let i = 0; i < count; i++) {
      const y = PLINTH + 0.01 + drawerH / 2 + i * (drawerH + gap)
      const drawer = box(width - 0.02, drawerH, 0.02, COLORS.decorFront)
      drawer.position.set(0, y, front)
      group.add(drawer)
      const handle = box(0.22, 0.022, 0.026, COLORS.handle, { metalness: 0.6, roughness: 0.35 })
      handle.position.set(0, y + drawerH / 2 - 0.06, front + 0.022)
      group.add(handle)
    }
  }
  return group
}

export default function Cabinet3D(props: Cabinet3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null)
  const [unsupported, setUnsupported] = useState(false)

  const propsRef = useRef(props)
  propsRef.current = props

  const sceneRef = useRef<{
    scene: THREE.Scene
    dynamic: THREE.Group
    layouts: Map<string, ZoneLayout>
    doors: { left: THREE.Group; right: THREE.Group }
    doorBadges: { left: THREE.Mesh; right: THREE.Mesh }
    markers: THREE.Object3D[]
    flyTo: (target: THREE.Vector3, position: THREE.Vector3) => void
  } | null>(null)
  const doorsOpenRef = useRef(props.doorsOpen)
  doorsOpenRef.current = props.doorsOpen

  // Static scene, built once.
  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true })
    } catch {
      setUnsupported(true)
      return
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.outputColorSpace = THREE.SRGBColorSpace
    mount.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(COLORS.background)

    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 50)
    camera.position.copy(HOME_CAMERA)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.target.copy(HOME_TARGET)
    controls.enableDamping = true
    controls.enablePan = false
    controls.minDistance = 1.2
    controls.maxDistance = 7
    controls.maxPolarAngle = Math.PI / 2 - 0.05
    controls.minAzimuthAngle = -1.0
    controls.maxAzimuthAngle = 1.0
    controls.update()

    scene.add(new THREE.HemisphereLight(0xffffff, 0xc9d7d8, 1.1))
    const sun = new THREE.DirectionalLight(0xffffff, 1.4)
    sun.position.set(1.5, 4.5, 6)
    sun.castShadow = true
    sun.shadow.mapSize.set(1024, 1024)
    sun.shadow.camera.left = -4
    sun.shadow.camera.right = 4
    sun.shadow.camera.top = 4.5
    sun.shadow.camera.bottom = -2
    scene.add(sun)

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 8),
      new THREE.MeshStandardMaterial({ color: COLORS.floor, roughness: 1 }),
    )
    floor.rotation.x = -Math.PI / 2
    floor.receiveShadow = true
    scene.add(floor)

    const wall = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 3.2),
      new THREE.MeshStandardMaterial({ color: COLORS.wall, roughness: 1 }),
    )
    wall.position.set(0, 1.6, WALL_Z)
    wall.receiveShadow = true
    scene.add(wall)
    const skirting = box(10, 0.08, 0.015, COLORS.skirting)
    skirting.position.set(0, 0.04, WALL_Z + 0.008)
    scene.add(skirting)

    // Other lab cabinets along the wall; decoration only.
    const decor: [x: number, y: number, w: number, h: number, d: number, kind: 'doors' | 'drawers'][] = [
      [-CAB_W / 2 - 0.5, MOUNT_Y, 1.0, CAB_H, CAB_D, 'doors'],
      [-CAB_W / 2 - 1.5, MOUNT_Y, 1.0, CAB_H, CAB_D, 'doors'],
      [CAB_W / 2 + 0.5, MOUNT_Y, 1.0, CAB_H, CAB_D, 'doors'],
      [CAB_W / 2 + 1.5, MOUNT_Y, 1.0, CAB_H, CAB_D, 'doors'],
      [1.55, 0, 1.1, TABLE_H, 0.6, 'drawers'],
      [2.45, 0, 0.7, TABLE_H, 0.6, 'drawers'],
    ]
    for (const [x, y, w, h, d, kind] of decor) {
      const c = buildDecorCabinet(w - 0.01, h, d, kind)
      c.position.set(x, y, WALL_Z + d / 2)
      scene.add(c)
    }

    const layouts = new Map<string, ZoneLayout>()

    // Cabinet body, hung on the wall
    const cabinet = new THREE.Group()
    cabinet.position.y = MOUNT_Y
    scene.add(cabinet)
    const side = (x: number) => {
      const m = box(T, CAB_H, CAB_D, COLORS.body)
      m.position.set(x, CAB_H / 2, 0)
      cabinet.add(m)
    }
    side(-CAB_W / 2 + T / 2)
    side(CAB_W / 2 - T / 2)
    const top = box(CAB_W, T, CAB_D, COLORS.body)
    top.position.set(0, CAB_H - T / 2, 0)
    cabinet.add(top)
    const plinth = box(CAB_W, PLINTH, CAB_D - 0.04, '#cdbb9f')
    plinth.position.set(0, PLINTH / 2, -0.02)
    cabinet.add(plinth)
    const back = box(CAB_W, CAB_H, 0.015, COLORS.body)
    back.position.set(0, CAB_H / 2, -CAB_D / 2 + 0.0075)
    cabinet.add(back)
    const divider = box(0.02, INNER_TOP - INNER_BOTTOM, CAB_D - 0.04, COLORS.body)
    divider.position.set(0, (INNER_TOP + INNER_BOTTOM) / 2, -0.01)
    cabinet.add(divider)

    const zonesNow = propsRef.current.zones

    for (const shelf of [1, 2, 3] as const) {
      const yTop = INNER_TOP - (shelf - 1) * SHELF_H
      const yBottom = yTop - SHELF_H
      const board = box(CAB_W - 2 * T, T, CAB_D - 0.03, COLORS.body)
      board.position.set(0, shelf < 3 ? yBottom : INNER_BOTTOM - T / 2, -0.005)
      cabinet.add(board)

      for (const door of ['left', 'right'] as const) {
        const zone = zonesNow.find((z) => z.kind === 'shelf' && z.shelf === shelf && z.door === door)
        if (!zone) continue
        const cx = door === 'left' ? -HALF_INNER / 2 - 0.005 : HALF_INNER / 2 + 0.005
        const width = HALF_INNER - 0.02
        const panelMat = new THREE.MeshBasicMaterial({ color: COLORS.back })
        const panel = new THREE.Mesh(new THREE.PlaneGeometry(width, SHELF_H - T - 0.01), panelMat)
        panel.position.set(cx, yBottom + T / 2 + (SHELF_H - T) / 2, -CAB_D / 2 + 0.017)
        panel.userData = { zoneId: zone.id }
        cabinet.add(panel)

        const floorHit = new THREE.Mesh(
          new THREE.PlaneGeometry(width, CAB_D - 0.05),
          new THREE.MeshBasicMaterial({ visible: false }),
        )
        floorHit.rotation.x = -Math.PI / 2
        floorHit.position.set(cx, (shelf === 3 ? INNER_BOTTOM : yBottom + T / 2) + 0.002, 0)
        floorHit.userData = { zoneId: zone.id }
        cabinet.add(floorHit)

        layouts.set(zone.id, {
          cx,
          cz: 0.02,
          baseY: MOUNT_Y + (shelf === 3 ? INNER_BOTTOM : yBottom + T / 2),
          width,
          depth: CAB_D - 0.12,
          cols: 4,
          labelPos: new THREE.Vector3(cx - width / 2 + 0.13, MOUNT_Y + yTop - 0.08, -CAB_D / 2 + 0.02),
          alertPos: new THREE.Vector3(cx + width / 2 - 0.05, MOUNT_Y + yTop - 0.08, -CAB_D / 2 + 0.03),
          highlight: panelMat,
          defaultColor: COLORS.back,
        })
      }
    }

    // Doors, hinged on the outer edges.
    const makeDoor = (dir: 'left' | 'right') => {
      const sign = dir === 'left' ? 1 : -1
      const pivot = new THREE.Group()
      const doorH = CAB_H - PLINTH - 0.01
      pivot.position.set(dir === 'left' ? -CAB_W / 2 : CAB_W / 2, MOUNT_Y + PLINTH + (CAB_H - PLINTH) / 2, CAB_D / 2 + 0.012)
      const panel = box(DOOR_W, doorH, 0.022, COLORS.door)
      panel.position.x = (sign * DOOR_W) / 2
      panel.userData = { door: true }
      pivot.add(panel)

      const handle = box(0.025, 0.2, 0.03, COLORS.handle, { metalness: 0.6, roughness: 0.35 })
      handle.position.set(sign * (DOOR_W - 0.07), -doorH / 2 + 0.17, 0.026)
      handle.userData = { door: true }
      pivot.add(handle)

      const letter = labelPlane(dir === 'left' ? 'A' : 'B', 0.18, 0.18, '#7a5b37', null)
      letter.position.set((sign * DOOR_W) / 2, doorH / 2 - 0.17, 0.012)
      letter.userData = { door: true }
      pivot.add(letter)

      const badge = new THREE.Mesh(
        new THREE.CircleGeometry(0.045, 32),
        new THREE.MeshBasicMaterial({ color: COLORS.alert }),
      )
      badge.position.set((sign * DOOR_W) / 2 + sign * 0.12, doorH / 2 - 0.12, 0.013)
      badge.visible = false
      badge.userData = { door: true }
      pivot.add(badge)

      scene.add(pivot)
      return { pivot, badge }
    }
    const left = makeDoor('left')
    const right = makeDoor('right')

    // Workbench and checkout desk against the wall, under the cabinets.
    const placeTable = (zone: Zone | undefined, x: number, width: number, depth: number, color: string) => {
      if (!zone) return
      const z = WALL_Z + depth / 2 + 0.01
      const { group, top: tableTop } = buildTable(width, depth, color)
      group.position.set(x, 0, z)
      tableTop.userData = { zoneId: zone.id }
      scene.add(group)
      layouts.set(zone.id, {
        cx: x,
        cz: z,
        baseY: TABLE_H,
        width: width - 0.12,
        depth: depth - 0.12,
        cols: Math.max(3, Math.floor(width / 0.2)),
        labelPos: new THREE.Vector3(x, TABLE_H + 0.3, z - depth / 2 + 0.02),
        alertPos: new THREE.Vector3(x + width / 2 - 0.08, TABLE_H + 0.3, z - depth / 2 + 0.03),
        highlight: tableTop.material as THREE.MeshStandardMaterial,
        defaultColor: color,
      })
    }
    placeTable(zonesNow.find((z) => z.kind === 'bench'), 0, 1.9, 0.7, COLORS.bench)
    placeTable(zonesNow.find((z) => z.kind === 'desk'), -1.65, 1.2, 0.65, COLORS.desk)

    const dynamic = new THREE.Group()
    scene.add(dynamic)

    let fly: { target: THREE.Vector3; position: THREE.Vector3 } | null = null
    const stopFly = () => {
      fly = null
    }
    controls.addEventListener('start', stopFly)

    sceneRef.current = {
      scene,
      dynamic,
      layouts,
      doors: { left: left.pivot, right: right.pivot },
      doorBadges: { left: left.badge, right: right.badge },
      markers: [],
      flyTo: (target, position) => {
        fly = { target: target.clone(), position: position.clone() }
      },
    }

    // Sizing
    const resize = () => {
      const w = mount.clientWidth
      const h = mount.clientHeight
      if (w === 0 || h === 0) return
      renderer.setSize(w, h)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(mount)

    // Picking
    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()
    const pick = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect()
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1
      raycaster.setFromCamera(pointer, camera)
      const first = raycaster.intersectObjects(scene.children, true)[0]
      if (!first) return null
      const data = first.object.userData as { door?: boolean; itemId?: string; zoneId?: string }
      if (data.door) return { door: true as const }
      if (data.itemId) return { itemId: data.itemId }
      if (data.zoneId) return { zoneId: data.zoneId }
      return null
    }

    let downAt: { x: number; y: number } | null = null
    const onDown = (ev: PointerEvent) => {
      downAt = { x: ev.clientX, y: ev.clientY }
    }
    const onUp = (ev: PointerEvent) => {
      if (!downAt) return
      const moved = Math.hypot(ev.clientX - downAt.x, ev.clientY - downAt.y)
      downAt = null
      if (moved > 6) return
      const hit = pick(ev)
      if (!hit) return
      const p = propsRef.current
      if ('door' in hit) p.onToggleDoors()
      else if (hit.itemId) p.onOpenItem(hit.itemId)
      else if (hit.zoneId) p.onSelectZone(hit.zoneId)
    }
    const onMove = (ev: PointerEvent) => {
      if (downAt) return
      renderer.domElement.style.cursor = pick(ev) ? 'pointer' : 'grab'
    }
    renderer.domElement.addEventListener('pointerdown', onDown)
    renderer.domElement.addEventListener('pointerup', onUp)
    renderer.domElement.addEventListener('pointermove', onMove)

    // Render loop with door animation
    let angle = doorsOpenRef.current ? DOOR_OPEN_ANGLE : 0
    let frame = 0
    const loop = () => {
      frame = requestAnimationFrame(loop)
      const target = doorsOpenRef.current ? DOOR_OPEN_ANGLE : 0
      angle += (target - angle) * 0.12
      if (Math.abs(target - angle) < 0.001) angle = target
      left.pivot.rotation.y = -angle
      right.pivot.rotation.y = angle
      if (fly) {
        controls.target.lerp(fly.target, 0.08)
        camera.position.lerp(fly.position, 0.08)
        if (camera.position.distanceTo(fly.position) < 0.005) fly = null
      }
      const bob = Math.sin(performance.now() / 220) * 0.018
      for (const m of sceneRef.current?.markers ?? []) m.position.y = (m.userData.baseY as number) + bob
      controls.update()
      renderer.render(scene, camera)
    }
    loop()

    return () => {
      cancelAnimationFrame(frame)
      controls.removeEventListener('start', stopFly)
      ro.disconnect()
      renderer.domElement.removeEventListener('pointerdown', onDown)
      renderer.domElement.removeEventListener('pointerup', onUp)
      renderer.domElement.removeEventListener('pointermove', onMove)
      controls.dispose()
      disposeObject(scene)
      renderer.dispose()
      renderer.domElement.remove()
      sceneRef.current = null
    }
  }, [])

  // Items, labels and highlights follow the data.
  const { zones, itemsByZone, selectedZoneId, matchZoneIds, overdueZoneIds } = props
  useEffect(() => {
    const s = sceneRef.current
    if (!s) return

    for (const child of [...s.dynamic.children]) {
      s.dynamic.remove(child)
      disposeObject(child)
    }
    s.markers = []

    for (const zone of zones) {
      const layout = s.layouts.get(zone.id)
      if (!layout) continue

      const color =
        selectedZoneId === zone.id
          ? COLORS.selected
          : matchZoneIds.has(zone.id)
            ? COLORS.match
            : overdueZoneIds.has(zone.id)
              ? COLORS.overdue
              : layout.defaultColor
      layout.highlight.color.set(color)

      const items = itemsByZone.get(zone.id) ?? []
      const label = labelPlane(`${zone.code} · ${items.length}`, 0.24, 0.07)
      label.position.copy(layout.labelPos)
      label.userData = { zoneId: zone.id }
      s.dynamic.add(label)

      if (overdueZoneIds.has(zone.id)) {
        const dot = new THREE.Mesh(
          new THREE.SphereGeometry(0.028, 20, 16),
          new THREE.MeshStandardMaterial({ color: COLORS.alert, emissive: COLORS.alert, emissiveIntensity: 0.6 }),
        )
        dot.position.copy(layout.alertPos)
        dot.userData = { zoneId: zone.id }
        s.dynamic.add(dot)
      }

      const maxRows = Math.max(1, Math.floor(layout.depth / 0.1))
      const rows = Math.min(maxRows, Math.max(1, Math.ceil(items.length / layout.cols)))
      const cols = Math.max(layout.cols, Math.ceil(items.length / rows))
      const stepX = Math.min(0.19, layout.width / cols)
      const stepZ = Math.min(0.18, layout.depth / rows)
      const BW = stepX * 0.8
      const BH = 0.11
      const BD = Math.min(0.14, stepZ * 0.85)
      items.forEach((item, i) => {
        const col = i % cols
        const row = Math.floor(i / cols)
        const fill = item.match ? COLORS.itemMatch : COLORS.item
        const faceTex = textTexture(item.label, '#ffffff', fill, 256, 192, 54)
        const side = new THREE.MeshStandardMaterial({
          color: fill,
          roughness: 0.6,
          emissive: item.match ? fill : '#000000',
          emissiveIntensity: item.match ? 0.35 : 0,
        })
        const front = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.6 })
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(BW, BH, BD), [side, side, side, side, front, side])
        mesh.castShadow = true
        mesh.position.set(
          layout.cx - layout.width / 2 + stepX / 2 + col * stepX,
          layout.baseY + BH / 2,
          layout.cz + layout.depth / 2 - BD / 2 - row * stepZ,
        )
        mesh.userData = { itemId: item.id }
        s.dynamic.add(mesh)

        if (item.focus) {
          const arrow = new THREE.Mesh(
            new THREE.ConeGeometry(0.035, 0.08, 20),
            new THREE.MeshStandardMaterial({ color: COLORS.focus, emissive: COLORS.focus, emissiveIntensity: 0.5 }),
          )
          arrow.rotation.x = Math.PI
          arrow.position.set(mesh.position.x, layout.baseY + BH + 0.07, mesh.position.z)
          arrow.userData = { itemId: item.id, baseY: arrow.position.y }
          s.dynamic.add(arrow)
          s.markers.push(arrow)
        }
      })
    }

    const behind = (door: 'left' | 'right') =>
      zones.some((z) => z.door === door && overdueZoneIds.has(z.id))
    s.doorBadges.left.visible = behind('left')
    s.doorBadges.right.visible = behind('right')
  }, [zones, itemsByZone, selectedZoneId, matchZoneIds, overdueZoneIds])

  const { focusZoneId = null } = props
  useEffect(() => {
    const s = sceneRef.current
    if (!s) return
    const layout = focusZoneId ? s.layouts.get(focusZoneId) : undefined
    if (!layout) {
      s.flyTo(HOME_TARGET, HOME_CAMERA)
      return
    }
    const target = new THREE.Vector3(layout.cx, layout.baseY + 0.12, layout.cz)
    s.flyTo(target, target.clone().add(FOCUS_OFFSET))
  }, [focusZoneId])

  if (unsupported) {
    return <p className="warning">{props.unsupportedText}</p>
  }

  return <div ref={mountRef} className="lt-3d" role="img" aria-label={props.ariaLabel} />
}
