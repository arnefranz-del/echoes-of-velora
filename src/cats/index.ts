import { Vector3 } from 'three'
import type { Plan } from '../world/plan'
import { Stride } from './stride'
import { along, sculptBody, type Limb } from './body'
import { sculptHead, skullCentre } from './head'
import { palette } from './paint'
import { pawShadows } from './contact'
import { Sculpt, V, TAU, mix, sat, smooth } from './sculpt'

export type CatPose = {
  speed: number
  grounded: boolean
  vertical: number
  longLeap?: boolean
  impact?: number
  sinceLanding?: number
  turn: number
  balance: boolean
  sneak: boolean
  action: 'idle' | 'sit' | 'curl' | 'stretch' | 'groom' | 'sniff' | 'meow' | 'nudge' | 'carry' | 'slip'
  elapsed: number
  /** Mouth and head response independent of a seated body. */
  reply?: number
  /** Look at a nearby object, with angle measured relative to the nose. */
  attention?: { angle: number; tilt: number; strength: number }
  /** Local-space position of the portrait camera. Only used while time is frozen. */
  portrait?: Vector3
  /** In a paired portrait the tail curls away from the neighbouring cat. */
  portraitSide?: number
  nestle?: number
  slowBlink?: number
  indoors?: boolean
  /** Reach one paw up to the seed tray or cistern latch. */
  swat?: boolean
  rightPaw?: boolean
  /** Item centre relative to the cat's resting plane, in metres. */
  contactHeight?: number
}

/** Two-link inverse kinematics. The opposing sign on the hind limb puts
 * the stifle ahead of the hock, rather than mirroring the elbow. */
function hinge(start: Vector3, end: Vector3, out: Vector3, fore: boolean, size: number) {
  const dy = end.y - start.y,
    dz = end.z - start.z
  const d = Math.max(0.0001, Math.hypot(dy, dz))
  const a = (fore ? 0.142 : 0.138) * size,
    b = (fore ? 0.155 : 0.149) * size
  const t = sat((d * d + a * a - b * b) / (2 * d * d))
  const height = Math.sqrt(Math.max(0.0001, a * a - d * d * t * t)) * (fore ? 1 : -1)
  out.lerpVectors(start, end, t)
  out.y += (height * dz) / d
  out.z -= (height * dy) / d
}

const idle: CatPose = {
  speed: 0,
  turn: 0,
  grounded: true,
  vertical: 0,
  balance: false,
  sneak: false,
  action: 'idle',
  elapsed: 0,
}

/**
 * +Y up, -Z forward. Distances are in metres, all clocks are in seconds.
 * Set the root transform before calling update for world-space foot locking.
 */
export function createCat(era: 1926 | 2126) {
  const sculpt = new Sculpt()
  const colors = palette(era === 1926)
  const { spine, tail, legs } = sculptBody(sculpt, colors)
  const { head, ears, eyes, jaw, tongue, mouth, crease, lids, releaseWhiskers } = sculptHead(sculpt, colors)
  const view = sculpt.bind(era)
  const { root } = view
  const regard = view.look.clone()
  const contacts = pawShadows(
    legs.map((l) => l.paw),
    colors.tabby ? 1.038 : 1.106,
  )
  root.add(contacts.mesh)
  head.scale.setScalar(colors.tabby ? 1.015 : 1.087)
  root.name = colors.tabby ? 'Tabby · 1926' : 'Blue · 2126'

  const steps = new Stride(root)
  const target = V(),
    delta = V(),
    previous = V(),
    next = V()
  let time = 0,
    slow = 1,
    stride = 0,
    sit = 0,
    curl = 0,
    groom = 0,
    stretch = 0,
    search = 0,
    push = 0,
    reach = 0,
    speak = 0,
    carry = 0,
    crouch = 0,
    motion = 0,
    running = 0,
    air = 0,
    bound = 0,
    tilt = 0,
    interest = 0,
    glance = 0,
    lookDown = 0,
    turn = 0
  let first = true

  function update(dt: number, state: CatPose, plan?: Plan) {
    dt = Math.max(0, Math.min(dt, 0.1))
    time += dt
    const { action, speed, elapsed } = state
    const damp = (value: number, goal: number, response = 13) =>
      mix(value, goal, first ? 1 : 1 - Math.exp(-response * dt))
    const pose = (name: CatPose['action']) => Number(action === name)
    const restRate = speed > 0.15 ? 24 : 6
    sit = damp(sit, pose('sit') + pose('groom'), restRate)
    groom = damp(groom, pose('groom'), 8)
    curl = damp(curl, pose('curl'), restRate)
    stretch = damp(stretch, pose('stretch'), restRate)
    search = damp(search, pose('sniff'), 12)
    const nudge = pose('nudge')
    push = damp(push, state.swat ? 0 : nudge * Math.sin(Math.PI * sat(elapsed / 0.55)), 19)
    const pawSide = state.rightPaw ? 1 : -1
    const heightRatio = sat(((state.contactHeight ?? 0.363) - 0.024) / 0.339)
    const bat = smooth(0, 0.202, elapsed) * (1 - smooth(0.249, 0.494, elapsed))
    reach = damp(reach, state.swat ? nudge * bat : 0, 37)
    speak = damp(speak, Math.max(state.reply ?? 0, pose('meow') * (0.58 + 0.42 * Math.sin(time * 16))), 23)
    carry = damp(carry, pose('carry'), 13)
    // Resting and ground-level gestures already lower the skull. Adding
    // another crouch would push the head through its neck or the floor.
    const lowers =
      action === 'slip' || (state.sneak && (action === 'idle' || action === 'carry' || action === 'meow'))
    crouch = damp(crouch, lowers ? 1 : 0)
    // Ease rates differ. Normalize the actors competing for the vertical
    // reach instead of adding two full spine drops during an interruption.
    const blend = Math.max(1, crouch + stretch + search + push)
    crouch /= blend
    stretch /= blend
    search /= blend
    push /= blend
    motion = damp(motion, smooth(0.01, 0.5, speed), 21)
    running = damp(running, smooth(2.42, 3.98, speed), 10)
    air = damp(air, state.grounded ? 0 : 1, 26)
    bound = damp(bound, state.longLeap && !state.grounded ? 1 : 0, 16)
    tilt = damp(tilt, Number(state.balance), 6)
    turn = damp(turn, Math.max(-1, Math.min(1, state.turn * 0.26)), 7)

    slow = damp(slow, smooth(1.95, 0.8, speed), 15)
    const step = mix(0.638 - 0.185 * slow, 1.19, running)
    const duty = mix(0.528 + slow * 0.11, 0.306, running)
    // Looking over a ledge leaves the feet planted even as the head dips.
    const walking = state.grounded && air + sit + curl + stretch < 0.08 && (motion > 0.05 || !!plan)
    stride = (stride + steps.advance(dt, speed, step, first, walking, state.grounded ? plan : undefined)) % 1
    // Keep the chest over the uphill feet. The head cancels part of the
    // shoulder pitch to keep the next stone in view.
    const grade = steps.grade * (1 - air) * (1 - sit) * (1 - curl)
    const bank = turn * motion * (0.013 + 0.011 * running) * (1 - air)
    const phase = TAU * stride
    const swing = Math.sin(phase),
      bounce = Math.cos(phase * 2)
    const bodyBeat = (bounce * 0.007 + running * 0.018 * swing) * motion * (1 - air)
    const tuck = search * 0.143 + push * 0.094 + stretch * 0.201
    const lift = sat(state.vertical * 0.18),
      fall = sat(-state.vertical * 0.18)
    // The wrists take the load before the haunches. Use the simulation
    // impact and elapsed time so a slow frame can't extend the crouch.
    const landing = state.sinceLanding ?? 1
    const absorb = (delay: number) => {
      const t = (landing - delay) / 0.062
      return t <= 0 || t > 7 ? 0 : (state.impact ?? 0) * t * Math.exp(1 - t) * (1 - crouch)
    }
    const foreLoad = absorb(0),
      hindLoad = absorb(0.051)
    const span = bound * air * (1 - fall * 0.71)
    const lick = groom * (0.5 + 0.5 * Math.sin(11 * time))
    const high = 0.018 * (1 - motion * 0.49) * (1 - sit) * (1 - crouch) * (1 - stretch) * (1 - search)

    const weight =
      (state.attention?.strength ?? 0) *
      (1 - motion * 0.77) *
      (1 - groom) *
      (1 - push) *
      (1 - search) *
      (1 - stretch)
    interest = damp(interest, weight, 7)
    glance = damp(glance, (state.attention?.angle ?? 0) * weight, 7)
    lookDown = damp(lookDown, (state.attention?.tilt ?? 0) * weight, 7)

    // A soft spine travelling from the occiput to the sacrum. Shape changes
    // are blended in joint space so stopping, carrying and jumping can overlap.
    for (const { joint } of spine) {
      const { y, z } = joint.rest
      const t = sat((z + 0.384) / 0.734)
      const shoulder = smooth(0.064, -0.288, z)
      const hip = smooth(0.027, 0.25, z)
      const arch = Math.sin(Math.PI * t)
      const sway = motion * (0.011 * swing * (1 - 2 * t) + 0.004 * tilt * Math.sin(time * 6))
      const gait = running * 0.038 * swing * arch * (1 - air) + bodyBeat
      const x = sway + turn * (0.055 * arch - 0.035) - bank - pawSide * reach * shoulder * 0.019
      const drop =
        shoulder * tuck +
        crouch * (0.105 + 0.029 * shoulder) +
        0.063 * mix(foreLoad, hindLoad, smooth(-0.128, 0.2, z))
      const nape = smooth(-0.188, -0.358, z)
      const belly = smooth(-0.21, -0.022, z) * smooth(0.15, 0.024, z) * (1 - curl) * (1 - sit) * (1 - stretch)
      joint.position.set(
        x,
        y +
          high +
          gait -
          0.0058 * belly -
          drop +
          stretch * 0.029 * hip +
          0.0025 * Math.sin(time * 3) * shoulder +
          air * (0.062 * (shoulder - hip) * (lift - fall) + 0.022 * arch),
        z +
          (running * 0.06 * swing * (1 - air) - 0.058 * span) * (0.5 - t) -
          shoulder * (0.081 * stretch + 0.043 * search + 0.082 * push),
      )
      // Sitting folds the loin down, leaving the forelegs straight.
      target.set(
        x,
        y +
          0.029 * shoulder +
          0.024 * nape -
          0.229 * smooth(0.29, 0.86, t) +
          (colors.tabby ? 0.013 : 0.054) * hip,
        z * (0.8 - 0.245 * shoulder),
      )
      joint.position.lerp(target, sit)
      joint.position.z -= grade * 0.083
      joint.position.y += Math.abs(grade) * 0.027 + mix(steps.shoulders, steps.hips, smooth(-0.21, 0.2, z))
      joint.position.z -= reach * 0.049 * shoulder
      joint.position.y += reach * 0.029 * shoulder
      joint.position.y -= nape * (groom * 0.117 + search * 0.097 + push * 0.058 + stretch * 0.022)
      joint.position.x -= nape * (groom * 0.053 + glance * 0.021)
      const a = mix(-1.54, 3.35, t)
      target.set(
        0.118 * Math.cos(a) - 0.022,
        (colors.tabby ? 0.113 : 0.129) + 0.0022 * Math.sin(time * (colors.tabby ? 2.45 : 2.33)),
        0.117 * Math.sin(a) + 0.002 - 0.043 * smooth(0.71, 0.93, t),
      )
      joint.position.lerp(target, curl)
      joint.rotation.set(0, 0, (turn * 0.096 + motion * swing * (shoulder * 0.13 - hip * 0.09)) * (1 - curl))
      joint.scale.x =
        1 +
        0.22 * curl * (0.74 + 0.26 * arch) +
        sit * (colors.tabby ? 1 : 0.685) * (0.075 + 0.153 * arch + 0.113 * hip)
      joint.scale.y =
        1 +
        (colors.tabby ? 0.055 : 0.016) * belly +
        0.016 * Math.sin(time * (colors.tabby ? 2.45 : 2.33)) * shoulder -
        0.105 * curl +
        0.117 * smooth(-0.32, -0.13, z) * arch * sit
    }
    for (let i = 0; i < spine.length; ++i) {
      const joint = spine[i].joint
      const a = spine[Math.max(0, i - 1)].joint,
        b = spine[Math.min(spine.length - 1, i + 1)].joint
      previous.subVectors(b.position, a.position)
      next.subVectors(b.rest, a.rest)
      joint.rotation.order = 'YXZ'
      joint.rotation.y = Math.atan2(previous.x, previous.z)
      joint.rotation.x =
        -Math.atan2(previous.y, Math.hypot(previous.x, previous.z)) + Math.atan2(next.y, next.z) * (1 - curl)
    }

    const restClose = state.nestle ?? 0
    head.position.copy(skullCentre)
    head.position.x =
      -pawSide * reach * 0.039 - turn * 0.056 - bank - groom * 0.058 + motion * 0.006 * swing - glance * 0.036
    head.position.y +=
      Math.abs(grade) * 0.027 +
      steps.shoulders * 0.56 +
      (colors.tabby ? 0.004 : -0.018) +
      high +
      reach * 0.038 +
      bodyBeat * 0.61 +
      0.003 * Math.sin(time * 2.7) -
      crouch * 0.168 -
      foreLoad * 0.046 -
      search * ((colors.tabby ? 0.301 : 0.269) + 0.007 * Math.sin(time * 22)) -
      0.27 * stretch -
      0.186 * push +
      sit * 0.048 -
      groom * (0.132 + 0.011 * lick) +
      air * 0.05 * (lift - fall)
    head.position.z -=
      grade * 0.083 +
      -0.017 +
      span * 0.033 +
      0.092 * stretch +
      0.044 * search +
      0.101 * push -
      0.162 * sit +
      0.017 * carry
    head.position.lerp(
      target.set(
        -0.081 - 0.015 * restClose,
        (colors.tabby ? 0.132 : 0.148) + restClose * (colors.tabby ? 0.004 : -0.002),
        -0.132,
      ),
      curl,
    )
    // An interrupted stretch and an immediate sniff have different ease
    // times. They must share one available reach to the floor.
    const clearance = colors.tabby ? 0.139 : 0.149
    head.position.y = Math.max(head.position.y, clearance - 0.007 * curl)
    const gaze = (0.21 * Math.sin(time * 1.07) + 0.13 * Math.sin(time * 0.49)) * (1 - motion) * (1 - search)
    // Short, paired saccades precede a head turn and settle quickly.
    const orient =
      0.79 * turn +
      0.24 * Math.tanh(Math.sin(time * 1.72 - 0.88) * 10) +
      0.18 * Math.tanh(Math.sin(time * 2.9) * 14)
    const shade = state.indoors
    regard.x = damp(regard.x, -0.219 * orient - 0.146 * glance, 29)
    regard.y = damp(
      regard.y,
      0.043 * Math.tanh(Math.sin(time * 0.96 - 2.41) * 11) - 0.086 * search + 0.087 * speak - 0.22 * lookDown,
      23,
    )
    regard.z = damp(
      regard.z,
      Math.min(
        0.66,
        (shade ? 0.606 : colors.tabby ? 0.376 : 0.431) + 0.117 * speak + 0.051 * search + 0.045 * motion,
      ),
      4.6,
    )
    head.rotation.order = 'YXZ'
    head.rotation.y = mix(
      gaze * (1 - 0.846 * interest) +
        glance +
        turn * 0.42 +
        groom * 0.34 +
        search * 0.09 * Math.sin(time * 8),
      -0.43 + (colors.tabby ? 0.772 : 0.912) * restClose,
      curl,
    )
    head.rotation.x = mix(
      0.032 * Math.sin(time * 2.5) -
        grade * 0.676 -
        lookDown -
        reach * 0.19 -
        search * 0.74 -
        push * 0.62 -
        stretch * 0.18 -
        groom * (0.8 + 0.1 * lick) +
        speak * 0.29 +
        carry * 0.09 +
        air * 0.22 * (lift - fall),
      -0.15,
      curl,
    )
    head.rotation.z =
      turn * 0.077 +
      0.046 * Math.sin(time * 1.67) * (1 - motion) +
      groom * 0.16 +
      (0.115 + (colors.tabby ? -0.197 : 0.06) * restClose) * curl
    // Looking at the photographer is an optional presentation pose. Work
    // from the unmodified gaze every time, including on repeated dt=0 draws.
    view.look.copy(regard)
    let eyeContact = 0
    if (state.portrait && (action === 'sit' || action === 'idle') && speed < 0.02 && state.grounded) {
      delta.subVectors(state.portrait, head.position)
      const yaw = Math.atan2(-delta.x, -delta.z)
      const pitch = Math.atan2(delta.y, Math.hypot(delta.x, delta.z))
      eyeContact = (1 - smooth(1.05, 1.9, Math.abs(yaw))) * (1 - smooth(0.62, 1.13, Math.abs(pitch)))
      // The tom turns an ear towards his companion. Both still look at
      // the same lens, with the eyes picking up the rest of the angle.
      const listen = !colors.tabby && state.portraitSide ? state.portraitSide * 0.243 : 0
      const aimY = Math.max(-0.849, Math.min(0.849, yaw * 0.887 + listen))
      const aimX = Math.max(-0.416, Math.min(0.576, pitch * 0.865 + (colors.tabby ? -0.024 : 0.03)))
      head.rotation.y = mix(head.rotation.y, aimY, eyeContact)
      head.rotation.x = mix(head.rotation.x, aimX, eyeContact)
      const cant = state.portraitSide
        ? state.portraitSide * (colors.tabby ? 0.045 : -0.143)
        : colors.tabby
          ? -0.014
          : 0.034
      head.rotation.z = mix(head.rotation.z, cant, eyeContact)
      view.look.x = mix(regard.x, -0.42 * (yaw - aimY), eyeContact)
      view.look.y = mix(regard.y, 0.38 * (pitch - aimX), eyeContact)
      view.look.z = mix(regard.z, shade ? 0.631 : colors.tabby ? 0.567 : 0.557, eyeContact)
    }
    // Ease the lids down on a quiet perch. Once settled, the closing
    // stroke is quicker than the return. The two animals blink separately.
    // The reunion supplies its own timing. Lens contact holds a calm gaze.
    const calm = sit * (1 - speak) * (1 - interest)
    const blinkPhase = ((time + (colors.tabby ? 1.38 : 0.98)) % 4.6) - 2.3
    const blinkTime = blinkPhase < 0 ? 0.126 + 0.164 * calm : 0.166 + 0.326 * calm
    const resting = calm * (shade ? 0.041 : 0.112) * (0.75 + 0.25 * Math.cos(time * 1.37))
    const spontaneous = Math.max(resting, smooth(blinkTime, 0.024, Math.abs(blinkPhase)))
    const blink = Math.max(
      curl,
      groom * 0.85,
      state.slowBlink ?? mix(spontaneous, colors.tabby ? 0.049 : 0.039, eyeContact),
    )
    view.closure.value = blink
    for (let i = 0; i < 2; ++i) {
      const s = i ? 1 : -1
      const flick = smooth(0.24, 0.02, Math.abs(((time + 0.69 * i) % 4.86) - 1.6))
      const relaxed = state.portraitSide
        ? (colors.tabby ? 0.117 : 0.079) * (state.portraitSide === s ? 1 : 0.42)
        : 0
      ears[i].rotation.set(
        -0.51 * running - 0.32 * air - 0.22 * search + 0.19 * flick,
        -s * (0.53 * flick + 0.13 * Math.sin(time * 2.82) + search * 0.36) + turn * 0.51 + glance * 0.21,
        -s * (0.16 * curl + 0.14 * flick + 0.1 * running + relaxed),
      )
      eyes[i].scale.y = 1 - 0.976 * blink
      eyes[i].position.z = eyes[i].rest.z - skullCentre.z + 0.011 * blink
      eyes[i].position.y = -0.0021 * blink
      eyes[i].rotation.z = s * 0.077 * blink
      for (const { bone, falloff } of lids[i]) {
        const w = blink * falloff
        bone.position.y = -0.0021 * w
        bone.position.z = -0.004 * w
        bone.scale.y = 1 - 0.993 * w
        bone.rotation.z = s * 0.077 * w
      }
    }
    crease.position.z = 0.021 * (1 - blink)
    const gape = 0.309 * speak + 0.171 * carry + 0.183 * groom + 0.23 * lick
    for (const { bone, weight, cavity } of jaw) {
      bone.rotation.x = -gape * weight
      bone.position.z = bone.rest.z - skullCentre.z + 0.016 * cavity * smooth(0.0, 0.14, gape)
    }
    // The tongue is already attached to the rotating mandible. Pull its
    // tip up and back inside the lower lip for a call. Only a lick extends it.
    const call = speak * (1 - groom)
    tongue.position.z = -0.044 - 0.022 * lick + (colors.tabby ? 0.0084 : 0.013) * call
    tongue.scale.setScalar(0.05 + 0.95 * Math.max(groom, speak))
    tongue.position.y = (colors.tabby ? -0.018 : -0.019) + 0.004 * groom + 0.012 * call + 0.002 * lick

    function driveLeg(leg: Limb, index: number) {
      const { front, side, origin, end, bend, paw, rings } = leg
      const p = leg.target
      const r = front ? spine[15].joint : spine[36].joint
      origin.copy(r.position)
      origin.x += paw.rest.x * 0.93
      origin.y += 0.005
      origin.z -= front ? 0.014 : 0
      origin.z += motion * (front ? 0.034 : -0.021) * swing * side
      origin.y += motion * side * swing * (front ? 0.011 : -0.008)
      const offset = front ? 0 : mix(0.51 - 0.23 * slow, 0.54, running)
      const timing = side < 0 ? 0 : mix(0.5, 0.112, running)
      const t = (stride + offset + timing) % 1
      const planted = t < duty
      const flight = sat((t - duty) / (1 - duty))
      const toe = Math.sin(Math.PI * flight) ** 1.16
      // The Hermite swing matches the support velocity at both ends.
      const path = planted
        ? t - duty * 0.5
        : duty * (0.5 - smooth(0, 1, flight)) + (1 - duty) * flight * (1 - flight) * (1 - 2 * flight)
      p.copy(paw.rest)
      p.z += side * (front ? 0.022 : -0.029) * (1 - motion) * (1 - air)
      p.z += path * step * motion * (1 - air)
      const clearance = (0.048 + 0.036 * running) * motion * (1 - air) * (1 - 0.46 * crouch)
      p.y += toe * clearance
      p.x += side * toe * 0.007 * motion
      p.x *= 1 - 0.4 * tilt

      const lead = side * (front ? 1 : -1)
      p.y += air * ((front ? 0.113 + 0.085 * lift - 0.054 * fall : 0.074 + 0.115 * fall) + lead * 0.013)
      p.z += air * ((front ? -0.144 + 0.081 * lift : 0.169 - 0.171 * fall) + lead * 0.034)
      p.z += (front ? -0.087 : 0.104) * span
      if (front) p.y -= 0.039 * span * fall
      p.z -= front ? 0.276 * stretch + 0.074 * search : 0.017 * stretch
      if (front && side === pawSide) {
        p.z -= 0.218 * reach
        p.x -= pawSide * 0.027 * reach
        // A low swat traces a shallow arc over the floor before it touches the toy.
        p.y +=
          reach *
          (heightRatio * (0.339 + 0.039 * Math.cos(elapsed * 8.9)) + 0.147 * (1 - heightRatio) * (1 - reach))
      }
      if (front && side > 0) {
        p.z -= 0.148 * push
        p.y += 0.046 * push
      }
      const settle = colors.tabby ? 0.006 : 0.026
      p.lerp(
        target.set(paw.rest.x * (front ? 0.678 : 1.43), 0.024, front ? -0.173 + side * settle : -0.021),
        sit,
      )
      if (front && side < 0) p.lerp(target.set(-0.085, 0.191 + 0.009 * lick, -0.31), groom)
      p.lerp(
        target.set(
          front ? -0.05 - 0.037 * restClose + side * 0.033 : -0.064,
          0.024,
          front ? -0.173 + side * 0.007 : 0.099,
        ),
        curl,
      )

      paw.position.copy(p)
      const flex = 0.12 + 0.48 * Math.sin((flight - 0.5) * Math.PI)
      paw.rotation.set(
        motion * toe * flex * (1 - air) - air * (front ? -0.14 + 0.29 * fall : 0.58 + 0.25 * lift),
        -0.062 * side,
        0,
      )
      paw.rotation.y = mix(paw.rotation.y, front ? -0.65 + 0.74 * restClose : 1.04, curl)
      if (front && side < 0) paw.rotation.x += groom * 0.83
      if (front && side === pawSide) paw.rotation.x += reach * 0.446
      const batting = front && ((side === pawSide && reach > 0.008) || (side > 0 && push > 0.008))
      const grounded = walking && !batting
      steps.step(index, leg, t, duty, motion, clearance, grounded)
      if (grounded) origin.z += 0.184 * (p.z - paw.rest.z)
      end.set(0, front ? 0.037 : 0.107, front ? 0.016 : 0.061)
      if (grounded) {
        // The wrist and hock follow the sole partway as it levels out
        // on a stone. Keep the top of the limb attached to the torso.
        delta.copy(end).applyQuaternion(steps.feet[index].shadow.rotation)
        end.lerp(delta, 0.58)
      }
      end.add(p)
      if (front && side === pawSide) {
        end.y -= reach * 0.076 * heightRatio
        end.z += reach * 0.047
      }
      if (!front) {
        end.z += 0.086 * sit
        end.y -= 0.077 * sit
      }
      end.lerp(
        target.set(
          front ? -0.015 - 0.036 * restClose + side * 0.029 : -0.024,
          front ? 0.038 : 0.047,
          front ? -0.149 : 0.086,
        ),
        curl,
      )
      hinge(origin, end, bend, front, colors.tabby ? 1 : 0.934)
      if (!front) bend.z += 0.012 * motion
      bend.y = Math.max(0.052, bend.y)
      if (!front && sit > 0.001) bend.lerp(target.set(paw.rest.x * 1.52, 0.134, 0.058), sit)
      bend.lerp(target.set(front ? 0.018 : -0.038 + side * 0.028, 0.087, front ? -0.138 : 0.028), curl)
      for (let i = 0; i < rings.length; ++i) {
        const { bone, t } = rings[i]
        along(t, origin, bend, end, p, bone.position)
        if (t < 0) bone.position.y += t * 0.129 * curl
        if (!front && t > 0 && t < 1) bone.position.z += 0.011 * Math.sin(Math.PI * t)
        // The tibia angles towards the body at the hock. Above it the
        // thigh rounds away from the torso instead of drawing a straight bar.
        if (!front && t > 0 && t < 3) {
          const shape =
            (0.016 * Math.sin(t * 1.94) - 0.005 * Math.sin(t * 3.25)) * Math.sin((Math.PI * t) / 3)
          bone.position.x += side * shape * (1 - sit) * (1 - curl) * (1 - 0.26 * motion)
        }
        const fold = front ? curl : Math.max(curl, sit * 0.28)
        const tucked = curl * smooth(1.81, 0.58, t)
        bone.scale.z =
          1 - 0.39 * fold - 0.22 * curl + (front ? 0.45 * curl * smooth(0.3, 1.3, t) : 0.49 * tucked)
        bone.scale.x = 1 - 0.56 * curl + (front ? 0.41 * curl * smooth(0.1, 1.2, t) : 0.91 * tucked)
        if (!front && sit > 0.001) {
          // The folded thigh wraps the shank in a sit. A compressed
          // silhouette avoids putting a sharp bend through the fur.
          const k = sat((t + 0.59) / 3.59)
          target.set(
            paw.rest.x * (1.39 + 0.296 * Math.sin(Math.PI * k)),
            0.024 + 0.192 * (1 - smooth(-0.63, 2.3, t)),
            0.096 - 0.101 * smooth(0.095, 3, t),
          )
          bone.position.lerp(target, sit)
          bone.scale.x += sit * 0.164 * smooth(2.68, 0.041, t)
          bone.scale.z += sit * (0.29 * smooth(0.33, 0.9, t) - 0.31 * smooth(1.68, 2.13, t))
        }
        if (i > 0 && i < rings.length - 1) {
          const a = rings[i - 1],
            b = rings[i + 1]
          along(a.t, origin, bend, end, p, previous)
          along(b.t, origin, bend, end, p, next)
          delta.subVectors(next, previous)
          const pitch = Math.atan2(-delta.z, -delta.y)
          const rest = Math.atan2(a.bone.rest.z - b.bone.rest.z, a.bone.rest.y - b.bone.rest.y)
          bone.rotation.x =
            Math.max(-0.84, Math.min(0.84, pitch - rest)) * 0.65 * (1 - fold) * (front ? 1 : 1 - sit)
        }
      }
    }
    legs.forEach(driveLeg)
    contacts.update(state.grounded, steps.feet)

    // Propagate tangents along a fixed-length chain. At rest the tip hooks
    // over the back. On narrow ledges it sweeps across the direction of travel.
    const base = spine[41].joint
    previous.copy(base.position).lerp(spine[37].joint.position, curl)
    previous.y += 0.05
    for (let i = 0; i < tail.length; ++i) {
      const { t, bone } = tail[i]
      const rest =
        0.46 +
        0.64 * Math.sin(Math.PI * t) +
        0.13 * Math.sin(time * 1.4 - t * 3) +
        1.55 * smooth(0.64, 0.99, t)
      let pitch = mix(rest, 0.19 - 0.48 * Math.sin(Math.PI * t) + 0.13 * Math.sin(time * 5 - t * 4), motion)
      pitch += tilt * 0.23 + air * 0.26 - lift * 0.41 - 0.5 * crouch - span * 0.19
      pitch += (foreLoad - hindLoad * 0.7) * (0.19 + t * 0.21)
      let yaw =
        0.77 * (1 - motion) +
        0.32 * Math.sin(time * 2.17 - t * 4) +
        0.31 * Math.sin(time * 0.83 - t * 4) -
        turn * (0.4 + t) +
        tilt * 0.92 * Math.sin(time * 3 - t * 4)
      // Fold the tail around the outer haunch and rest the tip near the
      // forepaws. The last third gives a small twitch during a long sit.
      pitch = mix(pitch, -1.084 * (1 - smooth(0.149, 0.39, t)), sit)
      const twitch = 0.12 * Math.sin(time * 1.65 - 4 * t) * smooth(0.69, 0.98, t)
      const wrap = -(1.27 + 1.701 * smooth(0.0, 0.53, t) + 1.39 * smooth(0.69, 1, t)) + twitch
      yaw = mix(yaw, state.portraitSide === 1 ? -wrap : wrap, sit)
      pitch = mix(pitch, -1.16 + 1.16 * smooth(0.168, 0.36, t), curl)
      yaw = mix(yaw, -1.82 - t * 3.21, curl)
      bone.rotation.set(-pitch, yaw, 0, 'YXZ')
      if (i)
        previous.addScaledVector(
          delta.set(0, 0, 1).applyQuaternion(bone.quaternion),
          (bone.rest.z - tail[i - 1].bone.rest.z) * (colors.tabby ? 0.955 : 0.907),
        )
      previous.y = Math.max(colors.tabby ? 0.027 : 0.034, previous.y)
      bone.position.copy(previous)
    }
    first = false
  }

  update(0, idle)
  first = true
  return {
    ...view,
    mouth,
    update,
    /** Settle a parked rig for a photograph without advancing its clock. */
    settle(state: CatPose) {
      first = true
      update(0, state)
    },
    dispose() {
      releaseWhiskers()
      contacts.dispose()
      view.dispose()
    },
  }
}
