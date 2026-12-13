import * as T from 'three'
import type { Quality, Era } from '../core/types'
import { SunVeil } from './sun'

const vertex = `varying vec2 vUv;
void main(){
 vUv=uv;
 gl_Position=vec4(position.xy,0.,1.);
}`
const downsample = `
 varying vec2 vUv;
 uniform sampler2D image;
 uniform vec2 spread;
 uniform float extract;
 void main(){
  vec3 c=vec3(0.);
  c+=texture2D(image,vUv+spread*vec2(1.,1.)).rgb;
  c+=texture2D(image,vUv+spread*vec2(-1.,1.)).rgb;
  c+=texture2D(image,vUv+spread*vec2(1.,-1.)).rgb;
  c+=texture2D(image,vUv+spread*vec2(-1.,-1.)).rgb;
  c*=.25;
  float y=dot(c,vec3(.2126,.7152,.0722));
  gl_FragColor=vec4(min(vec3(6.),c*mix(1.,smoothstep(.74,2.4,y),extract)),1.);
 }`
// Small-scale ambient contact and atmospheric lens response. The depth tests
// operate in view metres, so a change of near/far or screen size doesn't
// change the physical radius of the occlusion.
const finish = `
 varying vec2 vUv;
 uniform sampler2D image;
 uniform sampler2D depthTex;
 uniform sampler2D veil;
 uniform sampler2D glints;
 uniform float shine;
 uniform vec2 px;
 uniform float micro;
 uniform float future;
 uniform float indoors;
 uniform mat4 pose;
 uniform float dome;
 uniform float meet;
 uniform sampler2D past;
 uniform float crossing;
 // Clip each view ray to the lit portion of the room in light space.
 // Depth caps the path through the beam at the first visible surface.
 vec2 span(vec3 origin,vec3 dir,vec3 bound,float t){
  vec3 inv=1./(dir+step(abs(dir),vec3(.00001))*.00002);
  vec3 a=(-bound-origin)*inv,b=(bound-origin)*inv;
  vec3 lo=min(a,b),hi=max(a,b);
  return vec2(max(0.,max(lo.x,max(lo.y,lo.z))),min(t,min(hi.x,min(hi.y,hi.z))));
 }
 vec3 shafts(vec3 view){
  if(indoors+dome<.5)return vec3(0.);
  vec3 ray=mat3(pose)*normalize(view);
  vec3 cam=pose[3].xyz;
  float t=min(length(view),25.);
  if(indoors>.5){
   vec3 incline=mix(vec3(-.861,-.483,0.),vec3(.759,-.931,0.),future);
   vec3 d=ray-incline*ray.z;
   vec3 o=cam-incline*cam.z-vec3(0.,1.42,3.54);
   vec2 ends=span(o,d,vec3(1.026,1.05,3.53),t);
   float path=max(0.,ends.y-ends.x);
   float z=cam.z+ray.z*(ends.y+ends.x)*.5;
   vec3 tint=mix(vec3(.149,.079,.024),vec3(.041,.068,.074),future);
   return tint*path*(1.-smoothstep(.0,6.1,z))*.53;
  }
  vec3 o=cam-vec3(7.,11.84,-134.);
  vec2 ends=span(o,ray,vec3(1.42,1.871,1.42),t);
  if(ends.x>=ends.y)return vec3(0.);
  float sum=0.;
  float segment=(ends.y-ends.x)/12.;
  for(int i=0;i<12;i++){
   vec3 q=o+ray*(ends.x+(float(i)+.5)*segment);
   float radius=1.114-.138*q.y;
   float r=length(q.xz)/radius;
   float streak=.72+.22*sin(q.x*13.4+q.z*7.2+.49*q.y)+.062*cos(q.z*18.7);
   sum+= (1.-smoothstep(.71,1.,r))*streak*segment/(radius*radius);
  }
  return vec3(1.,.702,.345)*sum*mix(.117,.056,meet);
 }
 uniform float aperture;
 uniform float focus;
 uniform vec2 focal;
 uniform vec2 planes;
 float distanceAt(vec2 uv) {
  float raw=texture2D(depthTex,uv).r;
  return planes.x*planes.y/(planes.y+raw*(planes.x-planes.y));
 }
 vec3 pos(vec2 uv){
  return vec3((uv*2.-1.)/focal,-1.)*distanceAt(uv);
 }
 float occ(vec2 uv,vec3 center,vec3 normal,float r){
  vec3 v=pos(uv)-center;
  float l=length(v);
  return max(0.,dot(normal,v)/(l+.0005)-.095)*(1.-smoothstep(r*.02,r,l));
 }
 float shadows(vec3 p){
  vec3 n=normalize(cross(dFdx(p),dFdy(p))+vec3(1.e-7));
  if(-p.z>29.||micro==0.)return 1.;
  float r=clamp(-p.z*.101,.16,.68);
  vec2 projected=min(vec2(.081),.36*r*focal/(-p.z));
  float total=0.;
  float angle=6.283185*fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
  vec2 d=vec2(cos(angle),sin(angle));
  for(int i=0;i<6;i++) {
   float t=(float(i)+1.)*.163;
   vec2 of=d*projected*t*t;
   total+=occ(vUv+of,p,n,r)+occ(vUv-of,p,n,r);
   d=mat2(-.73737,-.67549,.67549,-.73737)*d;
  }
  return mix(1.,1.-min(.59,total*.13),1.-smoothstep(15.,29.,-p.z));
 }
 vec3 focusSample(float z,vec3 c){
  if(aperture<.01)return c;
  float coc=min(12.,abs((z-focus)/max(.2,z))*aperture);
  if(coc<.4)return c;
  vec3 sum=c;
  float weight=1.;
  vec2 d=vec2(0.,1.);
  for(int i=0;i<34;i++){
   vec2 uv=vUv+d*px*coc*sqrt((float(i)+.7)/34.);
   float w=smoothstep(min(focus,z)*.89,min(focus,z)*1.01,distanceAt(uv));
   sum+=w*texture2D(image,uv).rgb;weight+=w;
   d=mat2(-.73737,-.67549,.67549,-.73737)*d;
  }
  return sum/weight;
 }
 void main(){
  vec3 p=pos(vUv);
  vec3 c=texture2D(image,vUv).rgb;
  c=focusSample(-p.z,c);
  float occlusion=shadows(p);
  float radius=abs((-p.z-focus)/max(.2,-p.z))*aperture;
  c*=mix(occlusion,1.,smoothstep(.2,2.,radius));
  c+=shafts(p);
  vec3 diffused=texture2D(veil,vUv).rgb;
  c+=diffused*mix(.124,.092,future);
  if(shine>0.){
    float haze=texture2D(glints,vUv).r*shine;
    c+=mix(vec3(.23,.125,.048),vec3(.132,.125,.107),future)*haze;
  }
  vec2 xy=(vUv-.5)*vec2(1.05,.95);
  float edge=smoothstep(.04,.53,dot(xy,xy));
  c*=1.-edge*.31;
  float y=dot(c,vec3(.2126,.7152,.0722));
  c=mix(vec3(y),c,.915);
  vec3 cold=mix(vec3(.82,.98,1.10),vec3(.81,1.01,1.086),future);
  vec3 warm=mix(vec3(1.08,1.01,.935),vec3(1.014,1.039,1.),future);
  c*=mix(cold,warm,smoothstep(.012,.67,y));
  c*=mix(1.,.98,indoors);
  if(meet>0.){
    // Let dusk draw in from the outer galleries. The two cats share the
    // shaft of afternoon light even when the last visit was in 2126.
    vec3 offset=(pose*vec4(p,1.)).xyz-vec3(7.,9.96,-134.);
    float d=length(offset*vec3(1.,.51,1.));
    float evening=smoothstep(.71,3.38,d);
    vec3 dusk=mix(vec3(1.245,1.038,.882),vec3(.124,.229,.416),evening);
    c*=mix(vec3(1.),dusk,meet);
    float rim=exp(-4.3*abs(d-1.37))*(1.-smoothstep(.0,.06,abs(offset.y)));
    c+=vec3(.073,.037,.009)*rim*meet;
  }
  if(crossing>.0001){
   vec2 axis=vUv-vec2(.5,.455);
   vec2 scale=vec2(px.y/px.x,1.);
   float radius=length(axis*scale);
   float edgeDistance=length(scale*vec2(.5,.545));
   float waveFront=mix(-.198,edgeDistance+.177,1.-pow(crossing,1.52));
   float phase=radius-waveFront;
   float envelope=1.-smoothstep(.0,.235,abs(phase));
   vec2 warp=axis/max(.03,radius)*(.007*sin(phase*46.)+.0032*sin(phase*91.))*envelope;
   vec3 then=texture2D(past,vUv+warp).rgb;
   c=mix(c,then,smoothstep(-.097,.157,phase));
   vec3 gleam=mix(vec3(1.,.634,.256),vec3(.385,.91,.899),future);
   c+=gleam*envelope*envelope*(.102+.048*sin(phase*46.));
  }
  gl_FragColor=vec4(max(c,vec3(0.)),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb+=vec3(.009,.013,.018)*(1.-smoothstep(.0,.56,y));
  gl_FragColor.rgb+=(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)*.009;
 }`
function half(depth = false) {
  return new T.WebGLRenderTarget(1, 1, {
    depthBuffer: depth,
    type: T.HalfFloatType,
    depthTexture: depth ? new T.DepthTexture(1, 1, T.UnsignedIntType) : null,
  })
}
export class Lens {
  private main = half(true)
  private sun = new SunVeil(vertex)
  private history = half()
  private hasImage = false
  private captured = false
  private a = half()
  private b = half()
  private screen = new T.Scene()
  private ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 2)
  private pass = new T.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: downsample,
    depthTest: false,
    depthWrite: false,
    uniforms: { image: { value: null }, spread: { value: new T.Vector2() }, extract: { value: 1 } },
  })
  private finish = new T.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: finish,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      image: { value: this.main.texture },
      past: { value: this.history.texture },
      crossing: { value: 0 },
      veil: { value: this.a.texture },
      glints: { value: null },
      shine: { value: 0 },
      depthTex: { value: this.main.depthTexture },
      px: { value: new T.Vector2() },
      micro: { value: 1 },
      dome: { value: 0 },
      meet: { value: 0 },
      pose: { value: new T.Matrix4() },
      future: { value: 0 },
      indoors: { value: 0 },
      aperture: { value: 0 },
      focus: { value: 1 },
      planes: { value: new T.Vector2() },
      focal: { value: new T.Vector2() },
    },
  })
  private quad = new T.Mesh(new T.PlaneGeometry(2, 2), this.finish)
  private enabled = false
  private readonly capable: boolean
  constructor(private gl: T.WebGLRenderer) {
    this.capable =
      gl.extensions.has('EXT_color_buffer_float') || gl.extensions.has('EXT_color_buffer_half_float')
    this.quad.frustumCulled = false
    this.screen.add(this.quad)
  }
  resize(q: Quality) {
    const w = this.gl.domElement.width,
      h = this.gl.domElement.height
    this.hasImage = this.captured = false
    this.enabled = q !== 'low' && this.capable
    if (q !== 'high') this.sun.target.setSize(1, 1)
    if (!this.enabled) {
      this.history.setSize(1, 1)
      this.main.setSize(1, 1)
      this.a.setSize(1, 1)
      this.b.setSize(1, 1)
      return
    }
    const samples = q === 'high' ? Math.min(this.gl.capabilities.maxSamples, 4) : 0
    if (this.main.samples !== samples) {
      this.main.dispose()
      this.main.samples = samples
    }
    this.main.setSize(w, h)
    this.a.setSize(Math.ceil(w / 4), Math.ceil(h / 4))
    this.b.setSize(this.a.width, this.a.height)
    this.finish.uniforms.px.value.set(1 / w, 1 / h)
    this.finish.uniforms.micro.value = q === 'high' ? 1 : 0
  }
  get active() {
    return this.enabled
  }
  // Keep just one bounded copy of the previous view. Transitioning never
  // requires a second city render or a readback from the GPU.
  remember() {
    if (!this.enabled || !this.hasImage) return
    const factor = Math.min(1, 1280 / this.main.width, 960 / this.main.height)
    this.history.setSize(Math.ceil(this.main.width * factor), Math.ceil(this.main.height * factor))
    this.quad.material = this.pass
    this.pass.uniforms.image.value = this.main.texture
    this.pass.uniforms.spread.value.set(0.31 / this.history.width, 0.31 / this.history.height)
    this.pass.uniforms.extract.value = 0
    this.gl.setRenderTarget(this.history)
    this.gl.render(this.screen, this.ortho)
    this.gl.setRenderTarget(null)
    this.captured = true
  }
  render(
    world: T.Scene,
    camera: T.PerspectiveCamera,
    era: Era,
    indoors: boolean,
    focus: number,
    aperture: number,
    meet = 0,
    crossing = 0,
  ) {
    const renderer = this.gl
    if (!this.enabled) {
      renderer.render(world, camera)
      return
    }
    renderer.setRenderTarget(this.main)
    renderer.render(world, camera)
    this.quad.material = this.pass
    const blur = (from: T.WebGLRenderTarget, to: T.WebGLRenderTarget, radius: number, extract: number) => {
      this.pass.uniforms.image.value = from.texture
      this.pass.uniforms.spread.value.set(radius / from.width, radius / from.height)
      this.pass.uniforms.extract.value = extract
      renderer.setRenderTarget(to)
      renderer.render(this.screen, this.ortho)
    }
    blur(this.main, this.a, 1, 1)
    blur(this.a, this.b, 1.125, 0)
    blur(this.b, this.a, 2.25, 0)
    blur(this.a, this.b, 3.8, 0)
    blur(this.b, this.a, 5.25, 0)
    const u = this.finish.uniforms
    u.shine.value = this.sun.update(camera, era, this.main, !!u.micro.value)
    if (u.shine.value > 0) {
      this.quad.material = this.sun.shader
      renderer.setRenderTarget(this.sun.target)
      renderer.render(this.screen, this.ortho)
      u.glints.value = this.sun.target.texture
    }
    this.quad.material = this.finish
    u.indoors.value = Number(indoors)
    u.future.value = Number(era === 2126)
    u.pose.value.copy(camera.matrixWorld)
    u.dome.value = Number(camera.position.z < -116 && Math.abs(camera.position.x - 7) < 17)
    u.meet.value = meet
    u.crossing.value = this.captured ? crossing : 0
    if (!crossing) this.captured = false
    this.hasImage = true
    u.aperture.value = aperture
    u.focus.value = focus
    u.planes.value.set(camera.near, camera.far)
    u.focal.value.set(camera.projectionMatrix.elements[0], camera.projectionMatrix.elements[5])
    renderer.setRenderTarget(null)
    renderer.render(this.screen, this.ortho)
  }
  dispose() {
    this.sun.dispose()
    this.history.dispose()
    this.main.dispose()
    this.a.dispose()
    this.b.dispose()
    this.quad.geometry.dispose()
    this.finish.dispose()
    this.pass.dispose()
  }
}
export function panorama() {
  const mat = new T.ShaderMaterial({
    uniforms: {
      image: { value: null },
      weather: { value: null },
      solar: { value: new T.Vector3() },
      overcast: { value: 0 },
      mist: { value: new T.Color() },
      exposure: { value: 1 },
      future: { value: 0 },
      yaw: { value: 0 },
    },
    vertexShader: `varying vec3 direction;
  void main(){direction=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}`,
    fragmentShader: `varying vec3 direction; uniform sampler2D image;uniform vec3 mist;
  uniform float exposure; uniform float future;uniform float yaw;
  uniform sampler2D weather; uniform vec3 solar; uniform float overcast;
  void main(){
    vec3 n=normalize(direction);
    float h=asin(n.y)/3.14159265;
    vec2 uv=vec2(fract(atan(n.z,n.x)/6.2831853+.5+yaw),.5+h*(1.+future*.54*(1.-smoothstep(.04,.29,h))));
    vec3 sky=min(vec3(3.43),texture2D(image,uv).rgb*exposure);
    float arc=length(n-solar);
    if(future<.5){
     // Warm scattered light below the cloud bank, blue beyond the sunward haze.
     float nearSun=pow(max(0.,dot(n,solar)),7.);
     float air=1.-smoothstep(.005,.235,h);
     float light=dot(sky,vec3(.2126,.7152,.0722));
     float cloud=smoothstep(.35,1.33,light);
     sky*=mix(vec3(.84,.9,1.06),vec3(1.47,1.017,.687),clamp(.19*air+.61*cloud+.56*nearSun,0.,1.));
     sky+=vec3(.68,.27,.078)*nearSun*air;
    }else if(overcast>.0){
     // A thin second cloud layer above the mountain silhouettes.
     vec2 layer=vec2(fract(uv.x+.351),.5+clamp(h+.038,.005,.5));
     vec3 sheet=min(vec3(1.09),texture2D(weather,layer).rgb);
     float cloud=smoothstep(.228,.87,sheet.r);
     vec3 highAir=mix(vec3(.069,.213,.437),vec3(1.39,1.32,1.203),cloud);
     sky=mix(sky,highAir,smoothstep(.063,.148,h)*overcast);
    }
    vec3 sunColor=mix(vec3(1.,.693,.36),vec3(1.,.947,.786),future);
    float disk=1.-smoothstep(.0044,.0068,arc);
    sky+=sunColor*(38.*disk+2.42*exp(-arc*43.)+.433*exp(-arc*7.));
    float fog=mix(.49,.90,future)*(1.-smoothstep(.003,.143,h));
    sky=mix(sky,mist*1.22,fog);
    float below=1.-smoothstep(-.032,.009,h);
    gl_FragColor=vec4(mix(sky,mist,below),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
    side: T.BackSide,
    depthWrite: false,
  })
  const mesh = new T.Mesh(new T.SphereGeometry(160, 48, 32), mat)
  mesh.frustumCulled = false
  mesh.renderOrder = 90
  return mesh
}
