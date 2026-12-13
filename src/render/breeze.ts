import * as T from 'three'
import { dist, grown, living, rng, type Save, type Quality } from '../core/types'
import type { Plan } from '../world/plan'

const turn = Math.PI * 2
// A small repeating noise field. Particles advect two layers through the
// visible part of each plume instead of fading in identical opaque stamps.
function eddies() {
  const n = 96,
    rand = rng(7316),
    raw = new Uint8Array(n * n)
  for (let i = 0; i < raw.length; i++) raw[i] = rand() * 256
  const tex = new T.DataTexture(raw, n, n, T.RedFormat)
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
}

const fogVertex = `
 attribute vec4 outlet;
 attribute float phase;
 varying vec2 vUv;
 varying float vRise;
 varying vec2 vNoise;
 varying float fade;
 uniform float time;
 void main(){
   float seed=outlet.w;
   float t=fract(phase+time*(.143+.041*sin(seed)));
   float u=t*t;
   vec3 p=outlet.xyz;
   p.y+=t*4.38;
   p.x+=u*2.39+t*(.19*sin(t*9.-time*.663+seed)+.503);
   p.z+=.42*t*sin(t*8.+seed-time*.7)-u*.715;
   vec4 view=modelViewMatrix*vec4(p,1.);
   float radius=.17+t*(1.71+.34*cos(t*7.-time+seed));
   float theta=.93*t+.21*seed;
   mat2 twist=mat2(cos(theta),sin(theta),-sin(theta),cos(theta));
   view.xy+=twist*position.xy*vec2(radius,radius*1.14);
   gl_Position=projectionMatrix*view;
   vUv=uv;
   vRise=t;
   vNoise=vec2(seed+phase,t*3.-time*.071);
   fade=smoothstep(.12,1.3,-view.z)*(1.-smoothstep(27.,62.,-view.z));
 }`
const fogFragment = `
 uniform sampler2D flecks;
 varying vec2 vUv;
 varying vec2 vNoise;
 varying float vRise;
 varying float fade;
 void main(){
   vec2 q=vUv-.5;
   float r=dot(q,q)*4.;
   if(r>1.||fade<.001)discard;
   float a=texture2D(flecks,q*.053+vNoise*.137).r;
   float b=texture2D(flecks,q*.16+vNoise*.22).r;
   float c=texture2D(flecks,q*.42-vNoise*.39).r;
   float steam=.54*a+.29*b+.17*c;
   float haze=smoothstep(.04,.77,steam)*(1.-smoothstep(.0,.953,r));
   float t=vRise;
   float alpha=haze*(1.-t)*(1.-t)*(.256+.128*smoothstep(.03,.25,t));
   vec3 pigment=mix(vec3(.172,.127,.106),vec3(1.38,1.14,.91),smoothstep(.0,.72,t));
   gl_FragColor=vec4(pigment,alpha*fade);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`
function plumes(plan: Plan, noise: T.Texture, time: { value: number }) {
  const chimneys = plan.blocks.filter((b) => b.tag === 'chimney')
  const cloud = new T.InstancedBufferGeometry()
  const plane = new T.PlaneGeometry()
  cloud.setIndex(plane.getIndex())
  cloud.setAttribute('position', plane.attributes.position)
  cloud.setAttribute('uv', plane.attributes.uv)
  const sources = [],
    phase = []
  let n = 0
  for (const block of chimneys) {
    const { x, y, z, h, w, d } = block
    const side = n % 3 ? 1 : -1
    const cap = y + h + Math.min(w, d) * 0.174 * 2.41
    for (let i = 0; i < 36; i++) {
      sources.push(x + side * 0.227 * w, cap, z, ++n * 0.001 + x + z * 0.87)
      phase.push(i / 36)
    }
    ++n
  }
  cloud.instanceCount = phase.length
  cloud.setAttribute('outlet', new T.InstancedBufferAttribute(new Float32Array(sources), 4))
  cloud.setAttribute('phase', new T.InstancedBufferAttribute(new Float32Array(phase), 1))
  const shader = new T.ShaderMaterial({
    vertexShader: fogVertex,
    fragmentShader: fogFragment,
    uniforms: { time, flecks: { value: noise } },
    transparent: true,
    depthWrite: false,
  })
  const group = new T.Mesh(cloud, shader)
  group.frustumCulled = false
  return group
}

function keys() {
  // Winged seeds curve lengthwise. A folded matching pair catches the wind.
  const geo = new T.BufferGeometry(),
    points: number[] = [],
    colors: number[] = []
  const add = (a: number[], b: number[], c: number[], color: number) => {
    points.push(...a, ...b, ...c)
    const tint = new T.Color(color)
    for (const k of [0.66, 1.16, 0.85]) colors.push(tint.r * k, tint.g * k, tint.b * k)
  }
  for (const i of [-1, 1]) {
    const base = [0, -0.013, 0],
      tip = [i * 0.058, 0.021, -0.007],
      edge = [i * 0.043, 0.012, 0.014]
    const rib = [i * 0.031, 0.015, -0.002],
      side = [i * 0.041, 0.016, -0.016],
      low = [i * 0.009, -0.013, 0.003]
    add(base, rib, edge, 0xfab953)
    add(rib, tip, edge, 0xd99029)
    add(base, side, rib, 0xb9651b)
    add(side, tip, rib, 0xe89b35)
    add(base, low, rib, 0x96411f)
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  const seeds = new T.InstancedMesh(
    geo,
    new T.MeshStandardMaterial({ roughness: 0.72, vertexColors: true, side: T.DoubleSide }),
    52,
  )
  seeds.receiveShadow = true
  seeds.frustumCulled = false
  return seeds
}
export class Breeze {
  readonly root = new T.Group()
  private noise = eddies()
  private seed = keys()
  private time = { value: 0 }
  private steam?: ReturnType<typeof plumes>
  private matrix = new T.Object3D()
  constructor() {
    this.root.add(this.seed)
  }
  sync(plan: Plan) {
    if (!this.steam) {
      this.steam = plumes(plan, this.noise, this.time)
      this.root.add(this.steam)
    }
  }
  draw(s: Save, eye: T.Vector3, t: number, q: Quality, motion: boolean) {
    this.root.visible = motion && q !== 'low'
    if (!this.root.visible || !this.steam) return
    this.time.value = t
    this.steam.visible = !living(s)
    const mesh = this.seed
    mesh.visible = living(s) && grown(s) && dist(eye, { x: 1.45, z: -12.12 }) < 24
    if (!mesh.visible) return
    const part = this.matrix
    mesh.count = q === 'high' ? 52 : 24
    for (let i = 0; i < mesh.count; i++) {
      const a = i * 2.398,
        tau = (t * (0.083 + 0.003 * (i % 9)) + i * 0.38196) % 1
      const x = 1.45 + Math.sin(a) * 3.95 + tau * 1.29 + 0.48 * Math.sin(6.7 * tau + 0.7 * t + a)
      const z = -12.12 + Math.cos(a) * 3.6 - tau * 1.38 + 0.53 * Math.cos(8.15 * tau + a)
      part.position.set(x, 7.61 - 7.144 * tau + 0.043 * Math.sin(7 * t + a), z)
      part.rotation.set(
        Math.sin(3 * t + a) * 0.81,
        turn * (tau * 7.91 + i * 0.655),
        Math.cos(2.14 * t + a) * 0.77,
      )
      part.scale.setScalar((0.57 + 0.127 * (i % 5)) * Math.min(1, tau * 11, (1 - tau) * 7))
      part.updateMatrix()
      mesh.setMatrixAt(i, part.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  }
  dispose() {
    this.noise.dispose()
    this.seed.dispose()
    this.seed.geometry.dispose()
    this.seed.material.dispose()
    if (this.steam) {
      this.steam.geometry.dispose()
      this.steam.material.dispose()
    }
    this.root.clear()
  }
}
