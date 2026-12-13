import { strict as assert } from 'node:assert'
import { createRequire } from 'node:module'
import test from 'node:test'
import type { Command } from '../src/ui/input'

// Exercise actual event listeners and frame sampling without a browser or physical pad.
test('Control prompts follow deliberate input across devices and menus', (t) => {
  const require = createRequire(import.meta.url)
  const oldCSS = require.extensions['.css']
  require.extensions['.css'] = () => {}
  t.after(() => {
    if (oldCSS) require.extensions['.css'] = oldCSS
    else delete require.extensions['.css']
  })
  const { Controls } = require('../src/ui/input.ts') as typeof import('../src/ui/input')
  const pad = {
    mapping: 'standard',
    connected: true,
    axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })),
  }
  class Surface extends EventTarget {
    style = {}
    dataset = {}
    classList = { add() {}, remove() {} }
    querySelector() {
      return new Surface()
    }
    querySelectorAll() {
      return []
    }
    focus() {}
    setPointerCapture() {}
    hasPointerCapture() {
      return false
    }
    replaceChildren() {}
  }
  const screen = new EventTarget(),
    canvas = new Surface(),
    touch = new Surface()
  const media = Object.assign(new EventTarget(), { matches: false })
  const globals = {
    window: screen,
    document: Object.assign(new EventTarget(), { documentElement: { lang: 'de' }, hasFocus: () => true }),
    navigator: { getGamepads: () => [pad] },
    Element: Surface,
    MutationObserver: class {
      observe() {}
      disconnect() {}
    },
    matchMedia: () => media,
  }
  for (const [key, value] of Object.entries(globals)) {
    const before = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { value, configurable: true })
    t.after(() => {
      if (before) Object.defineProperty(globalThis, key, before)
      else Reflect.deleteProperty(globalThis, key)
    })
  }
  const actions: Command[] = []
  const controls = new Controls(
    canvas as unknown as HTMLCanvasElement,
    touch as unknown as HTMLElement,
    (action) => actions.push(action),
  )
  function event(node: EventTarget, type: string, data: object = {}) {
    node.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), data))
  }
  const sample = () => controls.sample(1 / 60)
  const tap = (pointerType: string) => {
    event(canvas, 'pointerdown', { button: 0, pointerType, pointerId: 3, clientX: 40, clientY: 10 })
    event(screen, 'pointerup', { pointerId: 3 })
  }
  function keyboard(code: string) {
    event(screen, 'keydown', { code })
    event(screen, 'keyup', { code })
  }
  function check(device: 'gamepad' | 'touch' | 'desktop') {
    sample()
    assert.equal(controls.gamepad, device === 'gamepad')
    assert.equal(controls.touched, device === 'touch')
  }
  controls.mode('play', 'auto')
  check('desktop')
  for (const value of [0.08, -0.14, 0.18, -0.21, 0.12]) {
    pad.axes[0] = value
    check('desktop')
  }
  pad.axes[0] = 0.8
  check('gamepad')
  event(screen, 'pointermove', { pointerType: 'mouse', buttons: 0, clientX: 1, clientY: 1 })
  check('gamepad')
  keyboard('KeyE')
  check('desktop') // held stick
  assert.deepEqual(actions, ['interact'])
  for (const value of [0.27, 0.4]) {
    pad.axes[0] = value
    check('desktop') // slight movement without a return to centre
  }
  pad.axes[0] = 0
  sample()
  pad.axes[2] = -0.8
  check('gamepad')
  tap('mouse')
  check('desktop')
  pad.buttons[2].pressed = true
  check('gamepad')
  assert.deepEqual(actions, ['interact', 'interact'])
  tap('touch')
  check('touch') // held button
  controls.mode('photo', 'auto')
  assert.ok(!controls.touched)
  controls.mode('off', 'auto')
  controls.mode('play', 'auto')
  check('touch')
  keyboard('KeyW')
  check('desktop')
  pad.buttons[2].pressed = false
  pad.axes[2] = 0
  sample()
  pad.buttons[2].pressed = true
  check('gamepad')
  event(canvas, 'wheel', { deltaY: 12, deltaMode: 0 })
  check('desktop')
  tap('touch')
  check('touch')
  pad.axes[1] = 0.9
  check('gamepad')
  pad.connected = false
  check('touch') // restore the last local input, even with a fine primary pointer
  controls.mode('off', 'auto')
  event(screen, 'pointerdown', { button: 0, pointerType: 'mouse' })
  controls.mode('play', 'auto')
  check('desktop')
  controls.mode('off', 'auto')
  event(screen, 'pointerdown', { button: 0, pointerType: 'touch' })
  controls.mode('play', 'auto')
  check('touch')
  media.matches = true
  controls.mode('off', 'auto')
  keyboard('Enter') // activate Resume on a tablet with an attached keyboard
  controls.mode('play', 'auto')
  check('desktop')
  controls.mode('play', 'on')
  keyboard('KeyE')
  assert.ok(controls.touched)
  controls.mode('play', 'off')
  tap('touch')
  assert.ok(!controls.touched)
  controls.dispose()
})
