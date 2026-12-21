import React from 'react'
import { AbsoluteFill, Sequence } from 'remotion'
import { SCENE } from './theme'
import { Captions } from './components/overlays'
import { S01, S02 } from './scenes/Opening'
import { S03, S04 } from './scenes/Learning'
import { S05, S06 } from './scenes/HardwareScenes'
import { S07, S08, S09, S10 } from './scenes/Demo'
import { S11, S12 } from './scenes/Closing'

export const SCENES = [S01, S02, S03, S04, S05, S06, S07, S08, S09, S10, S11, S12]

/** Exactly 12 × 30 s = 360 s at 30 fps. Audio is mixed separately (scripts/make_audio.py) and muxed after render. */
export const Main: React.FC<{ captions?: boolean }> = ({ captions = true }) => (
  <AbsoluteFill style={{ background: '#061a1c' }}>
    {SCENES.map((Scene, i) => (
      <Sequence key={i} from={i * SCENE} durationInFrames={SCENE} name={`S${String(i + 1).padStart(2, '0')}`}>
        <Scene />
      </Sequence>
    ))}
    {captions && <Captions />}
  </AbsoluteFill>
)
