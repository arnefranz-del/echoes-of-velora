import * as T from 'three'
import { clamp, deltaAngle, mix, type Position, type Quality, type Save } from '../core/types'
import type { CounterVisit } from '../core/counter'
import { Streets } from './folkWalk'
import { neighbour } from './folkDress'
import { Gifts } from './folkGifts'
import type { Trade } from './folkFace'
import { detailLayer } from './depth'

const smooth = T.MathUtils.smoothstep
const { sin, atan2, hypot, abs } = Math

function shopkeeper(
  material: T.Material,
  role: Trade,
  x: number,
  y: number,
  z: number,
  yaw: number,
  size: number,
) {
  const eras = [false, true].map((future) => {
    const actor = neighbour(role, future, material)
    actor.mesh.position.set(x, y, z)
    actor.mesh.rotation.y = yaw
    actor.mesh.scale.multiplyScalar(size)
    actor.mesh.layers.set(detailLayer)
    return actor
  })
  let last = -Infinity,
    heard = -Infinity,
    noticed = -Infinity,
    turned = 0,
    tilt = 0,
    attention = 0
  return {
    actors: eras,
    update(
      t: number,
      motion: boolean,
      future: boolean,
      camera: T.PerspectiveCamera,
      quality: Quality,
      p: Position,
      call: boolean,
      reset: boolean,
      counter: CounterVisit | undefined,
      gift: Position | undefined,
    ) {
      const actor = eras[+future]
      eras[+!future].mesh.visible = false
      const range = camera.position.distanceTo(actor.mesh.position)
      actor.mesh.visible = range < (quality === 'low' ? 23 : quality === 'medium' ? 29 : 38)
      if (!actor.mesh.visible) return
      actor.detail(range < camera.zoom * (quality === 'low' ? 7.5 : 12))
      actor.mesh.castShadow = quality !== 'low' && range < 16
      const dx = p.x - x,
        dz = p.z - z
      const distance = hypot(dx, dz),
        angle = deltaAngle(yaw, atan2(dx, dz))
      // At the outer side of a counter the cat can call from beside the
      // attendant. Farther away only respond to a voice in front.
      const here = (distance < 2.6 || (distance < 8.6 && abs(angle) < 1.86)) && abs(y - p.y) < 2.1
      if (reset || !motion || t < last) heard = noticed = -Infinity
      // Lower the hand before the next possible reply at the counter.
      // Consecutive calls in the street don't restart an unfinished wave.
      if (call && here && t - heard >= 1.94) {
        // A second reply can start while they still have their eyes on us.
        if (t - heard > 3.8) noticed = t
        heard = t
      }
      const visit = motion && counter?.stall === role ? counter : undefined
      const age = visit?.age ?? t - heard,
        offset = role === 'stars' ? 0.19 : 0
      const hello = motion
        ? smooth(age, 0.18 + offset, 0.55 + offset) * (1 - smooth(age, 1.51, 1.94))
        : Number(call && here)
      // Follow the paper with a second, quicker tip of the hat. The
      // florist lifts a hand as the petals fly back over the counter.
      const second = visit?.swat ?? -1
      const startle = smooth(second, 0.24, 0.54) * (1 - smooth(second, 0.87, 1.34))
      const greet = Math.max(hello, startle)
      const wave = motion && greet > 0 ? sin((age - 0.65) * 10.78) * smooth(age, 0.41, 0.7) : 0
      // The free hand drums twice on the wood, landing with the two
      // answering taps of the sound cue at 0.67 and 0.81 seconds.
      const tap = motion && age > 0.53 && age < 0.81 ? sin(((age - 0.53) * Math.PI) / 0.14) ** 2 : 0
      // Only a meow interrupts the observer's long look through the lens.
      const watching = role === 'stars' ? 0 : 1 - smooth(distance, 2.84, 5.72)
      const weight = here
        ? Math.max(watching, motion ? smooth(t - noticed, 0.06, 0.34) * (1 - smooth(age, 2.7, 3.8)) : greet)
        : 0
      const focus = role === 'stars' ? -0.213 : 0.245 + 0.086 * sin(t * 1.7)
      const turn = role === 'stars' ? 0 : -0.19 + 0.282 * sin(t * 0.87) + 0.091 * sin(t * 0.43)
      const watch =
        visit && gift
          ? Math.max(
              smooth(age, 0, 0.422) * (1 - smooth(age, 1.52, 1.9)),
              smooth(second, 0.16, 0.32) * (1 - smooth(second, 1.21, 1.55)),
            )
          : 0
      const subject =
        gift && watch ? mix(angle, deltaAngle(yaw, atan2(gift.x - x, gift.z - z)), watch) : angle
      const height = gift ? mix(p.y + 0.39, gift.y, watch) : p.y + 0.39
      const gaze = clamp(
        atan2(y + 1.481 * size - height, distance),
        -0.27,
        role === 'tickets' ? 0.409 : 0.559,
      )
      const dt = t - last,
        snap = reset || !motion || dt > 0.27 || dt < 0
      const follow = snap ? 1 : 1 - Math.exp(-dt * 8.46)
      turned = mix(turned, mix(turn, clamp(subject, -1.099, 1.099), weight), follow)
      tilt = mix(tilt, mix(focus, gaze, weight), follow)
      attention = mix(attention, weight, snap ? 1 : 1 - Math.exp(-dt * 4.9))
      actor.pose(
        t,
        turned,
        tilt + (greet ? greet * 0.052 * sin(age * 7.26) : 0) - 0.21 * startle,
        greet,
        wave,
        attention,
        tap,
        visit,
      )
      last = t
    },
  }
}

export class Neighbours {
  readonly root = new T.Group()
  private readonly material = new T.MeshStandardMaterial({
    roughness: 0.79,
    vertexColors: true,
    side: T.DoubleSide,
  })
  private readonly residents = [
    shopkeeper(this.material, 'flowers', -2.283, 0.36, -13.632, 0, 1),
    shopkeeper(this.material, 'tickets', 20.327, 1.64, -30.738, -Math.PI / 2, 1.022),
    shopkeeper(this.material, 'stars', -15.103, 8.963, -124.938, 0.748, 0.905),
  ]
  private streets = new Streets()
  private gifts = new Gifts(this.material)
  private calling = false
  private era?: Save['era']
  constructor() {
    this.root.add(this.streets.root, this.gifts.root)
    for (const shop of this.residents)
      for (const { mesh } of shop.actors) {
        mesh.visible = false
        this.root.add(mesh)
      }
  }
  update(
    t: number,
    motion: boolean,
    s: Save,
    camera: T.PerspectiveCamera,
    detail: Quality,
    p: Position,
    meow: boolean,
    counter?: CounterVisit,
  ): Position | undefined {
    if (!motion) t = 0
    const changed = this.era !== s.era
    const call = meow && (!this.calling || changed || !motion)
    const gift = this.gifts.update(counter, motion, s.era === 2126)
    for (const shop of this.residents)
      shop.update(t, motion, s.era === 2126, camera, detail, p, call, changed, counter, gift)
    this.streets.update(t, s.era === 2126, camera, detail)
    this.calling = meow
    this.era = s.era
    return gift
  }
  dispose() {
    this.root.removeFromParent()
    for (const shop of this.residents)
      for (const { mesh } of shop.actors) {
        mesh.skeleton.dispose()
        mesh.geometry.dispose()
      }
    this.streets.dispose()
    this.gifts.dispose()
    this.root.clear()
    this.material.dispose()
  }
}
