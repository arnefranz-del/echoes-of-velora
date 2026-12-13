import type { Material, Texture } from 'three'
import { dist } from '../core/types'
import { stations, type Block, type Deck } from '../world/plan'
import type { Kit, Vec } from './kit'

/** Screen-independent patina laid over the measured textures. Orient runoff
 * down vertical faces and follow the original occlusion map in stone joints. */
export function weather(
  material: Material,
  grain: Texture,
  years: { value: number },
  rough: { value: number },
) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uPatina = { value: grain }
    shader.uniforms.uEra = years
    shader.uniforms.uDetail = rough
    shader.vertexShader =
      'varying vec3 vMasonry; varying vec3 vSlope;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
   #include <begin_vertex>
   vMasonry=position;
   vSlope=abs(normal);
  `,
      )
    shader.fragmentShader =
      'varying vec3 vMasonry; varying vec3 vSlope; uniform sampler2D uPatina;uniform float uEra;uniform float uDetail;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
    #include <color_fragment>
    float polish=0.;
    if(uDetail>.5){
     float horizontal=smoothstep(.35,.8,vSlope.y);
     vec2 st=mix(vec2(vMasonry.x+vMasonry.z,vMasonry.y),vMasonry.xz,horizontal);
     vec4 area=texture2D(uPatina,st*.0071);
     vec4 silt=texture2D(uPatina,st*.0493);
     vec4 dots=texture2D(uPatina,st*.6861);
     float vein=0.;
     #ifdef USE_AOMAP
      vein=1.-smoothstep(.45,.952,texture2D(aoMap,vAoMapUv).r);
     #endif
     float bloom=area.r*.53+silt.b*.34+dots.g*.13;
     float soot=smoothstep(.51,.835,bloom);
     float wear=area.b*.5+silt.a*.42+.08*dots.a;
     float salt=smoothstep(.507,.766,wear);
     // Slight green in the pores, ochre on high dry patches.
     vec3 dust=mix(vec3(1.),vec3(1.19,1.116,1.03),salt);
     float moss=vein*smoothstep(.32,.68,.69*area.g+.23*silt.r+.08*dots.b);
     vec3 shade=mix(vec3(.71,.61,.535),vec3(.397,.613,.407),uEra*.74);
     dust*=mix(vec3(1.),shade,min(.95,soot+.615*moss));
     polish=horizontal*.213*soot;
     if(horizontal<1.){
      vec4 run=texture2D(uPatina,st*vec2(.191,.0067)+silt.rb*.0025);
      float streak=smoothstep(.57,.839,.51*run.g+.364*area.r+.126*dots.r);
      dust*=1.-streak*(1.-horizontal)*.27;
     }
     diffuseColor.rgb*=dust;
    }
  `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
    #include <roughnessmap_fragment>
    roughnessFactor=max(.18,roughnessFactor-polish);
  `,
        )
  }
}

const fired = [0xac602c, 0x96643b, 0xc58245, 0x654130, 0x8e725b, 0xdfc9a6, 0x615044]
const oak = [0xd37f26, 0xcd8727, 0xf6ab47, 0x9d541d, 0xc46723, 0xba8a46, 0x943811]
const green = [0x697f32, 0xc99631, 0xb6b833, 0x708338, 0x9d8d27, 0xd19c35, 0x5e7933, 0xf4af32]
const tau = Math.PI * 2

function fragment(k: Kit, x: number, y: number, z: number, r: number) {
  const a = k.random() * tau,
    c = Math.cos(a),
    s = Math.sin(a)
  const tone = fired[Math.floor(k.random() * fired.length)]
  const top: Vec = [x, y + 0.003 + r * 0.78, z]
  const corner = (u: number, v: number): Vec => [x + r * (u * c - v * s), y + 0.001, z + r * (u * s + v * c)]
  const A = corner(-1.41, 0.2),
    B = corner(-0.5, 0.87),
    C = corner(1.1, 0.42),
    D = corner(0.7, -0.64)
  const uv = [0, 0, 0, 0, 0, 0]
  k.tri('scree', tone, A, B, top, uv)
  k.tri('scree', tone, B, C, top, uv)
  k.tri('scree', tone, C, D, top, uv)
  k.tri('scree', tone, D, A, top, uv)
}

// Each fallen leaf curls along a raised midrib. UV.x measures distance
// along the vein, UV.y widens to the sides. Dust chips keep (0,0).
function leaf(k: Kit, x: number, y: number, z: number, length: number, future: boolean) {
  const a = k.random() * tau,
    c = Math.cos(a),
    s = Math.sin(a)
  const width = length * (0.179 + 0.161 * k.random()),
    curl = 0.047 + 0.215 * k.random()
  const tones = future ? green : oak
  const tint = tones[Math.floor(k.random() * tones.length)]
  const stem = k.tint(tint, 0.44)
  const point = (u: number, v: number, h: number): Vec => [
    x + length * u * c - width * v * s,
    y + length * h + 0.004,
    z + length * u * s + width * v * c,
  ]
  const base = point(-0.43, 0, 0.026),
    tip = point(0.542, 0, curl),
    core = point(-0.067, 0, 0.083)
  for (const side of [-1, 1]) {
    const tone = k.tint(tint, side === 1 ? 0.93 : 1.04)
    const p = point(-0.246, 0.796 * side, 0.052 + 0.062 * k.random())
    const q = point(0.029, side, k.random() * 0.097)
    const r = point(0.237, 0.646 * side, k.random() * 0.091 + curl * 0.23)
    k.tri('scree', tone, base, p, core, [0, 0.5, 0.18, 0, 0.366, 0.5])
    k.tri('scree', tone, p, q, core, [0.18, 0, 0.477, 0, 0.366, 0.5])
    k.tri('scree', tone, q, r, core, [0.477, 0, 0.679, 0, 0.366, 0.5])
    k.tri('scree', tone, r, tip, core, [0.679, 0, 1, 0.5, 0.366, 0.5])
  }
  k.tri(
    'scree',
    stem,
    point(-0.655, 0.135, 0.032),
    point(-0.356, 0.052, 0.044),
    point(-0.38, -0.049, 0.057),
    [0, 0, 0, 0, 0, 0],
  )
  k.shade(x, y, z, length * 0.94, length * 0.911)
}

/** A sparse dusting across each roof with windrows in the lee of chimneys
 * and posts. Everything joins two existing neighborhood batches. */
export function leavings(k: Kit, d: Deck, blocks: Block[], future: boolean) {
  if (!['roof', 'terrace', 'glass'].includes(d.kind) || d.surface === 'leaf') return
  const before = k.lodLevel
  k.lod(2)
  const rand = k.random
  const dw = d.w * 0.5,
    dd = d.d * 0.5
  const stationsHere = stations.filter((st) => Math.abs(st.x - d.x) < dw && Math.abs(st.z - d.z) < dd)
  const room = (x: number, z: number) =>
    Math.abs(x - d.x) < dw - 0.26 &&
    Math.abs(z - d.z) < dd - 0.26 &&
    !stationsHere.some((p) => dist(p, { x, z }) < 1.04)
  function scatter(x: number, z: number, area: number, n: number) {
    for (let i = 0; i < n; i++) {
      const a = tau * rand(),
        l = area * Math.pow(rand(), 1.42)
      const X = x + Math.cos(a) * l,
        Z = z + Math.sin(a) * l * 0.67
      if (!room(X, Z)) continue
      if (rand() < (future ? 0.34 : 0.176)) {
        leaf(k, X, d.y, Z, 0.052 + rand() ** 1.21 * 0.144, future)
      } else if (d.surface === 'stone') {
        fragment(k, X, d.y, Z, 0.0043 + rand() ** 2 * 0.016)
      }
    }
  }
  const n = Math.ceil((d.w * d.d) / 19)
  for (let i = 0; i < n; i++) {
    const sign = i % 4 < 2 ? 1 : -1
    const x = i % 3 === 0 ? sign * (dw - 0.63) : (2 * rand() - 1) * (dw - 0.49)
    const z = i % 3 === 1 ? sign * (dd - 0.58) : (2 * rand() - 1) * (dd - 0.49)
    scatter(d.x + x, d.z + z, 0.91, 5 + Math.floor(rand() * 11))
  }
  for (const b of blocks) {
    if (Math.abs(b.y - d.y) > 0.025 || Math.abs(b.x - d.x) > dw || Math.abs(b.z - d.z) > dd) continue
    if (
      ![
        'lamp',
        'bench',
        'chimney',
        'barrel',
        'shutter',
        'planter',
        'ladder',
        'box',
        'trunk',
        'bough',
        'column',
        'skylight',
        'stall',
        'bush',
        'pole',
        'clock',
        'belfry',
        'sluice',
      ].includes(b.tag)
    )
      continue
    const sign = rand() > 0.5 ? 1 : -1
    const X = b.x + (rand() - 0.6) * b.w,
      Z = b.z + sign * (b.d * 0.5 + 0.114)
    scatter(X, Z, 0.61, 14)
    scatter(b.x - 0.5 * b.w - 0.128, b.z + (0.5 - rand()) * b.d, 0.53, 7)
    if (b.tag === 'trunk' || b.tag === 'bough' || (future && b.tag === 'planter'))
      scatter(b.x - 0.5, b.z + 0.71, 2.1, 81)
  }
  k.lod(before)
}
