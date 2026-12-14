import { Object3D } from 'three'
import { addWhiskers, type Whisker } from './whiskers'
import { TAU, V, rgb, mix, smooth, sat, type Sculpt, type Joint } from './sculpt'
import type { Palette } from './paint'
import type { Patch } from './coat'
import { sampleRail } from './markings'

export const skullCentre = V(0, 0.438, -0.383)

// Horizontal sections through the cranium in metres. The bridge and pads
// project ahead of the eye wells, as in the profile on the coat study.
const skull = [
  [0.076, 0.00001, -0.004, 0.00402],
  [0.073, 0.024, 0.021, 0.036],
  [0.067, 0.044, 0.039, 0.056],
  [0.056, 0.061, 0.055, 0.071],
  [0.043, 0.072, 0.064, 0.083],
  [0.028, 0.078, 0.073, 0.087],
  [0.012, 0.082, 0.077, 0.089],
  [0, 0.085, 0.076, 0.087],
  [-0.015, 0.087, 0.079, 0.084],
  [-0.026, 0.086, 0.081, 0.079],
  [-0.039, 0.08, 0.084, 0.071],
  [-0.05, 0.071, 0.085, 0.058],
  [-0.061, 0.057, 0.086, 0.042],
  [-0.071, 0.043, 0.087, 0.018],
  [-0.079, 0.029, 0.084, -0.024],
  [-0.083, 0.019, 0.079, -0.044],
  [-0.086, 0.00001, 0.064, -0.06396],
]
function section(y: number, k: number) {
  let j = 0
  while (j < skull.length - 2 && skull[j + 1][0] > y) ++j
  const a = skull[Math.max(0, j - 1)][k],
    b = skull[j][k],
    c = skull[j + 1][k],
    d = skull[Math.min(skull.length - 1, j + 2)][k]
  const u = sat((y - skull[j][0]) / (skull[j + 1][0] - skull[j][0]))
  return b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)))
}
const bell = (v: number, sd: number) => Math.exp(-((v / sd) ** 2))
const eyeX = 0.03318
function profile(x: number, y: number, front: boolean) {
  const half = section(y, 1),
    a = section(y, 2),
    b = section(y, 3)
  const round = Math.sqrt(Math.max(0, 1 - (x / half) ** 2))
  const z = (b - a) * 0.5 + (front ? -1 : 1) * round * (b + a) * 0.5
  if (!front) return (b - a) * 0.5 + (b + a) * 0.5 * Math.max(0, 1 - (x / half) ** 2.82) ** (1 / 2.82)
  const pad = 0.0204 * bell(x - 0.019, 0.0219) * bell(y + 0.049, 0.0161)
  const bridge = 0.015 * bell(x, 0.0159) * bell(y + 0.034, 0.026)
  const socket = 0.0157 * bell(x - eyeX, 0.022) * bell(y + 0.002, 0.02)
  const brow = 0.0028 * bell(x - eyeX, 0.029) * bell(y - 0.024, 0.013)
  const cheek = 0.0144 * bell(x - 0.049, 0.031) * bell(y + 0.034, 0.031)
  const cleft = 0.0017 * bell(x, 0.0024) * bell(y + 0.056, 0.011)
  const jaw = 0.0022 * bell(x, 0.03) * bell(y + 0.073, 0.011)
  return z + round * (socket - pad - bridge - brow - cheek + cleft - jaw)
}

export function sculptHead(model: Sculpt, col: Palette) {
  const { pelt } = model
  const { tabby, cream, dark, base, light, wave, stripe } = col
  const width = tabby ? 1.024 : 1.156
  // The tom has a wider, heavier jaw and a shorter bridge. Keep the
  // changes continuous across the lips, eyes, whisker roots and fur.
  const length = tabby ? 1.016 : 1.102
  const abs = (x: number, y: number, z: number) => {
    const jowl = bell(y + 0.051, 0.031) * smooth(0.032, 0.077, Math.abs(x))
    const lower = smooth(-0.035, -0.086, y) * smooth(0.005, 0.046, Math.abs(x))
    const cheek = width * (1 + (tabby ? 0.009 : 0.029) * jowl + (tabby ? 0.094 : 0.282) * lower)
    const bridge = tabby ? 0 : 0.0079 * smooth(-0.053, -0.101, z) * smooth(-0.005, -0.05, y)
    const lift = smooth(-0.053, -0.093, z) * bell(y + 0.043, 0.023) * (tabby ? 0.0072 : 0.0115)
    const crown = smooth(0.03, 0.075, y) * bell(x, 0.042) * (tabby ? 0.008 : 0.006)
    return V(x * cheek, (y < -0.011 ? -0.011 + (y + 0.011) * length : y) + lift - crown, z + bridge).add(
      skullCentre,
    )
  }
  const face = (x: number, y: number, forward = 0) => abs(x, y, profile(Math.abs(x), y, true) - forward)
  const head = model.joint(skullCentre)
  const chin = model.joint(abs(0, -0.045, -0.024), head)
  // Keep the first and last rows against the lips so the surrounding
  // coat does not stretch down the lining when the jaw opens.
  const jaw = [0.084, 0.5, 0.916, 1].map((follow, band) =>
    Array.from({ length: 12 }, (_, i) => ({
      bone: band === 3 && !i ? chin : model.joint(chin.rest, head),
      weight: follow * (1 - smooth(0.09, 0.615, Math.sin((i * TAU) / 96))),
      cavity: Math.sin(Math.PI * (band + 1) * 0.25) * smooth(0.58, 0.26, Math.sin((i * TAU) / 96)),
    })),
  )
  const tongue = model.joint(abs(0, -0.063, -0.075), chin)
  chin.name = 'Mandible'
  tongue.name = 'Tongue'
  const ears: Joint[] = [],
    eyes: Joint[] = []
  const lids: { bone: Joint; falloff: number }[][] = []
  const crease = model.joint(skullCentre, head)
  const ink = rgb(0x261d1a)
  const lip = rgb(tabby ? 0x41231d : 0x211c22)
  const leather = rgb(tabby ? 0x8d4438 : 0x3e373c)
  const whiskers: Whisker[] = []
  const whisker = rgb(tabby ? 0xe8dbc4 : 0xd9dfe1)
  const tint = tabby ? 0.891 : 0.974

  // Calibrate both face projections against the canthi, bridge and chin.
  const frontal = (x: number, y: number): [number, number] =>
    tabby
      ? [320.1 - x * 2387 + 2.1 * smooth(-0.008, -0.038, y), 286 - y * 2350]
      : [330.5 - x * 2725, 294 - y * 2690 - 22 * smooth(-0.014, -0.041, y) + 11 * smooth(-0.051, -0.079, y)]
  const facePatch = (x: number, y: number, z: number): Patch => {
    const nose = 0.143 * bell(y + 0.045, 0.011) * bell(x, 0.024)
    const a = frontal(x * (1 + nose - 0.187 * smooth(0.016, 0.052, y) * smooth(0.032, 0.067, Math.abs(x))), y)
    const b: [number, number] = tabby
      ? [714 + (z + 0.112) * 2260, 280 - y * 2279]
      : [707 + (z + 0.112) * 2380, 288 - y * 2523]
    const occiput = smooth(-0.015, 0.049, z)
    const temple = smooth(0.033, 0.073, Math.abs(x)) * smooth(-0.061, -0.027, z)
    // The front plate is almost edge-on along the underside of the jaw.
    // Hand the pelt over to the side study before its fibres stretch.
    const jawline =
      smooth(-0.034, -0.07, y) * Math.max(smooth(-0.092, -0.053, z), smooth(0.018, 0.057, Math.abs(x)))
    const weight = Math.max(occiput, temple, jawline)
    // Keep the side coordinates monotone up to the nape, staying clear
    // of the painted ear and the border at the top of the profile.
    b[0] += smooth(-0.006, 0.051, y) * smooth(0.085, -0.031, z) * 47
    b[1] = mix(b[1], (tabby ? 290 : 296) - Math.tanh(y * 8.15) * (tabby ? 256 : 271), smooth(0, 0.037, y))
    const lid = Math.hypot((Math.abs(x) - eyeX) / 0.0166, (y - (Math.abs(x) - eyeX) * 0.135) / 0.0141)
    const crown = smooth(0.019, 0.076, z) * smooth(-0.081, -0.028, y)
    const dorsal: [number, number] = [
      144 + 1040 * z + crown * (0.046 - y) * 920,
      (tabby ? 344 : 909) + x * mix(541, 990, smooth(0.02, 0.071, z)),
    ]
    const top = Math.max(
      crown,
      smooth(0.013, 0.065, y) * smooth(-0.079, -0.028, z) * (1 - smooth(0.032, 0.072, Math.abs(x))),
    )
    return { a, b, weight, dorsal, top, gain: tint, coverage: z < 0 ? smooth(0.848, 1.046, lid) : 1 }
  }
  // The lower sections hinge under the two pads. A narrow, dark transition
  // is revealed when the jaw opens for a call or grooming.
  pelt.grid(96, 65, (u, _v, i, j) => {
    const gap = 0.000012 + 0.00014 * bell(Math.cos(TAU * u), 0.069)
    const y =
      j < 54
        ? mix(0.076, -0.0619, j / 53)
        : j < 57
          ? mix(-0.0619, -0.0619 - gap, (j - 53) / 4)
          : mix(-0.0619 - gap, -0.086, (j - 57) / 8)
    const x = section(y, 1) * Math.cos(TAU * u),
      a = Math.abs(x)
    const front = Math.sin(TAU * u) < 0,
      z = profile(a, y, front)
    const noise = wave(x, y)
    const offset = a - eyeX
    const lid = Math.hypot(offset / 0.0166, (y - offset * 0.135) / 0.0141)
    const muzzle = smooth(-0.026, -0.047, y) * smooth(0.054, 0.028, a)
    const forehead = Math.min(Math.abs(a - 0.007 - y * 0.3), Math.abs(a - 0.042 - y * 0.22))
    const ribs = stripe(129 * a + 46 * y + noise * 2, 0.4) * smooth(0.044, 0.075, a)
    const tear =
      smooth(0.005, 0, Math.abs(a - 0.02 + y * 0.53)) * smooth(-0.032, -0.017, y) * smooth(0.01, 0, y)
    const mask = Math.max(smooth(0.007, 0.001, forehead + noise * 0.01) * smooth(0.011, 0.037, y), ribs, tear)
    const c = base.clone()
    if (front) {
      c.lerp(light, 0.25)
        .lerp(cream, Math.max(muzzle, smooth(1.65, 0.91, lid) * (tabby ? 0.75 : 0.11)))
        .lerp(dark, mask * (tabby ? 0.85 : 0.19))
        .lerp(ink, smooth(1.35, 0.8, lid) * 0.83)
    } else c.lerp(dark, stripe(99 * x + noise + 3 * y, 0.43) * (tabby ? 0.79 : 0.17))
    const patch = facePatch(x, y, z)
    // At rest the whisker pads meet over the lip. Keep a dark lining in
    // the mouth, with the coat continuing right up to the join outside.
    const oral = front && j >= 53 && j <= 57 ? smooth(0.025, 0.016, a) : 0
    const cavity = oral * Math.sin(Math.PI * sat((j - 53) * 0.25))
    if (oral > 0) {
      c.lerp(lip, oral * 0.985).multiplyScalar(1 - 0.61 * cavity)
      patch.coverage = 1 - oral * (j > 53 && j < 57 ? 1 : 0.46 * bell(a, 0.007))
    }
    if (front && y < -0.0628) {
      const pale = smooth(-0.0619, -0.072, y) * smooth(0.041, 0.017, a)
      patch.gain = tint * (1 + (tabby ? 0.94 : 0.53) * pale)
    }
    const ruff = 0.007 * smooth(0.053, 0.081, a) * smooth(-0.047, 0.008, z) * smooth(0.043, 0.008, y)
    const crest = smooth(0.03, 0.062, y) * smooth(0.003, 0.034, a) * smooth(0.035, -0.021, z)
    const crown = smooth(0.036, 0.068, y) * (1 - smooth(0.027, 0.058, a))
    const hair = V(x * 0.88, 1.33 * y - 0.013, 0.081).setLength(
      (0.0035 +
        smooth(0.034, 0.083, a) * 0.0043 +
        ruff * 0.71 +
        crest * 0.012 +
        crown * (tabby ? 0.0038 : 0.0069) * (1 + 0.21 * Math.sin(x * 432 + 0.8))) *
        (tabby ? 0.876 : 1.06),
    )
    if (front && (lid < 1.4 || muzzle > 0.44)) {
      if (y < -0.065) hair.set(x * 0.5, -0.067, 0.026).setLength(tabby ? 0.005 : 0.007)
      else if (a > 0.016 && y < -0.035) hair.set(2 * x, -0.024, 0.042).setLength(0.0034)
      else hair.setLength(0.00035)
    }
    // At the chin, the front and back of the narrowing cross sections
    // meet. Give both sides the same jaw weight at their shared tip.
    let bone = head
    if (j >= 54) {
      const reach = Math.hypot(x, 0.8 * Math.max(0, z + 0.07))
      const hinge = j <= 57 && front ? Math.abs(i - 72) : Math.round(reach * 265)
      bone = jaw[Math.min(3, j - 54)][Math.min(11, hinge)].bone
    }
    const arc = front ? 0.00156 * bell(a, 0.009) * bell(y + 0.062, 0.007) : 0
    const nape = smooth(0.003, 0.056, z) * smooth(0.065, 0.023, y)
    const throat = smooth(-0.052, -0.081, y) * smooth(-0.086, -0.026, z)
    const soft = Math.max(nape * 0.62, throat * 0.72)
    return {
      p: abs(x, y + arc, z),
      shade: soft > 0 ? { direction: V(x, y + 0.037, 0.023 - 0.046 * throat), weight: soft } : undefined,
      c: c.multiplyScalar(0.94 + noise + (0.08 * y) / 0.08),
      bone,
      hair,
      patch,
      uv: [Math.atan2(y + 0.024, a + 0.0002) * 0.53, Math.hypot(x, y + 0.024, z + 0.105) * 6.4],
    }
  })

  for (const s of [-1, 1]) {
    // A small upper canine sits behind each whisker pad. The closed
    // muzzle hides both, including while the animal sniffs or sleeps.
    pelt.grid(8, 4, (u, v) => {
      const r = 0.00148 * (1 - v ** 1.5)
      const x = 0.0125 * s + Math.cos(u * TAU) * r
      const z = profile(0.0125, -0.062, true) + 0.005 + Math.sin(u * TAU) * r + 0.0041 * v * v
      const c = rgb(0xdac6a0).multiplyScalar(0.16 + 0.48 * v)
      return { p: abs(x, -0.0615 - 0.0053 * v, z), c, bone: head }
    })
    const ear = model.joint(abs(s * 0.054, 0.037, 0.006), head)
    ears.push(ear)
    const pinna = (u: number, t: number) => {
      const a = TAU * u
      const x = 0.036 + (tabby ? 0.045 : 0.036) * t - 0.004 * smooth(0.75, 1, t)
      const d = (1 - t ** 1.46) ** 0.646
      // Taper the rim into a common tip so the ear is closed from above.
      const rim = 0.0001 * sat((1 - t) * 7)
      const w = (tabby ? 0.041 : 0.0374) * d * (0.67 + 0.33 * smooth(0.0, 0.36, t)) + rim
      const r = 0.0265 * d + rim
      const y = 0.016 + (tabby ? 0.103 : 0.098) * t
      const dish = smooth(-0.23, -0.99, Math.sin(a))
      const z = -0.026 + 0.021 * t + Math.sin(a) * r + 0.014 * d * dish
      return { x: x + w * Math.cos(a), y, z: z - 0.014 * Math.cos(a) * d }
    }
    const guides: [number, number, number][] = tabby
      ? s > 0
        ? [
            [15, 120, 139],
            [41, 114, 172],
            [73, 108, 201],
            [109, 104, 230],
            [150, 105, 248],
            [190, 107, 248],
            [240, 113, 246],
          ]
        : [
            [15, 486, 505],
            [45, 451, 515],
            [70, 432, 520],
            [100, 405, 518],
            [150, 392, 515],
            [218, 403, 509],
          ]
      : s > 0
        ? [
            [27, 86, 108],
            [48, 75, 141],
            [75, 81, 175],
            [122, 82, 196],
            [181, 90, 211],
            [232, 96, 228],
          ]
        : [
            [24, 538, 553],
            [33, 522, 563],
            [61, 485, 566],
            [96, 445, 549],
            [130, 427, 546],
            [183, 423, 541],
            [230, 425, 536],
          ]
    // Comb the inner tufts into the translucent guard hairs. Opaque
    // subpixel tubes catch the sun as isolated points in backlight.
    const tufts = Array.from({ length: 30 }, () => ({
      t: 0.24 + 0.57 * model.random(),
      u: model.random() > 0.5 ? 0.56 + 0.075 * model.random() : 0.86 + 0.093 * model.random(),
      length: 0.006 + 0.013 * model.random(),
      spread: 0.064 + 0.05 * model.random(),
    }))
    pelt.grid(
      36,
      21,
      (u, t) => {
        const a = TAU * u,
          { x, y, z } = pinna(u, t)
        let tuft = 0
        for (const root of tufts) {
          if (Math.abs(u - root.u) > 0.12) continue
          const falloff = bell(u - root.u, 0.039) * bell(t - root.t, root.spread)
          tuft = Math.max(tuft, root.length * falloff)
        }
        const inside = smooth(-0.37, -0.73, Math.sin(a)) * smooth(0.16, 0.38, t) * smooth(0.97, 0.82, t)
        const edge = 1 - smooth(0.22, 0.62, Math.abs(Math.sin(a)))
        const c = base
          .clone()
          .lerp(dark, 0.28 + 0.71 * smooth(0.71, 0.95, t))
          .lerp(cream, edge * 0.62)
          .lerp(leather, inside * 0.92)
          .multiplyScalar(0.62 + 0.52 * smooth(0.12, 0.65, t) + wave(t, u))
        const innerY = mix(tabby ? 247 : 253, tabby ? 24 : 34, t)
        const inner: [number, number] = [sampleRail(guides, innerY, -s * Math.cos(a) * 0.95), innerY]
        // Blend the fur samples themselves at the ear root. Interpolating
        // coordinates instead drags a band of forehead across the pinna.
        const root = smooth(0.584, 0.251, t) * smooth(0.56, -0.32, Math.sin(a))
        const fur = frontal(s * x, Math.min(0.059, y))
        const across = Math.cos(a) * (1 - t ** 1.46) ** 0.646
        return {
          p: abs(s * x, y, z),
          c,
          bone: ear,
          uv: [Math.cos(a) * 0.24, t * 0.76],
          hair: V(s * (0.002 - Math.cos(a) * tuft), 0.004 + tuft + 0.004 * root, 0.002 - 0.62 * tuft),
          shade: root > 0 ? { direction: V(s * x, y, -0.055), weight: root } : undefined,
          patch: {
            a: inner,
            b: fur,
            weight: root,
            dorsal: [168 - 59 * t + 41 * across, (tabby ? 344 : 909) + s * (47 + 50 * t + 33 * across)],
            top: smooth(-0.172, 0.37, Math.sin(a)),
            gain: mix(
              (1 - 0.53 * smooth(0.68, 0.982, t) * smooth(-0.1, 0.4, Math.sin(a))) *
                (1 - 0.32 * inside * bell(t - 0.53, 0.22)),
              tint,
              root,
            ),
          },
        }
      },
      true,
      s > 0,
    )

    // Recessed orbital bowl, curved cornea, lid and lash. The eyeball and
    // both arcs share the same canthi. As the cornea retracts, fur from the
    // brow replaces it and the crease becomes visible between the lids.
    const eye = model.joint(abs(eyeX * s, 0, -0.067), head)
    eyes.push(eye)
    const eyePoint = (q: number, w: number, r: number) => {
      const x = eyeX + (tabby ? 0.01487 : 0.01387) * q
      const corners = (q * q) / Math.max(1, r * r)
      // The temporal corner rises towards the ear. The upper lid flattens
      // towards the nose, leaving a small tear well at the inner corner.
      const duct = bell(q + 0.941, 0.193) * bell(w + 0.127, 0.47)
      const y =
        (tabby ? 0.00272 : 0.00222) * q -
        0.00137 * duct -
        0.00038 * corners +
        (tabby ? 0.01335 : 0.01454) * w * (1 - (tabby ? 0.203 : 0.143) * corners - 0.112 * w + 0.061 * q)
      const z = -0.0707 + 0.0059 * q + 0.0005 * w - 0.00458 * (1 - r * r)
      return { x: s * x, y, z }
    }
    const cornea = rgb(0xffffff)
    model.iris.grid(
      48,
      16,
      (u, v) => {
        const a = TAU * u,
          r = 0.001 + v * 0.999,
          q = Math.cos(a) * r,
          w = Math.sin(a) * r
        const { x, y, z } = eyePoint(q, w, r)
        // Offset the two discs so the shader can recover the nasal side.
        return { p: abs(x, y, z), c: cornea, bone: eye, uv: [s * (2 + q), w] }
      },
      true,
      s < 0,
    )
    const rings = Array.from({ length: 11 }, (_, j) => ({
      bone: model.joint(abs(s * eyeX, 0, 0), head),
      falloff: 1 - smooth(0.02, 0.97, j / 10),
    }))
    lids.push(rings)
    pelt.grid(
      48,
      10,
      (u, v, _i, j) => {
        const a = TAU * u,
          r = 0.966 + 0.958 * v
        const { x, y, z } = eyePoint(Math.cos(a) * r, Math.sin(a) * r, r)
        const zz =
          mix(
            z - 0.00069,
            profile(Math.abs(x), y, true) - 0.00114 + 0.00131 * smooth(0.62, 1, v),
            smooth(0.113, 0.583, v),
          ) -
          (0.00076 + 0.00029 * Math.sin(a)) * bell(v - 0.29, 0.198)
        const c = ink.clone().lerp(base, smooth(-0.02, 0.34, v))
        // At the outer edge, match both the projection and normal of
        // the surrounding fur to hide the seam when the lid opens.
        const outer = smooth(0.08, 0.97, v)
        const patch = facePatch(x, y, zz)
        const rimPoint = eyePoint(Math.cos(a) * 0.966, Math.sin(a) * 0.966, 0.966)
        const rimUV = frontal(rimPoint.x, rimPoint.y)
        const inner = frontal(
          s * (0.03545 + 0.01636 * Math.cos(a)),
          0.00157 * Math.cos(a) + 0.0142 * Math.sin(a),
        )
        patch.a = [
          patch.a[0] + (inner[0] - rimUV[0]) * (1 - outer),
          patch.a[1] + (inner[1] - rimUV[1]) * (1 - outer),
        ]
        // The mobile lid unfolds further than the brow when closing. Use
        // a second, wider strip of hair above and below the rim for detail.
        const band = Math.sin(a)
        if (v <= 0.6) {
          patch.b = frontal(
            s * (0.043 + 0.014 * Math.cos(a) + 0.004 * v),
            0.028 * band + (0.012 * band + 0.004) * v,
          )
          patch.weight = smooth(0.32, 0.86, Math.abs(band)) * (1 - smooth(0.31, 0.6, v)) * 0.41
        } else {
          // Both projections have zero influence at their common seam.
          patch.weight = (patch.weight ?? 0) * smooth(0.7, 0.85, v)
        }
        const upperLid = smooth(-0.15, 0.54, band)
        const rim = 0.359 + 0.132 * (1 - upperLid)
        patch.gain =
          mix(rim, tint, smooth(0.015, 0.184, v)) * (1 - (0.09 + 0.092 * upperLid) * bell(v - 0.325, 0.171))
        patch.coverage = 1
        const u0 = Math.abs(x),
          h = 0.00055
        const slope = V(
          (s * (profile(u0 + h, y, true) - profile(u0 - h, y, true))) / width,
          profile(u0, y + h, true) - profile(u0, y - h, true),
          -2 * h,
        )
        return {
          p: abs(x, y, zz),
          bone: rings[j].bone,
          hair: V(s * (0.6 + Math.cos(a)), Math.sin(a) * 0.83, 0.24).setLength(
            0.00247 * smooth(0.08, 0.44, v),
          ),
          c,
          patch,
          shade: { direction: slope, weight: 0.376 + 0.624 * outer },
        }
      },
      true,
      s < 0,
    )
    pelt.filament(
      crease,
      abs(s * 0.0202, -0.0055, -0.079),
      abs(s * 0.036, -0.003, -0.074),
      abs(s * 0.0517, 0.001, -0.068),
      0.00075,
      ink,
      13,
    )

    for (let i = 0; i < 15; i++) {
      const row = Math.floor(i / 5),
        col = i % 5
      const x = 0.012 + 0.0057 * col + 0.002 * row + 0.001 * model.random()
      const y = -0.042 - 0.0044 * row + 0.001 * col + 0.002 * model.random()
      const start = face(s * x, y, 0.0004)
      if (i % 5 === 0) continue
      // Slightly different arcs keep neighbouring follicles from reading
      // as parallel lines, including when the muzzle turns away.
      const fan = Math.sin(i * 3.82 + s * 1.17)
      const span = 0.064 + 0.051 * model.random()
      const mid = start
        .clone()
        .add(
          V(
            s * span * 0.501,
            0.009 + 0.009 * model.random() - 0.007 * row + 0.0034 * fan,
            -0.016 + 0.0045 * fan,
          ),
        )
      const end = start
        .clone()
        .add(
          V(
            s * span,
            0.017 - 0.017 * row - 0.0048 * col + 0.0047 * fan,
            -0.01 + 0.021 * model.random() + 0.0021 * col,
          ),
        )
      whiskers.push([
        start,
        mid,
        end,
        (tabby ? 0.000261 : 0.000234) + 0.000047 * fan,
        whisker.clone().multiplyScalar((tabby ? 0.59 : 0.151) + 0.3 * model.random()),
      ])
    }
    for (let i = 0; i < 4; i++) {
      const curl = 0.0042 * Math.sin(5.41 * i + 1.1 * s)
      whiskers.push([
        face(s * (0.031 + i * 0.003), 0.028),
        abs(s * (0.038 + 0.005 * i), 0.058 + curl, -0.095 + curl),
        abs(s * (0.035 + i * 0.0095 + curl), 0.084 - i * 0.006 - curl, -0.068 + curl),
        0.00014,
        whisker.clone().multiplyScalar(0.18 + 0.18 * model.random()),
      ])
    }
  }

  pelt.grid(36, 15, (u, v) => {
    const a = TAU * u,
      x = Math.cos(a) * (0.00015 + 0.01195 * (1 - v ** 1.28) ** 0.67)
    const y = -0.0391 - 0.0162 * v + 0.0009 * Math.cos(2 * a)
    const z =
      profile(Math.abs(x), y, true) - 0.00145 + Math.sin(a) * (0.00256 + 0.0028 * Math.sin(v * Math.PI))
    return {
      p: abs(x, y, z),
      c: leather.clone().lerp(lip, v * 0.38 + 0.11),
      bone: head,
      patch: { a: frontal(x * 1.117, y), gain: tabby ? 0.994 : 1.174 },
    }
  })
  pelt.filament(head, face(0, -0.054, 0.0005), face(0, -0.058, 0.0002), face(0, -0.062, 0.0005), 0.00056, lip)
  pelt.grid(16, 12, (u, v) => {
    const a = TAU * u,
      t = (v - 0.5) * Math.PI,
      d = Math.cos(t)
    const p = V(
      0.0127 * Math.cos(a) * d,
      0.0037 * Math.sin(a) * d - 0.0013 * Math.cos(a) ** 2,
      0.021 * Math.sin(t),
    ).add(abs(0, -0.064, -0.087))
    const c = rgb(0xb6666c).multiplyScalar(
      (1 - 0.36 * bell(Math.cos(a), 0.24)) * (0.55 + 0.45 * smooth(0.95, 0.11, v)),
    )
    return { p, c, bone: tongue }
  })
  const mouth = new Object3D()
  mouth.name = 'Mouth attachment'
  mouth.position.set(0, -0.011 - 0.051 * length, tabby ? -0.115 : -0.107)
  head.add(mouth)
  const releaseWhiskers = addWhiskers(head, whiskers)
  return { head, ears, eyes, jaw: jaw.flat(), tongue, mouth, crease, lids, releaseWhiskers }
}
