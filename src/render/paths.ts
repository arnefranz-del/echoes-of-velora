import type {Deck} from '../world/plan'
import {Kit,pi,turn,type Vec} from './kit'
import {iron,brass,ink,trim} from './architecture'
import {flower,grass,ivy} from './garden'

function giantLeaf(k:Kit,d:Deck){
 const {x,y,z}=d
 const n=54
 const edge=(i:number,u:number,dy=0):Vec=>{
  const a=turn*i/n
  const r=(1.02+.032*Math.sin(5*a)+.019*Math.sin(11*a))*u
  return [x+Math.sin(a)*1.47*r,y+dy+.018*u*Math.cos(8*a),z+Math.cos(a)*1.39*r]
 }
 const core:Vec=[x,y-.003,z]
 for(let i=0;i<n;i++){
  const a=edge(i,1),b=edge(i+1,1)
  const c=edge(i,1,.1),e=edge(i+1,1,.1)
  const u=(i+.5)*turn/n
  const uv=(t:number)=>[.5+.498*Math.sin(t),.5+.498*Math.cos(t)]
  k.tri('lily',k.tint(0xf8ffea,.94+.06*Math.cos(u*6)),core,a,b,[.5,.5,...uv(turn*i/n),...uv(turn*(i+1)/n)])
  k.tri('leaf',0x719f37,a,c,b);k.tri('leaf',0x699437,c,e,b)
  const down=edge(i,.83,-.25),next=edge(i+1,.83,-.25)
  k.tri('leaf',0x7e5734,down,a,next);k.tri('leaf',0x7e5734,a,b,next)
  k.lod(2)
  if(i%3===0)k.rod('leaf',0x8aac42,edge(i,.03,.004),edge(i,.994,.009),.004,.003,4,true)
  k.rod('leaf',0xdda05d,c,e,.01,.01,4,true)
  k.lod(0)
 }
 k.cyl('leaf',0x628736,x,y-.41,z,.064,.83,.095,9)
 k.lod(1)
 for(let j=0;j<68;j++){
  const p=edge(k.random()*n,k.random()*.86,.019)
  const r=k.random()**3*.035+.012
  k.blob('wet',0xd3f5ff,...p,r,r*.49,r,5)
 }
 for(let i=0;i<3;i++){
  const p=edge(n*.28+i*.74,.82,.018)
  flower(k,...p,.17+k.random()*.16,i===1?0xffbe87:0xffe6d5)
 }
 k.lod(0)
}

export function link(k:Kit,d:Deck,future:boolean){
 if(d.kind==='float'){giantLeaf(k,d);return}
 const {w,x,y,z,id,riseX,riseZ}=d
 const alongX=w>d.d
 const run=alongX?w:d.d,width=alongX?d.d:w
 const slope=alongX?riseX:riseZ
 const L=Math.hypot(run,slope)
 const angle=Math.atan2(slope,run)
 const ridge=(f:number,off:number,dy:number):Vec=>[x+(alongX?run*(f-.5):off),y+slope*(f-.5)+dy,z+(alongX?off:run*(f-.5))]
 const deck=(material:Parameters<Kit['box']>[0],tint:number,f:number,off:number,dy:number,len:number,thick:number,breadth:number)=>{
  k.box(material,tint,...ridge(f,off,dy),alongX?len:breadth,thick,alongX?breadth:len,alongX?0:-angle,0,alongX?angle:0)
 }
 const magic=id==='refraction'
 const step=d.kind==='steps'
 const rail=id==='viaduct'
 const patina=d.surface==='metal'
 const count=Math.ceil(L/(step?.383:magic?.81:.29))
 if(!magic){
  deck(step?'wall':patina?'metal':'plank',step?0xd4bb9b:0x51483c,.5,0,-.139,L,.111,width-.06)
 }
 for(let i=0;i<count;i++){
  const f=(i+.5)/count
  const c=step?0xf9e4c1:patina?future?0xc0e1ce:0xaf8766:0xd9b490
  const thickness=magic?.128:step?.22:.104
  const off=step?.016-thickness*.5:-thickness*L/run*.5
  const seam=magic?.05:step?.005:.012
  if(step)k.box('stone',0xf3dcb3,...ridge(f,0,off),width,thickness,run/count-seam)
  else deck(magic?'frost':patina?'verdigris':'plank',magic?[0x70cfe7,0x879bdc,0x9cebda,0xe5bc8d][i%4]:c,f,0,off,L/count-seam,thickness,width)
  if(magic){
   deck('light',[0x86fff9,0xc0afff,0xffd68c][i%3],f,0,-.015,.026,.037,width)
   deck('glass',0x376f82,f,0,-.26,L/count-.02,.34,width*.74)
  }
  k.lod(2)
  if(i%2===0)for(const j of [-1,1]){
   const pt=ridge(f,j*(width*.5-.103),.006)
   if(!step)k.cyl('iron',ink,...pt,.019,.012,.02,6)
  }
  k.lod(0)
 }
 for(const i of [-1,1]){
  const near=width*.5-.044
  deck(step?'wall':'iron',step?trim:iron,.5,i*near,-.11,L,.292,.112)
  deck(magic?'light':'metal',magic?0x9de8ef:patina?0x7e806e:0x74513c,.5,i*near,.036,L,.042,.083)
  if(rail)deck('metal',0x947b6d,.5,i*.48,.029,L,.058,.081)
  const segments=Math.max(2,Math.floor(run/1.94))
  for(let m=0;m<segments;m++){
   const f=m/segments,next=(m+1)/segments
   const post=ridge(f,i*near,-.19),end=ridge(next,i*near,-.19),bottom=ridge((f+next)/2,i*near,step?-1.27:-.68)
   k.rod('metal',iron,post,bottom,.056,.04,5,true);k.rod('metal',iron,bottom,end,.04,.056,5,true)
   if((step||width>2.2||magic)&&run>3){
    const high=magic?.39:.89
    if(!m)k.rod('iron',ink,ridge(f,i*near,-.07),ridge(f,i*near,high),.049,.029)
    k.rod('iron',ink,ridge(next,i*near,-.07),ridge(next,i*near,high),.049,.029)
    k.rod(magic?'light':'copper',magic?0x99f4eb:brass,ridge(f,i*near,high),ridge(next,i*near,high),.041)
    if(!magic)k.cable('metal',ink,ridge(f,i*near,.46),ridge(next,i*near,.46),.08,.015,6)
   }
  }
 }
 if(rail){
  for(let i=0;i<9;i++){
   const pt=ridge((i+1)/11,.553,.027)
   grass(k,...pt,.29,.88,23)
   ivy(k,pt[0]+.17,pt[1],pt[2],.76+k.random()*2.2)
  }
 }
}

