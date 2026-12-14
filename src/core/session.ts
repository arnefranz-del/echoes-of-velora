import { ScentGuide } from './trail'
import { Motion, type Stick } from './motion'
import { radius, Roller, Yarn } from './yarn'
import { offer, handover, type Offering } from './counter'
import { ClockMouse } from './clockwork'
import { flightTime } from '../world/letters'
import { shelf, Spool } from './spools'
import {
  carrying,
  dist,
  has,
  labels,
  districtAt,
  inside,
  start,
  clamp,
  type Text,
  type Save,
  type Pose,
  type Position,
  type Surface,
} from './types'
import { interactions, interact, nearby, ok, target, type Outcome, type Interaction } from './story'
import { makePlan, safe, stations, closestStation } from '../world/plan'
import type { Cue } from '../audio'
export const tick = 1 / 120
export const chaseDistance = 3.34
type SessionEvent =
  | { kind: 'gesture'; id: string }
  | { kind: 'sound'; cue: Cue; note?: number }
  | { kind: 'refresh' | 'save' | 'snap' | 'finish' }
  | { kind: 'paw'; surface: Surface; speed: number }
const rests: Pose[] = ['sit', 'curl', 'stretch', 'groom', 'idle']
const idlePoses: Pose[] = ['idle', 'sit', 'groom', 'stretch', 'idle', 'sit', 'curl']
export class Session {
  readonly motion: Motion
  private readonly route = new ScentGuide()
  private readonly mice = { 1926: new ClockMouse(), 2126: new ClockMouse() }
  private framed?: { site: Interaction; until: number; from: Position }
  counter?: Offering
  flight?: { id: string; age: number }
  private readonly toys
  private readonly spindles
  plan: ReturnType<typeof makePlan>
  items: ReturnType<typeof interactions>
  time = 0
  yaw = 0
  pitch = 0.302
  zoom = chaseDistance
  action: Pose = 'idle'
  actionTime = 0
  sniff = 0
  shift = 0
  fall = 0
  answer = 0
  private calledAt?: Position
  private answerAt = 0
  message?: Text
  messageTime = 0
  areaTime = 0
  private rimAt = -10
  private rimReady = false
  get edgeCue() {
    return this.motion.ground && this.time - this.rimAt < 2.3 ? (this.rimReady ? 'reach' : 'look') : undefined
  }
  finale?: number
  private rest = -1
  private still = 0
  private forced?: Pose
  private contactHeight?: number
  private until = 0
  // Debounce the object that answered. A different prompt must work on its
  // first press, even when the previous greeting or animation is still playing.
  private nextUse = new Map<string, number>()
  private lastSave = 0
  private queued = false
  private heldJump = false
  private impact = 0
  private touchedDown = -1
  private bank = 0
  private lastStation?: Position
  private waking = 0
  constructor(
    readonly state: Save,
    private fire: (e: SessionEvent) => void,
  ) {
    this.plan = makePlan(state)
    this.toys = { 1926: new Yarn(this.plan), 2126: new Yarn(this.plan) }
    const reels = () => shelf.map((_, i) => new Spool(this.plan, i))
    this.spindles = { 1926: reels(), 2126: reels() }
    this.items = interactions(state)
    this.motion = new Motion(state.place)
    this.yaw = this.motion.angle = state.yaw
    this.lastStation = stations.find((a) => a.id === state.visited.at(-1))
  }
  get district() {
    return districtAt(this.motion.p)
  }
  get yarn() {
    return this.toys[this.state.era]
  }
  get spools() {
    return this.spindles[this.state.era]
  }
  get mouse() {
    return this.mice[this.state.era]
  }
  get scents(): Interaction[] {
    const p = this.motion.p
    if (p.z < 0 || p.z > 15.3 || Math.abs(p.x) > 5) return this.items
    const nearby = [...this.items]
    // Give loose toys a scent in their current position. One reel is enough
    // to point out the shelf, and the running mouse is its own clue.
    if (p.z < 10) {
      if (this.yarn.ready) nearby.push(this.yarn)
      const spool = this.spools.filter((o) => o.ready).sort((a, b) => dist(p, a) - dist(p, b))[0]
      if (spool) nearby.push(spool)
    }
    if (p.z >= 7 && !this.mouse.running) nearby.push(this.mouse)
    return nearby
  }
  get interest() {
    // When the prompt disappears, keep the arc of the seed and the first leaves
    // in the shot. A step away always hands the view back to the player.
    return this.framed?.site ?? this.selected
  }
  get selected() {
    if (!this.motion.ground) return
    const p = this.motion.p
    const site = nearby(this.items, p)
    if (site && site.id === this.flight?.id) return
    const gift = this.counter
    if (gift && (!site || site.id === gift.stall)) {
      if (gift.selectable(p)) return gift.prompt
      // Only offer E when it can have an effect. Neighbouring
      // story prompts keep priority while the gift is in flight.
      if (gift.age < handover || (gift.swat ?? Infinity) < 1.15) return
    }
    if (!site && p.z > 10 && this.mouse.target(p)) return this.mouse
    if (site || p.z < 0 || p.y > 0.12) return site
    let best: Roller | undefined = this.yarn.target(p) ? this.yarn : undefined
    for (const o of this.spools) if (o.target(p) && (!best || dist(o, p) < dist(best, p))) best = o
    return best
  }
  get guide() {
    return target(this.state, this.motion.p)
  }
  get path() {
    if (!this.sniff || this.finale !== undefined || this.shift || this.fall) return
    const [goal] = this.guide
    return this.route.read(
      this.plan,
      this.motion.p,
      this.items.find((site) => site.id === goal),
      this.time,
    )
  }
  get lost() {
    return this.still > 8 && this.still < 15 && this.rest < 0 && !this.forced
  }
  private sound(cue: Cue, note?: number) {
    this.fire({ kind: 'sound', cue, note })
  }
  toast(line: Text, duration = 4) {
    this.message = line
    this.messageTime = duration
  }
  private animate(p: Pose, duration: number, contactHeight?: number) {
    this.contactHeight = contactHeight
    this.action = p
    this.actionTime = 0
    this.forced = p
    this.until = this.time + duration
  }
  wake() {
    this.animate('curl', 1.25)
    this.waking = this.time + 1.24
    this.motion.angle = -1.27
    this.sound('wake')
  }
  persist() {
    this.lastSave = this.time
    this.state.place = { ...this.motion.safeSpot }
    this.state.yaw = Math.atan2(Math.sin(this.yaw), Math.cos(this.yaw))
    this.fire({ kind: 'save' })
  }
  private rebuild() {
    this.items = interactions(this.state)
    this.plan = makePlan(this.state)
    this.fire({ kind: 'refresh' })
  }
  private hush() {
    this.nextUse.clear()
    this.rimAt = -10
    this.calledAt = undefined
    this.framed = this.flight = undefined
    this.counter = undefined
    this.answer = 0
  }
  recover() {
    this.hush()
    // An explicit rescue must also work on side rooftops reached before
    // the first basin. A refused jump must never call this method.
    const place = this.lastStation && safe(this.plan, this.lastStation) ? this.lastStation : start
    this.rest = -1
    this.still = 0
    this.forced = undefined
    this.queued = this.heldJump = false
    this.impact = this.sniff = 0
    this.motion.warp({ x: place.x, y: place.y, z: place.z })
    this.motion.angle = this.yaw = 0
    this.pitch = 0.31
    this.zoom = chaseDistance
    this.fire({ kind: 'snap' })
    this.sound('reset')
    this.persist()
  }
  private respond(o: Outcome) {
    this.sound(o.sound, o.note)
    this.toast(o.line)
    if (o.sound === 'greet') {
      this.animate('meow', 0.74)
    } else if (o.sound === 'shift') {
      this.hush()
      this.shift = 0.91
      this.messageTime = 0
      this.animate('sit', 0.65)
    } else if (o.sound === 'finale') {
      this.hush()
      this.finale = 0
      this.messageTime = 0
    } else if (o.sound === 'discovery') this.animate('sniff', 0.93)
    else
      this.animate(
        o.sound === 'purr' ? 'sniff' : 'nudge',
        0.54,
        o.sound === 'paper' ? 0.11 : o.sound === 'alarm' ? 0.298 : undefined,
      )
  }
  do(which: 'meow' | 'sniff' | 'interact' | 'rest' | 'reset') {
    if (this.finale !== undefined || this.shift > 0) return
    if (which === 'reset') {
      this.recover()
      return
    }
    if (which === 'sniff') {
      this.sniff = 5.8
      this.sound('sniff')
      this.animate('sniff', 1.04)
      return
    }
    if (which === 'meow') {
      if (['flowers', 'tickets', 'observer'].includes(this.selected?.id ?? '')) {
        this.do('interact')
        return
      }
      this.sound('meow')
      const basin = closestStation(this.motion.p)
      if (!this.calledAt && this.answer === 0 && dist(this.motion.p, basin) < 3.54) {
        this.calledAt = basin
        this.answerAt = this.time + 0.947
      }
      if (this.selected?.id === 'flock') this.do('interact')
      this.animate('meow', 0.74)
      return
    }
    if (!this.motion.ground) return
    if (which === 'rest') {
      this.rest = (this.rest + 1) % rests.length
      this.forced = undefined
      this.still = 0
      if (this.rest === 0) this.sound('purr')
      return
    }
    const site = this.selected
    if (!site) {
      // The first swat can already have moved a toy out of reach. A second
      // press into thin air must not interrupt that gesture with a sniff.
      for (const until of this.nextUse.values()) if (until > this.time) return
      this.sniff = 3.6
      this.sound('sniff')
      return
    }
    const key = site.id === 'ribbon' ? 'chimes' : site.id
    if ((this.nextUse.get(key) ?? 0) > this.time) return
    if (this.counter && site === this.counter.prompt) {
      this.counter.swat = 0
      this.rest = -1
      this.still = this.sniff = 0
      this.motion.angle = Math.atan2(this.motion.p.x - site.x, this.motion.p.z - site.z) - 0.21
      this.animate('nudge', 0.54, site.id === 'fare' ? 0.036 : 0.065)
      this.sound(site.id === 'fare' ? 'paper' : 'petals')
      this.toast(this.counter.reply(this.state.era === 2126), 2.45)
      this.nextUse.set(key, this.time + 0.5)
      this.framed = { site, until: this.time + 1.28, from: { ...this.motion.p } }
      this.fire({ kind: 'gesture', id: key })
      return
    }
    if (site instanceof Roller || site instanceof ClockMouse) {
      if (site instanceof ClockMouse) {
        site.wind(this.motion.p)
        this.sound('windup')
      } else site.swat()
      this.rest = -1
      this.still = this.sniff = 0
      this.nextUse.set(key, this.time + 0.45)
      this.motion.angle = Math.atan2(this.motion.p.x - site.x, this.motion.p.z - site.z)
      // Aim at the original height even once the reel has left its shelf.
      this.animate('nudge', 0.54, site instanceof ClockMouse ? 0.23 : site.y + radius)
      this.fire({ kind: 'gesture', id: site.id })
      return
    }
    const before = JSON.stringify(this.state)
    const o = interact(this.state, site.id, this.motion.p)
    if (!o) return
    const cooldown =
      o.sound === 'greet' ? 1.95 : o.sound === 'alarm' ? 1.05 : o.sound === 'chimes' ? 0.69 : 0.33
    this.nextUse.set(key, this.time + cooldown)
    this.rest = -1
    this.still = 0
    this.sniff = 0
    this.rimAt = -10
    if (o.sound === 'shift') {
      const next = makePlan(this.state)
      this.motion.warp(safe(next, this.motion.p) ? this.motion.p : { x: site.x, y: site.y, z: site.z })
      this.lastStation = { x: site.x, y: site.y, z: site.z }
    } else if (dist(this.motion.p, site) > 0.1) {
      this.motion.angle = Math.atan2(this.motion.p.x - site.x, this.motion.p.z - site.z)
    }
    const changed = JSON.stringify(this.state) !== before
    if (site.id === 'tickets' || site.id === 'flowers') {
      this.counter = offer(this.plan, site, this.motion.p)
      this.framed = { site, until: this.time + handover, from: { ...this.motion.p } }
    }
    if (site.id.startsWith('letter-')) this.flight = { id: site.id, age: 0 }
    if ((changed && (site.id === 'seed' || site.id === 'water')) || o.sound === 'paper')
      this.framed = {
        site,
        until: this.time + (site.id === 'water' ? 1.91 : 1.24),
        from: { ...this.motion.p },
      }
    this.respond(o)
    if (changed || o.sound === 'bell' || site.kind === 'play') this.fire({ kind: 'gesture', id: site.id })
    if (changed) {
      this.rebuild()
      this.persist()
    }
  }
  get pose() {
    const m = this.motion
    return {
      speed: m.speed,
      grounded: m.ground,
      vertical: m.vy,
      longLeap: m.stretching,
      impact: this.impact,
      sinceLanding: this.time - this.touchedDown,
      turn: m.turn,
      balance: m.balance,
      sneak: m.sneak,
      action: this.action,
      elapsed: this.actionTime,
      contactHeight: this.action === 'nudge' ? this.contactHeight : undefined,
    }
  }
  advance(dt: number, input: Stick, assist: boolean, steering = this.yaw) {
    if (this.finale !== undefined) {
      this.finale += dt
      if (this.finale > 13.2) this.fire({ kind: 'finish' })
      return
    }
    this.bank += Math.min(0.2, dt)
    if (input.jump && !this.heldJump) this.queued = true
    this.heldJump = input.jump
    while (this.bank >= tick) {
      this.bank -= tick
      this.time += tick
      this.actionTime += tick
      this.sniff = Math.max(0, this.sniff - tick)
      this.areaTime = Math.max(0, this.areaTime - tick)
      this.messageTime = Math.max(0, this.messageTime - tick)
      this.fall = Math.max(0, this.fall - tick)
      if (this.shift > 0) {
        this.shift = Math.max(0, this.shift - tick)
        this.queued = false
        continue
      }
      this.answer = Math.max(0, this.answer - tick)
      if (this.calledAt && this.time >= this.answerAt) {
        if (dist(this.motion.p, this.calledAt) < 4.4) {
          this.sound('reply')
          this.answer = 1.09
        }
        this.calledAt = undefined
      }
      const area = this.district
      const m = this.motion
      const down = -m.vy
      m.tick(tick, { ...input, jump: this.queued }, steering, this.plan, assist)
      if (this.framed && (this.time > this.framed.until || dist(m.p, this.framed.from) > 0.21 || !m.ground))
        this.framed = undefined
      if (this.counter && !this.counter.advance(tick, m.p)) this.counter = undefined
      if (this.flight && (this.flight.age += tick) >= flightTime) this.flight = undefined
      if (this.mouse.running) {
        const reaction = this.mouse.tick(tick, m.p)
        if (reaction && dist(m.p, this.mouse) < 10) {
          if (reaction === 'caught') {
            this.toast(['Erwischt!', 'Got it!'], 1.32)
            this.sound('purr')
            this.animate('nudge', 0.46)
            this.nextUse.set(this.mouse.id, this.time + 0.36)
          } else this.sound('spool', reaction === 'turn' ? 2 : 0)
        }
      }
      if (this.yarn.tick(tick, m)) this.sound('wool')
      for (const spool of this.spools) if (spool.tick(tick, m)) this.sound('spool', spool.index)
      this.queued = false
      if (m.fell) {
        this.fall = 0.6
        this.sound('land')
        this.fire({ kind: 'snap' })
        this.toast(['Gerade noch die Kante erwischt.', 'Caught the edge just in time.'], 1.9)
      } else if (m.edge) {
        this.rimAt = this.time
        this.rimReady = m.canExtend
        if (!this.rimReady && !this.forced) this.animate('sniff', 0.63)
      } else if (m.jumped) {
        this.rimAt = -10
        this.impact = 0
        this.sound(m.extended ? 'reach' : 'jump')
      } else if (m.landed) {
        this.impact = clamp(down * 0.172, 0.31, 1)
        this.touchedDown = this.time
        this.sound('land')
      } else if (m.paw) this.fire({ kind: 'paw', surface: m.surface, speed: m.speed })
      if (area !== this.district) this.areaTime = 3.2
      if (m.speed > 0.07 || !m.ground) {
        this.still = 0
        this.rest = -1
        this.waking = 0
        if (this.time - this.rimAt > 0.22) this.rimAt = -10
        if (this.forced !== 'meow') this.forced = undefined
      } else this.still += tick
      if (this.waking && this.time >= this.waking) {
        this.waking = 0
        if (this.forced === 'curl') this.animate('stretch', 1.84)
      }
      if (this.time >= this.until) this.forced = undefined
      let pose: Pose = 'idle'
      if (this.forced) pose = this.forced
      else if (
        (Math.abs(m.p.x) < 1.02 && Math.abs(m.p.z) < 0.83) ||
        (Math.abs(m.p.x) < 0.68 && Math.abs(m.p.z - 10) < 0.96) ||
        (Math.abs(m.p.x - 36) < 0.54 && Math.abs(m.p.z + 75.31) < 0.96)
      )
        pose = 'slip'
      else if (this.rest >= 0) pose = rests[this.rest]
      else if (carrying(this.state)) pose = 'carry'
      else if (!m.balance) pose = idlePoses[Math.floor(this.still / 9) % idlePoses.length]
      if (pose !== this.action) {
        this.action = pose
        this.actionTime = 0
      }
      const st = closestStation(m.p)
      if (m.ground && dist(st, m.p) < 1.32 && Math.abs(st.y - m.p.y) < 0.2 && safe(this.plan, st)) {
        this.lastStation = st
        if (this.state.visited.at(-1) !== st.id) {
          this.state.visited = this.state.visited.filter((id) => id !== st.id)
          this.state.visited.push(st.id)
          this.persist()
        }
      }
      if (this.time - this.lastSave > 2.65 && dist(this.state.place, m.safeSpot) > 0.06) this.persist()
    }
  }
  endScene() {
    this.finale = undefined
    this.motion.warp({ x: 7, y: 9.96, z: -131.77 })
    this.motion.angle = this.yaw = 0
    this.pitch = 0.32
    this.zoom = chaseDistance
    this.fire({ kind: 'snap' })
    this.persist()
  }
}
