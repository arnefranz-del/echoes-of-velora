import { by, line, tell, el } from './dom'
import type { Options } from '../core/storage'
import type { View } from '../render/view'
import type { Session } from '../core/session'
import { t, labels, dist, has, clamp, at, type Text } from '../core/types'
import { stations } from '../world/plan'
import { bearing } from './bearing'

export class HUD {
  private hud = by('hud')
  private area = by('area')
  private location = by('district')
  private year = by('year')
  private near = by('near')
  private nearText = by('near').querySelector('span')!
  private key = by('near').querySelector('kbd')!
  private toast = by('toast')
  private intro = by('intro')
  private objective = by('objective')
  private pins = new Map<string, HTMLElement>()
  private wash = by('wash')
  private date = by('date')
  private showing = by('pins')
  private dateEra = 0
  private expires = 0
  message(msg: string, seconds = 6) {
    this.expires = performance.now() + seconds * 1000
    tell(by('system'), msg)
  }
  clear() {
    this.hud.hidden = this.date.hidden = this.wash.hidden = by('ending').hidden = true
  }
  render(s: Session, view: View, opts: Options, touch: boolean, controller: boolean) {
    if (performance.now() >= this.expires) by('system').hidden = true
    const p = s.motion.p,
      { era } = s.state,
      show = opts.guide,
      str = (l: Text) => t(opts.lang, l)
    const [goal, objective] = s.guide
    this.hud.hidden = s.finale !== undefined
    if (s.finale !== undefined) {
      by('ending').hidden = false
      const c = by('endword')
      c.style.opacity = String(clamp(Math.min(s.finale - 6.1, 13.12 - s.finale), 0, 1))
      line(c, str(['Zwei Katzen. Ein Augenblick.', 'Two cats. One moment.']))
      return
    }
    by('ending').hidden = true
    const accent = era === 1926 ? '#ffd18d' : '#9af2dd'
    if (this.dateEra !== era) {
      document.documentElement.style.setProperty('--accent', accent)
      this.dateEra = era
      line(this.year, String(era))
      line(this.date, String(era))
    }
    const input = touch ? 'yes' : 'no'
    if (this.hud.dataset.touch !== input) this.hud.dataset.touch = input
    line(this.location, str(labels[s.district]))
    const item = s.shift > 0 ? undefined : s.selected
    line(this.objective, show ? str(objective) : '')
    tell(this.area, s.areaTime > 0 ? str(labels[s.district]) : '')
    if (s.areaTime > 0) this.area.style.opacity = String(Math.min(s.areaTime, (3.2 - s.areaTime) * 2, 1))
    this.near.hidden = !item
    if (item) {
      this.key.hidden = touch
      line(this.key, controller ? 'X' : 'E')
      line(this.nearText, str(item.action))
    }
    const message = s.messageTime > 0 && s.message
    tell(this.toast, message ? str(message) : '')
    let intro = ''
    if (show && !message && item?.id === 'well' && era === 1926 && !has(s.state, 'gap')) {
      // The reply is an optional discovery. Keep it separate from the route.
      intro = touch
        ? str(['Katzensymbol zum Miauen antippen', 'Tap the cat icon to meow'])
        : str(controller ? ['B miauen', 'B to meow'] : ['M miauen', 'M to meow'])
    } else if (show && !message && !item && !s.shift && !has(s.state, 'gap')) {
      if (p.z > 0 && s.time < 23) {
        intro = touch
          ? str(['Links bewegen · rechts umsehen', 'Move on the left · look on the right'])
          : controller
            ? str([
                'Linker Stick zum Laufen · rechter Stick zum Umsehen',
                'Left stick to move · right stick to look',
              ])
            : str(['W A S D bewegen  ·  Maus ziehen zum Umsehen', 'W A S D to move  ·  drag to look around'])
      } else if (!s.sniff && s.time < 40)
        intro = touch
          ? str(['Nase zum Schnuppern · Pfote für Aktionen', 'Nose to sniff · paw to interact'])
          : str(
              controller
                ? ['Y schnuppern  ·  X interagieren', 'Y to sniff  ·  X to interact']
                : ['F schnuppern  ·  E interagieren  ·  J Karte', 'F to sniff  ·  E to interact  ·  J map'],
            )
    }
    line(this.intro, intro)
    this.wash.hidden = !(s.shift || s.fall) || opts.reduced
    this.date.hidden = !s.shift
    if (s.shift || s.fall) {
      const f = s.shift ? s.shift / 0.91 : s.fall / 0.6
      const ripple = view.cinematic && !!s.shift
      this.wash.style.opacity = String(f ** 1.25 * (ripple ? 0.075 : 1))
      this.date.classList.toggle('crossing', ripple)
      this.date.style.color = opts.reduced || ripple ? 'var(--accent)' : '#152b30'
      this.date.style.opacity = String(
        ripple ? clamp(Math.sin(f * Math.PI) * 1.51 - 0.22, 0, 1) : clamp(f * 1.52 - 0.47, 0, 1),
      )
      this.date.style.transform = opts.reduced ? 'none' : `scale(${1.1 - 0.18 * f})`
    }
    const visible = new Set<string>()
    const width = innerWidth,
      height = innerHeight
    const scents = !!s.sniff && s.shift === 0
    const compact = height < 475 || width < 545
    let labelsLeft = compact ? 2 : 4
    const sorted = s.items
      .filter(
        (i) =>
          i.id !== item?.id &&
          ((scents && (dist(p, i) < 15 || i.id === goal)) || (i.id === goal && show && dist(p, i) < 13)),
      )
      .sort((a, b) => (a.id === goal ? -1 : b.id === goal ? 1 : dist(p, a) - dist(p, b)))
    for (const a of sorted) {
      if (s.shift > 0) break
      const r = dist(p, a),
        lead = a.id === goal
      const proj = view.project(
        at(a.x, a.y + (a.kind === 'shift' ? 0.56 : a.kind === 'relic' ? 0.38 : 0.93), a.z),
      )
      const outer = !proj.shown || proj.x < 44 || proj.x > width - 44 || proj.y < 50 || proj.y > height - 51
      if (outer && (!scents || !lead)) continue
      const title = scents && labelsLeft > 0 && r > 1.3
      const pin = this.pins.get(a.id) ?? el('div')
      if (!this.pins.has(a.id)) {
        pin.append(el('span'))
        this.pins.set(a.id, pin)
        this.showing.append(pin)
      }
      pin.hidden = false
      visible.add(a.id)
      const label = pin.firstElementChild as HTMLSpanElement
      pin.className = 'pin' + (title ? '' : ' small') + (outer ? ' arrow' : '')
      let x = proj.x,
        y = proj.y
      if (outer) {
        const direction = bearing(p, a, s.yaw)
        x = width * (0.5 + 0.43 * direction.x)
        y = height * (0.45 + 0.29 * direction.y)
        pin.style.setProperty('--angle', `${direction.rotation}rad`)
      }
      pin.style.setProperty('--mark', lead ? accent : a.kind === 'relic' ? '#ffcd81' : '#a0f4e4')
      pin.style.opacity = String(scents ? Math.min(s.sniff * 2, 1) : 0.76)
      pin.style.left = `${clamp(x, title ? 76 : 19, width - (title ? 76 : 19))}px`
      pin.style.top = `${clamp(y, compact ? 82 : 104, height - (compact ? 68 : 104))}px`
      if (title) {
        const name = stations.find((st) => st.id === a.id)?.title || a.action
        line(label, str(name) + ' · ' + Math.round(r) + ' m')
        --labelsLeft
      }
    }
    for (const [id, pin] of this.pins) if (!visible.has(id)) pin.hidden = true
  }
}
