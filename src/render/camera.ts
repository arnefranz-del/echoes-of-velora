import { Vector3, type PerspectiveCamera } from 'three'
import { clamp, deltaAngle, dist, mix } from '../core/types'
import { boom, floor, closestStation, type Plan } from '../world/plan'
import type { Frame } from './view'

/** One shared orbit for the two cats. A narrow shoulder angle draws the
 * second cat into view on the last few steps towards a basin. The controller
 * continues to use the player's yaw, including while avoiding a wall. */
export class ChaseCamera {
  private azimuth = 0
  private shoulder = 0
  private sidestep = 0
  private vista = 0
  private lift = 0
  private free = 1
  private y = NaN
  private last = new Vector3()
  private anchor = new Vector3()
  private eye = new Vector3()
  private center = new Vector3()
  readonly aim = new Vector3()
  constructor(readonly camera: PerspectiveCamera) {}
  snap() {
    this.free = 1
    this.sidestep = this.vista = 0
    this.lift = 0
    this.y = NaN
  }

  follow(f: Frame, plan: Plan) {
    const { p, dt, interest } = f
    const distance = dist(p, closestStation(p))
    const cut = Number.isNaN(this.y)
    // Show the reflection on approach, then the skyline *before* a crossing.
    // The framing depends only on distance, never on which year is rendered.
    const automaticView = f.frameAction && f.motion && !f.photo
    const reveal = automaticView ? clamp((2.61 - distance) / 1.29, 0, 1) : 0
    this.vista = f.photo || !f.motion || cut ? reveal : mix(this.vista, reveal, 1 - Math.exp(-dt * 5.3))
    const approach =
      f.photo || !f.motion || f.frameAction === false
        ? 0
        : clamp((3.45 - distance) * 0.54, 0, 1) * clamp((distance - 0.2) * 1.5, 0, 1) * (1 - 0.86 * reveal)
    // At rest the cat's head can fill the gap between the player and the
    // clock or toy. Ease to one side, then give the view back as we move.
    let offset = 0
    if (
      f.frameAction &&
      f.motion &&
      !f.photo &&
      (interest?.kind === 'play' || interest?.id === 'seed' || interest?.id === 'water') &&
      f.pose.grounded &&
      f.pose.speed < 0.24
    ) {
      const bearing = deltaAngle(f.yaw, Math.atan2(p.x - interest.x, p.z - interest.z))
      const side = Math.abs(this.sidestep) > 0.06 ? Math.sign(this.sidestep) : bearing > 0.04 ? -1 : 1
      // After a hand-off, keep the same shoulder until the paw has hit
      // the object. A fresh approach can use either side of the counter.
      offset =
        side * (0.597 + clamp(f.zoom - 2.82, 0, 0.8) * 0.21) * clamp((1.03 - Math.abs(bearing)) / 0.64, 0, 1)
    }
    if (
      automaticView &&
      f.counter &&
      f.pose.grounded &&
      f.pose.speed < 0.24 &&
      (f.counter.age < 1.98 || (f.counter.swat ?? 9) < 1.12)
    ) {
      const desk = f.counter.stall === 'tickets' ? -Math.PI / 2 : 0
      const angle = deltaAngle(f.yaw, desk)
      if (Math.abs(angle) < 1.15) {
        const side = Math.abs(this.sidestep) > 0.08 ? Math.sign(this.sidestep) : angle > 0.05 ? -1 : 1
        offset = side * 0.72 * clamp((1.15 - Math.abs(angle)) / 0.62, 0, 1)
      }
    }
    const speed = offset ? 4.1 : f.pose.speed > 0.24 ? 9 : 5
    this.sidestep = f.photo || !f.motion || cut ? 0 : mix(this.sidestep, offset, 1 - Math.exp(-dt * speed))
    // The veranda opens two steps below the room. Keep the line through
    // the low door centred between both jambs on the way out and back.
    // Only the lens turns, never the heading used for the controls.
    let yaw = f.yaw + this.sidestep
    const facing = Math.cos(yaw)
    const door = f.photo
      ? 0
      : clamp((1.24 - Math.abs(p.x)) / 0.68, 0, 1) * clamp((4.25 - Math.abs(p.z - 10)) / 1.27, 0, 1)
    const through =
      door * clamp((Math.abs(facing) - 0.42) / 0.43, 0, 1) * clamp((1.12 + (10 - p.z) * facing) / 1.17, 0, 1)
    if (through && f.frameAction !== false) {
      const along = facing < 0 ? Math.PI : 0
      const turn = deltaAngle(yaw, along)
      yaw += through * (turn - clamp(turn, -0.08, 0.08))
    }
    const close = Math.abs(this.sidestep)
    this.shoulder = f.photo ? 0 : cut ? approach : mix(this.shoulder, approach, 1 - Math.exp(-dt * 5.2))
    const shoulder = this.shoulder
    const side = Math.cos(yaw),
      front = -Math.sin(yaw)
    const bench = p.z + 75.31
    const underpass = clamp((0.685 - Math.abs(p.x - 36)) / 0.37, 0, 1)
    const back = clamp((side * Math.sign(-bench) - 0.88) * 10, 0, 1)
    const tunnel = f.photo ? 0 : clamp((2.1 + back * 0.9 - Math.abs(bench)) / 0.98, 0, 1) * underpass
    const lowDoor = mix(0.166, 0.35, clamp((p.z - 9.83) / 1.22, 0, 1))
    const inclined = clamp(f.pitch + shoulder * 0.33 - this.vista * 0.132, -0.43, 1.34)
    const pitch = mix(mix(inclined, 0.043, tunnel), lowDoor, through)
    // Inside a portrait distance, narrow the lens instead of pushing a
    // wide-angle camera a few centimetres from the nose. Keep collision
    // handling on the physical orbit and leave the normal chase unchanged.
    const orbit = f.photo ? Math.max(f.zoom, 1.56) : Math.max(1.55, f.zoom - close * 0.58)
    const portrait = f.photo ? clamp((1.56 - f.zoom) / 0.79, 0, 1) : 0
    const zoom = orbit * (this.camera.aspect < 1 ? 1.15 : 1)
    if (cut || Math.abs(this.y - p.y) > 2.1) this.y = p.y
    this.y = mix(this.y, p.y, 1 - Math.exp(-dt * (f.pose.grounded ? 21 : 8)))
    // In a portrait, frame the low resting poses as well as standing cats.
    const pose = f.pose
    const restHeight =
      pose.action === 'curl'
        ? 0.244
        : pose.action === 'stretch'
          ? 0.196
          : pose.action === 'sniff'
            ? 0.213
            : pose.action === 'groom'
              ? 0.129
              : 0
    const lower = f.photo
      ? restHeight * clamp((2.61 - f.zoom) / 1.31, 0, 1) * clamp(pose.elapsed * 5.6, 0, 1)
      : 0
    this.aim.set(p.x, this.y + 0.41 + 0.055 * through - 0.168 * tunnel - lower - (f.guest ? 0.084 : 0), p.z)

    // A turn moves the lens along a curve even when the paws stand still.
    // Probe the next few degrees before a jamb or roof lantern crosses that arc.
    const spin = cut || f.photo || dt <= 0 ? 0 : clamp(deltaAngle(this.azimuth, yaw) / dt, -3, 3)
    this.azimuth = yaw
    const path = (elevation: number, turn = 0) => {
      const along = turn ? Math.cos(yaw + turn) : side
      const across = turn ? -Math.sin(yaw + turn) : front
      const radius = zoom * Math.cos(elevation)
      const shift = shoulder * 1.32 * clamp((1.443 - elevation) / 0.73, 0, 1)
      this.eye
        .set(-across * radius + along * shift, Math.sin(elevation) * zoom, along * radius + across * shift)
        .add(this.anchor)
      const under = floor(plan, this.eye.x, this.eye.z, p.y + 0.15)
      if (under.deck) this.eye.y = Math.max(this.eye.y, under.y + 0.18)
      return boom(plan, this.anchor, this.eye)
    }
    const ceiling = 1.527
    const rise = () => {
      let best = path(pitch),
        result = 0
      if (best * zoom < (f.photo ? Math.min(0.94, zoom * 0.97) : 1.91)) {
        for (let i = 1; i <= 9; i++) {
          const amount = ((ceiling - pitch) * i) / 9
          const sample = path(pitch + amount)
          if (sample > best + 0.018) {
            result = amount
            best = sample
          }
          if (sample * zoom > 2.42 || sample >= 0.97) break
        }
      }
      return result
    }
    const automatic = !f.photo && tunnel < 0.35
    this.anchor.copy(this.aim)
    const immediate = automatic || f.photo ? rise() : 0
    let want = immediate
    const anticipate = automatic && through < 0.5 && !cut && dt > 0 && f.pose.grounded && f.pose.speed > 0.1
    // Probe a short distance along the current line of travel. At a door
    // frame the camera can begin to rise before the present orbit is blocked.
    if (anticipate) {
      const dx = p.x - this.last.x,
        dz = p.z - this.last.z
      const scale = Math.min(0.91 / Math.max(0.00001, Math.hypot(dx, dz)), 0.26 / dt)
      for (const t of [1, 0.5]) {
        this.anchor.set(this.aim.x + dx * scale * t, this.aim.y, this.aim.z + dz * scale * t)
        const future = rise()
        if (future > want) want = future
      }
      this.anchor.copy(this.aim)
    }
    const vx = p.x - this.last.x,
      vz = p.z - this.last.z
    this.last.set(p.x, p.y, p.z)
    this.lift = f.photo
      ? want
      : automatic
        ? clamp(
            cut ? want : mix(this.lift, want, 1 - Math.exp(-dt * (want > this.lift ? 13.5 : 6.5))),
            0,
            ceiling - pitch,
          )
        : 0
    let amount = path(pitch + this.lift)
    if (amount * zoom < 0.69 && immediate > this.lift) {
      this.lift = immediate
      amount = path(pitch + this.lift)
    }
    let approachLimit = 1
    if (anticipate) {
      const ratio = Math.min(0.91 / Math.max(0.00001, Math.hypot(vx, vz)), 0.25 / dt)
      for (const t of [1, 0.5]) {
        this.anchor.set(this.aim.x + vx * ratio * t, this.aim.y, this.aim.z + vz * ratio * t)
        const future = path(pitch + this.lift)
        if (future > 0.15) approachLimit = Math.min(approachLimit, future + 0.043 * t)
      }
      this.anchor.copy(this.aim)
      path(pitch + this.lift)
    }
    if (automatic && Math.abs(spin) > 0.06) {
      for (const t of [0.055, 0.135, 0.213]) {
        const future = path(pitch + this.lift, spin * t)
        if (future > 0.19) approachLimit = Math.min(approachLimit, future + 0.12 * t)
      }
      path(pitch + this.lift)
    }
    const expected = Math.min(amount, approachLimit)
    this.free = f.photo ? amount : Math.min(amount, mix(this.free, expected, 1 - Math.exp(-dt * 11)))
    this.camera.position.lerpVectors(this.aim, this.eye, Math.max(0.003, this.free))
    this.center.copy(this.aim)
    this.center.x += side * (shoulder * 0.29 + this.sidestep * 0.37)
    this.center.z += front * (shoulder * 0.29 + this.sidestep * 0.37)
    this.center.y -= close * 0.19
    this.center.y +=
      (((f.photo ? 0 : 0.28 * (1 - tunnel) - 0.31 * shoulder) + Math.max(0, -pitch) * zoom * 0.57) *
        this.free *
        zoom) /
      3.3
    // Scale framing with the collision-resolved boom so a wall cannot
    // move the animal completely out of a wide photo.
    const magnification = 1 + 1.94 * Math.pow(portrait, 1.397) * this.free
    if (this.camera.zoom !== magnification) {
      this.camera.zoom = magnification
      this.camera.updateProjectionMatrix()
    }
    const framing = ((f.offset || 0) * this.free * orbit) / (f.zoom * magnification)
    this.center.x -= side * framing
    this.center.z -= front * framing
    this.camera.lookAt(this.center)
  }
}
