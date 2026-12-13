import * as T from 'three'
import { sunlight } from './sun'
import type { Era, Quality } from '../core/types'
import type { Chunk } from './kit'

const centre = new T.Vector3(5, 2, -64)
const width = 2048,
  height = 1536
function bake(gl: T.WebGLRenderer, era: Era, chunks: Chunk[]) {
  const scene = new T.Scene()
  const eye = new T.OrthographicCamera(-126, 126, 94, -94, 0.1, 496)
  const sun = sunlight(era, new T.Vector3()).normalize()
  eye.position.copy(centre).addScaledVector(sun, 248)
  eye.lookAt(centre)
  eye.updateMatrixWorld()
  // Only shells and fixed structures. Never bake a cat or a puzzle solution
  // into the other century. Borrow vertex buffers without cloning any mesh data.
  const material = new T.ShaderMaterial({
    vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'void main(){gl_FragColor=vec4(0.);}',
    side: T.DoubleSide,
    colorWrite: false,
  })
  for (const { root, level } of chunks) {
    if (
      level !== 3 &&
      (level !== 0 ||
        !/^(house-|steel|timekeeper|copper|bazaar|star|ridge|mill|glasshouse|laundry)/.test(root.name))
    )
      continue
    for (const mesh of root.children) {
      if (
        !(mesh instanceof T.Mesh) ||
        mesh.name === 'opaque shadow' ||
        mesh.material.transparent ||
        mesh.material.alphaTest ||
        ['leaf', 'light', 'water', 'scree'].includes(mesh.name)
      )
        continue
      const solid = new T.Mesh(mesh.geometry, material)
      solid.matrixAutoUpdate = false
      scene.add(solid)
    }
  }
  const depthTexture = new T.DepthTexture(width, height, T.UnsignedShortType)
  depthTexture.magFilter = depthTexture.minFilter = T.NearestFilter
  const target = new T.WebGLRenderTarget(width, height, { depthTexture, format: T.RedFormat })
  const prev = gl.getRenderTarget()
  try {
    gl.setRenderTarget(target)
    gl.render(scene, eye)
  } finally {
    gl.setRenderTarget(prev)
    material.dispose()
    scene.clear()
  }
  const view = eye.projectionMatrix.clone().multiply(eye.matrixWorldInverse)
  return { view, target }
}

/** The live shadow covers a moving 28 m square. Outside the square a sun
 * depth map of the fixed architecture, made once per century, gives the
 * courtyards, mansard roofs and chimneys their long afternoon shadows. */
export class CitySun {
  private maps = new Map<Era, ReturnType<typeof bake>>()
  private uniforms = {
    uTownDepth: { value: null as T.DepthTexture | null },
    uTownSun: { value: new T.Matrix4() },
    uTownStrength: { value: 0 },
  }
  apply(mat: T.Material) {
    const init = mat.onBeforeCompile
    const key = mat.customProgramCacheKey()
    mat.customProgramCacheKey = () => key + '-roofs'
    mat.onBeforeCompile = (shader, renderer) => {
      init.call(mat, shader, renderer)
      Object.assign(shader.uniforms, this.uniforms)
      shader.vertexShader =
        'uniform mat4 uTownSun;varying vec3 vCourt;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
    #include <begin_vertex>
    vCourt=.5+.5*(uTownSun*modelMatrix*vec4(position+normal*.092,1.)).xyz;
   `,
        )
      shader.fragmentShader =
        `
    uniform highp sampler2D uTownDepth;
    uniform float uTownStrength;
    varying vec3 vCourt;
    float occluder(vec2 st){
     return smoothstep(.000128,.000341,vCourt.z-texture2D(uTownDepth,st).r);
    }
    float streetShade(float nearLimit){
     if(nearLimit*uTownStrength<.01)return 0.;
     float inside=1.-smoothstep(.451,.5,max(abs(vCourt.x-.5),abs(vCourt.y-.5)));
     vec2 grid=vec2(2048.,1536.);
     vec2 st=vCourt.xy*grid-.5;
     vec2 p=floor(st)+.5;
     vec2 f=fract(st);
     float a=occluder(p/grid),b=occluder((p+vec2(1.,0.))/grid);
     float c=occluder((p+vec2(0.,1.))/grid),d=occluder((p+1.)/grid);
     return inside*uTownStrength*nearLimit*mix(mix(a,b,f.x),mix(c,d,f.x),f.y);
    }
    ` + shader.fragmentShader
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <lights_fragment_end>',
        `
    #include <lights_fragment_end>
    float street=streetShade(receiveShadow?smoothstep(8.,14.,length(vViewPosition)):1.);
    reflectedLight.directDiffuse*=1.-street*.889;
    reflectedLight.directSpecular*=1.-street*.858;
    reflectedLight.indirectDiffuse*=1.-street*.138;
   `,
      )
    }
  }
  prepare(gl: T.WebGLRenderer, era: Era, chunks: Chunk[], q: Quality) {
    if (q !== 'high') {
      if (this.maps.size) this.dispose()
      return
    }
    let map = this.maps.get(era)
    if (!map) {
      map = bake(gl, era, chunks)
      this.maps.set(era, map)
    }
    this.uniforms.uTownSun.value = map.view
    this.uniforms.uTownDepth.value = map.target.depthTexture
    this.uniforms.uTownStrength.value = 1
  }
  dispose() {
    this.uniforms.uTownStrength.value = 0
    this.uniforms.uTownDepth.value = null
    for (const { target } of this.maps.values()) target.dispose()
    this.maps.clear()
  }
}
