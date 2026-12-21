// Usage:
//   node scripts/render.mjs stills 0,450,900,...   → out/preview/f<frame>.jpg (half size)
//   node scripts/render.mjs thumbnail              → deliverables/thumbnail.png
//   node scripts/render.mjs video [--no-captions]  → out/video-silent.mp4
import { bundle } from '@remotion/bundler'
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer'
import path from 'node:path'
import fs from 'node:fs'
import os from 'node:os'

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const [mode = 'stills', arg = ''] = process.argv.slice(2)
const browserExecutable = '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell'
const chromiumOptions = { gl: 'angle' }

const serveUrl = await bundle({ entryPoint: path.join(root, 'src/index.ts'), publicDir: path.join(root, 'public') })
const inputProps = { captions: !process.argv.includes('--no-captions') }

if (mode === 'stills') {
  const comp = await selectComposition({ serveUrl, id: 'Main', inputProps, browserExecutable, chromiumOptions })
  fs.mkdirSync(path.join(root, 'out/preview'), { recursive: true })
  for (const f of arg.split(',').map(Number)) {
    const t0 = Date.now()
    await renderStill({ composition: comp, serveUrl, frame: f, output: path.join(root, `out/preview/f${String(f).padStart(5, '0')}.jpg`), imageFormat: 'jpeg', jpegQuality: 85, scale: 0.5, inputProps, browserExecutable, chromiumOptions })
    console.log('still', f, `${Date.now() - t0} ms`)
  }
} else if (mode === 'thumbnail') {
  const comp = await selectComposition({ serveUrl, id: 'Thumbnail', inputProps, browserExecutable, chromiumOptions })
  fs.mkdirSync(path.join(root, 'deliverables'), { recursive: true })
  await renderStill({ composition: comp, serveUrl, frame: 0, output: path.join(root, 'deliverables/Lab_STEAM_302_thumbnail.png'), imageFormat: 'png', scale: 1, browserExecutable, chromiumOptions })
  console.log('thumbnail done')
} else if (mode === 'video') {
  const comp = await selectComposition({ serveUrl, id: 'Main', inputProps, browserExecutable, chromiumOptions })
  const range = arg && arg.includes('-') ? arg.split('-').map(Number) : null
  let last = 0
  await renderMedia({
    composition: comp,
    serveUrl,
    codec: 'h264',
    crf: 18,
    muted: true,
    imageFormat: 'jpeg',
    jpegQuality: 92,
    concurrency: Math.max(1, os.cpus().length),
    frameRange: range,
    outputLocation: path.join(root, range ? `out/part-${range[0]}-${range[1]}.mp4` : 'out/video-silent.mp4'),
    inputProps,
    browserExecutable,
    chromiumOptions,
    timeoutInMilliseconds: 120000,
    onProgress: ({ renderedFrames, encodedFrames }) => {
      if (renderedFrames - last >= 150) {
        last = renderedFrames
        console.log(new Date().toISOString().slice(11, 19), 'rendered', renderedFrames, 'encoded', encodedFrames)
      }
    },
  })
  console.log('video done')
}
