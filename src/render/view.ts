import * as T from 'three'
import { attention } from './attention'
import { createCat, type CatPose } from '../cats'
import {
  carrying,
  clamp,
  dist,
  inside,
  living,
  other,
  rng,
  type Era,
  type Graphics,
  type Position,
  type Quality,
  type Save,
} from '../core/types'
import { RooftopRain } from './rain'
import { detailLayer, depthLayer, rainLayer, SunReach } from './depth'
import { ChaseCamera } from './camera'
import { FrameBudget, preset } from './budget'
import type { ClockMouse } from '../core/clockwork'
import type { Spool } from '../core/spools'
import { YarnModel } from './yarn'
import { onRug } from '../core/yarn'
import { floor, stations, makePlan, closestStation, type Plan } from '../world/plan'
import type { Guest } from '../world/portrait'
import { Lens, panorama } from './lens'
import { sunlight } from './sun'
import { Props } from './props'
import { Palette, vignette, beacon } from './palette'
import { pi } from './kit'
import { City } from './city'
import { Breeze } from './breeze'
import type { CounterVisit } from '../core/counter'
import { Actions } from './actions'
import { Pool } from './reflections'
import { Scent } from './traces'
import { GuideLights } from './guidelights'
import { Swallows } from './swallows'
import { Neighbours } from './neighbours'
import { buildScene } from './scene'

export type Frame = {
  p: Position
  angle: number
  pose: CatPose
  yaw: number
  pitch: number
  zoom: number
  dt: number
  interest?: Position & { kind: string; id?: string }
  frameAction?: boolean
  yarn?: Position
  spools?: readonly Spool[]
  mouse?: ClockMouse
  counter?: CounterVisit
  flight?: { id: string; age: number }
  motion: boolean
  sniff?: number
  trail?: readonly Position[]
  answer?: number
  crossing?: number
  aperture?: number
  photo?: boolean
  portrait?: boolean
  guest?: Guest
  finale?: number
  offset?: number
}
type Cat = ReturnType<typeof createCat>
export const pose = (action: CatPose['action'] = 'idle'): CatPose => ({
  grounded: true,
  speed: 0,
  turn: 0,
  vertical: 0,
  sneak: false,
  balance: false,
  action,
  elapsed: 0,
})

function sprite(texture: T.Texture, color: number, opacity: number, width: number) {
  const m = new T.SpriteMaterial({
    map: texture,
    color,
    transparent: true,
    opacity,
    blending: T.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  })
  const s = new T.Sprite(m)
  s.scale.setScalar(width)
  return s
}
const blob = (map: T.Texture) => {
  const obj = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      opacity: 0.91,
      polygonOffset: true,
      polygonOffsetUnits: -2,
      polygonOffsetFactor: -2,
    }),
  )
  obj.rotation.x = -pi / 2
  obj.scale.set(0.73, 1.35, 1)
  obj.renderOrder = 4
  return obj
}
const resting = (action: CatPose['action']) => ['sit', 'curl', 'groom'].includes(action)
export class View {
  readonly gl: T.WebGLRenderer
  readonly world = new T.Scene()
  private lens: Lens
  private pool: Pool
  readonly scent = new Scent()
  private readonly lights = new GuideLights()
  readonly actions = new Actions()
  private mechanics!: ReturnType<typeof buildScene>
  private birds = new Swallows()
  private neighbours = new Neighbours()
  private breeze = new Breeze()
  private dome = panorama()
  readonly camera = new T.PerspectiveCamera(54, 16 / 9, 0.045, 325)
  readonly palettes = new Palette()
  readonly rain = new RooftopRain(this.palettes.rain)
  private props = new Props()
  readonly cat = { 1926: createCat(1926), 2126: createCat(2126) }
  private readonly root = new T.Group()
  private readonly key = new T.DirectionalLight()
  private readonly fill = new T.HemisphereLight()
  private readonly bounce = new T.PointLight(0xffb35d, 7, 5, 2)
  private readonly indoor = new T.PointLight(0xffbd72, 22, 10, 2)
  private readonly city = new City(this.root, this.palettes)
  private readonly radial = vignette(true)
  private readonly ground = vignette(false)
  private readonly contact = blob(this.ground)
  private readonly companion = blob(this.ground)
  private readonly yarnShadow = blob(this.ground)
  private readonly toy = new YarnModel(this.yarnShadow)
  private readonly gem = new T.Mesh(
    new T.OctahedronGeometry(0.098),
    new T.MeshStandardMaterial({ color: 0x84ebfa, roughness: 0.08, metalness: 0.62, emissive: 0x18819b }),
  )
  private readonly diffraction = beacon()
  private readonly beacons = [
    sprite(this.diffraction, 0xffd26b, 0.87, 20),
    sprite(this.diffraction, 0xffddaa, 0.64, 9),
  ]
  private readonly reflections = new Map<Era, T.WebGLRenderTarget>()
  private readonly mirrorEye = new T.OrthographicCamera(-0.459, 0.459, 0.492, -0.426, 0.05, 12)
  private readonly mirrorScene = new T.Scene()
  private readonly voice = { value: 0 }
  private readonly surfaceSize = { value: new T.Vector2() }
  private reflectedAt = -1
  private readonly echo = new T.Mesh(
    new T.CircleGeometry(0.7, 48),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.89,
      depthWrite: false,
      toneMapped: false,
      color: 0xf3fffb,
    }),
  )
  private readonly halo = sprite(this.radial, 0xffbb60, 0.42, 2.4)
  private readonly glow = new T.Mesh(
    new T.RingGeometry(0.768, 0.782, 72),
    new T.MeshBasicMaterial({
      color: 0xc0fff0,
      transparent: true,
      opacity: 0.37,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  private readonly basins = new T.InstancedMesh(
    new T.PlaneGeometry(2.06, 2.06).rotateX(-pi * 0.5),
    new T.MeshBasicMaterial({
      map: this.radial,
      transparent: true,
      opacity: 0.156,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
    stations.length,
  )
  private readonly shimmer: T.Points<T.BufferGeometry, T.PointsMaterial>
  private readonly lightPos = new T.Vector3()
  private readonly chase = new ChaseCamera(this.camera)
  private readonly budget = new FrameBudget()
  private readonly coord = new T.Vector3()
  private plan!: Plan
  private state!: Save
  private elapsed = 0
  private shadowTime = -1
  private readonly sunReach = new SunReach()
  private lastLook?: { yaw: number; pitch: number; zoom: number }
  private forward = new T.Vector3()
  private era?: Era
  private lastQuality?: Quality
  private w = 0
  private h = 0
  private quality: Quality = 'medium'
  private section = ''
  constructor(canvas: HTMLCanvasElement) {
    this.gl = new T.WebGLRenderer({
      canvas,
      alpha: false,
      antialias: true,
      powerPreference: 'high-performance',
      stencil: false,
    })
    this.lens = new Lens(this.gl)
    this.pool = new Pool(this.gl, this.world, this.camera)
    this.gl.info.autoReset = false
    this.gl.toneMapping = T.ACESFilmicToneMapping
    this.gl.outputColorSpace = T.SRGBColorSpace
    this.gl.shadowMap.type = T.PCFShadowMap
    this.key.shadow.autoUpdate = false
    this.key.castShadow = true
    this.camera.layers.enable(detailLayer)
    this.key.shadow.camera.layers.enable(detailLayer)
    this.key.shadow.camera.layers.enable(depthLayer)
    Object.assign(this.key.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 0.1, far: 90 })
    this.key.shadow.camera.updateProjectionMatrix()
    this.key.shadow.bias = -0.00028
    this.key.shadow.normalBias = 0.018
    this.key.shadow.radius = 2
    this.bounce.position.set(-2.32, 1.68, 1.75)
    this.indoor.position.set(0.03, 3.3, 5.3)
    for (const node of [this.key, this.indoor, this.bounce, this.fill, this.dome, this.gem])
      node.layers.enable(rainLayer)
    for (const rig of Object.values(this.cat))
      rig.root.traverse((node) => {
        if (node instanceof T.SkinnedMesh && !node.material.transparent) node.layers.enable(rainLayer)
      })
    this.world.add(
      this.rain.marks,
      this.breeze.root,
      this.basins,
      this.scent.root,
      this.lights.root,
      this.birds.root,
      this.neighbours.root,
      this.dome,
      this.root,
      this.props.root,
      this.key,
      this.key.target,
      this.fill,
      this.indoor,
      this.bounce,
      this.contact,
      this.companion,
      this.yarnShadow,
      this.toy.ball,
      this.echo,
      this.glow,
      this.halo,
      ...this.beacons,
    )
    this.halo.position.copy(this.bounce.position)
    this.beacons[0].position.set(10.49, 23.27, -125.99)
    this.beacons[1].position.set(7, 23.4, -133.12)
    this.beacons[0].material.color.multiplyScalar(2.84)
    this.beacons[1].material.color.multiplyScalar(6.7)
    for (const light of this.beacons) light.material.fog = false
    this.mirrorEye.position.set(-0.42, 0.96, -1.67)
    this.mirrorEye.lookAt(0, 0.27, -0.1)
    const lamp = new T.DirectionalLight(0xffe8be, 3.2)
    lamp.position.set(-2, 3, -3)
    this.mirrorScene.add(lamp, new T.HemisphereLight(0xe4f6ff, 0xdac6af, 2.34))
    this.echo.material.onBeforeCompile = (shader) => {
      shader.uniforms.uNow = this.palettes.time
      shader.uniforms.uVoice = this.voice
      shader.uniforms.uSize = this.surfaceSize
      shader.fragmentShader =
        'uniform float uNow;uniform float uVoice;uniform vec2 uSize;\n' +
        shader.fragmentShader.replace(
          '#include <map_fragment>',
          `
   vec2 reflectedUv=vMapUv;
   float wetRadius=length((vMapUv-.5)*uSize);
   diffuseColor.a*=1.-smoothstep(.73,.827,wetRadius);
   reflectedUv.x+=sin(reflectedUv.y*47.+uNow*2.)*.006+sin(reflectedUv.y*32.-uNow*1.72)*.007;
   vec2 axis=vMapUv-.5;
   float ring=length(axis)-(.917-uVoice)*.639;
   float envelope=(1.-smoothstep(.0,.146,abs(ring)))*smoothstep(.08,.38,uVoice);
   reflectedUv+=axis*(.064*sin(ring*131.)*envelope);
   vec4 mirror=texture2D(map,reflectedUv);
   mirror.rgb*=.91;
   mirror.rgb+=vec3(.012,.036,.053)*smoothstep(.2,.82,mirror.a);
   diffuseColor*=mirror;`,
        )
    }
    this.basins.material.onBeforeCompile = (shader) => {
      shader.uniforms.uNow = this.palettes.time
      shader.fragmentShader =
        'uniform float uNow;\n' +
        shader.fragmentShader.replace(
          '#include <map_fragment>',
          `#include <map_fragment>
    vec2 p=vMapUv-.5;
    float radial=length(p);
    float wave=sin(p.x*52.+sin(p.y*53.+uNow)*2.-uNow*.82);
    float current=sin(p.y*94.+p.x*38.+uNow-.3*wave);
    float line=sin(radial*89.+wave*.68+current*.83-uNow*2.);
    float edge=smoothstep(.03,.38,radial)*(1.-smoothstep(.382,.406,radial));
    float luster=pow(max(0.,line),6.)*pow(max(0.,wave*.43+current*.57),2.);
    diffuseColor.a+=edge*(.031+.375*luster);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.92,.983,1.),edge);
   `,
        )
    }
    this.basins.renderOrder = 3
    stations.forEach((s, i) =>
      this.basins.setMatrixAt(i, new T.Matrix4().makeTranslation(s.x, s.y + 0.055, s.z)),
    )
    this.glow.renderOrder = 4
    this.glow.rotation.x = -pi / 2
    this.echo.rotation.x = -pi / 2
    this.echo.renderOrder = 5
    this.world.add(this.cat[1926].root, this.cat[2126].root)
    const rand = rng(1281),
      motes = new T.BufferGeometry(),
      pts = []
    for (let i = 0; i < 580; i++) pts.push(rand() * 24 - 12, rand() * 8 - 0.6, rand() * 24 - 12)
    motes.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
    this.shimmer = new T.Points(
      motes,
      new T.PointsMaterial({
        color: 0xffe491,
        size: 0.056,
        map: this.radial,
        opacity: 0.86,
        depthWrite: false,
        transparent: true,
        blending: T.AdditiveBlending,
      }),
    )
    this.world.add(this.shimmer)
  }
  async load(selection: Graphics, report: (progress: number) => void) {
    const q = preset(selection, matchMedia('(pointer: coarse)').matches)
    let tile = 0,
      model = 0
    const update = () => report(0.55 * tile + 0.45 * model)
    const coats = Promise.all(
      Object.values(this.cat).map(async (c) => {
        if (!(await c.loadCoat())) this.palettes.warnings.add('coat')
      }),
    )
    await Promise.all([
      this.palettes.load((p) => {
        tile = p
        update()
      }, q),
      this.props.load((p) => {
        model = p
        update()
      }),
      coats,
    ])
    for (const key of this.props.warnings) this.palettes.warnings.add(key)
    this.qualityLevel(selection)
  }
  qualityLevel(selection: Graphics) {
    const q = preset(selection, matchMedia('(pointer: coarse)').matches)
    const changed = this.budget.configure(q, selection === 'auto')
    if (this.lastQuality === q) {
      if (changed) this.resize(this.w, this.h)
      return
    }
    this.quality = q
    const atmosphere = this.dome.material.uniforms
    atmosphere.overcast.value = q !== 'low' && atmosphere.weather.value ? 0.47 : 0
    this.city.done(q)
    this.palettes.setQuality(q)
    this.gl.shadowMap.enabled = q !== 'low'
    this.shadowTime = -1
    const scale = q === 'high' ? 2048 : 1024
    const shadow = this.key.shadow
    if (shadow.mapSize.width !== scale) {
      shadow.mapSize.setScalar(scale)
      if (shadow.map) {
        shadow.map.dispose()
        shadow.map = null
      }
    }
    for (const cat of Object.values(this.cat)) cat.setDetail(q === 'low' ? 'low' : 'high')
    if (this.lastQuality) this.resize(this.w, this.h)
    this.lastQuality = q
  }
  resize(w = innerWidth, h = innerHeight) {
    this.w = w
    this.h = h
    const ratio = this.budget.ratio(w, h, devicePixelRatio)
    this.gl.setDrawingBufferSize(w, h, ratio)
    this.lens.resize(this.quality)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
  }
  private sky(era: Era) {
    const future = era === 2126
    const env = this.palettes.sky(era)
    this.palettes.years.value = Number(future)
    this.world.background = new T.Color(future ? 0x9cbfd1 : 0xe9c897)
    this.dome.visible = !!env
    const sky = this.dome.material.uniforms
    sky.image.value = env || null
    sky.future.value = future ? 1 : 0
    sky.yaw.value = future ? 0.46 : 0.244
    sky.exposure.value = future ? 1.11 : 0.624
    sky.mist.value.set(future ? 0xa9d0dc : 0xf7c69e)
    this.world.environment = env ?? null
    this.world.environmentIntensity = future ? 0.28 : 0.3
    this.world.backgroundIntensity = future ? 1.09 : 0.56
    this.world.backgroundRotation.y = future ? -1.75 : -2.79
    this.world.environmentRotation.y = this.world.backgroundRotation.y
    this.world.fog = new T.FogExp2(future ? 0xa9d0dc : 0xf7c69e, future ? 0.0078 : 0.008)
    this.gl.toneMappingExposure = future ? 1.05 : 1.01
    this.key.color.set(future ? 0xffecdf : 0xffcd83)
    this.key.intensity = future ? 3.9 : 4.7
    this.fill.color.set(future ? 0xb9e8ff : 0xf0f0ff)
    this.fill.groundColor.set(future ? 0x95b6a3 : 0xf1bc91)
    this.fill.intensity = (future ? 0.84 : 0.68) + (env ? 0 : 0.65)
    sunlight(era, this.lightPos)
    sky.solar.value.copy(this.lightPos).normalize()
    sky.weather.value = this.palettes.sky(1926) || null
    sky.overcast.value = this.quality !== 'low' && sky.weather.value ? 0.47 : 0
    this.indoor.color.set(future ? 0xc8eeee : 0xffb66a)
    this.shimmer.material.color.set(future ? 0x8be8ff : 0xffd57f)
    this.glow.material.color.set(future ? 0x9cffee : 0xffdfa1)
    this.basins.material.color.set(future ? 0x60dcbb : 0xffb653)
    this.era = era
  }
  /** The same rig that becomes playable after the crossing sits below
   * the ripples. Render it only within sight, without a second city. */
  private reflected(era: Era, dt = 0, answer = 0) {
    let target = this.reflections.get(era)
    if (!target) {
      target = new T.WebGLRenderTarget(384, 384, { depthBuffer: true })
      this.reflections.set(era, target)
    } else if (!dt) return target
    const scene = this.mirrorScene
    const cat = this.cat[era]
    scene.add(cat.root)
    cat.root.visible = true
    cat.root.position.set(0, 0, 0)
    cat.root.rotation.set(0, -0.076 + 0.067 * Math.sin(this.elapsed * 0.97), 0)
    cat.root.scale.x = 1
    const seated = pose('sit')
    const age = Math.max(0, 1.09 - answer)
    if (answer)
      seated.reply = Math.sin(pi * clamp(age / 0.821, 0, 1)) ** 0.61 * (0.74 + 0.238 * Math.sin(age * 12.7))
    if (!dt) for (let i = 0; i < 22; i++) cat.update(0.05, seated)
    else cat.update(dt, seated)
    const old = this.gl.getClearAlpha(),
      prior = this.gl.getRenderTarget()
    try {
      this.gl.setClearAlpha(0)
      this.gl.setRenderTarget(target)
      this.gl.clear()
      this.gl.render(scene, this.mirrorEye)
    } finally {
      this.gl.setRenderTarget(prior)
      this.gl.setClearAlpha(old)
      this.world.add(cat.root)
      cat.root.visible = false
    }
    return target
  }
  /** On desktop the two districts already share a cache until the next
   * quality change. Build the first crossing's cold half behind the loading
   * page. No gameplay, progression, audio, clock or saved data is advanced. */
  prime(s: Save) {
    if (this.era !== undefined || this.quality === 'low') return
    const alternate = { ...s, era: other(s.era) }
    const plan = makePlan(alternate)
    const station = closestStation(s.place)
    this.sky(alternate.era)
    this.props.arrange(alternate)
    buildScene(alternate, plan, this.city, this.props)
    this.city.done(this.quality)
    this.camera.position.set(station.x + 1.09, station.y + 1.94, station.z + 3.16)
    this.camera.lookAt(station.x, station.y + 0.31, station.z)
    this.dome.position.copy(this.camera.position)
    this.shadows(station)
    this.key.shadow.needsUpdate = true
    this.city.sunlight(this.gl, this.quality)
    this.city.cull(this.camera.position, this.quality)
    this.props.cull(this.camera.position, this.quality)
    this.cat[1926].root.visible = this.cat[2126].root.visible = false
    this.glow.visible = this.echo.visible = this.shimmer.visible = false
    this.lens.render(this.world, this.camera, alternate.era, false, 3, 0)
    // The actual arrival frame is rendered before the loading page closes.
    this.era = undefined
  }
  sync(s: Save, plan: Plan) {
    this.state = s
    this.plan = plan
    this.shadowTime = -1
    this.breeze.sync(plan)
    if (this.era !== s.era) {
      if (this.era !== undefined) this.lens.remember()
      this.actions.reset()
      this.rain.clear()
      this.sky(s.era)
      this.reflectedAt = -1
      this.echo.material.map = this.reflected(other(s.era)).texture
      this.echo.material.needsUpdate = true
    }
    this.gem.removeFromParent()
    const key = [s.era, ...s.flags, ...s.found, s.west, s.east, s.bells, s.vane].join('-')
    if (this.section !== key) {
      this.city.done(this.quality)
      this.props.arrange(s)
      this.mechanics = buildScene(s, plan, this.city, this.props)
      this.city.done(this.quality)
      this.rain.patches = this.city.rain()
      this.section = key
    }
    if (carrying(s)) {
      this.cat[s.era].mouth.add(this.gem)
      this.gem.position.set(0, -0.045, -0.06)
    }
  }
  paw(era: Era, p: Position, angle: number) {
    const pt = this.scent.paths.step(era, p, angle)
    this.rain.step(pt, angle, this.elapsed, this.plan)
  }
  snap() {
    this.chase.snap()
    this.shadowTime = -1
  }
  private shadows(p: Position) {
    this.key.target.position.set(Math.round(p.x / 3) * 3, Math.round(p.y), Math.round(p.z / 3) * 3)
    this.key.position.copy(this.key.target.position).add(this.lightPos)
  }
  private reunion(f: Frame, hero: Cat, otherCat: Cat) {
    const t = f.finale || 0,
      a = f.motion ? Math.min(1, t / 11) : 1
    const x = 7,
      y = 9.962,
      z = -134
    const progress = f.motion ? clamp((t - 1.06) / 2.12, 0, 1) : 1
    const travel = progress * progress * (3 - 2 * progress)
    const speed = (0.835 * 6 * progress * (1 - progress)) / 2.12
    const brush = T.MathUtils.smoothstep(t, 2.1, 2.97) * (1 - T.MathUtils.smoothstep(t, 3.01, 3.89))
    const gap = 0.236 + 0.553 * (1 - travel) + 0.102 * brush - 0.013 * T.MathUtils.smoothstep(t, 4.35, 7.5)
    const sleeping = pose(t < 0.77 ? 'sit' : t < 3.41 ? 'idle' : t < 4.38 ? 'sit' : 'curl')
    sleeping.speed = speed
    sleeping.sneak = t > 1.0 && t < 2.66
    sleeping.nestle = f.motion ? T.MathUtils.smoothstep(t, 4.35, 7.5) : 1
    sleeping.elapsed = Math.max(0, t - 4.38)
    // They see each other before settling. The two slow blinks are a call and reply.
    const glance = T.MathUtils.smoothstep(t, 1.53, 2.77) * (1 - T.MathUtils.smoothstep(t, 3.98, 4.52))
    sleeping.attention = { angle: 0.553, tilt: 0.042, strength: glance }
    const facing = 0.665 - 0.535 * T.MathUtils.smoothstep(t, 2.963, 3.88)
    const depth = z + 0.629 * (1 - travel)
    for (const [cat, sign, shade] of [
      [hero, 1, this.contact],
      [otherCat, -1, this.companion],
    ] as const) {
      cat.root.visible = true
      const zOffset = (cat === this.cat[1926] ? 1 : -1) * 0.018 * (sleeping.nestle || 0)
      cat.root.position.set(x + gap * sign, y, depth + zOffset)
      cat.root.scale.x = sign
      cat.root.rotation.y = sign * facing
      sleeping.slowBlink =
        1 - T.MathUtils.smoothstep(Math.abs(t - (cat === this.cat[1926] ? 3.14 : 3.89)), 0.082, 0.362)
      cat.update(f.dt, sleeping)
      shade.visible = true
      shade.position.set(x + gap * sign, y + 0.006, depth + zOffset)
      shade.scale.set(0.92, 1.08, 1)
    }
    this.camera.position.set(
      x - 0.048 - (1 - a) * 1.092,
      y + 0.537 + 0.693 * (1 - a),
      z - 0.966 - 1.684 * (1 - a),
    )
    this.camera.lookAt(x, y + 0.14 + 0.18 * (1 - a), depth)
  }
  private compose(f: Frame, partner: Cat) {
    const { guest, p } = f
    partner.root.visible = this.companion.visible = !!guest
    if (!guest) {
      this.chase.follow(f, this.plan)
      return
    }
    const { seat, angle } = guest
    const middle = { x: (seat.x + p.x) / 2, y: p.y, z: (seat.z + p.z) / 2 }
    this.chase.follow({ ...f, p: middle }, this.plan)
    // A soft, off-axis bounce keeps a dark coat legible against a bright sky.
    // Reuse the local fill, leaving the sun and its shadows in world space.
    const facing = f.yaw + (living(this.state) ? 0.39 : -0.39)
    const direct =
      (this.lightPos.x * Math.sin(f.yaw) + this.lightPos.z * Math.cos(f.yaw)) / this.lightPos.length()
    this.bounce.position.set(
      middle.x + Math.sin(facing) * 1.53,
      middle.y + 1.26,
      middle.z + Math.cos(facing) * 1.53,
    )
    this.bounce.color.set(living(this.state) ? 0xfff0d7 : 0xe9f3ff)
    this.bounce.intensity = inside(p) || p.z < -117 ? 2.67 : 2.52 - clamp(direct, -0.83, 0.83) * 1.93
    const y = seat.y + (onRug(seat) ? 0.019 : 0)
    partner.root.position.set(seat.x, y + 0.002, seat.z)
    partner.root.rotation.set(0, angle, 0, 'YXZ')
    const restingCat = pose('sit')
    restingCat.indoors = inside(seat)
    restingCat.portraitSide = guest.side
    if (f.portrait) restingCat.portrait = partner.root.worldToLocal(this.camera.position.clone())
    partner.settle(restingCat)
    this.companion.position.set(seat.x, y + 0.008, seat.z)
    this.companion.rotation.set(-pi / 2, angle, 0, 'YXZ')
    this.companion.scale.set(0.84, 1.26, 1)
  }
  draw(f: Frame) {
    const { dt, p, pose: body } = f
    if (this.budget.photo(!!f.photo) || (!f.crossing && f.finale === undefined && this.budget.observe(dt))) {
      this.resize(this.w, this.h)
      this.shadowTime = -1
    }
    const s = this.state,
      cat = this.cat[s.era],
      partner = this.cat[other(s.era)]
    this.elapsed += dt
    const t = f.motion ? this.elapsed : 0
    this.palettes.time.value = t
    this.palettes.strength.value = f.motion ? 1 : 0
    // A change of gaze can move both heads while the simulation is frozen.
    const gaze = f.photo && f.portrait
    if (
      gaze &&
      (f.yaw !== this.lastLook?.yaw || f.pitch !== this.lastLook.pitch || f.zoom !== this.lastLook.zoom)
    ) {
      this.lastLook = { yaw: f.yaw, pitch: f.pitch, zoom: f.zoom }
      this.shadowTime = -1
    } else if (!gaze && this.lastLook) {
      this.lastLook = undefined
      this.shadowTime = -1
    }
    // Keep motion and breathing continuous even when shadow maps are reused.
    const moving = body.speed > 0.012 || !body.grounded || f.finale !== undefined || body.action === 'nudge'
    const period = this.budget.shadowInterval(moving)
    if (this.quality !== 'low' && (this.shadowTime < 0 || this.elapsed - this.shadowTime >= period - 0.001)) {
      this.shadows(p)
      this.key.shadow.needsUpdate = true
      this.shadowTime = this.elapsed
    }
    this.actions.advance(dt, f.motion)
    this.actions.pose(this.mechanics, s)
    this.props.ringAlarm(this.actions.age('alarm') - 0.2)
    this.toy.update(f.yarn, p)
    this.mechanics.spools(f.spools)
    this.mechanics.mouse(f.mouse, f.motion)
    const plane = this.mechanics.letters(f.flight, f.motion)
    this.mechanics.chimes(this.actions.age('chimes'), t, f.motion)
    this.shimmer.position.set(
      Math.floor(p.x / 8) * 8 + Math.sin(t * 0.3),
      p.y + Math.cos(t * 0.26) * 0.51,
      Math.floor(p.z / 8) * 8 + Math.sin(t * 0.28),
    )
    this.shimmer.visible = this.quality !== 'low'
    this.shimmer.rotation.y = t * 0.024
    const haze = clamp(dist(p, { x: 7, z: -134 }) / 99, 0.148, 1)
    this.beacons[0].scale.setScalar(4.83 + 22.1 * haze)
    this.beacons[1].scale.setScalar(2.34 + 8.77 * haze)
    this.beacons[0].material.opacity = (0.66 + 0.116 * Math.sin(t * 1.74)) * (0.24 + haze * 0.76)
    this.beacons[1].material.opacity = 0.41 + 0.217 * haze
    this.halo.material.opacity = 0.52 + 0.045 * Math.sin(t * 3.1)
    const high = p.z < -117
    const meet = f.finale !== undefined ? clamp((f.finale - 1.6) / 5.7, 0, 1) : 0
    this.bounce.intensity = high ? 1.39 : 7
    if (high) {
      this.indoor.position.set(6.96, 12.58, -133.847)
      this.indoor.color.set(0xffdc99)
      this.indoor.intensity = 11.6 + meet * 6.86
      this.indoor.distance = 5.1
    } else {
      this.indoor.position.set(0.03, 3.3, 5.3)
      this.indoor.color.set(living(s) ? 0xc8eeee : 0xffb66a)
      this.indoor.intensity = 22
      this.indoor.distance = 10
    }
    this.bounce.color.set(high ? 0xffdfb1 : 0xffb35d)
    if (high) this.bounce.position.set(7.11, 10.702, -134.71)
    else this.bounce.position.set(-2.32, 1.68, 1.75)
    const detail = this.budget.reduction > 0 ? 'low' : this.quality
    if (f.finale !== undefined) {
      this.reunion(f, cat, partner)
      this.neighbours.update(t, f.motion, s, this.camera, detail, p, false)
    } else {
      cat.root.scale.x = partner.root.scale.x = 1
      this.compose(f, partner)
      const gift = this.neighbours.update(
        t,
        f.motion,
        s,
        this.camera,
        detail,
        p,
        body.action === 'meow',
        f.counter,
      )
      cat.root.visible = true
      const { y, deck } = floor(this.plan, p.x, p.z, p.y + 0.1)
      const rug = onRug(p)
      const basin = stations.some((a) => dist(a, p) < 0.96)
      const rise = rug ? 0.019 : basin ? 0.053 : 0
      cat.root.position.set(p.x, p.y + 0.002 + rise, p.z)
      const turnIn = (f.guest?.side || 0) * (body.action === 'sit' ? 0.257 : 0.099)
      const facing = f.angle - turnIn
      if (f.guest) body.portraitSide = -f.guest.side
      cat.root.rotation.set(0, facing, 0, 'YXZ')
      body.indoors = inside(p)
      body.swat =
        this.actions.age('seed') < 0.58 ||
        this.actions.age('water') < 0.58 ||
        this.actions.age('alarm') < 0.58 ||
        this.actions.age('spool') < 0.58 ||
        this.actions.age('clockwork') < 0.58 ||
        (f.flight?.age ?? 1) < 0.58 ||
        (f.counter?.swat ?? 1) < 0.58 ||
        this.actions.age('chimes') < 0.58 ||
        this.actions.age('yarn') < 0.58
      const { seed, bud } = this.mechanics
      const waterAge = this.actions.age('water')
      // The seed rolls off the left paw. Hook the catch from the other side.
      body.rightPaw = waterAge < 0.61
      body.attention = attention(f, {
        plane: plane ?? gift,
        seed: this.actions.age('seed') < 1.3 ? seed?.position : undefined,
        leaf:
          bud && waterAge > 0.61 && waterAge < 2.45
            ? { x: bud.position.x, y: bud.position.y + bud.scale.y * 0.52, z: bud.position.z }
            : undefined,
        yarn: this.actions.age('yarn') < 1.93,
      })
      body.portrait = f.photo && f.portrait ? cat.root.worldToLocal(this.camera.position.clone()) : undefined
      cat.update(dt, body, this.plan)
      const gap = p.y - y
      this.contact.visible = !!deck && gap < 1.6
      if (deck) {
        this.contact.position.set(p.x, y + 0.008 + rise, p.z)
        this.contact.rotation.set(-pi / 2, facing, 0, 'YXZ')
        if (deck.riseX || deck.riseZ) {
          this.contact.quaternion.setFromUnitVectors(
            new T.Vector3(0, 0, 1),
            new T.Vector3(-deck.riseX / deck.w, 1, -deck.riseZ / deck.d).normalize(),
          )
        }
        this.contact.scale.set(resting(body.action) ? 0.84 : 0.64, body.action === 'curl' ? 0.82 : 1.26, 1)
        this.contact.material.opacity = 0.88 * Math.exp(-gap * 1.59)
      }
    }
    this.gl.info.reset()
    const station = stations.find((a) => dist(a, p) < 6)
    this.echo.visible = this.glow.visible = !!station && f.finale === undefined && !f.guest
    if (station) {
      const a = station
      const response = f.answer || 0
      const distance = dist(p, a)
      this.voice.value = f.motion ? response : 0
      const since = this.elapsed - this.reflectedAt
      if (
        this.echo.visible &&
        dt > 0 &&
        distance > 0.097 &&
        distance < 4.96 &&
        f.motion &&
        (this.quality !== 'low' || response > 0) &&
        since > (response ? 0.041 : 0.083)
      ) {
        this.reflected(other(s.era), Math.min(since, 0.097), response)
        this.reflectedAt = this.elapsed
      }
      this.echo.position.set(a.x, a.y + 0.064, a.z)
      // Keep the apparition upright across the shoulder dolly. Compress the
      // width at grazing angles so the two faces remain in proportion.
      this.forward.set(0, 0, 1).applyQuaternion(this.camera.quaternion)
      this.echo.rotation.z = Math.atan2(this.forward.x, this.forward.z)
      const angle =
        Math.abs(this.camera.position.y - a.y) /
        Math.max(0.001, this.camera.position.distanceTo(this.echo.position))
      this.echo.scale.set(clamp(angle * 1.41 + 0.044, 0.652, 1.21), 1.428 + Math.cos(t * 2.7) * 0.019, 1)
      this.surfaceSize.value.set(this.echo.scale.x * 1.4, this.echo.scale.y * 1.4)
      this.echo.material.opacity =
        clamp((6 - dist(p, a)) * 0.48, 0.12, 0.94) * clamp((dist(p, a) - 0.076) / 0.73, 0.11, 1)
      this.glow.position.set(a.x, a.y + 0.057, a.z)
      const phase = f.motion ? (response > 0 ? 1 - response / 1.09 : (t * 0.43) % 1) : 0.606
      this.glow.scale.setScalar(0.28 + 0.756 * phase)
      this.glow.material.opacity =
        response > 0 ? 0.893 * (f.motion ? Math.sin(pi * phase) : 1) : 0.356 * Math.sin(pi * phase) ** 2
    }
    // High draws the canal and puddles through separate cameras. A building
    // that is behind the player may still cast a shadow in a reflection.
    const sun =
      this.quality === 'medium' && this.key.shadow.needsUpdate
        ? this.sunReach.update(this.camera, this.lightPos)
        : undefined
    this.props.cull(this.camera.position, detail, sun)
    this.city.sunlight(this.gl, this.quality)
    this.city.cull(this.camera.position, detail, this.camera, sun)
    this.lights.draw(f.trail, p, this.camera, s.era, t, f.sniff || 0)
    this.scent.draw(s.era, p, this.plan, f.finale === undefined ? f.sniff || 0 : 0, f.motion)
    this.breeze.draw(s, this.camera.position, t, detail, f.motion)
    this.birds.update(t, f.motion, s, this.camera.position, detail)
    this.pool.update(s, this.camera.position, detail, t, p, body.grounded, f.motion)
    this.dome.position.copy(this.camera.position)
    this.rain.render(
      this.gl,
      this.world,
      this.camera,
      p,
      s.era,
      this.lens.active ? detail : 'low',
      this.elapsed,
      f.motion,
    )
    const focused =
      f.finale !== undefined
        ? this.coord.set(7, 10.085, -134.068)
        : f.photo
          ? cat.mouth.getWorldPosition(this.coord).lerp(cat.root.position, 0.119)
          : this.coord.copy(cat.root.position)
    if (f.guest)
      focused.lerp(partner.mouth.getWorldPosition(new T.Vector3()).lerp(partner.root.position, 0.119), 0.5)
    const focus = focused
      .sub(this.camera.position)
      .dot(this.forward.set(0, 0, -1).applyQuaternion(this.camera.quaternion))
    this.lens.render(
      this.world,
      this.camera,
      s.era,
      inside(p),
      Math.max(0.09, focus),
      f.finale !== undefined ? 3.5 + meet * 1.35 : f.photo ? f.aperture || 0 : 0,
      meet,
      f.motion ? f.crossing || 0 : 0,
    )
  }
  get cinematic() {
    return this.lens.active
  }
  project(p: Position) {
    this.coord.set(p.x, p.y, p.z).project(this.camera)
    return {
      x: (this.coord.x + 1) * 0.5 * this.w,
      y: (1 - this.coord.y) * 0.5 * this.h,
      shown: this.coord.z >= -1 && this.coord.z < 1,
    }
  }
  metrics() {
    const { memory, render } = this.gl.info
    return {
      calls: render.calls,
      guideLights: this.lights.root.visible ? this.lights.root.count : 0,
      triangles: render.triangles,
      textures: memory.textures,
      geometries: memory.geometries,
      programs: this.gl.info.programs?.length,
      preset: this.quality,
      reduction: this.budget.reduction,
      resolution: [this.gl.domElement.width, this.gl.domElement.height],
    }
  }
  dispose() {
    this.gem.removeFromParent()
    this.gem.geometry.dispose()
    this.gem.material.dispose()
    this.city.dispose()
    this.palettes.dispose()
    this.props.dispose()
    this.cat[1926].dispose()
    this.cat[2126].dispose()
    for (const g of [...this.beacons, this.halo, this.glow, this.basins]) g.material.dispose()
    this.glow.geometry.dispose()
    this.basins.dispose()
    this.basins.geometry.dispose()
    this.toy.dispose()
    for (const m of [this.shimmer, this.companion, this.yarnShadow, this.contact, this.echo]) {
      m.geometry.dispose()
      m.material.dispose()
    }
    this.key.shadow.dispose()
    this.reflections.forEach((r) => r.dispose())
    this.radial.dispose()
    this.ground.dispose()
    this.diffraction.dispose()
    this.dome.geometry.dispose()
    this.dome.material.dispose()
    this.lens.dispose()
    this.pool.dispose()
    this.rain.dispose()
    this.birds.dispose()
    this.neighbours.dispose()
    this.scent.dispose()
    this.lights.dispose()
    this.breeze.dispose()
    this.world.clear()
    this.gl.dispose()
  }
}
