import { BufferGeometry, Float32BufferAttribute, type Material } from 'three'
import type { Kit, Vec } from './kit'

const cotton = [0xefe8d8, 0xe9dbc0, 0x829c9c, 0xa4523a, 0xece7df, 0xb4a989, 0xe6c6bf, 0x537386]
const grids = 18,
  rows = 10
/** The same sag function sets the cable and both wooden pegs. Side seams
 * gather into the pegs, the hem is free. The narrow, high-frequency
 * pleats are in the mesh so light rolls over the cloth from both sides. */
export function clothesline(k: Kit, a: Vec, b: Vec, sag: number, across: boolean) {
  const dx = b[0] - a[0],
    dz = b[2] - a[2],
    span = Math.hypot(dx, dz)
  const nx = dz / span,
    nz = -dx / span
  const knots = across ? 58 : 21
  const rope = (f: number): Vec => [
    a[0] + dx * f,
    a[1] + (b[1] - a[1]) * f - sag * 4 * f * (1 - f),
    a[2] + dz * f,
  ]
  k.cable('iron', 0x58432f, a, b, sag, across ? 0.012 : 0.009, knots)
  const fabric = new BufferGeometry()
  const xy = new Float32BufferAttribute(new Float32Array((grids + 1) * (rows + 1) * 3), 3)
  const uv = new Float32BufferAttribute(new Float32Array(xy.count * 2), 2)
  const indices: number[] = []
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= grids; i++) {
      const q = j * (grids + 1) + i
      uv.setXY(q, i / grids, j / rows)
      if (i * j > 0) indices.push(q - 1, q, q - grids - 1, q - grids - 1, q - grids - 2, q - 1)
    }
  fabric.setAttribute('position', xy)
  fabric.setAttribute('uv', uv)
  fabric.setIndex(indices)
  const stations = across
    ? [0.056, 0.098, 0.283, 0.323, 0.395, 0.427, 0.463, 0.505, 0.559, 0.606, 0.703, 0.738, 0.779, 0.833]
    : [0.088, 0.198, 0.348, 0.477, 0.591, 0.747]
  for (const [index, f] of stations.entries()) {
    const w = (across ? 0.71 : 0.37) * (1 + 0.365 * k.random())
    const h = (across ? 0.77 : 0.52) * (0.74 + 0.71 * k.random())
    const shift = k.random() * 5.4
    const drape = 0.096 + 0.108 * k.random()
    const phase = k.random() * 4 - 2
    for (let i = 0; i <= grids; i++) {
      const u = i / grids
      const middle = Math.sin(Math.PI * u)
      for (let j = 0; j <= rows; j++) {
        const v = j / rows
        const vertical = 0.91 + 0.09 * v
        const left = ((u - 0.5) * w * vertical) / span
        const fold = Math.sin(u * (17 + shift) + 0.74 * v + phase) + 0.53 * Math.sin(30 * u + 1.86 * v)
        const lean = fold * (0.018 + 0.016 * v) * (0.64 * middle + 0.04 + 0.42 * v) + drape * v * v + 0.013
        const rock = 0.039 * Math.sin(4.6 * u + phase) * v * v
        const [x, y, z] = rope(f + left)
        const drop = h * v * (1 + 0.064 * Math.sin(shift) * u)
        xy.setXYZ(
          j * (grids + 1) + i,
          x + nx * lean + rock * nz,
          y + 0.009 - drop - 0.041 * middle * (1 - v) + v * v * (0.019 * fold + 0.023 * middle),
          z + nz * lean - rock * nx,
        )
      }
    }
    fabric.computeVertexNormals()
    k.stamp(fabric, 'cotton', cotton[(index + Math.floor(k.random() * 4)) % cotton.length], 0, 0, 0, 1, 1, 1)
    for (const s of [-1, 1]) {
      const [x, y, z] = rope(f + (s * w * 0.421) / span)
      const angle = Math.atan2(-dz, dx)
      k.box('plank', 0xc48652, x, y + 0.014, z, 0.024, 0.126, 0.041, 0.19, angle, s * 0.11)
      k.box('iron', 0x6d5338, x, y + 0.019, z, 0.028, 0.011, 0.046, 0.19, angle, s * 0.11)
    }
  }
  fabric.dispose()
}

export function cottonShader(
  mat: Material,
  time: { value: number },
  motion: { value: number },
  pennant = false,
) {
  mat.customProgramCacheKey = () => (pennant ? 'pennant' : 'cotton')
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.windTime = time
    shader.uniforms.windStrength = motion
    shader.vertexShader =
      'uniform float windTime;uniform float windStrength;varying vec2 vHem;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
   #include <begin_vertex>
   vHem=uv;
   float sail=uv.y*uv.y;
   float gust=windTime*2.35+position.x*.75+position.z*1.12+uv.y*2.;
   float wave=.142*sin(gust)+.057*sin(2.4*gust-uv.y*3.1)+.027*sin(uv.x*9.+windTime*4.51);
   transformed+=windStrength*sail*vec3(wave,.39*abs(wave),wave*.86);
   `,
      )
    shader.fragmentShader =
      'varying vec2 vHem;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
   #include <color_fragment>
   ${
     pennant
       ? 'diffuseColor.rgb*=1.-.19*smoothstep(.70,1.,vHem.y);'
       : `
   float v=vHem.y;
   float band=1.-smoothstep(.007,.017,abs(.913-v));
   float trim=1.-smoothstep(.002,.006,abs(.875-v));
   float edge=min(min(vHem.x,1.-vHem.x),1.-v);
   diffuseColor.rgb*=1.-.41*band-.31*trim-.18*(1.-smoothstep(.015,.021,edge));
   float yarn=.81+.09*cos(vHem.y*211.)+.058*sin(vHem.x*104.);
   diffuseColor.rgb*=mix(vec3(yarn),vec3(.923),smoothstep(.003,.017,fwidth(v)));
   `
   }
   `,
      )
  }
}
