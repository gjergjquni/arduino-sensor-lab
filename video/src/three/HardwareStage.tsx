import React, { useMemo } from 'react'
import { ThreeCanvas } from '@remotion/three'
import { useCurrentFrame, useVideoConfig } from 'remotion'
import * as THREE from 'three'
import {
  ArduinoUno,
  CameraRig,
  Ground,
  Label3D,
  Laptop,
  Lights,
  Packets,
  RC522,
  RC_PINS,
  RC_X,
  RfField,
  Tag,
  UsbCable,
  WIRING,
  Wire,
  rcPinPos,
  unoPinPos,
  usbCurve,
  wireCurve,
  type Cam,
} from './Hardware'

export interface StageProps {
  cam: Cam
  /** 0 = exploded, 1 = assembled */
  assemble?: number
  /** progress 0..1 of each of the 8 RC522 pins (IRQ stays unconnected) */
  wires?: number[]
  highlight?: number | null
  usb?: number
  laptop?: number
  laptopScreen?: string | null
  tag?: { kind: 'fob' | 'card'; p: number; label?: string } | null
  field?: number
  /** 0..1 progress of a UID travelling tag → RC522 → MISO → Uno → USB */
  dataFlow?: number
  pinLabels?: number
  partLabels?: number
  width?: number
  height?: number
}

const ALL = [1, 1, 1, 1, 0, 1, 1, 1]

export const HardwareStage: React.FC<StageProps> = ({
  cam,
  assemble = 1,
  wires = ALL,
  highlight = null,
  usb = 1,
  laptop = 1,
  laptopScreen = null,
  tag = null,
  field = 0,
  dataFlow = 0,
  pinLabels = 0,
  partLabels = 0,
  width,
  height,
}) => {
  const frame = useCurrentFrame()
  const vc = useVideoConfig()
  const W = width ?? vc.width
  const H = height ?? vc.height
  const e = 1 - assemble
  const unoOffset: [number, number, number] = [-e * 3.2, e * 2.2, e * 2.0]
  const rcOffset: [number, number, number] = [e * 4.0, e * 3.4, -e * 1.5]
  const unoRot = e * 0.5
  const rcRot = -e * 0.6
  const miso = useMemo(() => wireCurve(3)!, [])
  const usbC = useMemo(() => usbCurve(), [])
  const tagCurve = useMemo(
    () => new THREE.LineCurve3(new THREE.Vector3(RC_X + 0.75, 1.6, 0), new THREE.Vector3(RC_X - 1.95, 0.3, -0.4)),
    [],
  )

  // tag path: from up-right into a hover 1.3 cm above the antenna
  const tp = tag ? tag.p : 0
  const tagPos: [number, number, number] = [RC_X + 0.75 + (1 - tp) * 7, 1.35 + (1 - tp) * 5.5, (1 - tp) * 4]

  const df = dataFlow
  const seg = (a: number, b: number) => Math.min(1, Math.max(0, (df - a) / (b - a)))

  return (
    <ThreeCanvas width={W} height={H} gl={{ antialias: true, preserveDrawingBuffer: true }} camera={{ fov: 35, near: 0.1, far: 300 }}>
      <color attach="background" args={['#061a1c']} />
      <fog attach="fog" args={['#061a1c', 40, 95]} />
      <CameraRig cam={cam} />
      <Lights />
      <Ground />

      <group position={unoOffset} rotation={[unoRot * 0.4, unoRot, 0]}>
        <ArduinoUno />
      </group>
      <group position={rcOffset} rotation={[rcRot * 0.3, rcRot, 0]}>
        <RC522 glow={Math.max(field * 0.6, seg(0, 0.2))} />
      </group>

      {assemble >= 0.999 &&
        WIRING.map((_, i) => <Wire key={i} i={i} p={wires[i] ?? 0} glow={highlight === i ? 1 : i === 3 ? seg(0.2, 0.55) * (1 - seg(0.55, 0.6)) : 0} />)}

      <UsbCable p={usb} glow={seg(0.6, 0.95) * (1 - seg(0.95, 1))} />
      <Laptop screen={laptopScreen} opacity={laptop} />

      <RfField frame={frame} intensity={field} />
      {tag && tp > 0 && <Tag kind={tag.kind} position={tagPos} glow={tp > 0.95 ? field : 0} label={tag.label} />}

      {/* UID: tag → chip, chip → Uno over MISO, Uno → laptop over USB */}
      <Packets curve={tagCurve} t={seg(0, 0.2)} count={5} color="#fde68a" size={0.1} />
      <Packets curve={miso} t={seg(0.2, 0.55)} count={5} color="#c4b5fd" reverse />
      <Packets curve={usbC} t={seg(0.6, 0.95)} count={6} color="#5eead4" size={0.16} />

      {pinLabels > 0 && highlight !== null && (
        <Label3D
          text={WIRING[highlight].side ? `${RC_PINS[highlight]} → ${WIRING[highlight].uno}` : `${RC_PINS[highlight]} · not connected`}
          position={rcPinPos(highlight, 1.3).add(new THREE.Vector3(1.6, 0, 0))}
          scale={0.42}
          opacity={pinLabels}
          border={WIRING[highlight].color}
          w={WIRING[highlight].side ? 640 : 900}
        />
      )}

      {partLabels > 0 && (
        <>
          <Label3D text="Arduino Uno · ATmega328P" position={[unoOffset[0], 3.6 + unoOffset[1], unoOffset[2]]} scale={0.6} opacity={partLabels} w={1100} />
          <Label3D text="RC522 · MFRC522 · 13.56 MHz" position={[RC_X + rcOffset[0], 3.6 + rcOffset[1], rcOffset[2]]} scale={0.6} opacity={partLabels} w={1180} border="#3b82f6" />
          <Label3D text="digital header · D9–D13" position={unoPinPos('D11', 'digital').add(new THREE.Vector3(unoOffset[0], 1.4 + unoOffset[1], unoOffset[2] - 0.6))} scale={0.32} opacity={partLabels} w={900} />
          <Label3D text="power header · 3.3V · GND" position={unoPinPos('3.3V', 'power').add(new THREE.Vector3(unoOffset[0], 1.1 + unoOffset[1], unoOffset[2] + 0.8))} scale={0.32} opacity={partLabels} w={1000} border="#dc2626" />
          <Label3D text="USB-B" position={[-4.2 + unoOffset[0], 2.0 + unoOffset[1], -1.5 + unoOffset[2]]} scale={0.32} opacity={partLabels} w={360} />
        </>
      )}
    </ThreeCanvas>
  )
}
