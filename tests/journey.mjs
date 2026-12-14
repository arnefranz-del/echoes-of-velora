/** A route through the shipped UI. The only read from the app is veloraStatus(). */
import { strict as assert } from 'node:assert'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { firefox, chromium } from 'playwright'
const cfg = process.env
const extras = cfg.EXTRAS === '1'
const site = cfg.SITE || 'http://127.0.0.1:4173'
const url = new URL('/play/', site)
if (cfg.EN) url.searchParams.set('lang', 'en')
const dir = cfg.RECORD || ''
if (dir) await mkdir(dir, { recursive: true })
const settings = { headless: true }
const browser = cfg.CHROME
  ? await chromium.launch({
      ...settings,
      channel: 'chrome',
      args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
    })
  : await firefox.launch(settings)
const page = await browser.newPage({
  viewport: { width: Number(cfg.W || 1080), height: Number(cfg.H || 608) },
})
page.setDefaultTimeout(45000)
const errors = [],
  issues = [],
  steps = [],
  resources = new Set(),
  started = Date.now()
page.on('pageerror', (e) => errors.push(String(e)))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 200))
})
page.on('response', (r) => {
  const resource = new URL(r.url())
  if (r.status() >= 400) issues.push([r.status(), resource.pathname])
  if (resource.host === url.host) resources.add(resource.pathname)
})
page.on('requestfailed', (r) => {
  if (!r.failure()?.errorText.includes('ABORT'))
    issues.push([r.failure()?.errorText, new URL(r.url()).pathname])
})
const read = () => page.evaluate(() => window.veloraStatus())
const down = (key) => page.keyboard.down(key),
  up = (key) => page.keyboard.up(key),
  press = (key) => page.keyboard.press(key)
const wait = async (test, arg, timeout = 45000) => {
  const ticket = await page.waitForFunction(test, arg, { timeout })
  await ticket.dispose()
}
const mode = (state) => wait((m) => window.veloraStatus?.().mode === m, state, 90000)
const snap = async (label) => {
  if (dir) await page.screenshot({ path: path.join(dir, label + '.jpg'), quality: 95 })
  const s = await read(),
    p = s.position
  assert.equal(s.issue, undefined, 'Local save error')
  assert.deepEqual(s.warnings, [], 'Load warnings')
  const item = {
    step: label,
    hudText: dir ? (await page.locator('body').innerText()).trim() : undefined,
    seconds: (Date.now() - started) / 1000,
    era: s.save?.era,
    district: s.district,
    mode: s.mode,
    selected: s.selected,
    audio: s.audio,
    visited: s.save?.visited,
    at: p ? [p.x, p.y, p.z].map((n) => Number(n.toFixed(2))) : null,
    flags: s.save?.flags,
    found: s.save?.found,
    metrics: s.metrics,
    frames: s.frames,
  }
  steps.push(item)
  console.log(label, item.seconds, item.era, item.at, s.selected || '', s.audio)
  return s
}
const idle = () =>
  wait(
    () => {
      const s = window.veloraStatus()
      return s.onGround && Math.hypot(s.velocity[0], s.velocity[2]) < 0.045 && s.shift === 0
    },
    null,
    15000,
  )
async function axis(prop, to, { slow = false, run = true, jump = false, wide = 0.15 } = {}) {
  let state = await read()
  for (let pass = 0; pass < 8; pass++) {
    const gap = to - state.position[prop],
      sign = Math.sign(gap)
    if (Math.abs(gap) < wide) return
    // Walk the reference route with the normal follow camera. A held key
    // keeps its course. Each new one starts relative to the current view.
    const quarter = Math.PI / 2
    let turns = Math.round(state.yaw / quarter)
    if (Math.abs(state.yaw - turns * quarter) > 0.073) {
      // Re-centre only when the previous move ended part way through a turn.
      // No mouse input or injected camera state is needed.
      await press('Home')
      await wait(() => window.veloraStatus().yaw === 0)
      turns = 0
    }
    const goal = prop === 'z' ? (sign < 0 ? 0 : 2) : sign < 0 ? 1 : 3
    const key = ['w', 'a', 's', 'd'][(((goal - turns) % 4) + 4) % 4]
    const sprint = pass === 0 && run && !slow && Math.abs(gap) > 3.4
    const modifier = sprint ? 'Shift' : slow || pass ? 'x' : undefined
    const lead = sprint ? 0.197 : modifier ? 0.05 : 0.102
    if (modifier) await down(modifier)
    if (pass > 1 && Math.abs(gap) < 0.32) {
      // Short taps for fine alignment. A separate polling round trip can
      // overshoot by several paw lengths on a busy software renderer.
      try {
        await page.keyboard.press(key, { delay: Math.max(46, Math.round((Math.abs(gap) - 0.035) * 1060)) })
      } finally {
        if (modifier) await up(modifier)
      }
      await idle()
      state = await read()
      if (cfg.TRACE) console.log('tap', prop, to, JSON.stringify(state.position))
      continue
    }
    await down(key)
    if (!pass && jump) await press('Space')
    try {
      await wait(
        ({ prop, sign, to, lead }) => {
          const s = window.veloraStatus()
          return s.mode !== 'play' || s.fall > 0 || sign * (to - s.position[prop]) <= lead
        },
        { prop, sign, to, lead },
        Math.max(8000, Math.abs(gap) * (modifier === 'x' ? 2700 : 1400)),
      )
    } finally {
      await up(key)
      if (modifier) await up(modifier)
    }
    await idle()
    state = await read()
    if (cfg.TRACE) console.log('move', prop, to, JSON.stringify(state.position))
  }
  assert.ok(Math.abs(to - state.position[prop]) < wide * 1.5, `Missed ${prop}=${to}`)
}
const z = (value, opts) => axis('z', value, opts)
const x = (value, opts) => axis('x', value, opts)
async function act(id, flag) {
  await idle()
  if (flag === 'swap') {
    // The paws may stop while the last part of a turn is still easing out.
    // Wait in game time before comparing the exact heading across a crossing.
    await wait((start) => window.veloraStatus().time >= start + 0.45, (await read()).time)
  }
  const before = await read()
  assert.equal(before.selected, id)
  await press('e')
  const shift = before.save.era === 1926 ? 2126 : 1926
  if (flag === 'swap') {
    await wait((e) => {
      const s = window.veloraStatus()
      return s.save?.era === e && s.shift === 0
    }, shift)
    const after = await read()
    assert.equal(after.yaw, before.yaw)
    assert.ok(Math.abs(after.position.z - before.position.z) < 0.1)
  } else if (flag) {
    await wait(
      (f) => {
        const s = window.veloraStatus()
        return s.save.flags.includes(f) || s.save.found.includes(f)
      },
      flag,
      7000,
    )
  }
  if (flag !== 'together') await wait((t) => window.veloraStatus().time > t + 0.42, before.time)
  assert.equal((await read()).issue, undefined)
}
async function reload() {
  await press('Escape')
  await mode('pause')
  const before = await read()
  await page.reload()
  await mode('home')
  await page.click('#continue')
  await mode('play')
  await idle()
  const after = await read()
  assert.deepEqual(after.save, before.save)
  assert.deepEqual(after.position, before.save.place)
  assert.equal(after.audio, 'running')
}
const leap = { run: false, jump: true }
const fine = { wide: 0.062, run: false }
// Walk each branch using the same view, actions and load path as the main route.
async function loft() {
  await z(-8.84)
  await x(20.24)
  await act('lace', 'lace')
  await x(0)
  await z(-6.77)
  await x(-23.35)
  await z(-3.13)
  await act('chimes', 'chimes')
  await wait((t) => window.veloraStatus().time > t + 0.58, (await read()).time)
  await act('ribbon')
  await z(-7.12)
  await x(-21.51)
  await z(-8.31)
  await act('vane')
  await act('vane')
  await act('vane', 'vane')
  await z(-6.8)
  await x(-16.38)
  await act('roost', 'swap')
  await z(-8.31)
  await x(-21.51)
  assert.equal((await read()).selected, 'flock')
  await press('m')
  await wait(() => window.veloraStatus().save.flags.includes('flock'))
  await z(-7.2)
  await x(-24.13)
  await x(-26.56, leap)
  await x(-29.52)
  await act('feather', 'feather')
  await snap('extra-roost')
  await x(-26.52, fine)
  await x(-24.11, leap)
  await x(-16.38)
  await act('roost', 'swap')
  await z(-6.74)
  await x(0)
}
async function terminus() {
  await z(-26.2)
  await act('market', 'swap')
  await z(-30.95)
  await x(5.36)
  await z(-32.68)
  await act('fig', 'fig')
  await z(-30.95)
  await x(0)
  await z(-26.08, fine)
  await x(-17.3)
  await z(-29.48)
  await x(-19.1)
  await act('brake', 'brake')
  await x(-17.3)
  await z(-28)
  await act('depot', 'swap')
  await z(-29.42)
  await x(-19.1)
  await act('tram', 'tram')
  await snap('extra-tram')
  await x(-14.91)
  await z(-33.8)
  await x(-19)
  await z(-56.18)
  await x(-20.67)
  await act('ticket', 'ticket')
  await x(-19)
  await z(-33.8)
  await x(-14.91)
  await z(-26.12, fine)
  await x(0)
}
async function boathouse() {
  await x(27)
  await z(-42.3)
  await x(38)
  await z(-48.12)
  await x(39.15)
  await act('boat', 'boat')
  await snap('extra-mill')
  await x(38)
  await z(-42.3)
  await x(27)
  await z(-44.5)
  await x(18)
}
async function flowers() {
  await z(-72.6)
  await x(36)
  await z(-76.86)
  await x(38.91)
  await z(-80.21)
  await act('orchid', 'orchid')
  await snap('extra-orchid')
  await z(-76.85)
  await x(36, fine)
  await z(-72.6)
  await x(18)
  await z(-70)
}
async function aviary() {
  // Leave room for the planter beside the ramp, even after a late key release.
  await z(-69.5, fine)
  await x(-17)
  await z(-78.82)
  await x(-18.38)
  await act('letter', 'letter')
  await x(-17)
  await z(-76.23)
  await x(-1.32)
  await z(-69.8)
}
async function westBell() {
  await x(-10)
  await z(-113.6)
  await x(-12)
  await z(-125.32, fine)
  await act('meteor', 'meteor')
  await snap('extra-meteor')
  await z(-113.6)
  await x(-10)
  await z(-108.88)
  await x(-12)
}
async function eastBell() {
  await z(-108.88)
  await x(30.51)
  await x(33.2, leap)
  await x(36.75)
  await z(-109.74)
  await act('weight', 'weight')
  await z(-108.88)
  await x(33.2)
  await x(30.52, leap)
  await x(7)
  await z(-103.43)
}
async function playOutside() {
  const pause = async (dt) => wait((t) => window.veloraStatus().time >= t, (await read()).time + dt)
  await pause(1.05)
  await x(2.27, fine)
  await pause(0.65)
  assert.equal((await snap('shelf')).selected, 'spool-1')
  await press('e')
  await pause(0.245)
  await snap('tap')
  await pause(0.26)
  await snap('roll')
  await pause(0.95)
  const end = await snap('floor')
  assert.equal(end.spools[1].y, 0)
  assert.ok(end.spools[1].x < 1.6 && !end.spools[1].shelved)
  await x(0)
  await z(9)
  await snap('doorway')
  await z(10.43, { run: false })
  await snap('catflap')
  await z(11.71, { run: false })
  await pause(0.58)
  assert.equal((await snap('veranda')).selected, 'clockwork')
  await press('e')
  await pause(0.57)
  await snap('wound')
  assert.ok((await read()).mouse.running)
  await pause(1.35)
  await snap('mouse')
  await z(7, { run: false })
  await snap('back')
  await z(-1.47)
  await x(6.51, fine)
  await z(-2.62, fine)
  await pause(0.61)
  await snap('takeoff')
  async function longLeap(key) {
    await down(key)
    try {
      await press('Space')
      await pause(0.13)
      await press('Space')
      await wait(() => window.veloraStatus().longJump, null, 3000)
    } finally {
      await up(key)
    }
    await idle()
  }
  await press('Home')
  await longLeap('d')
  await pause(0.23)
  assert.ok((await snap('study')).position.x > 10.9)
  await z(-3.92, { run: false })
  await press('Home')
  await pause(0.53)
  assert.equal((await snap('plane')).selected, 'letter-ink')
  await press('e')
  await pause(0.46)
  assert.equal((await snap('glide')).flight, 'letter-ink')
  await pause(3.21)
  assert.equal((await snap('ink')).selected, 'letter-ink')
  await press('Home')
  await z(-2.62)
  await press('Home')
  await longLeap('a')
  assert.ok((await snap('home')).position.x < 7)

  await z(-1.48, fine)
  await x(0)
  await z(6.1, { run: false })
  await press('Home')
  assert.deepEqual((await read()).save.flags, [])
}

async function meetAtCounter(stall, gift, label, answer) {
  await idle()
  assert.equal((await read()).selected, stall)
  // The ticket clerk responds to a meow. The florist also accepts the action key.
  await press(stall === 'tickets' ? 'm' : 'e')
  await wait((id) => window.veloraStatus().counter?.stall === id, stall)
  await wait((id) => window.veloraStatus().selected === id, gift)
  await snap(label)
  const prompt = page.locator('#near span')
  assert.ok(await prompt.isVisible())
  assert.match(await prompt.innerText(), gift === 'fare' ? /Fahrkarte|ticket/ : /Blüte|flower/)
  await press('e')
  await wait(() => (window.veloraStatus().counter?.swat ?? 0) > 0.28)
  assert.ok((await page.locator('#toast').innerText()).includes(answer))
  await snap(label + '-swat')
  await wait(() => !window.veloraStatus().counter)
  assert.equal((await read()).selected, stall)
}

async function first() {
  await page.goto(url.href)
  await mode('home')
  assert.equal((await read()).audio, 'locked')
  assert.equal(await page.isVisible('#continue'), false)
  if (cfg.Q) {
    await page.click('[data-open=settings]')
    await page.selectOption('#pref-quality', cfg.Q)
    await page.click('#done')
  }
  await page.click('#start')
  await mode('play')
  await wait(() => window.veloraStatus().audio === 'running')
  assert.equal((await read()).options.follow, true)
  await snap('01-awake')
  if (extras) await playOutside()
  await z(4.2)
  await x(-1.35)
  await act('watch', 'watch')
  await x(0)
  await z(-4.45)
  await snap('02-workshop-roof')
  await z(-6.19, { run: false })
  assert.equal((await read()).selected, 'well')
  const firstBasin = (await read()).save.flags
  await press('m')
  await wait(() => window.veloraStatus().answer > 0)
  await snap('03-reflection')
  assert.deepEqual((await read()).save.flags, firstBasin)
  await wait(() => window.veloraStatus().answer === 0)
  if (extras) await loft()
  if (cfg.SEED_FIRST !== '1') {
    await act('well', 'swap')
    if (extras) {
      await z(-6.56)
      await x(-5.65)
      await z(-8.66)
      await act('nests', 'nests')
      await z(-6.54)
      await x(0)
    }
    await z(-10.93)
    await act('gap', 'gap')
    await snap('04-empty')
    await z(-7.3)
    await act('well', 'swap')
  } else {
    await z(-10.14, { run: false })
    await x(-2.2)
    await z(-11.98, { run: false })
    await press('Home')
    await meetAtCounter('flowers', 'blossom', '04-florist', cfg.EN ? 'mayor' : 'Bürgermeister')
    await z(-10.14, { run: false })
    await x(0)
    assert.equal((await read()).save.era, 1926)
  }
  await z(-10.71)
  await x(1.43)
  await act('seed', 'seed')
  if (cfg.SEED_FIRST === '1') {
    const seeded = await snap('04-seed')
    assert.ok(!seeded.save.flags.includes('gap'))
    await reload()
  }
  await x(4.33)
  await act('water', 'water')
  await wait((t) => window.veloraStatus().time >= t + 1.28, (await read()).time)
  await snap('05-sprout')
  await x(0)
  await z(-7.35)
  await act('well', 'swap')
  assert.ok((await snap('06-growth')).save.flags.includes('gap'))
  await z(-16.5)
  assert.equal((await read()).balance, true)
  await snap('07-branch')
  await z(-23.1)
  await snap('08-market')
  await press('f')
  await wait(() => window.veloraStatus().metrics.guideLights > 0)
  const lit = await snap('08-scent')
  assert.ok(lit.sniff > 0)
  const aim = page.locator('#pins .pin.aim:visible')
  assert.equal(await aim.count(), 1)
  assert.match(await aim.innerText(), cfg.EN ? /Cistern/i : /Zisterne/i)
  if (extras) await terminus()
}
async function gardens() {
  await z(-30.95)
  await x(18)
  await snap('09-arcade')
  await x(18.86, { run: false })
  await meetAtCounter('tickets', 'fare', '09-window', cfg.EN ? 'on foot' : 'zu Fuß')
  await x(18, { run: false })
  await z(-47.5)
  await act('mark', 'mark')
  await snap('10-dry')
  await z(-44.5)
  await act('cistern', 'swap')
  if (extras) await boathouse()
  await z(-46.96)
  await x(10.24)
  await act('west')
  await act('west')
  await x(25.71)
  await act('east')
  await act('east', 'sluice')
  await snap('11-spouts')
  await x(18)
  await z(-44.5)
  await act('cistern', 'swap')
  if (extras) {
    await x(9.37)
    await z(-40.17)
    await act('rain', 'rain')
    await z(-44.5)
    await x(18)
  }
  await x(20.35)
  await z(-51.5)
  await x(18)
  await snap('12-shore')
  for (const n of [-54.35, -58, -61.65, -65.1]) {
    await z(n, { run: false, jump: true })
    if (n === -58) await snap('13-water')
  }
  await z(-70)
  if (extras) await flowers()
  await act('glasshouse', 'swap')
  await z(-72.6)
  await x(36)
  await snap('14-glass')
  await z(-76.91)
  await act('prism', 'prism')
  await snap('15-prism')
  await reload()
  await snap('16-continue')
  await z(-72.6)
  await x(-4.3)
  await z(-73.51)
  await act('cached', 'cached')
  await snap('17-dovecote')
  await x(-1.33)
  await z(-69.8)
  if (extras) await aviary()
  await act('nest', 'swap')
  await z(-72.6)
  await x(-4.33)
  await z(-73.49)
  await act('retrieved', 'retrieved')
  await z(-72.6)
  await x(7)
  await z(-85.08)
  await x(4.71)
  await act('light', 'light')
  await x(7)
  await snap('18-light')
  if (extras) {
    await z(-84)
    await x(21)
    await z(-85.46)
    await x(22.55)
    await act('moth', 'moth')
    await x(21)
    await z(-84)
    await x(7)
  }
}
async function stars() {
  await z(-103.43)
  await act('summit', 'swap')
  await x(5.18)
  await act('score', 'score')
  await snap('19-score')
  await x(7)
  if (extras) await eastBell()
  await act('summit', 'swap')
  await z(-108.88)
  await x(26)
  await z(-109.85)
  await act('starbell')
  assert.equal((await read()).save.bells, 1)
  await snap('20-star')
  await z(-108.88)
  await x(-12)
  if (extras) await westBell()
  await z(-109.85)
  await act('moonbell')
  assert.equal((await read()).save.bells, 2)
  await snap('21-moon')
  await z(-108.88)
  await x(7)
  await z(-109.82)
  await act('sunbell', 'chord')
  await x(9)
  await z(-113.72)
  await x(7)
  await snap('22-stairs')
  await z(-129.4)
  await snap('23-oriel')
  await z(-133.08)
  await act('together', 'together')
  await mode('end')
  await wait(() => window.veloraStatus().finale >= 1.8)
  await snap('24-meeting')
  await wait(() => window.veloraStatus().finale >= 6.8)
  await snap('25-asleep')
  assert.match(
    await page.locator('#endword').innerText(),
    cfg.EN ? /Tayo saved her a spot/ : /Tayo hat ihr einen Platz freigehalten/,
  )
  await wait(() => window.veloraStatus().finale >= 11)
  await snap('26-light')
  await mode('pause')
  assert.equal((await read()).menu, 'finish')
  const postcard = page.locator('#menu-content .postcard')
  await postcard.locator('img').evaluate((picture) => picture.decode())
  assert.equal(await postcard.innerText(), cfg.EN ? 'Save postcard' : 'Postkarte speichern')
  const options = await page.locator('#menu-content .choices').boundingBox()
  if (page.viewportSize().width >= 1024 && page.viewportSize().height >= 600) {
    assert.ok(options && options.y + options.height <= page.viewportSize().height)
    assert.equal(
      await page.locator('#panel').evaluate((panel) => panel.scrollHeight <= panel.clientHeight + 1),
      true,
    )
  }
  await snap('27-ending')
  const [keepsake] = await Promise.all([page.waitForEvent('download'), postcard.click()])
  assert.equal(
    keepsake.suggestedFilename(),
    cfg.EN ? 'Velora-In-the-same-light.jpg' : 'Velora-Im-selben-Licht.jpg',
  )
  assert.equal(await keepsake.failure(), null)
  if (dir) await keepsake.saveAs(path.join(dir, keepsake.suggestedFilename()))
  await page.click('#explore')
  await mode('play')
  await idle()
  await press('r')
  await wait(() => window.veloraStatus().pose === 'sit')
  await wait((t) => window.veloraStatus().time >= t + 1.4, (await read()).time)
  await press('p')
  await mode('photo')
  const solo = await read()
  await page.locator('#duet').press('Enter')
  assert.equal(await page.getAttribute('#duet', 'aria-pressed'), 'true')
  assert.equal(await page.getAttribute('#portrait', 'aria-pressed'), 'true')
  await press('h')
  await wait((n) => window.veloraStatus().frames > n + 2, (await read()).frames)
  const duet = await snap('portrait')
  assert.equal(duet.mode, 'photo')
  assert.equal(duet.time, solo.time)
  assert.deepEqual(duet.save, solo.save)
  assert.notEqual(duet.yaw, solo.yaw)
  await press('h')
  await page.click('#duet')
  const restored = await read()
  for (const key of ['yaw', 'pitch', 'zoom', 'time', 'save', 'position'])
    assert.deepEqual(restored[key], solo[key])
  await page.click('#duet')
  await press('p')
  await mode('play')
  const playing = await read()
  for (const key of ['yaw', 'pitch', 'zoom', 'position']) assert.deepEqual(playing[key], solo[key])
  await z(-129.4)
  await act('oriel', 'swap')
  if (extras) {
    await x(10.43)
    await z(-138.12)
    await act('twins', 'twins')
    await z(-131.61)
    await x(7)
    await reload()
    const book = await read()
    assert.equal(book.save.found.length, 15)
    assert.equal(book.save.flags.length, 16)
    assert.equal(book.save.visited.length, 10)
    await press('j')
    await mode('pause')
    assert.equal(await postcard.count(), 1)
    await page.click('[data-map=city]')
    await snap('extra-complete')
    await press('Escape')
    await mode('play')
  }
  await z(-121.8)
  const s = await snap('28-after')
  assert.ok(s.save.flags.includes('together'))
  assert.equal(s.save.era, 1926)
  assert.equal(new Set(steps.map((a) => a.district)).size, 3)
}
try {
  await first()
  await gardens()
  await stars()
  assert.deepEqual(errors, [])
  assert.deepEqual(issues, [])
  const final = await read()
  const record = {
    site: url.href,
    version: final.version,
    commit: final.commit,
    browser: browser.browserType().name(),
    browserVersion: browser.version(),
    viewport: page.viewportSize(),
    startedAt: new Date(started).toISOString(),
    endedAt: new Date().toISOString(),
    extras,
    seedFirst: cfg.SEED_FIRST === '1',
    resources: [...resources].sort(),
    quality: final.options.quality,
    issues,
    errors,
    steps,
  }
  assert.equal(resources.has('/cats/1926.webp') && resources.has('/cats/2126.webp'), true)
  assert.equal(record.resources.filter((path) => path.endsWith('.glb')).length, 19)
  assert.equal(record.resources.filter((path) => path.endsWith('.hdr')).length, 2)
  if (cfg.REVISION) assert.equal(final.commit, cfg.REVISION)
  if (dir) await writeFile(path.join(dir, 'route.json'), JSON.stringify(record, null, 2))
  console.log(
    'PASS',
    browser.version(),
    url.origin,
    resources.size,
    'resources',
    final.version,
    final.commit || 'local',
  )
} catch (e) {
  console.error('At failure', JSON.stringify(await read().catch(() => ({}))), issues, errors)
  if (dir) await page.screenshot({ path: path.join(dir, 'failed.jpg') }).catch(() => {})
  throw e
} finally {
  await browser.close()
}
