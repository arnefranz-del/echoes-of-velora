import { still, type Stick } from '../core/motion'
import { clamp, mix } from '../core/types'
import './touch.css'

export type Command =
  | 'interact'
  | 'sniff'
  | 'meow'
  | 'rest'
  | 'photo'
  | 'pause'
  | 'journal'
  | 'capture'
  | 'homeView'
  | 'hide'
  | 'reset'
type Action = Command | 'jump'
type Mode = 'off' | 'play' | 'photo'
type TouchMode = 'auto' | 'on' | 'off'
type Device = 'desktop' | 'touch' | 'gamepad'
type Frame = Stick & { yaw: number; pitch: number; zoom: number }
type Point = { x: number; y: number }

const playing: Record<string, Action> = {
  KeyE: 'interact',
  KeyF: 'sniff',
  KeyM: 'meow',
  KeyR: 'rest',
  KeyJ: 'journal',
  KeyH: 'hide',
  Space: 'jump',
  Backspace: 'reset',
}
const camera: Record<string, Action> = { Enter: 'capture', NumpadEnter: 'capture', KeyH: 'hide' }
const common: Record<string, Action> = { KeyP: 'photo', Escape: 'pause', Home: 'homeView' }
const moving = new Set([
  'KeyW',
  'KeyS',
  'KeyA',
  'KeyD',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ShiftLeft',
  'ShiftRight',
  'ControlLeft',
  'ControlRight',
  'KeyX',
])
const playButtons: [number, Action][] = [
  [0, 'jump'],
  [1, 'meow'],
  [2, 'interact'],
  [3, 'sniff'],
  [4, 'rest'],
  [5, 'photo'],
  [8, 'journal'],
  [9, 'pause'],
  [11, 'homeView'],
]
const photoButtons: [number, Action][] = [
  [0, 'capture'],
  [1, 'photo'],
  [5, 'photo'],
  [8, 'hide'],
  [9, 'pause'],
  [11, 'homeView'],
]
const neutral = (): Frame => ({ ...still(), yaw: 0, pitch: 0, zoom: 0 })

export const controlLabels = {
  jump: ['Springen', 'Jump'],
  interact: ['Interagieren oder die Katze wechseln', 'Interact or switch cats'],
  sniff: ['Schnuppern', 'Sniff'],
  meow: ['Miauen', 'Meow'],
  rest: ['Ruhepose wechseln', 'Change resting pose'],
  move: [
    'Bewegen. Weiter nach außen ziehen, um schneller zu laufen.',
    'Move. Drag farther out to run faster.',
  ],
  sneak: ['Schleichen', 'Sneak'],
  walk: ['Gehen', 'Walk'],
  run: ['Rennen', 'Run'],
} as const
const icons = {
  // A springing arrow, paw, muzzle, calling cat and moon.
  jump: '<path d="M4 23h7m6 0h7M14 18V4M7.5 10.5 14 4l6.5 6.5M9 15v2.5m10-2.5v2.5"/>',
  interact:
    '<path d="M6.7 21c-1.6-2.8 2-5.3 3.3-7.5 2-3.1 6-3.1 8 0 1.4 2.2 4.9 4.7 3.3 7.5-1.6 3-4.3 1-7.3 1s-5.7 2-7.3-1Z"/><ellipse cx="10.1" cy="6.4" rx="2.1" ry="3" transform="rotate(-13 10.1 6.4)"/><ellipse cx="17.9" cy="6.4" rx="2.1" ry="3" transform="rotate(13 17.9 6.4)"/><ellipse cx="4.3" cy="11.5" rx="1.8" ry="2.7" transform="rotate(-24 4.3 11.5)"/><ellipse cx="23.7" cy="11.5" rx="1.8" ry="2.7" transform="rotate(24 23.7 11.5)"/>',
  sniff:
    '<path d="M10 10q4-1.5 8 0l-4 4-4-4ZM14 14v2m-5 1q3 2 5-1 2 3 5 1M8 13l-6-2m6 5-6 2m18-5 6-2m-6 5 6 2M12 6q-2-2 0-4m4 4q2-2 0-4M11 21q3 3 6 0"/>',
  meow: '<path d="M4 13 3 6l5 3q3-1 6 0l5-3-1 7c2 6-2 10-7 10S2 19 4 13ZM7 14l2 .5m4 0 2-.5m7-3q3 3 0 6m2-9q5 6 0 12"/><ellipse cx="11" cy="18.2" rx="1.7" ry="1.4"/>',
  rest: '<path d="M23 18.5A11 11 0 0 1 9.5 5 10.4 10.4 0 1 0 23 18.5ZM19 3l1.5 4.5L25 9l-4.5 1.5L19 15l-1.5-4.5L13 9l4.5-1.5L19 3Z"/>',
}
type TouchButton = keyof typeof icons
const face = (shape: string) => `<svg viewBox="0 0 28 28" aria-hidden="true" focusable="false">${shape}</svg>`
export const touchIcon = (id: TouchButton) => face(icons[id])
const plate = `
  <div class="v-stick" data-control="move" role="group">
    <svg viewBox="0 0 120 120" class="v-dial" aria-hidden="true" focusable="false">
      <circle cx="60" cy="60" r="52" stroke-dasharray="0.5 6.3"/>
      <circle cx="60" cy="60" r="42" stroke-dasharray="1 6.3"/>
      <path d="m55 13 5-6 5 6m-10 94 5 6 5-6M13 55l-6 5 6 5m94-10 6 5-6 5"/>
    </svg>
    <div class="v-grip" aria-hidden="true">${face('<path d="m14 4 2.3 7.7L24 14l-7.7 2.3L14 24l-2.3-7.7L4 14l7.7-2.3L14 4Z"/>')}</div>
    <span class="v-pace" aria-hidden="true"></span>
  </div>
  <div class="v-paws">
    ${(Object.keys(icons) as TouchButton[]).map((id) => `<button type="button" class="v-paw" data-control="${id}">${touchIcon(id)}</button>`).join('')}
  </div>`

/** Ignore drift without losing the full reach of a circular thumbstick. */
function radial(x: number, y: number, dead: number): Point {
  const magnitude = Math.hypot(x, y)
  if (magnitude <= dead) return { x: 0, y: 0 }
  const scale = (Math.min(1, magnitude) - dead) / (1 - dead) / magnitude
  return { x: x * scale, y: y * scale }
}

function standardPad() {
  try {
    return navigator.getGamepads?.().find((pad) => pad?.connected && pad.mapping === 'standard') ?? null
  } catch {
    // A Permissions Policy may disable Gamepad even on a secure origin.
    return null
  }
}

function buttons(pad: Gamepad | null) {
  let bits = 0
  if (pad) {
    for (let i = 0; i < Math.min(pad.buttons.length, 16); i++) {
      if (pad.buttons[i]?.pressed || pad.buttons[i]?.value > 0.52) bits |= 1 << i
    }
  }
  return bits
}

// A stick must return towards centre before it can claim the prompts again.
// The two thresholds keep slight drift and a held stick from overriding keys.
function deflected(pad: Gamepad | null, held = 0) {
  if (!pad) return 0
  let bits = 0
  for (let i = 0; i < 2; i++) {
    const magnitude = Math.hypot(pad.axes[2 * i] ?? 0, pad.axes[2 * i + 1] ?? 0)
    if (magnitude > (held & (1 << i) ? 0.2 : 0.32)) bits |= 1 << i
  }
  return bits
}

export class Controls {
  sensitivity = 1
  invertY = false
  private phase: Mode = 'off'
  private touch: TouchMode = 'auto'
  private device?: Device
  private lastLocal?: 'desktop' | 'touch'
  private sticks = 0
  private shown = false
  private disposed = false
  private focused = true
  private lang = -1
  private keys = new Set<string>()
  private jump?: Pick<Stick, 'x' | 'forward'>
  private second = 0
  private pressedLastFrame = false
  private previous = 0
  private look = new Map<number, Point>()
  private held = new Map<number, HTMLElement>()
  private stick = still()
  private finger: number | null = null
  private origin = { x: 0, y: 0, r: 1 }
  private yaw = 0
  private pitch = 0
  private zoom = 0
  private dial: HTMLElement
  private grip: HTMLElement
  private speed: HTMLElement
  private media = matchMedia('(pointer: coarse)')
  private abort = new AbortController()
  private language: MutationObserver
  private originalAction: string

  constructor(
    private canvas: HTMLCanvasElement,
    private host: HTMLElement,
    private action: (id: Command) => void,
  ) {
    this.originalAction = canvas.style.touchAction
    canvas.style.touchAction = 'none'
    host.classList.add('v-touch')
    host.innerHTML = plate
    this.dial = host.querySelector('.v-stick')!
    this.grip = host.querySelector('.v-grip')!
    this.speed = host.querySelector('.v-pace')!
    this.sync()
    const signal = this.abort.signal
    this.media.addEventListener('change', this.sync, { signal })
    this.language = new MutationObserver(this.sync)
    this.language.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] })
    window.addEventListener('keydown', this.keyDown, { signal })
    window.addEventListener('keyup', (e) => this.keys.delete(e.code), { signal })
    window.addEventListener(
      'blur',
      () => {
        this.focused = false
        this.reset()
      },
      { signal },
    )
    window.addEventListener(
      'focus',
      () => {
        this.focused = true
        this.rememberPad()
      },
      { signal },
    )
    window.addEventListener('pagehide', () => this.reset(), { signal })
    window.addEventListener(
      'pageshow',
      () => {
        this.focused = document.hasFocus()
        this.reset()
      },
      { signal },
    )
    window.addEventListener(
      'resize',
      () => {
        // A rotation moves the dial's centre. Discard its old coordinate frame.
        if (this.held.size || this.look.size) this.reset()
      },
      { signal },
    )
    document.addEventListener(
      'visibilitychange',
      () => {
        this.focused = document.hasFocus()
        this.reset()
      },
      { signal },
    )
    // On hybrid devices Start and Resume can be the first indication of a switch.
    window.addEventListener(
      'pointerdown',
      (e) => {
        if (e.defaultPrevented || e.button !== 0) return
        if (e.pointerType === 'touch') this.use('touch')
        else if (e.pointerType === 'mouse') this.use('desktop')
      },
      { signal },
    )
    window.addEventListener('pointermove', this.move, { signal, passive: false })
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
      window.addEventListener(event, this.end, { signal })
    }
    canvas.addEventListener('pointerdown', this.beginLook, { signal })
    canvas.addEventListener(
      'contextmenu',
      (e) => {
        if (this.phase !== 'off') e.preventDefault()
      },
      { signal },
    )
    canvas.addEventListener('wheel', this.wheel, { signal, passive: false })
    host.addEventListener('pointerdown', this.beginControl, { signal })
    host.addEventListener('contextmenu', (e) => e.preventDefault(), { signal })
    host.addEventListener(
      'click',
      (event) => {
        // Pointer actions fire immediately. Preserve native keyboard/AT activation.
        if (this.shown && event.detail === 0) {
          const button = (event.target as Element).closest<HTMLElement>('button[data-control]')
          if (button) this.press(button.dataset.control as TouchButton)
        }
      },
      { signal },
    )
  }

  get touched() {
    return this.shown
  }
  get looking() {
    return this.look.size > 0
  }
  get gamepad() {
    return !this.disposed && this.device === 'gamepad'
  }

  private use(device: Device | undefined) {
    if (this.device === device) return
    this.device = device
    if (device !== 'gamepad') this.lastLocal = device
    this.sync()
  }

  private rememberPad() {
    const pad = standardPad()
    this.previous = buttons(pad)
    this.sticks = deflected(pad)
    if (!pad && this.device === 'gamepad') this.use(this.lastLocal)
  }

  mode(phase: Mode, touch: TouchMode) {
    if (this.disposed) return
    if (phase !== this.phase || touch !== this.touch) this.reset()
    this.phase = phase
    this.touch = touch
    this.sync()
  }

  private sync = () => {
    const lang = document.documentElement.lang.toLowerCase().startsWith('en') ? 1 : 0
    if (lang !== this.lang) {
      this.lang = lang
      this.host.querySelectorAll<HTMLElement>('[data-control]').forEach((element) => {
        const text = controlLabels[element.dataset.control as keyof typeof controlLabels][lang]
        element.setAttribute('aria-label', text)
        element.title = text
      })
    }
    const coarse = this.held.size > 0 || (this.device ? this.device === 'touch' : this.media.matches)
    this.shown = this.phase === 'play' && (this.touch === 'on' || (this.touch === 'auto' && coarse))
    this.host.hidden = !this.shown
    if (!this.shown) this.center()
  }

  private direction() {
    const key = (code: string) => Number(this.keys.has(code))
    return {
      x: key('KeyD') - key('KeyA') + key('ArrowRight') - key('ArrowLeft') + this.stick.x,
      forward: key('KeyW') - key('KeyS') + key('ArrowUp') - key('ArrowDown') + this.stick.forward,
    }
  }

  private press(id: Action) {
    if (id === 'jump') {
      // Preserve two distinct press/release cycles even if a slow frame
      // prevented a sample between taps. Never synthesize one from a hold.
      if (this.jump || this.pressedLastFrame) this.second = 0.125
      else this.jump = this.direction()
    } else this.action(id)
  }

  private keyDown = (e: KeyboardEvent) => {
    if (e.isComposing || e.metaKey || e.altKey) return
    if (this.phase === 'off') {
      if (!e.repeat && !e.ctrlKey && ['Enter', 'NumpadEnter', 'Space', 'Escape', 'KeyJ'].includes(e.code))
        this.use('desktop')
      return
    }
    if (e.defaultPrevented) return
    const target = e.target instanceof Element ? e.target : null
    if (
      target?.closest('input,textarea,select,[contenteditable="true"]') &&
      !(this.phase === 'photo' && ['Escape', 'KeyP', 'KeyH', 'Enter'].includes(e.code))
    )
      return
    if (['Enter', 'NumpadEnter', 'Space'].includes(e.code) && target?.closest('button,a[href],summary'))
      return
    const move = this.phase === 'play' && moving.has(e.code)
    // Keep platform shortcuts available, especially on a settings or menu screen.
    if (e.ctrlKey && !move && e.code !== 'Space') return
    const action = common[e.code] ?? (this.phase === 'photo' ? camera : playing)[e.code]
    if (!action && !move && e.code !== 'KeyQ' && e.code !== 'KeyC') return
    e.preventDefault()
    if (e.repeat || this.keys.has(e.code)) return
    this.use('desktop')
    this.keys.add(e.code)
    if (action) this.press(action)
  }

  private beginControl = (e: PointerEvent) => {
    if (!this.shown || e.button !== 0) return
    const button = (e.target as Element).closest<HTMLElement>('[data-control]')
    if (!button) return
    this.use('touch')
    this.focused = true
    e.preventDefault()
    if ([...this.held.values()].includes(button)) return
    this.held.set(e.pointerId, button)
    button.classList.add('v-pressed')
    this.capture(button, e.pointerId)
    if (button === this.dial) {
      const box = button.getBoundingClientRect()
      this.origin = { x: box.x + box.width / 2, y: box.y + box.height / 2, r: box.width * 0.485 }
      this.finger = e.pointerId
      this.steer(e)
    } else this.press(button.dataset.control as TouchButton)
  }

  private beginLook = (e: PointerEvent) => {
    if (this.phase === 'off' || (e.button !== 0 && e.button !== 2)) return
    this.focused = true
    e.preventDefault()
    if (this.look.size >= 2) return
    // preventDefault stops the browser from restoring focus after a slider.
    // Once the player drags the scene, Q, C and Home belong to the camera.
    if (document.activeElement !== this.canvas) this.canvas.focus({ preventScroll: true })
    this.use(e.pointerType === 'touch' ? 'touch' : 'desktop')
    this.look.set(e.pointerId, { x: e.clientX, y: e.clientY })
    this.capture(this.canvas, e.pointerId)
  }

  private capture(target: HTMLElement, id: number) {
    // Window listeners still handle release if a pointer ended in the same frame.
    try {
      target.setPointerCapture(id)
    } catch {
      /* pointer is no longer active */
    }
  }

  private wheel = (e: WheelEvent) => {
    if (this.phase === 'off') return
    e.preventDefault()
    if (e.deltaY) this.use('desktop')
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1
    this.zoom += clamp(e.deltaY * unit * (e.ctrlKey ? 0.019 : 0.0046), -1.25, 1.25)
  }

  private move = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && e.buttons === 0) {
      this.end(e)
      return
    }
    if (this.finger === e.pointerId) {
      this.steer(e)
      return
    }
    const last = this.look.get(e.pointerId)
    if (!last) return
    if (e.cancelable) e.preventDefault()
    const dx = e.clientX - last.x,
      dy = e.clientY - last.y
    if (this.look.size === 2) {
      const [a, b] = this.look.values()
      const other = last === a ? b : a
      const old = Math.hypot(last.x - other.x, last.y - other.y)
      const now = Math.hypot(e.clientX - other.x, e.clientY - other.y)
      this.zoom += (old - now) * 0.017
    } else {
      const scale =
        e.pointerType === 'touch' ? 3.2 / clamp(Math.min(innerHeight, innerWidth), 320, 900) : 0.0048
      this.yaw -= dx * scale
      this.pitch += dy * scale * 0.76
    }
    last.x = e.clientX
    last.y = e.clientY
  }

  private steer(e: PointerEvent) {
    const { x, y, r } = this.origin
    if (r <= 0) return
    const p = radial((e.clientX - x) / r, (e.clientY - y) / r, 0.11)
    const n = Math.hypot(p.x, p.y)
    // Remap each ring to Motion's speed so crossing a ring never slows the cat.
    const sneak = n > 0 && n < 0.3,
      run = n > 0.76
    const magnitude =
      n < 0.3 ? n / 0.3 : run ? mix(2.15 / 4.65, 1, (n - 0.76) / 0.24) : mix(0.76 / 2.15, 1, (n - 0.3) / 0.46)
    const scale = n ? magnitude / n : 0
    this.stick = { x: p.x * scale, forward: -p.y * scale, run, sneak, jump: false }
    this.grip.style.transform = `translate(${p.x * r * 0.74}px,${p.y * r * 0.74}px)`
    const gait = n ? (run ? 'run' : sneak ? 'sneak' : 'walk') : ''
    if (this.dial.dataset.gait !== gait) {
      this.dial.dataset.gait = gait
      this.speed.textContent = gait ? controlLabels[gait][this.lang] : ''
    }
  }

  private center() {
    this.stick = still()
    this.finger = null
    this.dial.dataset.gait = ''
    this.speed.textContent = ''
    this.grip.style.transform = ''
  }

  private end = (e: PointerEvent) => {
    const id = e.pointerId
    this.look.delete(id)
    this.held.get(id)?.classList.remove('v-pressed')
    if (this.held.delete(id) && this.held.size === 0) this.sync()
    if (this.finger === id) this.center()
  }

  sample(dt: number): Frame {
    if (this.phase === 'off' || !this.focused || document.hidden) return neutral()
    const pad = standardPad()
    const down = buttons(pad)
    const edge = down & ~this.previous
    const sticks = deflected(pad, this.sticks)
    if (edge || sticks & ~this.sticks) this.use('gamepad')
    else if (!pad && this.device === 'gamepad') this.use(this.lastLocal)
    this.sticks = sticks
    this.previous = down
    for (const [index, command] of this.phase === 'photo' ? photoButtons : playButtons) {
      if (edge & (1 << index)) {
        const phase: Mode = this.phase
        this.press(command)
        if (phase !== this.phase) return neutral()
      }
    }
    const key = (code: string) => Number(this.keys.has(code))
    const button = (id: number) => Number(!!(down & (1 << id)))
    const axis = (i: number) => pad?.axes[i] ?? 0
    const left = radial(axis(0), axis(1), 0.17)
    const right = radial(axis(2), axis(3), 0.15)
    const sec = clamp(dt, 0, 0.1)
    const cameraSpeed = 2.65 * sec * Math.hypot(right.x, right.y) ** 0.48
    const frame = neutral()
    frame.yaw =
      (this.yaw + (key('KeyQ') - key('KeyC')) * 2.15 * sec - right.x * cameraSpeed) * this.sensitivity
    frame.pitch = (this.pitch + right.y * cameraSpeed * 0.74) * this.sensitivity
    if (this.invertY && frame.pitch) frame.pitch = -frame.pitch
    frame.zoom = clamp(this.zoom, -3, 3)
    if (this.phase === 'play') {
      const direction = this.direction()
      frame.x = direction.x + button(15) - button(14) + left.x
      frame.forward = direction.forward + button(12) - button(13) - left.y
      // A quick two-key tap can start and finish within a slow frame.
      if (this.jump && !frame.x && !frame.forward) Object.assign(frame, this.jump)
      const magnitude = Math.max(1, Math.hypot(frame.x, frame.forward))
      frame.x /= magnitude
      frame.forward /= magnitude
      frame.sneak = !!(
        key('ControlLeft') ||
        key('ControlRight') ||
        key('KeyX') ||
        button(6) ||
        this.stick.sneak
      )
      frame.run = !frame.sneak && !!(key('ShiftLeft') || key('ShiftRight') || button(7) || this.stick.run)
      frame.jump = !!this.jump
      if (!this.jump && this.second > 0) {
        this.second = Math.max(0, this.second - sec)
        frame.jump = this.second === 0
      }
    } else {
      frame.zoom += (button(6) - button(7)) * sec * 3.2
    }
    this.pressedLastFrame = frame.jump
    this.jump = undefined
    this.yaw = this.pitch = this.zoom = 0
    return frame
  }

  reset() {
    this.keys.clear()
    this.pressedLastFrame = false
    this.second = 0
    this.jump = undefined
    this.yaw = this.pitch = this.zoom = 0
    this.rememberPad()
    for (const [id, button] of this.held) {
      button.classList.remove('v-pressed')
      if (button.hasPointerCapture(id)) button.releasePointerCapture(id)
    }
    for (const id of this.look.keys()) {
      if (this.canvas.hasPointerCapture(id)) this.canvas.releasePointerCapture(id)
    }
    this.look.clear()
    this.held.clear()
    this.center()
    this.sync()
  }

  dispose() {
    if (this.disposed) return
    this.mode('off', 'off')
    this.disposed = true
    this.abort.abort()
    this.language.disconnect()
    this.host.classList.remove('v-touch')
    this.host.replaceChildren()
    this.canvas.style.touchAction = this.originalAction
  }
}
