/** Pointer, touch and keyboard checks against a running site. Advance the clock
 * only to see individual poses. These are functional checks, not frame timings. */
import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
const site = process.env.SITE || 'http://127.0.0.1:4173'
const browser = process.env.CHROME
  ? await chromium.launch({ channel: 'chrome' })
  : await (process.env.WEBKIT ? webkit : firefox).launch()
const errors = []
const desktop = { width: 1672, height: 941 }
const screen = async (mobile = false, blocked = false) => {
  const p = await browser.newPage({
    baseURL: site,
    viewport: mobile ? { width: 390, height: 844 } : desktop,
    hasTouch: mobile,
    reducedMotion: 'no-preference',
    deviceScaleFactor: 1,
  })
  p.setDefaultTimeout(12000)
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push([r.status(), r.url()])
  })
  const t = new Date('2026-01-02T00:00:00Z')
  await p.clock.install({ time: t })
  await p.clock.pauseAt(new Date(+t + 2000))
  await p.addInitScript((protectedCanvas) => {
    window.notes = []
    window.updates = 0
    const prototype = CanvasRenderingContext2D.prototype
    const put = prototype.putImageData
    prototype.putImageData = function (...args) {
      if (this.canvas.closest('.greeting')) window.updates++
      return put.apply(this, args)
    }
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      window.notes.push({
        rate: this.playbackRate.value,
        signal: this.buffer.getChannelData(0).some((n) => Math.abs(n) > 0.01),
      })
      return start.apply(this, args)
    }
    if (protectedCanvas)
      prototype.getImageData = (x, y, w, h) => {
        window.blockedRead = true
        if (protectedCanvas === 'empty') return new ImageData(w, h)
        throw new DOMException('Privacy', 'SecurityError')
      }
  }, blocked)
  const el = (sel) => p.locator(sel)
  const step = (n) => p.clock.runFor(n)
  const point = async (x, y) => {
    const box = await el('.greeting').boundingBox()
    return [box.x + (box.width * x) / desktop.width, box.y + (box.height * y) / desktop.height].map(
      Math.round,
    )
  }
  const go = async (path) => {
    if (path) await p.goto(path)
    else await p.waitForLoadState()
    await p.evaluate(() => document.fonts.ready)
    await step(1000)
    if (!blocked) await el('.greeting').waitFor({ state: 'attached' })
  }
  const move = async (x, y) => p.mouse.move(...(await point(x, y)))
  const tap = async (x, y) => {
    const coords = await point(x, y)
    if (mobile) await p.touchscreen.tap(...coords)
    else await p.mouse.click(...coords)
  }
  const shown = (part) => el('.greeting canvas[data-part=' + part + ']:not([hidden])').count()
  const sum = (part) =>
    el('.greeting canvas[data-part=' + part + ']:not([hidden])').evaluateAll((nodes) =>
      nodes.map((c) => {
        const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
        let hash = 0
        for (let i = 0; i < d.length; i += 28) hash = (Math.imul(hash, 31) + d[i]) | 0
        return hash
      }),
    )
  // These points are on the skyline, the awnings and the gap between
  // both cats. Their image coordinates fall *inside* the canvas bounds.
  const background = async (points) => {
    const info = await el('.greeting canvas[data-part=head]:not([hidden])').evaluateAll((nodes, samples) => {
      const covered = [],
        outside = []
      for (const [x, y] of samples) {
        let checked = false
        for (const c of nodes) {
          const u = x - c.offsetLeft,
            v = y - c.offsetTop
          if (u < 0 || v < 0 || u >= c.width || v >= c.height) continue
          checked = true
          if (c.getContext('2d').getImageData(u, v, 1, 1).data[3]) covered.push([x, y])
        }
        if (!checked) outside.push([x, y])
      }
      return { covered, outside }
    }, points)
    assert.deepEqual(info, { covered: [], outside: [] })
    assert.equal(await el('.greeting canvas[data-part=paw]').count(), 0)
  }
  const notes = () => p.evaluate(() => window.notes)
  const label = () =>
    el('.greeting-action').evaluateAll((nodes) => nodes.map((n) => n.getAttribute('aria-label')))
  const status = async (name) => assert.equal(await el('.greeting-caption').textContent(), name)
  const ready = async () => {
    assert.ok(await el('#start').isVisible())
    assert.equal(await p.evaluate(() => localStorage.getItem('velora.save.v1')), null)
    assert.equal(await p.evaluate(() => window.veloraStatus?.().frames ?? 0), 0)
  }
  return { p, el, step, go, move, tap, point, sum, shown, background, notes, label, status, ready }
}

try {
  console.log(browser.browserType().name(), browser.version(), site)
  {
    const { p, el, step, move, go, tap, shown, notes, label, status, ready, sum, background } = await screen()
    await go('/')
    assert.deepEqual(await label(), ['Feli streicheln'])
    await step(620)
    const flock = await sum('flight')
    assert.equal(flock.length, 1)
    await move(1084, 363)
    await step(148)
    const head = await sum('head')
    assert.equal(head.length, 1)
    const past = [
      [1005, 244],
      [1098, 265],
      [1180, 237],
      [1241, 305],
      [1021, 387],
    ]
    await background(past)
    assert.notDeepEqual(await sum('flight'), flock)
    await move(1063, 569)
    await step(440)
    assert.notDeepEqual(await sum('head'), head)
    await background(past)
    assert.equal(await shown('paw'), 0)
    await step(520)
    assert.equal(await shown('paw'), 0)
    assert.deepEqual(await notes(), [])
    await tap(1284, 853)
    await step(300)
    await status('Feli miaut.')
    assert.equal(await shown('tail'), 1)
    await p.waitForFunction(() => notes.length === 1, null, { polling: 40 })
    const [voice] = await notes()
    assert.ok(voice.signal && voice.rate > 1)
    await step(2900)
    assert.equal(await shown('tail'), 0)
    const count = await p.evaluate(() => updates)
    await step(420)
    assert.equal(await p.evaluate(() => updates), count)
    await el('[data-era="2126"]').first().click()
    await step(950)
    await el('.greeting').waitFor({ state: 'attached' })
    assert.deepEqual(await label(), ['Tayo streicheln'])
    await move(1277, 622)
    await step(640)
    await background([
      [989, 266],
      [1071, 281],
      [1152, 227],
      [1196, 273],
      [1239, 349],
      [996, 414],
    ])
    assert.equal(await shown('flight'), 1)
    assert.equal(await shown('paw'), 0)
    await ready()
    await p.evaluate(() => scrollTo({ top: innerHeight * 2, behavior: 'instant' }))
    await el('.greeting').waitFor({ state: 'detached' })
    await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
    await el('.greeting').waitFor({ state: 'attached' })
    console.log('Both eras, isolated heads, quiet paws, swallows, tail, voice and offscreen pause')
    await Promise.all([p.waitForURL('**/play/?lang=de'), el('#start').click()])
    await go()
    // IntersectionObserver can attach the artwork after the first clock
    // step. Give the swallows their takeoff time from that point.
    await step(640)
    assert.deepEqual(await label(), ['Tayo streicheln', 'Feli streicheln'])
    assert.equal(await shown('flight'), 1)
    const sky = await sum('flight')
    await step(335)
    assert.notDeepEqual(await sum('flight'), sky)
    await move(977, 551)
    await step(442)
    const shared = [
      [962, 311],
      [1016, 311],
      [1058, 280],
      [1115, 299],
      [1157, 407],
      [1162, 395],
      [1179, 305],
      [1234, 318],
      [1275, 296],
      [1332, 336],
      [1351, 386],
    ]
    await background(shared)
    const faces = await sum('head')
    assert.equal(faces.length, 2)
    assert.equal(await shown('paw'), 0)
    assert.deepEqual(await notes(), [])
    await step(710)
    await move(1373, 592)
    await step(450)
    assert.equal(await shown('paw'), 0)
    await background(shared)
    const next = await sum('head')
    assert.equal(next.length, 2)
    for (const i of [0, 1]) assert.notEqual(faces[i], next[i])
    for (const x of [837, 1500]) {
      await move(x, 370)
      await step(400)
      await background(shared)
    }
    await tap(877, 738)
    await step(320)
    assert.equal(await shown('tail'), 1)
    await status('Tayo miaut.')
    await step(980)
    await tap(1523, 720)
    await step(320)
    assert.equal(await shown('tail'), 1)
    await status('Feli miaut.')
    await step(980)
    assert.equal((await notes()).length, 2)
    const clearSky = await el('canvas[data-part=flight]').evaluate((canvas) => {
      const c = canvas.getContext('2d')
      // The soft fringe of the sky patch must not duplicate a wingtip.
      for (const [x, y] of [
        [1044, 201],
        [1208, 190],
      ]) {
        const d = c.getImageData(x - canvas.offsetLeft - 20, y - 20, 40, 40).data
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] > 45 && d[i] < 118) return false
        }
      }
      return true
    })
    assert.ok(clearSky, 'The birds leave no silhouettes behind them')
    await el('#language').click()
    assert.deepEqual(await label(), ['Pet Tayo', 'Pet Feli'])
    await el('.greeting-action').last().focus()
    await p.keyboard.press('Enter')
    await step(280)
    await status('Feli meows.')
    assert.equal(await shown('paw'), 0)
    assert.equal((await notes()).length, 3)
    await ready()
    console.log('Start link, swallows, two masked heads, stationary paws, both tails and English keyboard')
    await el('[data-open=settings]').click()
    await el('.greeting').waitFor({ state: 'detached' })
    await el('#pref-muted').check()
    await el('#pref-reduced').check()
    await el('#close-panel').click()
    await el('.greeting-action').first().waitFor({ state: 'attached' })
    await tap(977, 551)
    await step(620)
    assert.equal(await el('.greeting canvas').count(), 0)
    await status('Tayo meows.')
    assert.equal((await notes()).length, 3)
    await ready()
    await p.close()
    console.log('Settings suppress motion and audio but preserve accessible feedback')
  }
  {
    const { p, go, tap, label, status, shown, step, el, ready } = await screen(true)
    await go('/en/')
    assert.deepEqual(await label(), ['Pet Feli'])
    await tap(1101, 370)
    await step(275)
    await status('Feli meows.')
    assert.equal(await shown('head'), 1)
    await p.emulateMedia({ reducedMotion: 'reduce' })
    await el('.greeting canvas').first().waitFor({ state: 'detached' })
    await tap(1063, 569)
    await step(520)
    assert.equal(await shown('paw'), 0)
    await p.emulateMedia({ reducedMotion: 'no-preference' })
    await go('/play/?lang=de')
    for (const [x, y, name] of [
      [977, 551, 'Tayo'],
      [1373, 592, 'Feli'],
    ]) {
      await tap(x, y)
      await step(380)
      await status(name + ' miaut.')
      assert.equal(await shown('tail'), 1)
      assert.equal(await shown('paw'), 0)
      await step(850)
    }
    await ready()
    await p.close()
    console.log('390 × 844 touch, system motion preference and both cats')
  }
  for (const kind of ['blocked', 'empty']) {
    const { p, go, el, step, ready } = await screen(false, kind)
    await go('/')
    await p.waitForFunction(() => window.blockedRead || document.querySelector('.greeting'), null, {
      polling: 50,
    })
    await p.mouse.move(1063, 569)
    await step(490)
    assert.ok(await p.evaluate(() => window.blockedRead))
    assert.equal(await el('.greeting').count(), 0)
    await ready()
    await p.close()
    console.log('Original art and play link survive', kind, 'pixel reads')
  }
  assert.deepEqual(errors, [])
  console.log('PASS')
} finally {
  await browser.close()
}
