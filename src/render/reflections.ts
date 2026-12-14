import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { canalLayer } from './depth'
import { waterline } from './canal'
import { has, living, type Position, type Quality, type Save } from '../core/types'

const waterShader = {
  name: 'Stillwater',
  uniforms: {
    tDiffuse: { value: null },
    textureMatrix: { value: null },
    color: { value: null },
    clock: { value: 0 },
    impact: { value: new T.Vector3(0, 0, -100) },
  },
  vertexShader: `
  uniform mat4 textureMatrix;
  varying vec4 screen;
  varying vec3 world;
  void main(){
   screen=textureMatrix*vec4(position,1.);
   world=(modelMatrix*vec4(position,1.)).xyz;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`,
  fragmentShader: `
  uniform float clock;
  uniform vec3 impact;
  uniform sampler2D tDiffuse;
  varying vec4 screen;
  varying vec3 world;
  vec2 slope(vec2 p,float t){
   float a=sin(dot(p,vec2(4.,12.))+t*.72+sin(p.x*3.-t)*1.3);
   float b=sin(dot(p,vec2(12.,-19.))-t*.61+sin(p.y*6.+t)*.85);
   float c=sin(p.x*2.-p.y*7.+t*.84+sin(p.x*8.-t*.23)*.41);
   return vec2((a+b)*.013+c*.017,b*.017+c*.026+a*.022);
  }
  void main(){
   vec2 p=world.xz;
   vec2 ripples=slope(p,clock)+.37*slope(p*2.7,clock*1.7);
   // A travelling, damped wave after a landing. The cached mirror
   // remains valid, only its surface normal and sampling ray change.
   vec2 delta=p-impact.xy;
   float r=length(delta),age=clock-impact.z;
   float ring=r-1.11-age*2.39;
   float swell=1.-smoothstep(.0,.62,abs(ring));
   float weight=swell*(1.-smoothstep(.06,1.73,age))*smoothstep(0.,.09,age);
   ripples+=delta/max(r,.028)*(.107*cos(16.2*ring)+.069*sin(27.5*ring))*weight;
   vec3 N=normalize(vec3(ripples.x,1.,ripples.y));
   vec3 V=normalize(cameraPosition-world);
   float fresnel=pow(1.-clamp(dot(V,N),0.,1.),4.);
   vec2 uv=screen.xy/screen.w;
   vec2 st=clamp(uv+ripples*.205,vec2(.002),vec2(.998));
   vec3 mirror=texture2D(tDiffuse,st).rgb;
   float bed=.5+.24*sin(dot(p,vec2(1.7,2.1)))+.24*sin(p.y*5.+p.x-1.6);
   vec3 deep=mix(vec3(.012,.065,.067),vec3(.041,.185,.155),bed);
   float flash=pow(max(0.,dot(normalize(V+normalize(vec3(-22.,27.,-29.))),N)),220.);
   vec3 col=mix(deep,mirror,clamp(.24+.59*fresnel,.17,.81))+vec3(3.2,2.89,2.13)*flash;
   vec2 q=p-vec2(18.,-58.);
   float pad=min(length(q-vec2(.26,0.)),length(vec2(q.x,abs(q.y)-3.65)));
   float contact=smoothstep(.88,1.93,pad);
   vec2 sides=vec2(9.86,5.99)-abs(q);
   col*=mix(.32,1.,contact)*mix(.63,1.,smoothstep(.026,.48,min(sides.x,sides.y)));
   col+=vec3(.069,.089,.092)*weight*max(0.,sin(16.2*ring));
   gl_FragColor=vec4(col,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`,
}
/** One bounded planar reflection, only for the full upper canal on capable devices. */
export class Pool {
  private plane = new Reflector(new T.PlaneGeometry(19.72, 11.98), {
    shader: waterShader,
    textureWidth: 576,
    textureHeight: 352,
    clipBias: 0.0016,
    multisample: 0,
  })
  private ready: boolean
  private airborne = false
  private impact = new T.Vector3(0, 0, -100)
  constructor(gl: T.WebGLRenderer, scene: T.Scene, eye: T.Camera) {
    const mirror = this.plane.getReflectionCamera(eye)
    mirror.layers.set(0)
    mirror.layers.enable(canalLayer)
    // Ripples and Fresnel shading still run every frame. Reuse the reflected
    // image for up to 60 ms while the eye and the projection are identical.
    const transform = new T.Matrix4(),
      projection = new T.Matrix4()
    const render = this.plane.onBeforeRender.bind(this.plane)
    let last = -Infinity
    this.plane.onBeforeRender = (renderer, scene, view, geometry, material, group) => {
      const now = (this.plane.material as T.ShaderMaterial).uniforms.clock.value
      if (
        now >= last &&
        now - last < 0.06 &&
        transform.equals(view.matrixWorld) &&
        projection.equals(view.projectionMatrix)
      )
        return
      render(renderer, scene, view, geometry, material, group)
      transform.copy(view.matrixWorld)
      projection.copy(view.projectionMatrix)
      last = now
    }
    this.ready =
      gl.extensions.has('EXT_color_buffer_float') || gl.extensions.has('EXT_color_buffer_half_float')
    this.plane.position.set(18, waterline + 0.003, -58)
    this.plane.rotation.x = -Math.PI * 0.5
    this.plane.visible = false
    scene.add(this.plane)
  }
  update(
    s: Save,
    eye: T.Vector3,
    quality: Quality,
    time: number,
    p: Position,
    grounded: boolean,
    motion: boolean,
  ) {
    this.plane.visible =
      this.ready &&
      quality === 'high' &&
      living(s) &&
      has(s, 'sluice') &&
      eye.y > waterline &&
      Math.abs(eye.z + 58) < 20 &&
      Math.abs(eye.x - 18) < 21
    const uniforms = (this.plane.material as T.ShaderMaterial).uniforms
    if (!this.plane.visible || !motion) this.impact.z = -100
    else if (this.airborne && grounded && Math.abs(p.x - 18) < 2 && Math.abs(p.z + 58) < 5.5) {
      const row = Math.round((p.z + 58) / 3.65)
      this.impact.set(row === 0 ? 18.26 : 18, -58 + row * 3.65, time)
    }
    this.airborne = motion && !grounded
    uniforms.clock.value = time
    uniforms.impact.value = this.impact
  }
  dispose() {
    this.plane.geometry.dispose()
    this.plane.dispose()
    this.plane.removeFromParent()
  }
}
