import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {waterline} from './canal'
import {has,living,type Quality,type Save} from '../core/types'

const waterShader={
 name:'Stillwater',uniforms:{
  tDiffuse:{value:null},textureMatrix:{value:null},color:{value:null},clock:{value:0},
 },
 vertexShader:`
  uniform mat4 textureMatrix;
  varying vec4 screen;
  varying vec3 world;
  void main(){
   screen=textureMatrix*vec4(position,1.);
   world=(modelMatrix*vec4(position,1.)).xyz;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`,
 fragmentShader:`
  uniform float clock;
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
   gl_FragColor=vec4(col,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`
}
/** One bounded planar reflection, only for the full upper canal on capable devices. */
export class Pool{
 private plane=new Reflector(new T.PlaneGeometry(19.72,11.98),{shader:waterShader,textureWidth:576,textureHeight:352,clipBias:.0016,multisample:0})
 private ready:boolean
 constructor(gl:T.WebGLRenderer,scene:T.Scene,eye:T.Camera){
  this.plane.getReflectionCamera(eye).layers.set(0)
  // Ripples and Fresnel shading still run every frame. Reuse the reflected
  // image for up to 60 ms while the eye and the projection are identical.
  const transform=new T.Matrix4(),projection=new T.Matrix4()
  const render=this.plane.onBeforeRender.bind(this.plane)
  let last=-Infinity
  this.plane.onBeforeRender=(renderer,scene,view,geometry,material,group)=>{
   const now=(this.plane.material as T.ShaderMaterial).uniforms.clock.value
   if(now>=last&&now-last<.06&&transform.equals(view.matrixWorld)&&projection.equals(view.projectionMatrix))return
   render(renderer,scene,view,geometry,material,group)
   transform.copy(view.matrixWorld);projection.copy(view.projectionMatrix)
   last=now
  }
  this.ready=gl.extensions.has('EXT_color_buffer_float')||gl.extensions.has('EXT_color_buffer_half_float')
  this.plane.position.set(18,waterline+.003,-58)
  this.plane.rotation.x=-Math.PI*.5
  this.plane.visible=false
  scene.add(this.plane)
 }
 update(s:Save,eye:T.Vector3,quality:Quality,time:number){
  this.plane.visible=this.ready&&quality==='high'&&living(s)&&has(s,'sluice')&&eye.y>waterline&&Math.abs(eye.z+58)<20&&Math.abs(eye.x-18)<21
  ;(this.plane.material as T.ShaderMaterial).uniforms.clock.value=time
 }
 dispose(){this.plane.geometry.dispose();this.plane.dispose();this.plane.removeFromParent()}
}

