import React from 'react'
import { Composition } from 'remotion'
import { Main } from './Main'
import { Thumbnail } from './Thumbnail'
import { FPS, TOTAL } from './theme'

export const Root: React.FC = () => (
  <>
    <Composition id="Main" component={Main} durationInFrames={TOTAL} fps={FPS} width={1920} height={1080} defaultProps={{ captions: true }} />
    <Composition id="Thumbnail" component={Thumbnail} durationInFrames={1} fps={FPS} width={1920} height={1080} />
  </>
)
