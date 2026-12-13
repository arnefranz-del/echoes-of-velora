import * as T from 'three'
import {inscription,isSign,type Sign} from './inscriptions'
import {fetchArt,readTexture} from '../art'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import type {Quality,Era} from '../core/types'

const tiles={rug:1.75,linen:1.06,stone:2.6,plank:2.85,wall:3.72,bronze:1.524,brick:3.6,clay:2.65,slate:2.8,verdigris:3.6,bark:1.6,grass:2.3,paving:2.25}
type Tile=keyof typeof tiles
export type Paint=Tile|Sign|'lily'|'iron'|'metal'|'copper'|'plain'|'palazzo'|'window'|'glass'|'gold'|'light'|'water'|'leaf'|'foliage'|'frost'|'black'|'dial'|'mural'|'glow'|'ao'|'fabric'|'far'|'wet'|'dew'|'chalk'
export const scaleOf=(p:Paint)=>p in tiles?tiles[p as Tile]:1
const plane=(w:number,h:number,paint:(c:CanvasRenderingContext2D)=>void)=>{
 const el=document.createElement('canvas');el.width=w;el.height=h
 paint(el.getContext('2d')!)
 const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace
 return map
}
export function vignette(white=false) {
 return plane(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64)
  const base=white?'255,255,255':'21,11,15'
  for(const [p,v] of [[0,1],[.28,.6],[.6,.19],[.85,.04],[1,0]])g.addColorStop(p,'rgba('+base+','+v+')')
  c.fillStyle=g;c.fillRect(0,0,128,128)
 })
}
/** Light through the telescope's six vanes. A sharp core remains legible
 * across town, with a much fainter skirt close to the glass. */
export function beacon(){
 return plane(256,256,c=>{
  const cap=c.createImageData(256,256)
  for(let i=0;i<256*256;i++){
   const x=(i%256-127.5)/127.5,y=(Math.floor(i/256)-127.5)/127.5
   const radius=Math.hypot(x,y)
   const vanes=Math.pow(Math.abs(Math.cos(3*Math.atan2(y,x)+.36)),89)
   const intensity=1.44*Math.exp(-radius*7.7)+.346*Math.exp(-radius*3.1)+vanes*.54*Math.exp(-radius*3.16)
   const a=Math.round(255*Math.min(1,intensity)*Math.max(0,1-radius*radius))
   cap.data.set([255,255,255,a],4*i)
  }
  c.putImageData(cap,0,0)
 })
}
function dial(){
 return plane(512,512,c=>{
  c.translate(256,256);c.beginPath();c.arc(0,0,254,0,2*Math.PI);c.clip();c.fillStyle='#ffecb7';c.fillRect(-256,-256,512,512)
  c.strokeStyle='#422a21';c.lineWidth=7
  for(const r of [237,209,94,12]){c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke()}
  c.lineWidth=2;c.fillStyle='#372827';c.textAlign='center';c.textBaseline='middle'
  for(let i=0;i<60;i++){
   c.fillRect(-2,-235,i%5?3:6,i%5?12:24)
   if(i%5===0){c.font='bold 47px Georgia';c.fillText(['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'][i/5],0,-169)}
   c.rotate(Math.PI/30)
  }
  c.rotate(-.97);c.fillRect(-6,-133,12,164);c.rotate(2.07);c.fillRect(-4,-202,8,227)
  c.beginPath();c.arc(0,0,16,0,Math.PI*2);c.fillStyle='#bc8130';c.fill()
 })
}
function mural(){
 return plane(512,512,c=>{
  c.strokeStyle='#f4dd93';c.fillStyle='#254e58';c.fillRect(0,0,512,512);c.translate(256,256);c.lineWidth=3
  for(let i=0;i<12;i++){
   c.beginPath();c.arc(0,0,247-i*17,0,Math.PI*2);c.stroke()
   c.rotate(2.4);c.beginPath();c.moveTo(0,-242);c.lineTo(0,242);c.stroke()
   c.beginPath();c.arc(0,i*20,6,0,Math.PI*2);c.fillStyle='#efcf7e';c.fill()
  }
 })
}
const tinted=(color:string,roughness:number,metalness=0,extra:T.MeshStandardMaterialParameters={})=>new T.MeshStandardMaterial({color,roughness,metalness,vertexColors:true,...extra})
const basic=(extra:T.MeshBasicMaterialParameters={})=>new T.MeshBasicMaterial({vertexColors:true,...extra})
export class Palette{
 private readonly colors=new Map<Paint,T.Material>()
 private readonly textures=new Set<T.Texture>()
 private readonly pool=new Map<string,T.Texture>()
 private readonly skies=new Map<Era,T.Texture>()
 private quality:Quality='high'
 readonly warnings=new Set<string>()
 readonly time={value:0}
 readonly strength={value:1}
 private disposed=false
 constructor(){
  const local=(map:T.Texture)=>{this.textures.add(map);return map}
  const entries:Partial<Record<Paint,T.Material>>={
   palazzo:tinted('#ffffff',.86),plain:tinted('#ffffff',.81),fabric:tinted('#ffffff',.97,0,{side:T.DoubleSide}),
   metal:tinted('#ffffff',.44,.55),copper:tinted('#ffffff',.43,.58),
   iron:tinted('#ffffff',.59,.48),gold:tinted('#ffedc5',.26,.66),
   glass:tinted('#ceecea',.19,.44,{transparent:true,opacity:.38,side:T.DoubleSide,depthWrite:false,forceSinglePass:true}),
   window:tinted('#ffffff',.14,.4,{envMapIntensity:1.3}), wet:tinted('#ffffff',.09,.46,{transparent:true,opacity:.46,depthWrite:false}),
   lily:tinted('#ffffff',.45,.02,{side:T.DoubleSide}),
   dew:tinted('#e3fceb',.098,.39,{transparent:true,opacity:.49,envMapIntensity:1.55,depthWrite:false}),
   water:tinted('#8fbec8',.125,.36,{envMapIntensity:1.42}),
   light:basic({toneMapped:false}),glow:basic({toneMapped:false,blending:T.AdditiveBlending,transparent:true,opacity:.45,depthWrite:false,side:T.DoubleSide}),
   frost:tinted('#ffffff',.25,.25,{side:T.DoubleSide}),black:basic(),far:tinted('#ffffff',.88),
   chalk:tinted('#fff8d5',.62,0,{transparent:true,opacity:.83,depthWrite:false}),
   foliage:tinted('#ffffff',.88,0,{side:T.DoubleSide,alphaTest:.42}),
   leaf:tinted('#ffffff',.89,0,{side:T.DoubleSide}),
   dial:tinted('#ffffff',.62,.12,{map:local(dial()),alphaTest:.47,emissive:'#442711',emissiveIntensity:.3}),
   mural:tinted('#ffffff',.4,.28,{map:local(mural())}),
   ao:basic({map:local(vignette()),depthWrite:false,transparent:true,opacity:.68,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
  }
  for(const [k,v] of Object.entries(entries))this.colors.set(k as Paint,v)
  for(const k of Object.keys(tiles)) this.colors.set(k as Tile,tinted('#ffffff',k==='verdigris'?.838:k==='bronze'?.61:.97,k==='verdigris'?.48:k==='bronze'?.72:0))
  // Use the measured oxidation pattern as a mask for the bell founders'
  // different alloys. Preserve the streak direction and modulate roughness
  // with the material's own ARM texture, including across curved surfaces.
  this.get('bronze').onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   #ifdef USE_MAP
    vec3 plate=texture2D(map,vMapUv).rgb;
    float polish=smoothstep(.03,.452,plate.r);
    float stain=1.-smoothstep(.017,.059,plate.g);
    diffuseColor.rgb*=mix(vec3(.415,.55,.586),vec3(1.43,1.31,1.06),polish);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.049,.109,.081),stain*.37);
   #endif`)
  }
  this.get('verdigris').onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   #ifdef USE_MAP
    vec3 plate=texture2D(map,vMapUv).rgb;
    float worn=smoothstep(.026,.154,plate.r);
    vec3 oxide=mix(vec3(.014,.028,.026),vec3(.127,.207,.19),worn);
    diffuseColor.rgb*=mix(oxide,plate*.976,.26);
   #endif`)
  }
  this.get('dew').onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    float rim=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
    diffuseColor.a=.213+.578*rim*rim;
    outgoingLight=outgoingLight*vec3(.69,.86,.949)+.042;
    #include <opaque_fragment>`)
  }
  this.get('leaf').onBeforeCompile=shader=>{
   shader.uniforms.uNow=this.time;shader.uniforms.uWind=this.strength
   shader.vertexShader='uniform float uNow; uniform float uWind;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   transformed.x += uWind*(.022*sin(uNow*1.6+position.z*2.+position.x*.8)+.008*sin(uNow*2.7+position.y*4.));
   transformed.z += uWind*.017*sin(uNow+position.x*2.8+position.y);`)
  }
  this.get('foliage').onBeforeCompile=this.get('leaf').onBeforeCompile
  this.get('water').onBeforeCompile=shader=>{
   shader.uniforms.uNow=this.time;shader.uniforms.uWind=this.strength
   shader.vertexShader='varying vec3 vRipple;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vRipple=position;')
   shader.fragmentShader='varying vec3 vRipple; uniform float uNow;uniform float uWind;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   float waves = uWind*uNow*.95;
   float s=sin(vRipple.z*17.+sin(vRipple.x*5.-waves)*2.+waves)*.039+sin(vRipple.x*3.+vRipple.z*7.-waves)*.05;
   normal=normalize(normal+mat3(viewMatrix)*vec3(s*.23,0.,s));`)
  }
 }
 get(k:Paint){
  if(isSign(k)&&!this.colors.has(k)){
   const tile=inscription(k)
   this.textures.add(tile)
   this.colors.set(k,tinted('#ffffff',.42,.19,{map:tile}))
  }
  return this.colors.get(k)!
 }
 async load(progress:(percent:number)=>void,q:Quality) {
  const jobs:Promise<void>[]=[]
  const hdr=new HDRLoader()
  let done=0
  function report(){done++;progress(done/jobs.length)}
  for(const [era,name] of [[1926,q==='low'?'sunset':'twilight'],[2126,q==='low'?'dawn':'alpine']] as const){
   const url='/art/'+name+'.hdr'
   jobs.push(fetchArt(url).then(res=>res.arrayBuffer()).then(buf=>hdr.createDataTexture(buf)).then(m=>{
    if(this.disposed){m.dispose();return}
    m.mapping=T.EquirectangularReflectionMapping;this.skies.set(era,m);this.textures.add(m)
   }).catch(()=>{this.warnings.add(name)}).finally(report))
  }
  jobs.push(readTexture('/art/palazzo.webp').then(m=>{
   if(this.disposed){m.dispose();return}
   m.colorSpace=T.SRGBColorSpace;m.wrapS=m.wrapT=T.RepeatWrapping;m.anisotropy=4
   this.textures.add(m)
   const mat=this.get('palazzo') as T.MeshStandardMaterial
   mat.map=m;mat.needsUpdate=true
  }).catch(()=>{this.warnings.add('facade')}).finally(report))
  jobs.push(readTexture('/art/lily.webp').then(m=>{
   if(this.disposed){m.dispose();return}
   m.colorSpace=T.SRGBColorSpace;m.anisotropy=4
   this.textures.add(m)
   const leaf=this.get('lily') as T.MeshStandardMaterial
   leaf.map=m;leaf.bumpMap=m;leaf.bumpScale=.009;leaf.needsUpdate=true
  }).catch(()=>{this.warnings.add('lily');(this.get('lily') as T.MeshStandardMaterial).color.set(0x74a757)}).finally(report))
  jobs.push(readTexture('/art/foliage.webp').then(m=>{
   if(this.disposed){m.dispose();return}
   m.colorSpace=T.SRGBColorSpace
   this.textures.add(m)
   const leaf=this.get('foliage') as T.MeshStandardMaterial
   leaf.map=m;leaf.alphaTest=.42;leaf.needsUpdate=true
  }).catch(()=>{this.warnings.add('foliage');this.get('foliage').visible=false}).finally(report))
  for (const tile of Object.keys(tiles))for(const suffix of ['','-n','-arm']){
   const key=tile+suffix
   jobs.push(readTexture('/art/'+key+'.webp').then(m=>{
    if(this.disposed){m.dispose();return}
    if(!suffix)m.colorSpace=T.SRGBColorSpace
    m.wrapS=m.wrapT=T.RepeatWrapping
    this.pool.set(key,m);this.textures.add(m)
   }).catch(()=>{this.warnings.add(key)}).finally(report))
  }
  await Promise.all(jobs)
  this.setQuality(q)
 }
 setQuality(q:Quality) {
  this.quality=q
  for(const tile of Object.keys(tiles) as Tile[]){
   const mat=this.get(tile) as T.MeshStandardMaterial
   const color=this.pool.get(tile),arm=this.pool.get(tile+'-arm'),n=this.pool.get(tile+'-n')
   if(color){
    color.anisotropy=q==='high'?8:q==='medium'?4:2;color.needsUpdate=true
    mat.map=color
   }else mat.color.set(({rug:'#9b4635',linen:'#bd8553',wall:'#d7b798',bronze:'#d7aa83',stone:'#b5a999',plank:'#986347',brick:'#b96046',grass:'#6c8646',verdigris:'#579186',paving:'#aa7458',bark:'#654835',slate:'#52616c',clay:'#ae5132'})[tile])
   mat.normalMap=q==='low'?null:n||null
   mat.normalScale.setScalar(tile==='wall'?.77:tile==='bronze'?1.91:tile==='verdigris'?1.356:.92)
   mat.roughnessMap=q==='low'?null:arm||null
   mat.aoMap=q==='low'?null:arm||null
   mat.aoMapIntensity=.8
   mat.needsUpdate=true
  }
 }
 sky(era:Era){return this.skies.get(era)}
 dispose(){this.disposed=true;this.colors.forEach(m=>m.dispose());this.textures.forEach(t=>t.dispose());this.skies.clear();this.pool.clear()}
}
