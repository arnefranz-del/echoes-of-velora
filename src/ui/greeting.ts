import { GreetingVoice } from '../audio/greeting'
import { bird, Flight, flightLength } from '../render/portraits/flight'
import { Head } from '../render/portraits/head'
import { Foreleg } from '../render/portraits/paw'
import { portraits, type Picture, type Cat } from '../render/portraits/poses'
import { Response, spot, type Spot } from '../render/portraits/response'
import { Tail } from '../render/portraits/tail'
import { WIDTH, HEIGHT } from '../render/portraits/surface'
import type { Options } from '../core/storage'
import './greeting.css'

class Visitor {
  head?: Head
  paw?: Foreleg
  tail?: Tail
  warming = false
  button = document.createElement('button')
  response: Response
  constructor(
    readonly layer: HTMLElement,
    readonly photo: HTMLImageElement,
    readonly cat: Cat,
  ) {
    const b = this.button
    b.type = 'button'
    b.className = 'greeting-action'
    const {
      skull: [x, y],
      radius: r,
    } = cat
    b.style.cssText = `left:${x - r}px;top:${y - r}px;width:${2 * r}px;height:${2 * r}px`
    b.setAttribute(
      'aria-label',
      document.documentElement.lang === 'en' ? 'Pet ' + cat.name : cat.name + ' streicheln',
    )
    this.layer.append(b)
    this.response = new Response(cat, performance.now() / 1000)
  }
  face() {
    return (this.head ??= new Head(this.layer, this.photo, this.cat))
  }
  leg() {
    return (this.paw ??= new Foreleg(this.layer, this.photo, this.cat))
  }
  render(now: number) {
    const r = this.response
    const { changed, wake } = r.step(now)
    const p = r.pose
    if (changed) {
      if (
        !p.focus &&
        !p.lean &&
        !p.listen &&
        !p.cock &&
        !p.calling &&
        !p.wink &&
        !p.eyesX &&
        !p.eyesY &&
        !p.x &&
        !p.y
      )
        this.head?.hide()
      else this.face().draw(p)
    }
    if (r.lift > 0.005) this.leg().draw(r.lift, r.bat, ...r.aim)
    else this.paw?.hide()
    if (r.tail > 0 && r.tail < 1)
      (this.tail ??= new Tail(this.layer, this.photo, this.cat)).draw(r.tail, this.cat.side)
    else this.tail?.hide()
    return wake
  }
}

// The same code mounts on the site and in the title menu. Only the latter
// knows about in-game settings. No scene engine or save is required here.
export function setupGreeting(root: HTMLElement, frame: HTMLElement, opts?: Options) {
  if (!('ResizeObserver' in window) || !('IntersectionObserver' in window)) return
  const title = !!opts
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const sound = new GreetingVoice()
  const layer = document.createElement('div')
  layer.className = 'greeting'
  const images = [...frame.querySelectorAll('img')]
  const english = () => document.documentElement.lang === 'en'
  const caption = document.createElement('span')
  caption.setAttribute('role', 'status')
  caption.className = 'greeting-caption'
  const decoded = new WeakSet<HTMLImageElement>()
  let visitors: Visitor[] = []
  const idle = new Set<number>()
  let lastGesture = -Infinity
  let flight: Flight | undefined
  let photo: HTMLImageElement | undefined
  let visible = false,
    away = false,
    disabled = false
  let animation = 0,
    alarm = 0,
    debounce = 0,
    last = 0,
    flightAt = 0,
    trip = 0,
    interval = 1000 / 30
  const still = () => reduce.matches || opts?.reduced
  const now = () => performance.now() / 1000
  function stop() {
    cancelAnimationFrame(animation)
    clearTimeout(alarm)
    animation = alarm = 0
  }
  function clear() {
    stop()
    for (const job of idle) cancelIdleCallback(job)
    idle.clear()
    visitors = []
    flight = photo = undefined
    layer.replaceChildren()
    layer.remove()
    caption.textContent = ''
    delete root.dataset.pet
    sound.close()
  }
  function fallback() {
    // Some privacy settings block canvas reads. Keep the original artwork,
    // start link and menu controls available.
    disabled = true
    clear()
  }
  function prepare(task: () => void) {
    // Decode the small first crop between input frames when possible.
    // Browsers without idle callbacks can still do it on first use.
    if (!window.requestIdleCallback || still()) return
    const id = requestIdleCallback(() => {
      idle.delete(id)
      if (!photo || still() || document.hidden || root.hidden) return
      try {
        task()
      } catch {
        fallback()
      }
    })
    idle.add(id)
  }
  function wake() {
    if (!photo || animation || still() || disabled) return
    clearTimeout(alarm)
    animation = requestAnimationFrame(draw)
  }
  function draw(stamp: number) {
    animation = 0
    if (!photo || still() || document.hidden || root.hidden) return
    if (stamp - last < interval - 1) {
      wake()
      return
    }
    const begin = performance.now(),
      t = begin / 1000
    last = stamp
    try {
      let next = Infinity
      const elapsed = t - flightAt
      // Tayo is already watching the second swift in the illustration.
      // Let him track it for a moment. Real input always takes precedence.
      if (title && !trip && elapsed >= 0.11 && elapsed <= 2.28 && lastGesture < flightAt - 2) {
        const { x, y } = bird(elapsed / flightLength, 0, 1)
        visitors[0].response.glance(x, y, t)
      }
      for (const actor of visitors) next = Math.min(next, actor.render(t))
      if (title) {
        if (t >= flightAt) {
          const progress = Math.min(1, (t - flightAt) / flightLength)
          ;(flight ??= new Flight(layer, photo)).draw(progress, trip)
          if (progress === 1) {
            flightAt = t + 10 + Math.random() * 7
            trip++
          }
        }
        next = Math.min(next, flightAt)
      }
      // Idle time is timer-only. Slow machines also get a lower active rate.
      const cost = performance.now() - begin
      interval = cost > 13 ? 1000 / 18 : cost < 8 ? 1000 / 30 : interval
      if (next <= t + 0.03) wake()
      else if (isFinite(next)) alarm = window.setTimeout(wake, (next - t) * 1000)
    } catch {
      fallback()
    }
  }

  function fit() {
    if (!photo) return
    const { width: w, height: h } = frame.getBoundingClientRect()
    const scale = Math.max(w / WIDTH, h / HEIGHT)
    const [x, y] = getComputedStyle(photo).objectPosition.split(' ').map(parseFloat)
    const compact = title && matchMedia('(max-aspect-ratio: 11/10)').matches
    const left = compact
      ? Math.max(w - WIDTH * scale, (w - WIDTH * scale) * 0.7 - 0.2 * innerWidth)
      : ((w - WIDTH * scale) * x) / 100
    const top = compact ? 0 : ((h - HEIGHT * scale) * y) / 100
    layer.style.transform = `translate(${left}px,${top}px) scale(${scale})`
  }
  function sync() {
    clearTimeout(debounce)
    debounce = 0
    clear()
    if (
      away ||
      disabled ||
      document.hidden ||
      !visible ||
      root.hidden ||
      root.classList.contains('seeking') ||
      document.querySelector('dialog[open],#nav.open')
    )
      return
    const image = images.find((img) => img.getAttribute('aria-hidden') !== 'true')
    if (!image?.complete || !image.naturalWidth) return
    // A cached WebP may have a size and have fired load before WebKit can
    // draw its pixels. The selected year can change during decode.
    if (!still() && typeof image.decode === 'function' && !decoded.has(image)) {
      void image.decode().then(
        () => {
          decoded.add(image)
          if (!photo && !debounce && image.getAttribute('aria-hidden') !== 'true') sync()
        },
        () => {},
      )
      return
    }
    photo = image
    frame.append(layer)
    layer.append(caption)
    fit()
    flightAt = now() + 0.36
    trip = 0
    visitors = portraits[image.id as Picture].map((cat) => new Visitor(layer, image, cat))
    for (const actor of visitors) prepare(() => actor.face())
    wake()
  }
  function changeYear() {
    clear()
    clearTimeout(debounce)
    if (!root.classList.contains('seeking')) debounce = window.setTimeout(sync, still() ? 0 : 850)
  }
  const clock = new ResizeObserver(fit)
  clock.observe(frame)
  const onscreen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    sync()
  })
  onscreen.observe(frame)
  const update = new MutationObserver(sync)
  update.observe(root, { attributes: true, attributeFilter: ['hidden'] })
  update.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] })
  for (const popup of document.querySelectorAll('dialog,#nav'))
    update.observe(popup, { attributes: true, attributeFilter: ['open', 'class'] })
  if (!title) {
    const year = new MutationObserver(changeYear)
    year.observe(root, { attributes: true, attributeFilter: ['class'] })
    year.observe(document.documentElement, { attributes: true, attributeFilter: ['data-year'] })
  }
  for (const image of images)
    image.addEventListener('load', () => {
      if (!photo && image.getAttribute('aria-hidden') !== 'true') sync()
    })
  reduce.addEventListener('change', sync)
  document.addEventListener('visibilitychange', sync)
  window.addEventListener('pagehide', () => {
    away = true
    clear()
  })
  window.addEventListener('pageshow', () => {
    if (away) {
      away = false
      sync()
    }
  })

  function leave() {
    if (!photo) return
    delete root.dataset.pet
    for (const actor of visitors) actor.response.leave(now())
    wake()
  }
  function respond(e: MouseEvent, click: boolean) {
    if (!photo || !(e.target instanceof Element)) return
    const target = e.target
    if (
      target.closest(
        'a,button:not(.greeting-action),input,label,select,.clock,.menu,dialog,h1,.tagline,.titles',
      )
    ) {
      if (!click && root.dataset.pet) leave()
      return
    }
    const box = layer.getBoundingClientRect()
    if (!box.width) return
    const x = ((e.clientX - box.left) * WIDTH) / box.width,
      y = ((e.clientY - box.top) * HEIGHT) / box.height
    const t = now()
    lastGesture = t
    let owner: Visitor | undefined, part: Spot | undefined
    for (const v of visitors) {
      const match = v.button === target && e.detail === 0 ? 'head' : spot(v.cat, x, y)
      if (match) {
        owner = v
        part = match
        break
      }
    }
    if (owner) {
      if (root.dataset.pet !== owner.cat.name) root.dataset.pet = owner.cat.name
    } else if (root.dataset.pet) delete root.dataset.pet
    if (click && (!owner || !part)) return
    if (part === 'fur' && owner && !owner.paw && !owner.warming) {
      const actor = owner
      actor.warming = true
      prepare(() => actor.leg())
    }
    if (!click && still()) return
    for (const v of visitors) {
      const { cat, response } = v
      const [cx, cy] = cat.skull
      if (click && owner === v) {
        const volume = opts ? (opts.muted ? 0 : opts.master * opts.effects) : 0.8
        void sound.play(cat.name === 'Tayo', part === 'tail', volume)
        caption.textContent = cat.name + (english() ? ' meows.' : ' miaut.')
      }
      if (!owner && Math.hypot((x - cx) / cat.radius, (y - cy) / cat.radius) > (title ? 7 : 4.7)) {
        response.leave(t)
        continue
      }
      const key = click && e.detail === 0
      response.watch(
        key ? owner!.cat.skull[0] : x,
        key ? owner!.cat.skull[1] : y,
        t,
        v === owner && part === 'fur',
        click && owner === v ? part : undefined,
      )
      if (v === owner && part === 'head' && !click) response.pet(t, x, y)
    }
    wake()
  }
  root.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'touch' && !e.buttons) respond(e, false)
    },
    { passive: true },
  )
  root.addEventListener('pointerleave', leave)
  root.addEventListener('pointercancel', leave)
  root.addEventListener('click', (e) => respond(e, true))
}
