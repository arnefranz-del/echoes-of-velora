import { ShaderMaterial, Vector2, Vector3, WebGLRenderTarget, type PerspectiveCamera } from 'three'
import { clamp, type Era } from '../core/types'

/** One direction for the solar disc, cast shadows and the light seen in
 * the lens. These vectors point from the city towards the source. */
export function sunlight(era: Era, out: Vector3) {
  return era === 1926 ? out.set(25, 14, -29) : out.set(-22, 27, -29)
}

// Estimate the arc of sky visible between each pixel and the sun. The
// distant sky doesn't write depth. A rooftop, ear or leaf in front of it
// breaks the shaft. Do the integration at quarter resolution, high only.
const scatter = `
 varying vec2 vUv;
 uniform sampler2D occluders;
 uniform vec2 sun;
 uniform float aspect;
 void main(){
  vec2 aim=sun-vUv;
  float r=length(aim*vec2(aspect,1.));
  if(r>.79){gl_FragColor=vec4(0.);return;}
  float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float path=0.;
  for(int i=0;i<24;i++){
   float t=(float(i)+noise)/24.;
   vec2 point=sun-aim*t*t;
   float z=texture2D(occluders,point).r;
   float sky=step(.999997,z);
   path+=sky*(1.21-.49*t);
  }
  path=path/24.;
  float falloff=1.-smoothstep(.028,.79,r);
  float veil=path*falloff*falloff/(1.+r*r*13.);
  gl_FragColor=vec4(veil,0.,0.,1.);
 }`

export class SunVeil {
  readonly target = new WebGLRenderTarget(1, 1, { depthBuffer: false })
  readonly shader: ShaderMaterial
  private light = new Vector3()
  private location = new Vector2()
  constructor(vertexShader: string) {
    this.shader = new ShaderMaterial({
      vertexShader,
      fragmentShader: scatter,
      depthWrite: false,
      depthTest: false,
      uniforms: { occluders: { value: null }, sun: { value: this.location }, aspect: { value: 1 } },
    })
  }
  /** Gradually remove the effect as the light leaves the frame. */
  update(camera: PerspectiveCamera, era: Era, buffer: WebGLRenderTarget, high: boolean) {
    if (!high) return 0
    const p = sunlight(era, this.light).transformDirection(camera.matrixWorldInverse)
    if (p.z > -0.12) return 0
    const m = camera.projectionMatrix.elements
    const uv = this.location.set(0.5 - (0.5 * p.x * m[0]) / p.z, 0.5 - (0.5 * p.y * m[5]) / p.z)
    const edge = Math.max(Math.abs(uv.x - 0.5), Math.abs(uv.y - 0.5))
    const fade = 1 - clamp((edge - 0.445) / 0.114, 0, 1)
    if (!fade) return 0
    this.shader.uniforms.occluders.value = buffer.depthTexture
    this.shader.uniforms.aspect.value = buffer.width / buffer.height
    this.target.setSize(Math.ceil(buffer.width / 4), Math.ceil(buffer.height / 4))
    return fade * fade * (3 - 2 * fade)
  }
  dispose() {
    this.shader.dispose()
    this.target.dispose()
  }
}
