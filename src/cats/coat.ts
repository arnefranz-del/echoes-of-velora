import {readTexture} from '../art'
import { SRGBColorSpace, type Texture, type MeshStandardMaterial } from 'three'

/** Texture coordinates authored in pixels on a 1254x1254 coat study.
 * A and B pair two local projections, e.g. frontal markings and sideburns.
 * A separate dorsal projection blends across the crown and spine. */
export type Patch = {
  a: [number, number]
  b?: [number, number]
  weight?: number
  dorsal?: [number, number]
  top?: number
  coverage?: number
  gain?: number
}

async function readPlate(name: string) {
  try {
    const tex = await readTexture('/cats/' + name + '.webp')
    if (tex.image.width !== 1254 || tex.image.height !== 1254) {
      tex.dispose()
      return null
    }
    tex.colorSpace = SRGBColorSpace
    tex.anisotropy = 4
    return tex
  } catch {
    return null
  }
}

// Share one GPU texture for the two dorsal studies. Releasing the last
// rig before the image has decoded must still free that image on arrival.
let shared: Promise<Texture | null> | undefined
let users = 0

/**
 * Both the skin and its guard hairs receive the same pigment coordinates.
 * Blending happens in linear light before the standard Three.js BRDF, with
 * mip maps for the body when the camera recedes. A missing plate leaves the
 * generated vertex coat, eye colours and fine-grain material intact.
 */
export function coatPlate(era: 1926 | 2126) {
  const palette = { value: null as Texture | null }
  const blend = { value: 0 }
  const back = { value: null as Texture | null }
  const top = { value: 0 }
  let closed = false
  let pending: Promise<boolean> | undefined
  function mount(material: MeshStandardMaterial, iris = false) {
    material.customProgramCacheKey = () => 'velora-pigment-v2'
    material.onBeforeCompile = (shader) => {
      shader.uniforms.felinePlate = palette
      shader.uniforms.felineBack = back
      shader.uniforms.felineBlend = blend
      shader.uniforms.felineTop = top
      shader.uniforms.felineTint = { value: iris || era === 1926 ? [1, 1, 1] : [0.678, 0.914, 1.34] }
      shader.vertexShader =
        `
        attribute vec4 furPatch;
        attribute vec4 furMix;
        attribute vec2 furBack;
        varying vec4 vPatch;
        varying vec4 vPigment;
        varying vec2 vBack;
      ` +
        shader.vertexShader.replace(
          '#include <color_vertex>',
          `
        #include <color_vertex>
        vPatch=furPatch;
        vPigment=furMix;
        vBack=furBack;
      `,
        )
      shader.fragmentShader =
        `
        uniform sampler2D felinePlate;
        uniform sampler2D felineBack;
        uniform float felineBlend;
        uniform float felineTop;
        uniform vec3 felineTint;
        varying vec4 vPatch;
        varying vec4 vPigment;
        varying vec2 vBack;
      ` +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
        vec3 pigmentA=texture2D(felinePlate,vPatch.xy).rgb;
        vec3 pigmentB=texture2D(felinePlate,vPatch.zw).rgb;
        vec3 dorsal=texture2D(felineBack,vBack).rgb;
        vec3 pigment=mix(mix(pigmentA,pigmentB,vPigment.y),dorsal,vPigment.w*felineTop)*felineTint;
        diffuseColor.rgb *= mix(vColor.rgb,pigment*(2.0*vPigment.z),felineBlend*vPigment.x);
      `,
        )
    }
    return material
  }
  async function load() {
    users++
    const [main, dorsal] = await Promise.all([readPlate(String(era)), (shared ??= readPlate('back'))])
    if (closed) {
      main?.dispose()
      return false
    }
    palette.value = main
    blend.value = Number(Boolean(main))
    back.value = dorsal
    top.value = Number(Boolean(dorsal))
    return Boolean(main && dorsal)
  }
  return {
    mount,
    loadCoat: () =>
      closed || typeof document === 'undefined' ? Promise.resolve(false) : (pending ??= load()),
    dispose: () => {
      if (closed) return
      closed = true
      if (pending && --users === 0) {
        void shared?.then((tex) => tex?.dispose())
        shared = undefined
      }
      palette.value?.dispose()
      palette.value = null
      back.value = null
      blend.value = 0
      top.value = 0
    },
  }
}
