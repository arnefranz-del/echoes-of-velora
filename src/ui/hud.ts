import { by, line, tell, el } from './dom'
import type { Options } from '../core/storage'
import type { View } from '../render/view'
import type { Session } from '../core/session'
import { t, labels, dist, has, clamp, at, type Language, type Text } from '../core/types'
import { perchAhead, type Stick } from '../core/motion'
import { stations } from '../world/plan'
import { bearing, placePin } from './bearing'
import { controlLabels } from './input'

const jumps = {
  bench: ['Auf die Werkbank springen', 'Jump onto the workbench'],
  rugbox: ['Auf den Koffer springen', 'Jump onto the suitcase'],
  box: ['Auf die Kiste springen', 'Jump onto the crate'],
  skylight: ['Aufs Dachfenster springen', 'Jump onto the skylight'],
} as const

// Setting a reflected property such as hidden can mutate the DOM even if
// the attribute is already present. Keep the resting HUD completely still.
function show(node: HTMLElement, visible: boolean) {
  if (node.hidden === visible) node.hidden = !visible
}
function caption(node: HTMLElement, text: string) {
  show(node, !!text)
  if (text) line(node, text)
}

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
  private keys = by('keys')
  private caps = new Map<string, HTMLElement>()
  private presses = new Map<string, number>()
  private direction = ''
  private touch = by('touch')
  private layout = ''
  private clockSeen?: Session['state']
  private longJump?: Session['state']
  private nextCheck = 0
  private perch?: ReturnType<typeof perchAhead>
  private lastPlan?: Session['plan']
  private lastPoint?: Session['motion']['p']
  private lastAngle = 0
  private objective = by('objective')
  private pins = new Map<string, HTMLElement>()
  private wash = by('wash')
  private date = by('date')
  private showing = by('pins')
  private visible = new Set<string>()
  private dateEra = 0
  private expires = 0
  private bindings(lang: Language, touch: boolean, pad: boolean) {
    const layout = lang + (touch ? 'touch' : pad ? 'pad' : 'keys')
    if (this.layout === layout) return
    this.layout = layout
    this.hud.dataset.touch = touch ? 'yes' : 'no'
    if (touch) {
      // Short captions fit inside the existing targets. Keep the full
      // accessible names and pointer handling provided by Controls.
      const captions: Record<string, Text> = {
        jump: ['Sprung', 'Jump'],
        interact: ['Aktion', 'Action'],
        sniff: ['Spur', 'Sniff'],
        meow: ['Miau', 'Meow'],
        rest: ['Ruhe', 'Rest'],
      }
      for (const button of this.touch.querySelectorAll<HTMLElement>('.v-paw'))
        button.dataset.caption = t(lang, captions[button.dataset.control!])
      this.touch.querySelector<HTMLElement>('.v-pace')!.dataset.caption = t(lang, ['Laufen', 'Move'])
      return
    }
    const [journal, photo, pause] = this.hud.querySelectorAll<HTMLElement>('.toolbelt kbd')
    line(journal, pad ? 'View' : 'J')
    line(photo, pad ? 'RB' : 'P')
    line(pause, pad ? 'Menu' : 'Esc')
    this.keys.setAttribute('aria-label', t(lang, ['Steuerung', 'Controls']))
    this.keys.replaceChildren()
    this.caps.clear()
    const add = (name: string, key: string, label: Text) => {
      const row = el('li')
      row.dataset.key = name
      const cap = el('kbd', key)
      if (name === 'move' && !pad) {
        cap.replaceChildren(...[...key].map((c) => el('span', c)))
      }
      this.caps.set(name, cap)
      row.append(cap, t(lang, label))
      this.keys.append(row)
    }
    add('move', pad ? t(lang, ['Linker Stick', 'Left stick']) : 'WASD', ['Laufen', 'Move'])
    add('run', pad ? 'RT' : t(lang, ['Umschalt', 'Shift']), controlLabels.run)
    add('jump', pad ? 'A' : t(lang, ['Leertaste', 'Space']), controlLabels.jump)
    add('interact', pad ? 'X' : 'E', ['Aktion', 'Interact'])
    add('sniff', pad ? 'Y' : 'F', controlLabels.sniff)
    add('meow', pad ? 'B' : 'M', controlLabels.meow)
    add('rest', pad ? 'LB' : 'R', ['Ruhen', 'Rest'])
  }
  // Give taps a few frames of feedback even if both edges came between
  // frames. Only change classes when a key actually changes state.
  pressed(command: string, time: number) {
    this.presses.set(command, time + 0.27)
  }
  movement(input: Stick, time: number) {
    const along = input.forward > 0.09 ? 'W' : input.forward < -0.09 ? 'S' : ''
    const across = input.x > 0.09 ? 'D' : input.x < -0.09 ? 'A' : ''
    this.direction = along + across
    if (input.jump) this.pressed('jump', time)
    if (input.run && this.direction) this.presses.set('run', time + 0.08)
  }
  private feedback(time: number, pad: boolean) {
    for (const [command, cap] of this.caps) {
      if (command === 'move' && !pad) {
        for (const letter of cap.children)
          letter.classList.toggle('held', this.direction.includes(letter.textContent!))
      } else {
        const held = command === 'move' ? !!this.direction : (this.presses.get(command) ?? -1) > time
        cap.classList.toggle('held', held)
      }
    }
  }
  private jumpTarget(s: Session) {
    const { p, angle } = s.motion
    const last = this.lastPoint
    if (this.lastPlan === s.plan && last) {
      if (s.time < this.nextCheck) return this.perch
      if (last.x === p.x && last.z === p.z && last.y === p.y && this.lastAngle === angle) return this.perch
    }
    this.nextCheck = s.time + 0.085
    this.lastPoint = p
    this.lastAngle = angle
    this.lastPlan = s.plan
    this.perch = perchAhead(s.plan, p, angle)
    return this.perch
  }
  message(msg: string, seconds = 6) {
    this.expires = performance.now() + seconds * 1000
    tell(by('system'), msg)
  }
  clear() {
    this.direction = ''
    this.presses.clear()
    this.hud.hidden = this.date.hidden = this.wash.hidden = by('ending').hidden = true
  }
  render(s: Session, view: View, opts: Options, touch: boolean, controller: boolean) {
    if (this.expires && performance.now() >= this.expires) {
      by('system').hidden = true
      this.expires = 0
    }
    const width = innerWidth,
      height = innerHeight
    const p = s.motion.p,
      { era } = s.state,
      guide = opts.guide,
      str = (l: Text) => t(opts.lang, l)
    const [goal, objective] = s.guide
    show(this.hud, s.finale === undefined)
    show(by('ending'), s.finale !== undefined)
    if (s.finale !== undefined) {
      const c = by('endword')
      c.style.opacity = String(clamp(Math.min(s.finale - 6.1, 13.12 - s.finale), 0, 1))
      line(c, str(['Tayo hat ihr einen Platz freigehalten.', 'Tayo saved her a spot.']))
      return
    }
    const accent = era === 1926 ? '#ffd18d' : '#9af2dd'
    if (this.dateEra !== era) {
      document.documentElement.style.setProperty('--accent', accent)
      this.dateEra = era
      line(this.year, String(era))
      line(this.date, String(era))
    }
    this.bindings(opts.lang, touch, controller)
    if (!touch) this.feedback(s.time, controller)
    line(
      this.location,
      (era === 1926 ? 'Feli' : 'Tayo') + (width > 550 ? ' · ' + str(labels[s.district]) : ''),
    )
    const item = s.shift > 0 ? undefined : s.selected
    const message = s.messageTime > 0 && s.message
    line(this.objective, guide ? str(objective) : '')
    caption(this.area, s.areaTime > 0 && !message && !this.expires ? str(labels[s.district]) : '')
    if (!this.area.hidden) this.area.style.opacity = String(Math.min(s.areaTime, (3.2 - s.areaTime) * 2, 1))
    show(this.near, !!item)
    if (item) {
      if (item.id === 'alarm') this.clockSeen = s.state
      show(this.key, !touch)
      line(this.key, controller ? 'X' : 'E')
      line(this.nearText, str(item.action))
    }
    caption(this.toast, message ? str(message) : '')
    let intro = ''
    let cue = ''
    if (s.motion.stretching) this.longJump = s.state
    if (guide && !message && !s.shift && !s.fall && s.motion.ground) {
      // Highlight the optional call without stacking a second prompt on the basin.
      if (item?.id === 'well' && era === 1926 && !has(s.state, 'gap') && !s.answer) cue = 'meow'
      if (!item && !s.sniff) {
        const perch = opts.assist && this.jumpTarget(s)
        if (s.edgeCue === 'look') {
          intro = str([
            'Zu weit für einen Sprung. Schnuppere nach einem anderen Weg.',
            'Too far to jump. Sniff for a way round.',
          ])
          cue = 'sniff'
        } else if (perch) {
          intro = str(jumps[perch])
          cue = 'jump'
        } else if (
          s.edgeCue === 'reach' ||
          (s.state !== this.longJump &&
            Math.abs(p.x) > 5.52 &&
            Math.abs(p.x) < 9.41 &&
            ((p.x > 0 && p.z < -1.44 && p.z > -7.25) || (p.x < 0 && p.z < -8.51 && p.z > -12.47)))
        ) {
          const key = touch ? str(['Sprung', 'Jump']) : controller ? 'A' : str(['Leertaste', 'Space'])
          intro = touch
            ? str([
                'Für einen weiten Sprung tipp zweimal auf den Pfeil.',
                'Tap the arrow twice for a longer jump.',
              ])
            : str([
                controller
                  ? 'Drück zweimal A für einen weiten Sprung.'
                  : 'Drück zweimal die Leertaste für einen weiten Sprung.',
                `Press ${key} twice for a longer jump.`,
              ])
          cue = 'jump'
        } else if (
          era === 1926 &&
          this.clockSeen !== s.state &&
          !s.state.visited.length &&
          s.time < 13 &&
          p.z > 3 &&
          p.z < 8.93 &&
          p.y < 0.2 &&
          Math.abs(p.x) < 1.9
        ) {
          intro = str([
            'Ob der Wecker auf der Werkbank noch klingelt?',
            'Does the alarm clock on the workbench still ring?',
          ])
        } else if (s.lost && goal) {
          intro = str(['Schnuppere, dann siehst du den Weg.', 'Sniff to see the way ahead.'])
          cue = 'sniff'
        }
      }
    }
    const panel = touch ? this.touch : this.keys
    if (panel.dataset.cue !== cue) panel.dataset.cue = cue
    line(this.intro, intro)
    show(this.wash, !!s.shift && !opts.reduced)
    show(this.date, !!s.shift)
    if (s.shift) {
      const f = s.shift / 0.91
      const ripple = view.cinematic
      this.wash.style.opacity = String(f ** 1.25 * (ripple ? 0.075 : 1))
      this.date.classList.toggle('crossing', ripple)
      this.date.style.color = opts.reduced || ripple ? 'var(--accent)' : '#152b30'
      this.date.style.opacity = String(
        ripple ? clamp(Math.sin(f * Math.PI) * 1.51 - 0.22, 0, 1) : clamp(f * 1.52 - 0.47, 0, 1),
      )
      this.date.style.transform = opts.reduced ? 'none' : `scale(${1.1 - 0.18 * f})`
    }
    this.visible.clear()
    const scents = !!s.sniff && s.shift === 0
    const occupied: { x: number; y: number }[] = []
    const destination = guide ? goal : undefined
    const sorted = (scents ? s.scents : s.items)
      .filter(
        (i) =>
          i.id !== item?.id &&
          i.id !== s.flight?.id &&
          ((scents && (dist(p, i) < 15 || i.id === destination)) ||
            (i.id === destination && dist(p, i) < 13)),
      )
      .sort((a, b) => (a.id === destination ? -1 : b.id === destination ? 1 : dist(p, a) - dist(p, b)))
    for (const a of sorted) {
      if (s.shift > 0) break
      const r = dist(p, a),
        lead = a.id === destination
      const proj = view.project(
        at(a.x, a.y + (a.kind === 'shift' ? 0.56 : a.kind === 'relic' ? 0.38 : 0.93), a.z),
      )
      const outer = !proj.shown || proj.x < 44 || proj.x > width - 44 || proj.y < 50 || proj.y > height - 51
      if (outer && (!scents || !lead)) continue
      let tilt = 0
      let x = proj.x,
        y = proj.y
      if (outer) {
        const turn = s.path?.find((pt) => dist(p, pt) > 1.65)
        const direction = bearing(p, turn ?? a, s.yaw)
        x = width * (0.5 + 0.43 * direction.x)
        y = height * (0.45 + 0.29 * direction.y)
        tilt = direction.rotation
      }
      const position = placePin(occupied, x, y, width, height, scents && r > 1.3)
      if (!position) continue
      const { title } = position
      const pin = this.pins.get(a.id) ?? el('div')
      if (!this.pins.has(a.id)) {
        pin.append(el('span'))
        this.pins.set(a.id, pin)
        this.showing.append(pin)
      }
      show(pin, true)
      this.visible.add(a.id)
      const label = pin.firstElementChild as HTMLSpanElement
      const css = 'pin' + (lead ? ' aim' : '') + (title ? '' : ' small') + (outer ? ' arrow' : '')
      if (pin.className !== css) pin.className = css
      if (outer) pin.style.setProperty('--angle', `${tilt}rad`)
      pin.style.setProperty('--mark', lead ? accent : a.kind === 'relic' ? '#ffcd81' : '#a0f4e4')
      pin.style.opacity = String(scents ? Math.min(s.sniff * 2, 1) : 0.76)
      pin.style.left = `${position.x}px`
      pin.style.top = `${position.y}px`
      if (title) {
        const name = a.id.startsWith('spool-')
          ? (['Garnspule', 'Thread spool'] as const)
          : a.id === 'clockwork'
            ? (['Aufziehmaus', 'Clockwork mouse'] as const)
            : a.id === 'yarn'
              ? (['Wollknäuel', 'Yarn'] as const)
              : stations.find((st) => st.id === a.id)?.title || a.action
        line(label, str(name) + ' · ' + Math.round(r) + '\u00a0m')
      }
    }
    for (const [id, pin] of this.pins) if (!this.visible.has(id)) show(pin, false)
  }
}
