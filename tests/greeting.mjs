/** These are pixel and lifecycle checks. Clock steps do not measure fps. */
import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
const site = process.env.SITE || 'http://127.0.0.1:4173'
const browser = process.env.CHROME
  ? await chromium.launch({ channel: 'chrome' })
  : await (process.env.WEBKIT ? webkit : firefox).launch()
const errors = []
const desktop = { width: 1672, height: 941 }
async function open(path, mobile = false, reduced = false) {
  const page = await browser.newPage({
    baseURL: site,
    viewport: mobile ? { width: 390, height: 844 } : desktop,
    hasTouch: mobile,
    reducedMotion: reduced ? 'reduce' : 'no-preference',
    deviceScaleFactor: 1,
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push([r.status(), r.url()])
  })
  page.setDefaultTimeout(10000)
  const t = new Date('2026-01-02T00:00:00Z')
  await page.clock.install({ time: t })
  await page.clock.pauseAt(new Date(+t + 2000))
  await page.addInitScript(() => {
    window.notes = 0
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      window.notes++
      return start.apply(this, args)
    }
  })
  await page.goto(path)
  await page.evaluate(() => document.fonts.ready)
  await page.clock.runFor(950)
  return page
}

async function check(p, id, mobile = false) {
  const el = p.locator('.cover-sky canvas')
  await el.waitFor({ state: 'attached' })
  await p.clock.runFor(1050)
  // CSS paints the time dial wipe on its own clock. Wait for the painting
  // to settle before comparing pixels across input gestures.
  await p.locator('#' + id).evaluate((img) => Promise.all(img.getAnimations().map((anim) => anim.finished)))
  const box = await el.boundingBox()
  assert.ok(box.width > 0)
  assert.equal(
    await p.locator('.cover-sky [tabindex],.cover-sky button, .greeting-action, [data-pet]').count(),
    0,
  )
  assert.equal(await el.evaluate((e) => getComputedStyle(e).pointerEvents), 'none')
  assert.equal(await p.locator('#' + id).evaluate((e) => e.getAttribute('aria-hidden') === 'true'), false)
  const scale = box.width / 1208,
    origin = box.x - 464 * scale
  const ear = (id === 'rooftop' ? 266 : 227) * scale + box.y
  assert.ok(box.y + box.height < ear)
  const hash = () =>
    el.evaluate((canvas) => {
      const d = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data
      let h = 0
      for (let i = 3; i < d.length; i += 4) h = (Math.imul(h, 31) + d[i]) | 0
      return h
    })
  const clip = {
    x: Math.max(0, Math.floor(origin + (id === 'rooftop' ? 802 : 923) * scale)),
    y: Math.max(0, Math.floor(ear) - 1),
  }
  clip.width = Math.min(p.viewportSize().width - clip.x, Math.floor((id === 'rooftop' ? 845 : 555) * scale))
  clip.height = Math.min(p.viewportSize().height - clip.y, Math.floor(655 * scale))
  const still = () => p.screenshot({ clip })
  const a = await still(),
    first = await hash()
  assert.notEqual(first, 0)
  const points =
    id === 'rooftop'
      ? [
          [1093, 365],
          [1275, 381],
          [882, 746],
          [1522, 723],
        ]
      : id === 'past'
        ? [
            [1088, 363],
            [1193, 666],
            [1280, 854],
          ]
        : [
            [1114, 369],
            [1200, 532],
            [1366, 806],
          ]
  for (const [x, y] of points) {
    const px = origin + x * scale,
      py = box.y + y * scale
    if (px < 0 || py < 0 || px > p.viewportSize().width - 1 || py > p.viewportSize().height - 1) continue
    if (mobile) await p.touchscreen.tap(px, py)
    else {
      await p.mouse.move(px, py)
      await p.mouse.click(px, py)
    }
    await p.clock.runFor(185)
    assert.ok((await still()).equals(a), 'The portrait changed at ' + id + ' ' + [x, y])
  }
  assert.notEqual(await hash(), first, 'Only the sky should move')
  assert.equal(await p.evaluate(() => window.notes), 0)
  assert.equal(await p.locator('.vista canvas,.title-scene canvas').count(), 1)
  await p.clock.runFor(4900)
  const resting = await hash()
  await p.clock.runFor(550)
  assert.equal(await hash(), resting)
  assert.ok((await still()).equals(a))
  console.log('Still portrait, independent sky, quiet rest', id, mobile ? 'touch' : 'mouse')
}

try {
  const home = await open('/')
  await check(home, 'past')
  await home.locator('[data-era="2126"]').click()
  await home.clock.runFor(1000)
  await home.waitForFunction(() => getComputedStyle(document.getElementById('future')).opacity === '1')
  await check(home, 'future')
  await home.emulateMedia({ reducedMotion: 'reduce' })
  await home.locator('.cover-sky').waitFor({ state: 'detached' })
  assert.ok(await home.locator('#start').isVisible())
  await home.close()
  const title = await open('/play/?lang=en')
  await check(title, 'rooftop')
  await title.locator('[data-open=settings]').first().click()
  await title.locator('.cover-sky').waitFor({ state: 'detached' })
  await title.locator('#done').click()
  await title.locator('.cover-sky canvas').waitFor({ state: 'attached' })
  await title.close()
  const mobile = await open('/en/', true)
  await check(mobile, 'past', true)
  await mobile.locator('.menu').click()
  await mobile.locator('.cover-sky').waitFor({ state: 'detached' })
  await mobile.close()
  const quiet = await open('/play/?lang=de', false, true)
  assert.equal(await quiet.locator('.cover-sky').count(), 0)
  assert.ok(await quiet.locator('#start').isVisible())
  await quiet.close()
  assert.deepEqual(errors, [])
  console.log('PASS', browser.browserType().name(), browser.version(), site)
} finally {
  await browser.close()
}
