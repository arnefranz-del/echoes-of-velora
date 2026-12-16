import { Flight, flightLength, skyLeft, type Picture } from '../render/coverFlight'
import type { Options } from '../core/storage'
import './sky.css'

// The composition itself is a still. There is deliberately no pointer or
// audio handler on the artwork. Only the strip above the cats can be drawn.
export function setupSky(root: HTMLElement, frame: HTMLElement, opts?: Options) {
  if (!('ResizeObserver' in window) || !('IntersectionObserver' in window)) return
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const images = [...frame.querySelectorAll('img')]
  const layer = document.createElement('div')
  layer.className = 'cover-sky'
  layer.setAttribute('aria-hidden', 'true')
  let photo: HTMLImageElement | undefined
  let flight: Flight | undefined
  let visible = false,
    away = false
  let animation = 0,
    alarm = 0,
    transition = 0,
    generation = 0
  let trip = 0,
    start = 0,
    last = 0

  function clear() {
    generation++
    cancelAnimationFrame(animation)
    clearTimeout(alarm)
    animation = alarm = 0
    flight = photo = undefined
    layer.replaceChildren()
    layer.remove()
  }

  function fit() {
    if (!photo) return
    const { width, height } = frame.getBoundingClientRect()
    const scale = Math.max(width / photo.naturalWidth, height / photo.naturalHeight)
    const [x, y] = getComputedStyle(photo).objectPosition.split(' ').map(parseFloat)
    const compact = opts && matchMedia('(max-aspect-ratio: 11/10)').matches
    const dx = width - scale * photo.naturalWidth
    const left = compact ? Math.max(dx, dx * 0.7 - 0.2 * innerWidth) : (dx * x) / 100
    const top = compact ? 0 : ((height - scale * photo.naturalHeight) * y) / 100
    layer.style.transform = `translate(${left + skyLeft * scale}px, ${top}px) scale(${scale})`
  }

  function ready() {
    return (
      visible &&
      !root.hidden &&
      !away &&
      !document.hidden &&
      !reduce.matches &&
      !opts?.reduced &&
      !transition &&
      !root.classList.contains('seeking') &&
      !document.querySelector('dialog[open], #nav.open')
    )
  }

  function begin() {
    if (!flight || !ready()) return clear()
    last = -Infinity
    start = performance.now()
    animation = requestAnimationFrame(draw)
  }
  function draw(stamp: number) {
    if (!flight || document.hidden || root.hidden || reduce.matches || opts?.reduced) return clear()
    if (stamp - last >= 1000 / 24 - 1) {
      last = stamp
      const progress = Math.min(1, Math.max(0, (stamp - start) / (1000 * flightLength)))
      flight.draw(progress, trip)
      if (progress === 1) {
        trip++
        // No running frame loop between the two birds' visits.
        alarm = window.setTimeout(begin, 12000 + Math.random() * 8000)
        return
      }
    }
    animation = requestAnimationFrame(draw)
  }

  async function sync() {
    clear()
    if (!ready()) return
    const image = images.find((img) => img.getAttribute('aria-hidden') !== 'true')
    if (!image?.complete || !image.naturalWidth || image.classList.contains('unavailable')) return
    const current = generation
    try {
      // A cached WebP can fire load before it can be drawn in WebKit. Discard
      // any delayed decode after a switch, dismissal or start of play.
      await image.decode?.()
      if (current !== generation || !ready()) return
      photo = image
      flight = new Flight(layer, image, image.id as Picture)
      trip = 0
      frame.append(layer)
      fit()
      alarm = window.setTimeout(begin, 440)
    } catch {
      if (current === generation) clear()
    }
  }

  new ResizeObserver(fit).observe(frame)
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    void sync()
  }).observe(frame)
  const update = new MutationObserver(sync)
  update.observe(root, { attributes: true, attributeFilter: ['hidden'] })
  for (const popup of document.querySelectorAll('dialog,#nav'))
    update.observe(popup, { attributes: true, attributeFilter: ['open', 'class'] })
  if (!opts) {
    const year = new MutationObserver(() => {
      clearTimeout(transition)
      clear()
      // The wipe belongs to the dial. Keep both paintings untouched during it.
      transition = window.setTimeout(() => {
        transition = 0
        void sync()
      }, 860)
    })
    year.observe(root, { attributes: true, attributeFilter: ['class'] })
    year.observe(document.documentElement, { attributes: true, attributeFilter: ['data-year'] })
  }
  for (const image of images)
    image.addEventListener('load', () => {
      if (image.getAttribute('aria-hidden') !== 'true') void sync()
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
      void sync()
    }
  })
}
