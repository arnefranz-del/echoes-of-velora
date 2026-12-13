import * as T from 'three'
import type {Quality,Era} from '../core/types'

const vertex=`varying vec2 vUv;
void main(){
 vUv=uv;
 gl_Position=vec4(position.xy,0.,1.);
}`
const downsample=`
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
const finish=`
 varying vec2 vUv;
 uniform sampler2D image;
 uniform sampler2D depthTex;
 uniform sampler2D veil;
 uniform vec2 px;
 uniform float micro;
 uniform float future;
 uniform float indoors;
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
  for(int i=0;i<12;i++){
   vec2 uv=vUv+d*px*coc*sqrt((float(i)+.7)/12.);
   float w=step(min(focus,z)*.82,distanceAt(uv));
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
  c*=occlusion;
  vec3 diffused=texture2D(veil,vUv).rgb;
  c+=diffused*mix(.124,.092,future);
  vec2 xy=(vUv-.5)*vec2(1.05,.95);
  float edge=smoothstep(.04,.53,dot(xy,xy));
  c*=1.-edge*.31;
  float y=dot(c,vec3(.2126,.7152,.0722));
  c=mix(vec3(y),c,.915);
  vec3 cold=mix(vec3(.82,.98,1.10),vec3(.81,1.01,1.086),future);
  vec3 warm=mix(vec3(1.08,1.01,.935),vec3(1.014,1.039,1.),future);
  c*=mix(cold,warm,smoothstep(.012,.67,y));
  c*=mix(1.,.98,indoors);
  gl_FragColor=vec4(max(c,vec3(0.)),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb+=vec3(.009,.013,.018)*(1.-smoothstep(.0,.56,y));
  gl_FragColor.rgb+=(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)*.009;
 }`
function half(depth=false){
 return new T.WebGLRenderTarget(1,1,{depthBuffer:depth,type:T.HalfFloatType,depthTexture:depth?new T.DepthTexture(1,1,T.UnsignedIntType):null})
}
export class Lens{
 private main=half(true)
 private a=half()
 private b=half()
 private screen=new T.Scene()
 private ortho=new T.OrthographicCamera(-1,1,1,-1,.1,2)
 private pass=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:downsample,depthTest:false,depthWrite:false,uniforms:{image:{value:null},spread:{value:new T.Vector2()},extract:{value:1}}})
 private finish=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:finish,depthTest:false,depthWrite:false,uniforms:{
  image:{value:this.main.texture},veil:{value:this.a.texture},depthTex:{value:this.main.depthTexture},px:{value:new T.Vector2()},micro:{value:1},future:{value:0},indoors:{value:0},aperture:{value:0},focus:{value:1},planes:{value:new T.Vector2()},focal:{value:new T.Vector2()}
 }})
 private quad=new T.Mesh(new T.PlaneGeometry(2,2),this.finish)
 private enabled=false
 private readonly capable:boolean
 constructor(private gl:T.WebGLRenderer){
  this.capable=gl.extensions.has('EXT_color_buffer_float')||gl.extensions.has('EXT_color_buffer_half_float')
  this.quad.frustumCulled=false;this.screen.add(this.quad)
 }
 resize(q:Quality){
  const w=this.gl.domElement.width,h=this.gl.domElement.height
  this.enabled=q!=='low'&&this.capable
  if(!this.enabled){this.main.setSize(1,1);this.a.setSize(1,1);this.b.setSize(1,1);return}
  const samples=q==='high'?Math.min(this.gl.capabilities.maxSamples,4):0
  if(this.main.samples!==samples){this.main.dispose();this.main.samples=samples}
  this.main.setSize(w,h)
  this.a.setSize(Math.ceil(w/4),Math.ceil(h/4));this.b.setSize(this.a.width,this.a.height)
  this.finish.uniforms.px.value.set(1/w,1/h)
  this.finish.uniforms.micro.value=q==='high'?1:0
 }
 get active(){return this.enabled}
 render(world:T.Scene,camera:T.PerspectiveCamera,era:Era,indoors:boolean,focus:number,aperture:number){
  const renderer=this.gl
  if(!this.enabled){renderer.render(world,camera);return}
  renderer.setRenderTarget(this.main)
  renderer.render(world,camera)
  this.quad.material=this.pass
  const blur=(from:T.WebGLRenderTarget,to:T.WebGLRenderTarget,radius:number,extract:number)=>{
   this.pass.uniforms.image.value=from.texture
   this.pass.uniforms.spread.value.set(radius/from.width,radius/from.height)
   this.pass.uniforms.extract.value=extract
   renderer.setRenderTarget(to);renderer.render(this.screen,this.ortho)
  }
  blur(this.main,this.a,1,1);blur(this.a,this.b,1.125,0);blur(this.b,this.a,2.25,0)
  blur(this.a,this.b,3.8,0);blur(this.b,this.a,5.25,0)
  this.quad.material=this.finish
  const u=this.finish.uniforms
  u.indoors.value=Number(indoors);u.future.value=Number(era===2126)
  u.aperture.value=aperture;u.focus.value=focus
  u.planes.value.set(camera.near,camera.far)
  u.focal.value.set(camera.projectionMatrix.elements[0],camera.projectionMatrix.elements[5])
  renderer.setRenderTarget(null)
  renderer.render(this.screen,this.ortho)
 }
 dispose(){
  this.main.dispose();this.a.dispose();this.b.dispose()
  this.quad.geometry.dispose();this.finish.dispose();this.pass.dispose()
 }
}
export function panorama(){
 const mat=new T.ShaderMaterial({
  uniforms:{image:{value:null},mist:{value:new T.Color()},exposure:{value:1},future:{value:0},yaw:{value:0}},
  vertexShader:`varying vec3 direction;
  void main(){direction=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}`,
  fragmentShader:`varying vec3 direction; uniform sampler2D image;uniform vec3 mist;
  uniform float exposure; uniform float future;uniform float yaw;
  void main(){
    vec3 n=normalize(direction);
    float h=asin(n.y)/3.14159265;
    vec2 uv=vec2(fract(atan(n.z,n.x)/6.2831853+.5+yaw),.5+h*(1.+future*.54*(1.-smoothstep(.04,.29,h))));
    vec3 sky=texture2D(image,uv).rgb*exposure;
    float fog=mix(.41,.90,future)*(1.-smoothstep(.003,.149,h));
    sky=mix(sky,mist*1.22,fog);
    float below=1.-smoothstep(-.032,.009,h);
    gl_FragColor=vec4(mix(sky,mist,below),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,side:T.BackSide,depthWrite:false,
 })
 const mesh=new T.Mesh(new T.SphereGeometry(160,48,32),mat);mesh.frustumCulled=false;mesh.renderOrder=90;return mesh
}

