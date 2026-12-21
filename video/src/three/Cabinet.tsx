import React, { useMemo } from 'react'
import * as THREE from 'three'
import { Label3D, textTexture } from './Hardware'

/**
 * The Lab STEAM 302 cabinet as LabTrack models it (src/data/labtrack):
 * door A (left) = 10 Sensor Kits on shelves A1–A3 (4/3/3),
 * door B (right) = 15 iPads on shelves B1–B3 (5/5/5).
 * Units: decimetres. Stylised, not a photo of the real room.
 */
const wood = new THREE.MeshStandardMaterial({ color: '#c8b08a', roughness: 0.75 })
const woodDark = new THREE.MeshStandardMaterial({ color: '#a88f69', roughness: 0.8 })
const shelfMat = new THREE.MeshStandardMaterial({ color: '#e9dfcf', roughness: 0.8 })
const kitMat = new THREE.MeshStandardMaterial({ color: '#00878f', roughness: 0.5 })
const kitLid = new THREE.MeshStandardMaterial({ color: '#005c5f', roughness: 0.5 })
const ipadMat = new THREE.MeshStandardMaterial({ color: '#2b2f33', roughness: 0.35, metalness: 0.4 })
const handle = new THREE.MeshStandardMaterial({ color: '#2b2f33', metalness: 0.7, roughness: 0.3 })

const W = 9 // total width
const H = 10
const D = 4.2
const shelfY = (s: number) => H - 1.0 - s * 3.0 // s = 1..3 → shelf floor height

export const Cabinet: React.FC<{ doors: number; outKits?: number[]; outIpads?: number[]; zoneLabels?: number; highlight?: string | null }> = ({
  doors,
  outKits = [],
  outIpads = [],
  zoneLabels = 0,
  highlight = null,
}) => {
  const kitLabel = useMemo(() => textTexture('37 SENSOR KIT', { w: 512, h: 96, font: '700 54px Inter, DejaVu Sans, sans-serif', color: '#e8fbfb' }), [])
  const kits: { shelf: number; k: number; n: number }[] = []
  ;[4, 3, 3].forEach((n, s) => Array.from({ length: n }, (_, k) => kits.push({ shelf: s + 1, k, n })))
  const ipads: { shelf: number; k: number }[] = []
  ;[5, 5, 5].forEach((n, s) => Array.from({ length: n }, (_, k) => ipads.push({ shelf: s + 1, k })))
  const ang = doors * Math.PI * 0.62
  return (
    <group>
      {/* carcass */}
      <mesh position={[0, H / 2, -D / 2]} material={woodDark}>
        <boxGeometry args={[W, H, 0.15]} />
      </mesh>
      {[-W / 2, 0, W / 2].map((x) => (
        <mesh key={x} position={[x, H / 2, 0]} material={wood}>
          <boxGeometry args={[0.18, H, D]} />
        </mesh>
      ))}
      {[0.1, H - 0.1].map((y) => (
        <mesh key={y} position={[0, y, 0]} material={wood}>
          <boxGeometry args={[W + 0.18, 0.2, D]} />
        </mesh>
      ))}
      {[1, 2, 3].map((s) =>
        [-W / 4, W / 4].map((x) => (
          <mesh key={`${s}${x}`} position={[x, shelfY(s), 0]} material={shelfMat}>
            <boxGeometry args={[W / 2 - 0.2, 0.12, D - 0.2]} />
          </mesh>
        )),
      )}
      {/* sensor kits */}
      {kits.map(({ shelf, k, n }, i) =>
        outKits.includes(i) ? null : (
          <group key={i} position={[-W / 2 + 0.55 + k * (3.9 / n) + 0.45, shelfY(shelf) + 0.75, 0.2]}>
            <mesh material={kitMat}>
              <boxGeometry args={[0.85, 1.4, 3.2]} />
            </mesh>
            <mesh position={[0, 0.72, 0]} material={kitLid}>
              <boxGeometry args={[0.88, 0.06, 3.24]} />
            </mesh>
            <mesh position={[0.431, 0.1, 0.2]} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[2.4, 0.45]} />
              <meshBasicMaterial map={kitLabel} transparent />
            </mesh>
          </group>
        ),
      )}
      {/* iPads standing in a rack */}
      {ipads.map(({ shelf, k }, i) =>
        outIpads.includes(i) ? null : (
          <mesh key={i} position={[0.55 + k * 0.78, shelfY(shelf) + 1.15, 0.1]} rotation={[0, 0, 0.06]} material={ipadMat}>
            <boxGeometry args={[0.12, 2.2, 2.9]} />
          </mesh>
        ),
      )}
      {/* doors (hinged on the outer edges) */}
      <group position={[-W / 2, H / 2, D / 2]} rotation={[0, -ang, 0]}>
        <mesh position={[W / 4, 0, 0]} material={wood}>
          <boxGeometry args={[W / 2, H - 0.1, 0.16]} />
        </mesh>
        <mesh position={[W / 2 - 0.4, -0.2, 0.15]} material={handle}>
          <boxGeometry args={[0.12, 1.2, 0.12]} />
        </mesh>
        <Label3D text="A" position={[W / 4, H / 2 - 1.2, 0.2]} scale={0.9} w={128} bg="rgba(0,0,0,0)" color="#6b5537" border="rgba(0,0,0,0)" opacity={1 - doors} />
      </group>
      <group position={[W / 2, H / 2, D / 2]} rotation={[0, ang, 0]}>
        <mesh position={[-W / 4, 0, 0]} material={wood}>
          <boxGeometry args={[W / 2, H - 0.1, 0.16]} />
        </mesh>
        <mesh position={[-W / 2 + 0.4, -0.2, 0.15]} material={handle}>
          <boxGeometry args={[0.12, 1.2, 0.12]} />
        </mesh>
        <Label3D text="B" position={[-W / 4, H / 2 - 1.2, 0.2]} scale={0.9} w={128} bg="rgba(0,0,0,0)" color="#6b5537" border="rgba(0,0,0,0)" opacity={1 - doors} />
      </group>
      {zoneLabels > 0 &&
        [1, 2, 3].flatMap((s) =>
          (['A', 'B'] as const).map((d) => {
            const id = `${d}${s}`
            return (
              <Label3D
                key={id}
                text={id}
                position={[d === 'A' ? -W / 4 : W / 4, shelfY(s) + 2.55, D / 2 + 0.2]}
                scale={0.45}
                w={200}
                opacity={zoneLabels * (highlight && highlight !== id ? 0.45 : 1)}
                border={highlight === id ? '#d97706' : '#00979d'}
              />
            )
          }),
        )}
    </group>
  )
}
