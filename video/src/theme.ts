import { continueRender, delayRender } from 'remotion'
import '@fontsource/outfit/400.css'
import '@fontsource/outfit/500.css'
import '@fontsource/outfit/600.css'
import '@fontsource/outfit/700.css'
import '@fontsource/outfit/800.css'
import '@fontsource/source-sans-3/400.css'
import '@fontsource/source-sans-3/600.css'
import '@fontsource/source-sans-3/700.css'
import '@fontsource/jetbrains-mono/400.css'
import '@fontsource/jetbrains-mono/500.css'

// Fonts are bundled from npm (@fontsource), so rendering needs no network.
if (typeof document !== 'undefined') {
  const handle = delayRender('fonts')
  const faces = [
    '400 20px Outfit', '500 20px Outfit', '600 20px Outfit', '700 20px Outfit', '800 20px Outfit',
    '400 20px "Source Sans 3"', '600 20px "Source Sans 3"', '700 20px "Source Sans 3"',
    '400 20px "JetBrains Mono"', '500 20px "JetBrains Mono"',
  ]
  Promise.all(faces.map((f) => document.fonts.load(f, 'AÇëß→'))).then(() => continueRender(handle), () => continueRender(handle))
}

export const C = {
  teal900: '#003d40',
  teal800: '#005c5f',
  teal700: '#007277',
  teal600: '#00878f',
  teal500: '#00979d',
  teal100: '#d7f1f2',
  teal50: '#eef9fa',
  copper: '#d97706',
  copperSoft: '#fbbf24',
  ink: '#0f1c1d',
  inkSoft: '#334155',
  muted: '#64748b',
  surface: '#f4fafb',
  white: '#ffffff',
  danger: '#dc2626',
  ok: '#059669',
  night: '#061a1c',
}

export const FONT = {
  display: 'Outfit, sans-serif',
  body: '"Source Sans 3", sans-serif',
  mono: '"JetBrains Mono", monospace',
}

export const FPS = 30
export const SCENE = 30 * FPS // every scene is exactly 30 s
export const TOTAL = 12 * SCENE // 360 s
