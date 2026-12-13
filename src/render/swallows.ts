import * as T from 'three'
import { clamp, has, type Quality, type Save } from '../core/types'

type Point = [number, number, number]
const cycle = 2 * Math.PI
const strokes = 8
const { sin, cos } = Math
const phase = (value: number) => value - Math.floor(value)
const up = new T.Vector3(0, 1, 0)
const smooth = T.MathUtils.smoothstep

/** The breast, throat and bill form one loft. Local flight is along −Z.
 * Distances are in the same model space as the cats and the roof decks. */
function model(stroke?: number) {
  const pos: number[] = [],
    color: number[] = [],
    faces: number[] = []
  const ink = new T.Color()
  function vertex(x: number, y: number, z: number, rgb: number) {
    const id = pos.length / 3
    pos.push(x, y, z)
    ink.setHex(rgb).toArray(color, color.length)
    return id
  }
  function panel(a: number, b: number, c: number, d: number, reverse = false) {
    if (reverse) faces.push(a, c, b, b, c, d)
    else faces.push(a, b, c, b, d, c)
  }
  // Bill tip to rump. Each station gives Z, height, radius and half-depth.
  const body = [
    [-0.105, 0.007, 0.0004, 0.0005],
    [-0.078, 0.011, 0.014, 0.006],
    [-0.065, 0.016, 0.02, 0.018],
    [-0.05, 0.014, 0.023, 0.022],
    [-0.029, 0.005, 0.025, 0.024],
    [0.001, 0, 0.026, 0.025],
    [0.031, -0.001, 0.021, 0.019],
    [0.059, -0.002, 0.013, 0.012],
    [0.073, -0.003, 0.003, 0.004],
  ]
  const sections = 10
  function plumage(j: number, y: number) {
    if (j < 2) return 0x251e1d
    if (y > 0.16) return 0x152636
    if (y > -0.37) return 0x101c26
    if (j <= 3) return 0x923c25
    return j === 4 ? 0x1e2732 : 0xe7d9bb
  }
  for (const [j, [z, level, r, h]] of body.entries()) {
    for (let i = 0; i < sections; i++) {
      const a = (cycle * i) / sections,
        y = sin(a)
      vertex(cos(a) * r, level + y * h, z, plumage(j, y))
      if (j) {
        const prior = (j - 1) * sections,
          a = prior + i,
          b = prior + ((i + 1) % sections)
        panel(a, b, a + sections, b + sections)
      }
    }
  }

  const t = stroke ?? 0
  const rest = stroke === undefined
  // The wrist trails the elbow and folds in on recovery. Neutral spread
  // provides the glide pose between bursts of wing beats.
  const recovery = rest ? 0 : Math.max(0, cos(t))
  const arm = rest ? 0.115 : 0.12 + 1.04 * sin(t)
  const hand = rest ? -0.072 : 0.04 + 1.16 * sin(t - 0.49) - 0.33 * recovery
  const wing = [
    [0.012, -0.024, 0.049],
    [0.052, -0.049, 0.046],
    [0.098, -0.06, 0.039],
    [0.134, -0.047, 0.048],
    [0.172, -0.021, 0.067],
    [0.205, 0.013, 0.079],
    [0.231, 0.049, 0.09],
    [0.246, 0.087, 0.09],
  ]
  for (const side of [-1, 1]) {
    const eye = pos.length / 3
    for (let i = 0; i < 6; i++)
      vertex(
        0.0209 * side,
        0.019 + 0.0038 * sin((i * cycle) / 6),
        -0.062 + 0.004 * cos((i * cycle) / 6),
        0x06080a,
      )
    for (let i = 1; i < 5; i++) faces.push(eye, eye + i, eye + i + 1)
    const start = pos.length / 3
    for (const [i, [span, lead, trail]] of wing.entries()) {
      const elbow = Math.min(0.09, span - 0.012),
        outer = Math.max(0, span - 0.102)
      const x = 0.012 + elbow * cos(arm) + outer * cos(hand) * (1 - 0.24 * recovery)
      const h = 0.009 + elbow * sin(arm) + outer * sin(hand)
      const sweep = outer * recovery * 0.41
      const camber = (trail - lead) * 0.115
      for (const chord of [0, 0.38, 1]) {
        const y = h + camber * (chord === 0.38 ? 1 : 0) - chord * (trail - lead) * (0.088 + 0.16 * recovery)
        const tint = chord === 0 ? 0x152434 : chord === 1 ? 0x171b26 : i < 3 ? 0x294058 : 0x233349
        vertex(x * side, y, lead + (trail - lead) * chord + sweep, tint)
      }
      if (i) {
        const v = start + (i - 1) * 3
        for (let j = v; j < v + 2; j++) panel(j, j + 1, j + 3, j + 4, side < 0)
      }
    }
    // A deeply forked tail, with a pale fleck on the two outer streamers.
    const tip = rest ? 0.057 : 0.048 + 0.009 * cos(t - 0.65)
    const lift = rest ? 0.002 : 0.011 * sin(t - 0.75)
    const tail = pos.length / 3
    for (const [s, z, inside, outside] of [
      [0, 0.047, 0.001, 0.012],
      [0.38, 0.086, 0, 0.031],
      [0.62, 0.109, 0.008, 0.04],
      [1, 0.171, tip - 0.002, tip],
    ]) {
      const h = -0.003 + s * lift
      vertex(inside * side, h, z, 0x18202d)
      vertex(outside * side, h + 0.002, z, 0x101a2b)
    }
    for (let i = tail; i < tail + 6; i += 2) panel(i, i + 1, i + 2, i + 3, side > 0)
    const dot = vertex(0.019 * side, -0.004 + 0.36 * lift, 0.088, 0xd1c9b2)
    vertex(0.025 * side, -0.004 + 0.36 * lift, 0.09, 0xd1c9b2)
    vertex(0.028 * side, -0.004 + 0.57 * lift, 0.102, 0xd1c9b2)
    faces.push(dot, dot + 1, dot + 2)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  return geo
}

function swallow() {
  const glider = model()
  // Each instance samples two neighbouring poses. The rest of the weight
  // stays on the outstretched glide. All groups share the same targets.
  for (let i = 0; i < strokes; i++) {
    const pose = model((i * cycle) / strokes)
    for (const name of ['position', 'normal'] as const) {
      const list = (glider.morphAttributes[name] ??= [])
      list.push(pose.getAttribute(name))
    }
    pose.dispose()
  }
  glider.computeBoundingSphere()
  return glider
}

function oval(x: number, y: number, z: number, rx: number, rz: number): Point[] {
  return Array.from({ length: 9 }, (_, i) => {
    const a = (cycle * i) / 9
    return [
      x + rx * sin(a),
      y + 0.64 * sin(a + 0.35) - 0.46 * sin(2 * a),
      z + rz * cos(a) + 0.32 * sin(a * 2),
    ]
  })
}

type Flight = {
  name: string
  points: Point[]
  speed: number
  offsets: number[]
  home?: 'balcony' | 'nest'
}

const circuits: Flight[] = [
  // The open window at Z=0 frames the low crossing over the gap.
  {
    name: 'Workshop',
    speed: 5.48,
    offsets: [0, 0.048, 0.207, 0.456, 0.594],
    points: [
      [-2.25, 3.57, -16.46],
      [4.1, 3.75, -16.03],
      [7.6, 4.59, -18.83],
      [5.4, 4.2, -21.74],
      [0.15, 3.28, -23.35],
      [-5.5, 3.22, -22.6],
      [-8.42, 4.48, -19.8],
      [-7.1, 3.96, -17.3],
    ],
  },
  { name: 'Canal', speed: 5.73, offsets: [0.21, 0.273, 0.46], points: oval(0.6, 6.6, -43, 7.5, 4.4) },
  {
    name: 'Glass Gardens',
    speed: 5.12,
    offsets: [0.74, 0.81, 0.94, 0.327],
    points: oval(4.9, 6.4, -61.8, 6.1, 4.36),
  },
  {
    name: 'Star Heights',
    speed: 6.42,
    offsets: [0.651, 0.716, 0.87],
    points: oval(6.7, 10.05, -93.18, 7.88, 3.54),
  },
  {
    name: 'West balcony',
    home: 'balcony',
    speed: 4.85,
    offsets: [0, 0.083, 0.162, 0.377, 0.502, 0.59, 0.78],
    points: [
      [-23.6, 3.8, -7.12],
      [-24.8, 4.01, -4.7],
      [-28.35, 4.7, -3.94],
      [-31.1, 4.3, -5.56],
      [-31.8, 4.86, -8.25],
      [-29.14, 5.72, -10.71],
      [-25.57, 5.14, -10.1],
      [-23.92, 4.52, -8.87],
    ],
  },
  // The mouths of the three nest boxes face −Z. Pass out in front of the
  // eaves, between the tower and the moving vane, before climbing again.
  {
    name: 'Nest boxes',
    home: 'nest',
    speed: 3.48,
    offsets: [0, 0.37, 0.721],
    points: [
      [-20.55, 3.25, -6.06],
      [-19.11, 3.54, -6.3],
      [-18.2, 3.69, -7.46],
      [-19.75, 3.07, -8.29],
      [-21.77, 3.18, -7.56],
      [-22.64, 3.57, -7.05],
      [-22.53, 3.64, -5.99],
      [-21.94, 3.52, -5.85],
    ],
  },
]

function group(flight: Flight, shape: T.Mesh) {
  const route = new T.CatmullRomCurve3(
    flight.points.map((p) => new T.Vector3(...p)),
    true,
    'centripetal',
  )
  const bounds = new T.Sphere().setFromPoints(route.points)
  const mesh = new T.InstancedMesh(shape.geometry, shape.material, flight.offsets.length)
  mesh.name = flight.name
  mesh.visible = false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  return { ...flight, route, bounds, mesh, rate: flight.speed / route.getLength() }
}
type Group = ReturnType<typeof group>

export class Swallows {
  readonly root = new T.Group()
  private readonly shape = new T.Mesh(
    swallow(),
    new T.MeshStandardMaterial({
      roughness: 0.74,
      metalness: 0,
      vertexColors: true,
      side: T.DoubleSide,
    }),
  )
  private readonly groups = circuits.map((f) => group(f, this.shape))
  private readonly point = new T.Vector3()
  private readonly before = new T.Vector3()
  private readonly after = new T.Vector3()
  private readonly along = new T.Vector3()
  private readonly right = new T.Vector3()
  private readonly dorsal = new T.Vector3()
  private readonly transform = new T.Matrix4()
  private clock = 0
  private previous?: number
  private wasHome?: boolean
  private returnedAt = -Infinity

  constructor() {
    this.root.name = 'Swallows'
    this.root.add(...this.groups.map((g) => g.mesh))
  }

  private sample(g: Group, index: number, seed: number, t: number, out: T.Vector3) {
    const lane = g.home === 'nest' ? 0.075 : 0.21
    const u = g.offsets[index] + g.rate * t + 0.012 * sin(t * 0.77 + seed)
    g.route.getPointAt(phase(u), out)
    out.x += lane * sin(seed + t * 0.51)
    out.y += lane * (sin(seed * 2) + 0.54 * sin(t * 1.74 + seed))
    if (g.home) {
      const arriving = 1 - smooth(t - this.returnedAt, 0, 3.6)
      if (g.home === 'nest') out.y += arriving * 2.74
      else {
        out.x -= arriving * 4.2
        out.z -= arriving * 5.7
        out.y += arriving * 0.58
      }
    }
    return out
  }

  update(time: number, motion: boolean, state: Save, eye: T.Vector3, quality: Quality) {
    // Changing the accessibility setting holds the entire formation, then
    // resumes it without advancing through the time spent paused.
    if (this.wasHome === undefined) this.clock = motion ? time : 0
    else if (motion && this.previous !== undefined) this.clock += Math.max(0, time - this.previous)
    this.previous = motion ? time : undefined
    const home = has(state, 'flock')
    // Finish the return immediately if reduced motion is enabled during it.
    if (!home || !motion) this.returnedAt = -Infinity
    else if (this.wasHome === false) this.returnedAt = this.clock
    this.wasHome = home

    const { clock: t, point, before, after, along, right, dorsal, transform } = this
    const weights = this.shape.morphTargetInfluences!
    const limit = quality === 'low' ? 32 : quality === 'medium' ? 44 : 58
    const dt = 0.16
    for (const g of this.groups) {
      const mesh = g.mesh
      mesh.visible = false
      mesh.count = 0
      if (g.home && !home) continue
      // Allow for the longer approach when the west flock first arrives.
      if (eye.distanceTo(g.bounds.center) > limit + g.bounds.radius + (g.home ? 10 : 2)) continue
      // Allocate the full morph texture even on a low-detail first frame.
      mesh.count = g.offsets.length
      const count = quality === 'low' ? Math.ceil(mesh.count * 0.58) : mesh.count
      let visible = 0
      for (let i = 0; i < count; i++) {
        const seed = i * 2.39996 + g.rate * 7.7
        this.sample(g, i, seed, t, point)
        const distance = point.distanceTo(eye)
        const visibility = smooth(distance, 1.05, 2.77) * (1 - smooth(distance, limit - 7, limit))
        if (visibility <= 0.001) continue
        this.sample(g, i, seed, t - dt, before)
        this.sample(g, i, seed, t + dt, after)
        along.subVectors(after, before).normalize()
        right.crossVectors(along, up).normalize()
        // Signed lateral acceleration determines the inside wing. This
        // also banks the returning flock on its approach from over the bay.
        const lateral = before.add(after).addScaledVector(point, -2).dot(right) / (dt * dt)
        const bank = clamp(Math.atan2(lateral, 9.81) + 0.059 * sin(2.42 * t + seed), -1.11, 1.11)
        right.applyAxisAngle(along, bank)
        dorsal.crossVectors(right, along).normalize()
        const arrive = g.home ? smooth(t - this.returnedAt - i * 0.046, 0, 0.74) : 1
        // Keep the forked tail and narrow wings legible against a distant roofline.
        const size = visibility * arrive * (0.965 + 0.084 * sin(seed) + 0.19 * smooth(distance, 8, 21))
        if (size < 0.005) continue
        transform
          .makeBasis(right, dorsal, after.copy(along).negate())
          .scale(before.setScalar(size))
          .setPosition(point)
        mesh.setMatrixAt(visible, transform)
        const beat = strokes * phase(t * (3.52 + 0.46 * sin(seed)) + 0.155 * sin(t * 2.7 + seed) + seed)
        const flap =
          0.048 +
          0.952 * smooth(sin(1.86 * t + seed) + 0.26 * sin(4.01 * t - seed) + 0.57 * along.y, -0.32, 0.56)
        const stroke = Math.floor(beat)
        weights.fill(0)
        weights[stroke] = flap * (1 - phase(beat))
        weights[(stroke + 1) % strokes] = flap * phase(beat)
        mesh.setMorphAt(visible, this.shape)
        visible++
      }
      mesh.count = visible
      if (!visible) continue
      mesh.instanceMatrix.needsUpdate = true
      mesh.morphTexture!.needsUpdate = true
      mesh.computeBoundingSphere()
      mesh.visible = true
    }
  }

  dispose() {
    this.root.removeFromParent()
    this.root.clear()
    for (const { mesh } of this.groups) mesh.dispose()
    this.shape.geometry.dispose()
    this.shape.material.dispose()
  }
}
