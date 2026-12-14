import { Motion, type Stick } from './motion'
import { Yarn } from './yarn'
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
import { interactions, interact, nearby, ok, target, type Outcome } from './story'
import { makePlan, safe, stations, closestStation } from '../world/plan'
import type { Cue } from '../audio'
export const tick = 1 / 120
type SessionEvent =
  | { kind: 'gesture'; id: string }
  | { kind: 'sound'; cue: Cue; note?: number }
  | { kind: 'refresh' | 'save' | 'snap' | 'finish' }
  | { kind: 'paw'; surface: Surface; speed: number }
const rests: Pose[] = ['sit', 'curl', 'stretch', 'groom', 'idle']
const idlePoses: Pose[] = ['idle', 'sit', 'groom', 'stretch', 'idle', 'sit', 'curl']
export class Session {
  readonly motion: Motion
  private readonly toys
  plan: ReturnType<typeof makePlan>
  items: ReturnType<typeof interactions>
  time = 0
  yaw = 0
  pitch = 0.302
  zoom = 2.82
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
  finale?: number
  private rest = -1
  private still = 0
  private forced?: Pose
  private until = 0
  private delay = 0
  private lastSave = 0
  private queued = false
  private bank = 0
  private lastStation?: Position
  private waking = 0
  constructor(
    readonly state: Save,
    private fire: (e: SessionEvent) => void,
  ) {
    this.plan = makePlan(state)
    this.toys = { 1926: new Yarn(this.plan), 2126: new Yarn(this.plan) }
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
  get selected() {
    if (!this.motion.ground) return
    // Collectibles and the crossing always win over the loose toy.
    return nearby(this.items, this.motion.p) ?? (this.yarn.target(this.motion.p) ? this.yarn : undefined)
  }
  get guide() {
    return target(this.state, this.motion.p)
  }
  private sound(cue: Cue, note?: number) {
    this.fire({ kind: 'sound', cue, note })
  }
  toast(line: Text, duration = 4) {
    this.message = line
    this.messageTime = duration
  }
  private animate(p: Pose, duration: number) {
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
    this.calledAt = undefined
    this.answer = 0
  }
  recover() {
    this.hush()
    // An explicit rescue must also work on side rooftops reached before
    // the first basin. Missed jumps still use the local landing in Motion.
    const place = this.lastStation && safe(this.plan, this.lastStation) ? this.lastStation : start
    this.rest = -1
    this.still = 0
    this.forced = undefined
    this.queued = false
    this.sniff = 0
    this.motion.warp({ x: place.x, y: place.y, z: place.z })
    this.motion.angle = this.yaw = 0
    this.pitch = 0.31
    this.zoom = 2.82
    this.fire({ kind: 'snap' })
    this.sound('reset')
    this.persist()
  }
  private respond(o: Outcome) {
    this.sound(o.sound, o.note)
    this.toast(o.line)
    if (o.sound === 'shift') {
      this.hush()
      this.shift = 0.91
      this.messageTime = 0
      this.delay = 0.91
      this.animate('sit', 0.65)
    } else if (o.sound === 'finale') {
      this.hush()
      this.finale = 0
      this.messageTime = 0
      this.delay = 1
    } else if (o.sound === 'discovery') this.animate('sniff', 0.93)
    else this.animate(o.sound === 'purr' ? 'sniff' : 'nudge', 0.54)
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
    if (this.delay > 0) return
    const site = this.selected
    if (!site) {
      this.sniff = 3.6
      this.sound('sniff')
      return
    }
    if (site === this.yarn) {
      this.yarn.swat()
      this.rest = -1
      this.still = this.sniff = 0
      this.delay = 0.45
      this.motion.angle = Math.atan2(this.motion.p.x - site.x, this.motion.p.z - site.z)
      this.animate('nudge', 0.54)
      this.fire({ kind: 'gesture', id: site.id })
      return
    }
    const before = JSON.stringify(this.state)
    const o = interact(this.state, site.id, this.motion.p)
    if (!o) return
    this.delay = o.sound === 'alarm' ? 1.05 : 0.33
    this.rest = -1
    this.still = 0
    this.sniff = 0
    if (o.sound === 'shift') {
      const next = makePlan(this.state)
      this.motion.warp(safe(next, this.motion.p) ? this.motion.p : { x: site.x, y: site.y, z: site.z })
      this.lastStation = { x: site.x, y: site.y, z: site.z }
    } else if (dist(this.motion.p, site) > 0.1) {
      this.motion.angle = Math.atan2(this.motion.p.x - site.x, this.motion.p.z - site.z)
    }
    this.respond(o)
    const changed = JSON.stringify(this.state) !== before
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
      turn: m.turn,
      balance: m.balance,
      sneak: m.sneak,
      action: this.action,
      elapsed: this.actionTime,
    }
  }
  advance(dt: number, input: Stick, assist: boolean, steering = this.yaw) {
    if (this.finale !== undefined) {
      this.finale += dt
      if (this.finale > 13.2) this.fire({ kind: 'finish' })
      return
    }
    this.bank += Math.min(0.2, dt)
    if (input.jump) this.queued = true
    while (this.bank >= tick) {
      this.bank -= tick
      this.time += tick
      this.actionTime += tick
      this.sniff = Math.max(0, this.sniff - tick)
      this.areaTime = Math.max(0, this.areaTime - tick)
      this.messageTime = Math.max(0, this.messageTime - tick)
      this.delay = Math.max(0, this.delay - tick)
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
      m.tick(tick, { ...input, jump: this.queued }, steering, this.plan, assist)
      if (this.yarn.tick(tick, m)) this.sound('wool')
      this.queued = false
      if (m.fell) {
        this.fall = 0.6
        this.sound('reset')
        this.fire({ kind: 'snap' })
        this.toast(['Wieder festen Boden unter den Pfoten.', 'All four paws on solid ground.'], 2.3)
      } else if (m.jumped) this.sound('jump')
      else if (m.landed) this.sound('land')
      else if (m.paw) this.fire({ kind: 'paw', surface: m.surface, speed: m.speed })
      if (area !== this.district) this.areaTime = 3.2
      if (m.speed > 0.07 || !m.ground) {
        this.still = 0
        this.rest = -1
        this.waking = 0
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
    this.zoom = 2.7
    this.fire({ kind: 'snap' })
    this.persist()
  }
}
