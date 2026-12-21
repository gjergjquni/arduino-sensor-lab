/**
 * Records the real Arduino Sensor Lab UI for the presentation video.
 *
 * Runs against a local dev server of this repository in DEMO mode
 * (data lives in the browser only: nothing is sent to the live relay or any
 * database). Start it first:   VITE_BACKEND=demo npx vite --port 5173
 * Then:                        node video/capture/capture.cjs
 *
 * Output: video/public/footage/*.png (stills) and *.mp4 (clips, 30 fps,
 * 1920×1080). Scans recorded here use the app's own "Simulate a scan"
 * button, so the video labels them SIMULATED.
 */
const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')
const { execFileSync } = require('child_process')

const BASE = process.env.APP_URL || 'http://localhost:5173'
const OUT = path.resolve(__dirname, '../public/footage')
const TMP = path.resolve(__dirname, '../.capture-tmp')
fs.mkdirSync(OUT, { recursive: true })
fs.mkdirSync(TMP, { recursive: true })

const only = process.argv.slice(2)
const want = (name) => only.length === 0 || only.some((o) => name.startsWith(o))

async function still(page, name, opts = {}) {
  await page.screenshot({ path: path.join(OUT, `${name}.png`), ...opts })
  console.log('still', name)
}

/** Records the page with the CDP screencast while `fn` runs, then encodes a 30 fps MP4. */
async function clip(page, name, fn) {
  const cdp = await page.context().newCDPSession(page)
  const frames = []
  cdp.on('Page.screencastFrame', async (f) => {
    frames.push({ data: f.data, t: f.metadata.timestamp })
    await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => undefined)
  })
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 })
  const t0 = Date.now() / 1000
  await fn()
  const t1 = Date.now() / 1000
  await cdp.send('Page.stopScreencast')
  await cdp.detach()
  if (!frames.length) throw new Error(`no frames for ${name}`)
  const dir = path.join(TMP, name)
  fs.rmSync(dir, { recursive: true, force: true })
  fs.mkdirSync(dir, { recursive: true })
  const lines = []
  frames.forEach((f, i) => {
    const file = path.join(dir, `${String(i).padStart(5, '0')}.jpg`)
    fs.writeFileSync(file, Buffer.from(f.data, 'base64'))
    const start = i === 0 ? t0 : f.t
    const next = i + 1 < frames.length ? frames[i + 1].t : t1
    lines.push(`file '${file}'`, `duration ${Math.max(0.001, next - start).toFixed(4)}`)
  })
  lines.push(`file '${path.join(dir, `${String(frames.length - 1).padStart(5, '0')}.jpg`)}'`)
  fs.writeFileSync(path.join(dir, 'list.txt'), lines.join('\n'))
  execFileSync('ffmpeg', [
    '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'list.txt'),
    '-vf', 'scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=white,fps=30,format=yuv420p',
    '-c:v', 'libx264', '-crf', '14', '-preset', 'medium', path.join(OUT, `${name}.mp4`),
  ])
  console.log('clip', name, `${(t1 - t0).toFixed(1)}s`, frames.length, 'frames')
}

const wait = (page, ms) => page.waitForTimeout(ms)

async function smoothScroll(page, to, ms) {
  await page.evaluate(
    ([to, ms]) =>
      new Promise((resolve) => {
        const from = window.scrollY
        const t0 = performance.now()
        const step = (now) => {
          const k = Math.min(1, (now - t0) / ms)
          const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2
          window.scrollTo(0, from + (to - from) * e)
          if (k < 1) requestAnimationFrame(step)
          else resolve()
        }
        requestAnimationFrame(step)
      }),
    [to, ms],
  )
}

async function newSession(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 810 }, deviceScaleFactor: 4 / 3 })
  const page = await ctx.newPage()
  await page.goto(BASE + '/')
  await page.evaluate(() => localStorage.setItem('asl-lang-v1', 'en'))
  await page.reload()
  await page.waitForLoadState('networkidle')
  return { ctx, page }
}

async function login(page, who) {
  await page.locator('.auth-demo-list button', { hasText: who }).click()
  await wait(page, 1500)
}

async function go(page, route, ms = 2000) {
  await page.goto(BASE + route)
  await page.waitForLoadState('networkidle').catch(() => undefined)
  await wait(page, ms)
}

;(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist'] })

  // ---------- Landing + student view ----------
  if (want('landing') || want('student')) {
    const { ctx, page } = await newSession(browser)
    if (want('landing')) await still(page, 'landing')
    if (want('student')) {
      await login(page, 'Jeta Krasniqi')
      await go(page, '/')
      await still(page, 'student-home')
    }
    await ctx.close()
  }

  // ---------- Professor session: learning platform + LabTrack ----------
  const { ctx, page } = await newSession(browser)
  await login(page, 'Profesoresha')

  if (want('dashboard')) {
    await go(page, '/labtrack/admin')
    await still(page, 'dashboard')
  }

  if (want('sensors')) {
    await go(page, '/sensors')
    await clip(page, 'sensors-library', async () => {
      await wait(page, 600)
      await smoothScroll(page, 700, 5000)
      await wait(page, 500)
    })
  }

  if (want('detail')) {
    await go(page, '/sensors/ky-026-flame')
    await still(page, 'sensor-detail-top')
    await clip(page, 'sensor-detail', async () => {
      await wait(page, 600)
      const h = await page.evaluate(() => document.body.scrollHeight - window.innerHeight)
      await smoothScroll(page, Math.min(h, 1500), 7000)
      await wait(page, 600)
    })
  }

  if (want('learn')) {
    await go(page, '/learn')
    await still(page, 'learn')
    await go(page, '/learn/quiz')
    await still(page, 'quiz')
    await page.locator('.quiz-option, .quiz-options button, button').filter({ hasText: /^5 den 2023$|^0 ose 1$/ }).first().click().catch(() => undefined)
    await wait(page, 700)
    await still(page, 'quiz-answered')
    await go(page, '/learn/flashcards')
    await clip(page, 'flashcards', async () => {
      await wait(page, 800)
      await page.locator('[class*=flashcard]').first().click({ timeout: 2000 }).catch(() => undefined)
      await wait(page, 1800)
      await page.getByRole('button', { name: /Tjetra|Next/ }).first().click({ timeout: 2000 }).catch(() => undefined)
      await wait(page, 1200)
    })
    await go(page, '/projects')
    await still(page, 'projects')
  }

  if (want('sim')) {
    await go(page, '/simulator')
    await still(page, 'simulator-list')
    await go(page, '/simulator/led-5-sekonda', 4000)
    await clip(page, 'simulator-guide', async () => {
      for (let i = 0; i < 6; i++) {
        const next = page.locator('.btn-primary.btn-sm').first()
        if (!(await next.isVisible().catch(() => false))) break
        await next.click().catch(() => undefined)
        await wait(page, 1300)
      }
    })
    const runBtn = page.locator('.sim-controls .btn-primary')
    await page
      .locator('.sim3d-wrap')
      .evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 90))
    await wait(page, 800)
    await clip(page, 'simulator-run', async () => {
      await wait(page, 500)
      await runBtn.click()
      await wait(page, 12000)
    })
    await still(page, 'simulator-running')
  }

  if (want('setup')) {
    await go(page, '/labtrack/setup')
    await still(page, 'setup-top')
    await page.evaluate(() => window.scrollTo(0, 600))
    await wait(page, 600)
    await still(page, 'setup-parts')
    const h = await page.evaluate(() => document.body.scrollHeight)
    for (let y = 1200, i = 0; y < h && i < 6; y += 700, i++) {
      await page.evaluate((y) => window.scrollTo(0, y), y)
      await wait(page, 500)
      await still(page, `setup-scroll-${i}`)
    }
  }

  // ---------- The LabTrack demo cycle (simulated scans) ----------
  if (want('cycle')) {
    await go(page, '/labtrack')
    await still(page, 'map3d-closed')
    await clip(page, 'map3d-open', async () => {
      await wait(page, 800)
      await page.getByRole('button', { name: /Open doors/ }).click()
      await wait(page, 3500)
      const canvas = page.locator('canvas').first()
      const box = await canvas.boundingBox()
      if (box) {
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
        await page.mouse.down()
        for (let i = 0; i < 40; i++) {
          await page.mouse.move(box.x + box.width / 2 - i * 3, box.y + box.height / 2 + i * 0.4)
          await wait(page, 40)
        }
        await page.mouse.up()
      }
      await wait(page, 1200)
    })
    await go(page, '/labtrack/map-2d')
    await still(page, 'map2d-before')

    await go(page, '/labtrack/counter')
    await page.getByRole('button', { name: /Start counting from zero/ }).click()
    await wait(page, 800)
    await still(page, 'counter-0')

    const scan = async (name, itemText) => {
      await go(page, '/labtrack/counter', 1200)
      await clip(page, name, async () => {
        await wait(page, 1200)
        await page.locator('.counter-card', { hasText: itemText }).locator('.counter-sim').click()
        await wait(page, 3800)
      })
      await still(page, `${name}-after`)
    }
    const mapState = async (name, item) => {
      // plain view: same framing for every state
      await go(page, '/labtrack', 2500)
      await page.getByRole('button', { name: /Open doors/ }).click().catch(() => undefined)
      await wait(page, 3500)
      await still(page, name)
      // focused view: the app explains where the item is
      await go(page, `/labtrack?item=${item}`, 2500)
      if (!(await page.getByRole('button', { name: /Close doors/ }).isVisible().catch(() => false))) {
        await page.getByRole('button', { name: /Open doors/ }).click().catch(() => undefined)
      }
      await wait(page, 3000)
      await still(page, `${name}-focus`)
      await go(page, '/labtrack/map-2d', 1500)
      await still(page, `${name}-2d`)
    }

    await mapState('map-before', 'eq-sensor-kit')
    await scan('scan1-kit-out', '37 Sensor Kit')
    await mapState('map-after-1', 'eq-sensor-kit')
    await scan('scan2-ipad-out', 'iPad')
    await mapState('map-after-2', 'eq-ipad')
    await scan('scan3-kit-in', '37 Sensor Kit')
    await mapState('map-after-3', 'eq-sensor-kit')
    await scan('scan4-ipad-in', 'iPad')
    await mapState('map-after-4', 'eq-ipad')
    await go(page, '/labtrack/counter')
    await still(page, 'counter-final')

    await go(page, '/labtrack/item/eq-sensor-kit')
    await still(page, 'item-history')
    await go(page, '/labtrack/reports')
    await still(page, 'reports')
    await go(page, '/labtrack/admin')
    await still(page, 'dashboard-after')
    await go(page, '/labtrack/audit')
    await still(page, 'audit')
    await go(page, '/labtrack/labels')
    await still(page, 'labels')
  }

  await ctx.close()
  await browser.close()
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
