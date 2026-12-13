/**
 * Real Chromium tab visibility. Run with node tests/visibility.mjs or CHROME=1
 * for installed Chrome. Playwright's ordinary tab sessions force pages active,
 * so this check drives a new, disposable browser over its private CDP pipe.
 */
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { chromium } from 'playwright'

const site = new URL('/play/', process.env.SITE || 'http://127.0.0.1:4173')
const local = ['127.0.0.1', 'localhost', '[::1]'].includes(site.hostname)
const software =
  local ||
  (process.env.SWIFTSHADER === '1' && site.origin === 'https://echoes-of-velora.kitchen-build.workers.dev')
const installed = {
  darwin: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  linux: 'google-chrome',
  win32: join(
    process.env.PROGRAMFILES || 'C:\\Program Files',
    'Google',
    'Chrome',
    'Application',
    'chrome.exe',
  ),
}
const executable = process.env.CHROME === '1' ? installed[process.platform] : process.env.CHROME
const profile = await mkdtemp(join(tmpdir(), 'velora-visibility-'))
const browser = spawn(
  executable || chromium.executablePath(),
  [
    '--user-data-dir=' + profile,
    '--headless=new',
    '--remote-debugging-pipe',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-background-networking',
    '--disable-default-apps',
    '--disable-component-update',
    '--disable-extensions',
    '--disable-sync',
    '--mute-audio',
    '--autoplay-policy=document-user-activation-required',
    '--window-size=740,530',
    // Headless CI can lack a hardware context. Never change a user's profile.
    ...(software ? ['--use-angle=swiftshader'] : []),
    'about:blank',
  ],
  { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] },
)

// Each CDP message on the pipe is one zero-terminated JSON string. No network
// debugging listener, existing browser, persistent profile or injected script.
const pending = new Map()
let next = 0,
  buffered = ''
const closed = new Promise((resolve) => browser.once('close', resolve))
function stop(error) {
  for (const job of pending.values()) job.reject(error)
  pending.clear()
}
browser.on('error', stop)
browser.on('exit', (code) => stop(Error('Chrome exited with code ' + code)))
browser.stdio[3].on('error', stop)
browser.stdio[4].setEncoding('utf8').on('data', (data) => {
  const lines = (buffered + data).split('\0')
  buffered = lines.pop()
  for (const line of lines) {
    const msg = JSON.parse(line),
      job = pending.get(msg.id)
    if (!job) continue
    pending.delete(msg.id)
    if (msg.error) job.reject(Error(msg.error.message))
    else job.resolve(msg.result)
  }
})
async function send(method, params = {}, sessionId) {
  const id = ++next
  const job = Promise.withResolvers()
  pending.set(id, job)
  const timer = setTimeout(() => job.reject(Error('Chrome timeout ' + method)), 90000)
  try {
    browser.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + '\0')
    return await job.promise
  } finally {
    clearTimeout(timer)
    pending.delete(id)
  }
}

async function check() {
  const { product } = await send('Browser.getVersion')
  const { targetInfos } = await send('Target.getTargets')
  const first =
    targetInfos.find((t) => t.type === 'page') ?? (await send('Target.createTarget', { url: 'about:blank' }))
  const active = { targetId: first.targetId }
  const { sessionId } = await send('Target.attachToTarget', { ...active, flatten: true })
  const tab = (method, params) => send(method, params, sessionId)
  const other = await send('Target.createTarget', { url: 'about:blank', background: true, newWindow: false })
  const windowFor = async (t) => (await send('Browser.getWindowForTarget', t)).windowId
  assert.equal(await windowFor(active), await windowFor(other), 'Both tabs must share a window')

  async function until(label, check, timeout = 90000) {
    const end = Date.now() + timeout
    let state
    do {
      const { result, exceptionDetails } = await tab('Runtime.evaluate', {
        expression: '({ visibility: document.visibilityState, game: window.veloraStatus?.() })',
        returnByValue: true,
      })
      assert.equal(exceptionDetails, undefined)
      state = result.value
      if (state.game?.mode === 'failed') throw Error('The game failed to load. Check WebGL 2 support.')
      if (check(state)) return state.game
      await delay(120)
    } while (Date.now() < end)
    console.error('Last browser snapshot', state)
    throw Error('Timed out waiting for ' + label)
  }
  async function click(selector) {
    const { root } = await tab('DOM.getDocument', { depth: 0 })
    const { nodeId } = await tab('DOM.querySelector', { nodeId: root.nodeId, selector })
    assert.ok(nodeId, selector)
    const {
      model: { border },
    } = await tab('DOM.getBoxModel', { nodeId })
    const middle = {
      x: (border[0] + border[4]) / 2,
      y: (border[1] + border[5]) / 2,
      button: 'left',
      clickCount: 1,
    }
    await tab('Input.dispatchMouseEvent', { ...middle, type: 'mousePressed', buttons: 1 })
    await tab('Input.dispatchMouseEvent', { ...middle, type: 'mouseReleased', buttons: 0 })
  }
  const activate = (t) => send('Target.activateTarget', t)
  await activate(other)
  await until('hidden blank tab', (s) => s.visibility === 'hidden', 5000)
  await activate(active)
  await until('visible blank tab', (s) => s.visibility === 'visible', 5000)
  console.log(
    product,
    site.origin,
    software ? 'SwiftShader requested' : 'system graphics',
    'blank tab visibility passed',
  )

  const navigation = await tab('Page.navigate', { url: site.href })
  assert.equal(navigation.errorText, undefined)
  await until('home', (s) => s.game?.mode === 'home')
  await click('#start')
  const ready = await until(
    'active play',
    ({ game }) => game?.mode === 'play' && game.audio === 'running' && game.frames >= 3,
    180000,
  )
  console.log(
    'Playing',
    ready.version,
    ready.commit || 'local',
    'at frame',
    ready.frames,
    'audio',
    ready.audio,
  )
  await activate(other)
  const paused = await until(
    'automatic pause',
    ({ visibility, game }) => visibility === 'hidden' && game.mode === 'pause' && game.audio === 'suspended',
  )
  assert.equal(paused.menu, 'pause')
  console.log('Background tab hidden, pause menu open, audio suspended at frame', paused.frames)
  await delay(500)
  await activate(active)
  const back = await until('tab foreground', (s) => s.visibility === 'visible')
  assert.equal(back.mode, 'pause')
  assert.equal(back.audio, 'suspended')
  assert.equal(back.frames, paused.frames)
  assert.equal(back.time, paused.time)
  await click('#resume')
  const live = await until(
    'manual resume',
    ({ game }) =>
      game.mode === 'play' && game.audio === 'running' && game.frames > back.frames && game.time > back.time,
  )
  assert.deepEqual(live.warnings, [])
  assert.equal(live.issue, undefined)
  console.log(
    'PASS returned paused at frame',
    back.frames,
    'resumed at frame',
    live.frames,
    'audio',
    live.audio,
  )
}

try {
  await check()
} finally {
  if (browser.pid && browser.exitCode === null) {
    const shutdown = setTimeout(() => browser.kill('SIGKILL'), 5000)
    try {
      await send('Browser.close').catch(() => {})
      await closed
    } finally {
      clearTimeout(shutdown)
    }
  }
  await rm(profile, { recursive: true, force: true, maxRetries: 3 })
}
