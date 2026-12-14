import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { type Quality, type Save, living, grown } from '../core/types'
import { alarm, worktop } from '../world/plan'
import { batchModel } from './batch'
import { rainLayer, type SunReach } from './depth'
import { pi, type Vec } from './kit'

const catalog = [
  'regulator',
  'mantel',
  'lamp',
  'drawer',
  'case',
  'watch',
  'shelf',
  'alarm',
  'books',
  'planter',
  'barrel',
  'street',
  'box',
  'watering',
  'bench',
  'bush',
  'ladder',
  'basket',
  'log',
] as const
type Key = (typeof catalog)[number]
type Instance = { model: T.Object3D; max: number; bounds: T.Box3 }
function release(model: T.Object3D) {
  const geos = new Set<T.BufferGeometry>(),
    mats = new Set<T.Material>(),
    maps = new Set<T.Texture>()
  model.traverse((o) => {
    if (o instanceof T.Mesh) {
      geos.add(o.geometry)
      for (const material of [o.material].flat()) mats.add(material)
    }
  })
  for (const m of mats) {
    for (const v of Object.values(m)) if (v instanceof T.Texture) maps.add(v)
    m.dispose()
  }
  for (const t of maps) {
    t.dispose()
    if (t.image instanceof ImageBitmap) t.image.close()
  }
  for (const g of geos) g.dispose()
}
/** Authored GLB props. Instances borrow shared materials and geometry from a single library. */
export class Props {
  private library = new Map<Key, { model: T.Group; size: T.Vector3; mid: T.Vector3 }>()
  private instances: Instance[] = []
  private ringer?: T.Group
  readonly root = new T.Group()
  readonly warnings = new Set<string>()
  private closed = false
  async load(progress: (n: number) => void) {
    const loader = new GLTFLoader()
    let done = 0
    const files = [...catalog]
    const lane = async () => {
      while (files.length && !this.closed) {
        const id = files.shift()!
        try {
          const res = await fetch('/models/' + id + '.glb', { signal: AbortSignal.timeout(18000) })
          if (!res.ok) throw Error('Network')
          const { scene } = await loader.parseAsync(await res.arrayBuffer(), '/models/')
          if (this.closed) {
            release(scene)
            return
          }
          scene.traverse((o) => {
            if (!(o instanceof T.Mesh)) return
            o.castShadow = o.receiveShadow = true
            for (const mat of [o.material].flat())
              if (/glass/i.test(mat.name) && mat.transparent) {
                // A reduced display texture can have an opaque glass texel. Keep the
                // dial under the crystal readable, including when it casts shadows.
                mat.opacity = Math.min(mat.opacity, 0.158)
                mat.depthWrite = false
                mat.forceSinglePass = true
                o.castShadow = false
              }
          })
          // Both cases share one file, standing side by side. Stack their
          // shells, handles and clasps before laying the pair flat in arrange.
          if (id === 'case') {
            for (const part of scene.children) {
              const side = Math.sign(part.position.x)
              part.position.x -= side * 0.4572
              part.position.z += side * 0.119
            }
          }
          batchModel(scene)
          const bounds = new T.Box3().setFromObject(scene)
          this.library.set(id, {
            model: scene,
            mid: bounds.getCenter(new T.Vector3()),
            size: bounds.getSize(new T.Vector3()),
          })
        } catch {
          this.warnings.add(id)
        }
        progress(++done / catalog.length)
      }
    }
    await Promise.all(Array.from({ length: 5 }, lane))
  }
  has(key: Key) {
    return this.library.has(key)
  }
  place(
    id: Key,
    x: number,
    y: number,
    z: number,
    size: number | Vec,
    angle = 0,
    max = 19,
    tilt = 0,
    roll = 0,
  ) {
    const asset = this.library.get(id)
    if (!asset) return
    const node = asset.model.clone(true)
    const carrier = new T.Group(),
      extent = new T.Vector3()
    if (typeof size === 'number') extent.setScalar(size / asset.size.y)
    else extent.fromArray(size).divide(asset.size)
    node.position.copy(asset.mid).multiplyScalar(-1)
    const normalized = new T.Group()
    normalized.add(node)
    normalized.scale.copy(extent)
    normalized.rotation.set(tilt, angle, roll, 'YXZ')
    carrier.add(normalized)
    const box = new T.Box3().setFromObject(carrier)
    carrier.position.set(x, y - box.min.y, z)
    carrier.updateMatrixWorld(true)
    carrier.traverse((o) => {
      o.matrixAutoUpdate = false
      if (z < 0 && o instanceof T.Mesh && !o.material.transparent && id !== 'bush') o.layers.enable(rainLayer)
    })
    this.instances.push({ model: carrier, max, bounds: box.translate(carrier.position) })
    this.root.add(carrier)
    if (id === 'alarm') this.ringer = carrier
  }
  ringAlarm(elapsed: number) {
    const model = this.ringer
    if (!model) return
    const rocking =
      elapsed > 0 && elapsed < 0.9 ? Math.sin(72 * elapsed) * (1 - elapsed / 0.9) ** 2 * 0.118 : 0
    if (model.rotation.x === rocking) return
    model.rotation.x = rocking
    model.updateMatrix()
  }
  arrange(s: Save) {
    this.instances.length = 0
    this.root.clear()
    this.ringer = undefined
    const future = living(s)
    this.place('regulator', -2.86, 0, 7.77, 3.04, pi - 0.49, 17)
    // Align the lids with their contact planes. The buckles and latches
    // protrude slightly above the surface the paws actually touch.
    this.place('case', 2.2, 0, 8.35, [1.48, 0.94, 0.688], pi, 19, pi / 2)
    this.place('lamp', -3.32, worktop, 1.44, 0.844, 0.42)
    this.place('mantel', -3.435, worktop, 3.72, 0.481, 1.48)
    this.place('alarm', alarm.x, alarm.y, alarm.z, 0.44, 1.07)
    this.place('drawer', -2.91, 0, 1.93, [1.72, 0.926, 1.47], pi / 2)
    this.place('drawer', -2.91, 0, 5.15, [1.72, 0.926, 1.47], pi / 2)
    for (const z of [2.26, 4.52, 6.8]) this.place('shelf', 3.3, 0, z, [2.27, 3.32, 1.07], -pi / 2, 17)
    this.place('books', 3.01, 0.173, 4.52, [1.73, 0.37, 0.45], -pi / 2, 10)
    this.place('books', 3.02, 1.545, 6.8, [1.62, 0.41, 0.42], -pi / 2, 10)
    this.place('bush', 2.27, 0, 1.78, 1.54, 1.34, 14)
    if (!future && !s.found.includes('watch')) this.place('watch', -1.65, 0.015, 4.2, 0.37, 1.41, 12, -pi / 2)
    this.place('planter', 1.45, 0.36, -12.1, [1.13, 0.77, 1.1], 0.21, 55)
    this.place('barrel', 5.38, 0.36, -11.22, [1.18, 1.29, 1.18], 0.65, 46)
    this.place('watering', 4.17, 0.36, -11.99, 0.593, -0.62, 24)
    if (!future) {
      this.place('street', -1.45, 0.36, -7.77, 2.24, 0.49, 42)
      this.place('street', -1.57, 0.36, -27.47, 2.34, -0.22, 38)
    }
    this.place('box', 4.72, 0.36, -6.88, [1.16, 0.54, 0.65])
    this.place('box', 5.32, 0.36, -7.75, [0.95, 0.457, 0.58])
    this.place('ladder', -5.73, 0.36, -3.27, 1.66, 1.4)
    this.place('basket', -5.01, 0.36, -9.6, 0.32, -1.23)
    if (!future) this.place('box', 1.48, 0.36, -11.48, [0.85, 0.322, 0.41], -0.017)
    this.place('bench', -5.52, 0.36, -23.54, 1.09, 1.03, 34)
    if (grown(s) && future) this.place('log', 0, -0.344, -17.16, [9.38, 0.784, 1.29], pi / 2, 54)
    if (future) {
      this.place('bush', 5.34, 0.36, -5.7, 1.93, 0.84, 19)
      this.place('bush', -5.3, 0.36, -11.57, 1.73, 2.8, 17)
    }
  }
  cull(eye: T.Vector3, q: Quality, sun?: SunReach) {
    const scale = q === 'low' ? 0.62 : q === 'high' ? 1.26 : 1
    for (const { model, max, bounds } of this.instances)
      model.visible = model.position.distanceToSquared(eye) < (max * scale) ** 2 && !sun?.excludes(bounds)
  }
  dispose() {
    this.closed = true
    this.ringer = undefined
    this.root.clear()
    this.instances.length = 0
    this.library.forEach((a) => release(a.model))
    this.library.clear()
  }
}
