/** Frame sampling and repeat switches. Exercise the game without setting a
 * single position, time, puzzle flag, save key or renderer parameter directly. */
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { firefox } from 'playwright'
const opts = process.env,
  output = opts.RECORD
if (output) await mkdir(output, { recursive: true })
const origin = new URL('/play/', opts.SITE || 'http://127.0.0.1:4173')
const browser = await firefox.launch()
const width = Number(opts.W || 1280),
  height = Number(opts.H || 720)
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
const log = {
  site: origin.href,
  runAt: new Date().toISOString(),
  firefox: browser.version(),
  viewport: [width, height],
  issues: [],
  timings: [],
  cycles: [],
}
const read = () => page.evaluate(() => window.veloraStatus())
page.on('pageerror', (e) => log.issues.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') log.issues.push(m.text().slice(0, 200))
})
page.on('response', (r) => {
  if (r.status() >= 400) log.issues.push([new URL(r.url()).pathname, r.status()])
})
const wait = async (check, arg) => {
  const ticket = await page.waitForFunction(check, arg, { timeout: 90000 })
  await ticket.dispose()
}
const press = (k) => page.keyboard.press(k)
const idle = () =>
  wait(() => {
    const s = window.veloraStatus()
    return (
      s.mode === 'play' &&
      s.shift === 0 &&
      s.fall === 0 &&
      s.onGround &&
      Math.hypot(s.velocity[0], s.velocity[2]) < 0.01
    )
  })
const shot = async (label) => {
  if (output) await page.screenshot({ path: path.join(output, label + '.jpg'), quality: 95 })
}
async function cross() {
  await idle()
  const old = await read()
  assert.equal(old.selected, 'well')
  await press('e')
  await wait((era) => {
    const s = window.veloraStatus()
    return s.save?.era !== era && s.shift === 0
  }, old.save.era)
  await idle()
  const s = await read()
  assert.equal(s.issue, undefined)
  assert.ok(
    Math.hypot(s.position.x - old.position.x, s.position.y - old.position.y, s.position.z - old.position.z) <
      0.001,
    'changed position during transition',
  )
  assert.deepEqual(s.warnings, [])
  return s
}
async function sample(scene, key) {
  await wait((t) => window.veloraStatus().frames > t + 15, (await read()).frames)
  if (key) await page.keyboard.down(key)
  let sample
  try {
    sample = await page.evaluate(
      ({ ms, moving }) =>
        new Promise((resolve) => {
          let start, previous, initial
          const bins = []
          function run(now) {
            if (previous === undefined) {
              initial = window.veloraStatus().frames
              previous = start = now
            } else {
              bins.push(now - previous)
              previous = now
            }
            // The workshop route has a fixed destination, not a fixed duration.
            const keepGoing = moving
              ? now - start < 90000 && window.veloraStatus().position.z > -6.42
              : now - start < ms
            if (keepGoing) {
              requestAnimationFrame(run)
              return
            }
            const status = window.veloraStatus()
            const frames = status.frames - initial
            bins.sort((a, b) => a - b)
            const perc = (n) => bins[Math.floor(n * (bins.length - 1))]
            const round = (n) => Number(n.toFixed(2))
            resolve({
              quality: status.options.quality,
              era: status.save.era,
              frames,
              durationMs: round(now - start),
              fps: round((frames * 1000) / (now - start)),
              medianMs: round(perc(0.5)),
              p95Ms: round(perc(0.95)),
              maxMs: round(bins.at(-1)),
              metrics: status.metrics,
            })
          }
          requestAnimationFrame(run)
        }),
      { ms: Number(opts.MS || 6000), moving: key === 'w' },
    )
  } finally {
    if (key) await page.keyboard.up(key)
  }
  if (key === 'q') await press('Home')
  if (key === 'w') await idle()
  assert.ok(sample.frames > 0)
  console.log(scene, sample.quality, sample.era, sample.fps, 'fps', sample.p95Ms, 'p95 ms')
  log.timings.push({ scene, ...sample })
}
async function changeQuality(quality) {
  await press('Escape')
  await page.click('#settings')
  const size = await page.textContent('#quality-size')
  assert.ok(size.includes((await read()).metrics.resolution.join(' × ')))
  const measured = page.locator('#quality-rate')
  assert.match(await measured.innerText(), /Bild(?:er)?\/s/)
  await shot('settings-' + (await read()).options.quality)
  const frozen = await read()
  await page.selectOption('#pref-quality', quality)
  assert.equal(await measured.isVisible(), false)
  assert.equal(await measured.textContent(), '')
  const updated = await read()
  assert.equal(updated.mode, 'pause')
  assert.equal(updated.frames, frozen.frames + 1, 'show the new buffer behind the menu before resuming')
  assert.equal(updated.time, frozen.time)
  assert.deepEqual(updated.position, frozen.position)
  assert.deepEqual(updated.save, frozen.save)
  assert.ok((await page.textContent('#quality-size')).includes(updated.metrics.resolution.join(' × ')))
  await page.click('#done')
  assert.equal((await read()).frames, updated.frames, 'stay paused after the one redraw')
  await page.click('#resume')
  await idle()
  assert.equal((await read()).options.quality, quality)
}
async function walk(key, condition) {
  await page.keyboard.down(key)
  try {
    await wait(condition)
  } finally {
    await page.keyboard.up(key)
  }
  await idle()
}

try {
  await page.goto(origin.href)
  await page.waitForSelector('#start')
  if (opts.START_Q) {
    await page.click('[data-open=settings]')
    await page.selectOption('#pref-quality', opts.START_Q)
    await page.click('#done')
  }
  const start = Date.now()
  await page.click('#start')
  await idle()
  const initial = await read()
  log.startToPlayMs = Date.now() - start
  log.commit = initial.commit
  log.version = initial.version
  log.renderer = await page.evaluate(() => {
    const gl = document.querySelector('#city').getContext('webgl2')
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    return {
      renderer: gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL || gl.RENDERER),
      api: gl.getParameter(gl.VERSION),
      dpr: devicePixelRatio,
    }
  })
  console.log('Started', log.startToPlayMs, 'ms', log.renderer)
  await sample('workshop')
  await sample('workshop to basin', 'w')
  assert.equal((await read()).selected, 'well')
  await cross()
  await press('f')
  await press('c')
  await page.keyboard.down('q')
  await wait(() => Math.abs(window.veloraStatus().yaw) > 2.98)
  await page.keyboard.up('q')
  await shot('scent')
  await press('Home')
  await cross()
  const rounds = Number(opts.ROUNDS || 12)
  assert.ok(rounds >= 8 && rounds % 2 === 0)
  for (let i = 0; i < rounds; i++) {
    const s = await cross()
    const { geometries, textures, programs } = s.metrics
    log.cycles.push({ era: s.save.era, geometries, textures, programs })
    console.log('Switch', i + 1, s.save.era, geometries, textures, programs)
  }
  for (const era of [1926, 2126]) {
    const cycles = log.cycles.filter((c) => c.era === era).slice(-4)
    for (const key of ['geometries', 'textures', 'programs']) {
      const values = cycles.map((c) => c[key])
      assert.ok(
        Math.max(...values) - Math.min(...values) <= 2,
        'unstable ' + key + ' in ' + era + ': ' + values,
      )
    }
  }
  for (const quality of (opts.Q || 'medium,high,low').split(',')) {
    if ((await read()).options.quality !== quality) await changeQuality(quality)
    await shot(quality + '-past')
    await sample('rooftop')
    await cross()
    await shot(quality + '-future')
    await sample('rooftop')
    await sample('turn', 'q')
    await cross()
  }
  // The awning is a safe step down. The missing route beyond its edge
  // should stop even a sprint and a double tap, with no rescue or snap.
  await walk('w', () => window.veloraStatus().position.z < -13.69)
  const awning = await read()
  assert.equal(awning.position.y, -0.42)
  assert.equal(awning.fall, 0)
  assert.equal(awning.onGround, true)
  await shot('awning')
  const stayOnCloth = async (seconds) => {
    await wait(
      (until) => {
        const s = window.veloraStatus()
        if (s.fall || !s.onGround || s.longJump || s.position.y !== -0.42 || s.position.z < -14.53)
          throw new Error('Left the awning during an unsafe jump')
        return s.time >= until
      },
      (await read()).time + seconds,
    )
  }
  await page.keyboard.down('Shift')
  await page.keyboard.down('w')
  try {
    await stayOnCloth(0.066)
    await press('Space')
    await stayOnCloth(0.13)
    await press('Space')
    await stayOnCloth(1.2)
    const rim = await read()
    assert.ok(rim.position.z > -14.53 && rim.position.z < -14.43)
    assert.equal(rim.position.y, -0.42)
    assert.equal(rim.onGround, true)
    assert.equal(rim.fall, 0)
    assert.ok(Math.hypot(...rim.velocity) < 0.01)
    assert.equal(rim.issue, undefined)
    log.rim = rim.position
    await shot('rim')
  } finally {
    await page.keyboard.up('w')
    await page.keyboard.up('Shift')
  }
  await idle()
  assert.deepEqual((await read()).position, log.rim)
  await press('Backspace')
  await idle()
  assert.equal((await cross()).save.era, 2126)
  assert.deepEqual(log.issues, [])
  console.log(
    'PASS',
    log.commit || 'local tree',
    rounds,
    'cycles, edge stop, manual reset and',
    log.timings.length,
    'samples',
  )
} catch (err) {
  console.error(await read().catch(() => ({})), log.issues)
  await shot('failed').catch(() => {})
  throw err
} finally {
  if (output) await writeFile(path.join(output, 'measurements.json'), JSON.stringify(log, null, 2))
  await browser.close()
}
