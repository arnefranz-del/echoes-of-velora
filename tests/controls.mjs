/** Browser checks against a built copy. No save fixtures, game hooks or clock overrides. */
import assert from 'node:assert/strict'
import { mkdir, readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { renderArgs } from './render-args.mjs'

const site = new URL('/play/', process.env.SITE || 'http://127.0.0.1:4173')
const dir = process.env.RECORD || '.local/controls'
await mkdir(dir, { recursive: true })
const browser = await chromium.launch({
  channel: process.env.CHROME ? 'chrome' : 'chromium',
  args: [...renderArgs(site), '--autoplay-policy=document-user-activation-required'],
  ignoreDefaultArgs: ['--disable-back-forward-cache'],
})
const read = (page) => page.evaluate(() => window.veloraStatus())
async function wait(page, check, arg) {
  const match = await page.waitForFunction(check, arg)
  await match.dispose()
}
const playing = (page) =>
  wait(page, () => {
    const s = window.veloraStatus()
    return s.mode === 'play' && s.audio === 'running' && s.frames > 1
  })
const settled = (page) =>
  wait(page, () => {
    const s = window.veloraStatus()
    return s.onGround && Math.hypot(s.velocity[0], s.velocity[2]) < 0.01
  })
const focus = (page, selector) => page.locator(selector + ':focus').waitFor()
const camera = (s) => [s.yaw, s.pitch, s.zoom]
async function panel(page, name) {
  await page.locator(`#panel[open][data-page="${name}"]`).waitFor()
  assert.equal((await read(page)).menu, name)
}

async function start(page, touch) {
  await page.goto(site.href)
  await wait(page, () => window.veloraStatus?.().mode === 'home')
  assert.equal((await read(page)).audio, 'locked')
  const activate = (selector) => (touch ? page.tap(selector) : page.click(selector))
  await activate('[data-open=settings]')
  await panel(page, 'settings')
  await page.selectOption('#pref-quality', 'low')
  if (!touch) {
    await page.selectOption('#pref-lang', 'en')
    await focus(page, '#pref-lang')
    assert.equal(await page.textContent('#heading'), 'Settings')
    await page.check('#pref-invertY')
    await page.check('#pref-muted')
    assert.equal((await read(page)).options.muted, true)
    await page.uncheck('#pref-muted')
    for (const name of ['master', 'music', 'effects', 'ambience']) {
      const slider = page.locator(`#pref-${name} input`)
      await slider.press('Home')
      await slider.press('ArrowRight')
      assert.equal((await read(page)).options[name], 0.01)
    }
  }
  await activate('#done')
  const home = await read(page)
  assert.equal(home.audio, 'locked')
  assert.equal(home.options.quality, 'low')
  assert.equal(home.options.muted, false)
  if (touch) await page.tap('#start')
  else await page.locator('#start').press('Enter')
  await wait(page, () => ['play', 'failed'].includes(window.veloraStatus().mode))
  assert.equal((await read(page)).mode, 'play', 'Entering the 3D scene requires WebGL 2')
  await playing(page)
  await focus(page, '#city')
  assert.equal((await read(page)).touch, touch)
}

async function capture(page, label, action) {
  const [file] = await Promise.all([page.waitForEvent('download'), action()])
  assert.match(file.suggestedFilename(), /^Velora-1926-.*\.png$/)
  const path = `${dir}/${label}.png`
  await file.saveAs(path)
  const png = await readFile(path)
  assert.equal(png.toString('hex', 0, 8), '89504e470d0a1a0a')
  const size = [png.readUInt32BE(16), png.readUInt32BE(20)]
  assert.deepEqual(size, (await read(page)).metrics.resolution)
  assert.ok(png.length > 4096, 'The exported scene is unexpectedly small')
  console.log(label, 'PNG', size.join('×'), png.length, 'bytes')
  return png
}

async function switchAway(page) {
  // Let Chromium send real focus/blur events as the active tab changes.
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: true })
  await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: false })
  await page.keyboard.down('q')
  await wait(page, () => window.veloraStatus().yaw > 0.05)
  const other = await page.context().newPage()
  await other.bringToFront()
  await page.bringToFront()
  await other.close()
  const back = await read(page)
  if (back.mode === 'pause') {
    await panel(page, 'pause')
    await wait(page, () => window.veloraStatus().audio === 'suspended')
    await page.click('#resume')
    await playing(page)
  }
  await wait(page, (n) => window.veloraStatus().frames >= n + 2, back.frames)
  assert.equal((await read(page)).yaw, back.yaw, 'Turning continued after losing focus')
  await page.keyboard.up('q')
  await cdp.detach()
  console.log('Tab return', back.mode, 'held turn cleared')

  // Headless Chromium may keep background tabs visible. A navigation also
  // hides the page. Only the lifecycle handler saves this stationary turn.
  await page.keyboard.press('Home')
  await page.keyboard.down('c')
  await wait(page, () => window.veloraStatus().yaw < -0.08)
  await page.keyboard.up('c')
  const turned = await read(page)
  const angle = Math.atan2(Math.sin(turned.yaw), Math.cos(turned.yaw))
  assert.ok(Math.abs(turned.save.yaw - angle) > 0.001)
  await page.goto('about:blank')
  await page.goBack({ waitUntil: 'commit' })
  await wait(page, () => window.veloraStatus?.())
  const restored = await read(page)
  if (restored.mode === 'home') {
    // WebGL pages can be evicted from the browser's back/forward cache.
    assert.equal(restored.audio, 'locked')
    await page.click('#continue')
  } else {
    assert.equal(restored.mode, 'pause')
    await panel(page, 'pause')
    await wait(page, () => window.veloraStatus().audio === 'suspended')
    await page.click('#resume')
  }
  await playing(page)
  const resumed = await read(page)
  assert.ok(Math.abs(resumed.save.yaw - angle) < 1e-6, 'Heading was not saved on pagehide')
  console.log('History return', restored.mode, 'heading recovered and audio resumed')
}

async function desktop(page) {
  const key = page.keyboard
  const mouse = page.mouse
  await key.press('h')
  await page.locator('#hud').waitFor({ state: 'hidden' })
  assert.equal((await read(page)).mode, 'play')
  await key.press('h')
  await page.locator('#hud').waitFor({ state: 'visible' })
  // Observe short actions from the first rendered frame even on slow GPUs.
  await Promise.all([wait(page, () => window.veloraStatus().pose === 'meow'), key.press('m')])
  await key.press('f')
  await wait(page, () => window.veloraStatus().sniff > 4)
  await key.press('r')
  await wait(page, () => window.veloraStatus().pose === 'sit')
  await Promise.all([wait(page, () => !window.veloraStatus().onGround), key.down('Space')])
  await key.down('Space') // OS repeat must not queue a second jump.
  await settled(page)
  const landed = await read(page)
  await wait(page, (t) => window.veloraStatus().time >= t + 0.3, landed.time)
  assert.equal((await read(page)).onGround, true)
  await key.up('Space')
  console.log('Keyboard actions and single jump passed')

  await key.press('r')
  await wait(page, () => window.veloraStatus().pose === 'sit')
  await key.press('p')
  await page.locator('#portrait').waitFor()
  const frozen = await read(page)
  const grid = page.getByRole('button', { name: 'Grid', exact: true })
  assert.equal(await grid.getAttribute('aria-pressed'), 'false')
  await key.press('Tab')
  await focus(page, '#grid')
  await key.press('Space')
  assert.equal(await grid.getAttribute('aria-pressed'), 'true')
  assert.equal(await page.locator('#duet').isVisible(), false, 'The first portrait belongs to one cat')
  assert.equal(await page.getAttribute('#portrait', 'aria-pressed'), 'false')
  await page.locator('#portrait').press('Enter')
  assert.equal(await page.getAttribute('#portrait', 'aria-pressed'), 'true')
  await focus(page, '#city')
  await key.press('h')
  await page.locator('#reveal').waitFor()
  assert.equal(await grid.isVisible(), false)
  await key.press('h')
  await page.locator('#portrait').waitFor()
  assert.equal(await grid.getAttribute('aria-pressed'), 'true')
  assert.equal(await page.getAttribute('#portrait', 'aria-pressed'), 'true')
  assert.equal((await read(page)).time, frozen.time)
  await key.press('p')
  await playing(page)
  assert.equal(await grid.isVisible(), false)
  console.log('Optional portrait pose and frozen controls passed')

  await key.down('x')
  await key.down('w')
  await wait(page, () => window.veloraStatus().velocity[2] < -0.45)
  await key.press('Escape')
  await panel(page, 'pause')
  await focus(page, '#resume')
  await wait(page, () => window.veloraStatus().audio === 'suspended')
  const stopped = await read(page)
  assert.ok(stopped.position.z < landed.position.z)
  assert.ok(stopped.velocity[2] > -0.8)
  for (const name of ['help', 'settings', 'journal']) {
    await page.click(name === 'journal' ? '#paused-journal' : '#' + name)
    await panel(page, name)
    if (name === 'settings') {
      const expected = stopped.metrics.resolution.join(' × ')
      assert.equal(await page.textContent('#quality-size'), '3D resolution · ' + expected)
    }
    if (name === 'help') {
      assert.equal(await page.locator('[data-guide=keyboard]').getAttribute('aria-pressed'), 'true')
      await page.click('[data-guide=gamepad]')
      assert.match(await page.locator('.bindings').innerText(), /LB/)
      await page.click('[data-guide=touch]')
      assert.equal(await page.locator('.bindings .gesture svg').count(), 5)
    }
    await key.press('p')
    await key.press('m')
    await key.press('Escape')
    await panel(page, 'pause')
  }
  const paused = await read(page)
  assert.equal(paused.time, stopped.time)
  assert.equal(paused.frames, stopped.frames)
  assert.equal(paused.pose, stopped.pose)
  await key.press('Enter')
  await playing(page)
  await focus(page, '#city')
  await settled(page) // W was never released. Pause must have cleared the held input.
  await key.up('w')
  await key.up('x')

  await key.press('j')
  await panel(page, 'journal')
  await page.locator('[data-map=city]').press('Enter')
  assert.equal(await page.getAttribute('[data-map=city]', 'aria-pressed'), 'true')
  await page.locator('.va-hint').press('Space')
  await page.locator('.va-answer').waitFor()
  await key.press('j')
  await playing(page)
  await focus(page, '#city')
  console.log('Keyboard, pause, nested menus and journal passed')

  await key.press('p')
  await page.locator('#camera-tools').waitFor()
  const before = await read(page)
  assert.equal(before.mode, 'photo')
  assert.equal(await grid.getAttribute('aria-pressed'), 'false')
  await grid.press('Enter')
  assert.equal(await grid.getAttribute('aria-pressed'), 'true')
  await page.locator('#pan').press('ArrowRight')
  assert.equal(await page.inputValue('#pan'), '1')
  await mouse.move(350, 190)
  await mouse.down()
  await mouse.move(440, 240)
  await mouse.up()
  await mouse.wheel(0, 120)
  await wait(
    page,
    ([yaw, pitch, zoom]) => {
      const s = window.veloraStatus()
      return s.yaw < yaw && s.pitch < pitch && s.zoom > zoom
    },
    camera(before),
  )
  await focus(page, '#city')
  await key.press('Home')
  await wait(page, () => window.veloraStatus().yaw === 0)
  assert.equal(await page.inputValue('#pan'), '0')
  await key.press('h')
  await page.locator('#reveal').waitFor()
  await capture(page, 'desktop', () => key.press('Enter'))
  assert.equal((await read(page)).time, before.time)
  await key.press('Escape')
  await playing(page)
  assert.deepEqual(camera(await read(page)), camera(before))
  await switchAway(page)
}

async function landscape(page) {
  const cdp = await page.context().newCDPSession(page)
  const send = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  const control = (id) => page.locator(`#touch [data-control="${id}"]`)
  const { width, height } = page.viewportSize()
  async function center(name, id) {
    const b = await control(name).boundingBox()
    assert.ok(b && b.width >= 44 && b.height >= 44, name + ' target size')
    assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.width <= width && b.y + b.height <= height, name + ' clipped')
    return { id, x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2) }
  }
  const dial = await center('move', 1)
  const jump = await center('jump', 3)
  assert.equal(await control('sniff').getAttribute('aria-label'), 'Schnuppern')
  async function tap(name, check) {
    const { x, y } = await center(name, 1)
    await Promise.all([wait(page, check), page.touchscreen.tap(x, y)])
  }
  // There is nothing to pick up at the spawn point. Interact gives a short sniff.
  await tap('interact', () => window.veloraStatus().sniff > 0)
  await tap('sniff', () => window.veloraStatus().sniff > 4)
  await tap('meow', () => window.veloraStatus().pose === 'meow')
  await tap('rest', () => window.veloraStatus().pose === 'sit')
  console.log('Touch actions passed')
  const moving = { ...dial, y: dial.y - 16 }
  const look = { id: 2, x: 370, y: 130 }
  const pan = { id: 2, x: 420, y: 170 }
  await send('touchStart', dial)
  await send('touchMove', moving)
  await wait(page, () => window.veloraStatus().velocity[2] < -0.2)
  await send('touchStart', moving, look)
  await send('touchMove', moving, pan)
  await wait(page, () => {
    const s = window.veloraStatus()
    return s.yaw < -0.1 && s.pitch > 0.35 && s.velocity[2] < -0.2
  })
  await Promise.all([
    wait(page, () => !window.veloraStatus().onGround),
    send('touchStart', moving, pan, jump),
  ])
  await send('touchCancel')
  await settled(page)
  assert.equal(await page.locator('.v-pressed').count(), 0)
  assert.equal(await control('move').getAttribute('data-gait'), '')
  console.log('Three simultaneous touch pointers and cancellation passed')

  await page.tap('#photo')
  await page.locator('#camera-tools').waitFor()
  const before = await read(page)
  assert.equal(before.mode, 'photo')
  await page.locator('#pan').press('ArrowRight')
  assert.equal(await page.inputValue('#pan'), '1')
  assert.equal(before.touch, false)
  const grid = page.getByRole('button', { name: 'Raster', exact: true })
  await grid.tap()
  assert.equal(await grid.getAttribute('aria-pressed'), 'true')
  await send('touchStart', { id: 1, x: 270, y: 120 }, { id: 2, x: 450, y: 125 })
  await send('touchMove', { id: 1, x: 237, y: 120 }, { id: 2, x: 520, y: 125 })
  await wait(page, (z) => window.veloraStatus().zoom < z - 0.3, before.zoom)
  await send('touchEnd')
  await page.tap('#hide')
  await page.tap('#reveal')
  const clip = { x: Math.floor(width / 3) - 1, y: Math.floor(height / 3) - 1, width: 3, height: 3 }
  const crossing = await page.screenshot({ clip })
  const guided = await capture(page, 'landscape', () => page.tap('#shutter'))
  await grid.tap()
  assert.equal(await grid.getAttribute('aria-pressed'), 'false')
  assert.ok(!crossing.equals(await page.screenshot({ clip })), 'No visible guide at the upper left third')
  const plain = await capture(page, 'landscape-plain', () => page.tap('#shutter'))
  assert.ok(guided.equals(plain), 'The grid changed the saved photo')
  assert.equal((await read(page)).time, before.time)
  await page.tap('#leave-camera')
  await playing(page)
  assert.deepEqual(camera(await read(page)), camera(before))
  await page.tap('#journal')
  await panel(page, 'journal')
  await page.tap('#close-panel')
  await playing(page)
  assert.equal((await read(page)).touch, true)
  await page.tap('#pause')
  await panel(page, 'pause')
  await wait(page, () => window.veloraStatus().audio === 'suspended')
  await page.tap('#help')
  await panel(page, 'help')
  assert.equal(await page.locator('[data-guide=touch]').getAttribute('aria-pressed'), 'true')
  await page.tap('#close-panel')
  await panel(page, 'pause')
  await page.tap('#resume')
  await playing(page)
}

async function check(touch) {
  const label = touch ? 'landscape' : 'desktop'
  const started = Date.now()
  const context = await browser.newContext({
    viewport: touch ? { width: 844, height: 390 } : { width: 960, height: 540 },
    deviceScaleFactor: 1,
    isMobile: touch,
    hasTouch: touch,
    reducedMotion: 'reduce',
  })
  const page = await context.newPage()
  page.setDefaultTimeout(180000)
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  try {
    await start(page, touch)
    console.log(label, 'started with audio after user activation')
    if (touch) await landscape(page)
    else await desktop(page)
    const result = await read(page)
    assert.equal(result.mode, 'play')
    assert.equal(result.issue, undefined)
    assert.deepEqual(result.warnings, [])
    assert.deepEqual(errors, [])
    console.log('PASS', label, result.version, result.commit || 'local', (Date.now() - started) / 1000, 's')
  } catch (error) {
    console.error(label, await read(page).catch(() => undefined), errors)
    await page.screenshot({ path: `${dir}/${label}-failure.png` }).catch(() => {})
    throw error
  } finally {
    await context.close()
  }
}

try {
  console.log('Controls', site.origin, 'Chromium', browser.version())
  await check(false)
  await check(true)
} finally {
  await browser.close()
}
