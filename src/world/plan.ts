import {at,clamp,grown,living,has,type Position,type Surface,type Point,type Save,type Text} from '../core/types'

export type RoofKind='roof'|'room'|'beam'|'terrace'|'sill'|'ramp'|'branch'|'float'|'bridge'|'glass'|'garden'|'steps'|'floor'
export type Rect=Position & {w:number,d:number}
export type Deck=Rect & {id:string,kind:RoofKind,surface:Surface,riseX:number,riseZ:number}
export type Block=Rect & {h:number,tag:string,detail?:boolean}
export type Station=Position & {id:string,title:Text}
export type Plan={decks:Deck[],blocks:Block[]}

export const stations:Station[]=[
  {id:'well',...at(0,.36,-7.2),title:['Mondschale','Moon basin']},
  {id:'market',...at(0,.36,-26),title:['Marktuhr','Market clock']},
]
export const on=(r:Rect,x:number,z:number,margin=0)=>Math.abs(x-r.x)<=r.w*.5+margin&&Math.abs(z-r.z)<=r.d*.5+margin
export const height=(r:Deck,x:number,z:number)=>r.y+r.riseX*clamp((x-r.x)/r.w,-.5,.5)+r.riseZ*clamp((z-r.z)/r.d,-.5,.5)
export function floor(plan:Plan,x:number,z:number,ceiling=Infinity,margin=.035) {
 let y=-Infinity,deck:Deck|undefined
 for(const d of plan.decks)if(on(d,x,z,margin)){
   const h=height(d,x,z)
   if(h<=ceiling+.001 && h>y){y=h;deck=d}
 }
 return {y,deck}
}
export function blocked(plan:Plan,p:Position,r=.2,h=.46) {
 return plan.blocks.some(b=>p.y+h>b.y+.001&&p.y<b.y+b.h-.001&&on(b,p.x,p.z,r))
}
export function safe(plan:Plan,p:Position) {
 const f=floor(plan,p.x,p.z,p.y+.1,-.16)
 return f.deck && Math.abs(f.y-p.y)<.06 && !blocked(plan,p) ? f.deck : undefined
}
export function makePlan(s:Save):Plan {
 const decks:Deck[]=[],blocks:Block[]=[]
 function deck(id:string,kind:RoofKind,surface:Surface,x:number,z:number,w:number,d:number,y:number,riseX=0,riseZ=0){
   decks.push({id,kind,surface,x,z,w,d,y,riseX,riseZ})
 }
 function block(tag:string,x:number,z:number,w:number,d:number,y:number,h:number) {
   blocks.push({tag,x,z,w,d,y,h})
 }
 const awake = living(s)
 // Workshop. The middle casement stays wide enough for a low, continuous exit.
 deck('studio','room','wood',0,5,8,10,0)
 deck('stool','sill','wood',0,.81,2.38,.98,.18)
 deck('window','sill','wood',0,.08,2.15,.62,.36)
 block('wall',0,10,8,.35,0,4.7)
 for(const i of [-1,1]){
  block('wall',i*4,5,.34,10,0,4.7)
  block('facade',i*2.52,0,2.96,.4,0,4.7)
 }
 block('lintel',0,0,2.12,.4,2.48,2.22)
 block('ceiling',0,5,8,10,4.7,.3)
 block('bench',-2.95,3.54,1.48,5,0,1.04)
 block('shelf',3.24,4.5,1.02,6.9,0,3.4)
 block('grandfather',-2.91,7.77,1.28,1.02,0,3.1)
 block('rugbox',2.2,8.35,1.48,.9,0,.68)
 deck('atelier','roof','stone',0,-6.5,14,13,.36)
 for (const [x,z] of [[-5,-3],[5.75,-4.1],[-4.7,-10.65]]) block('chimney',x,z,.95,1.04,.36,2.13)
 block('skylight',3.22,-3.85,1.9,3.45,.36,.83)
 block('ladder',-5.73,-3.27,.85,1.05,.36,1.6)
 block('box',4.72,-6.88,1.16,.65,.36,.52)
 block('box',5.32,-7.75,.95,.58,.36,.44)
 block('lamp',-1.45,-7.77,.25,.25,.36,2.24)
 block('lamp',-1.57,-26.74,.25,.25,.36,2.34)
 block('bench',-5.52,-25.23,1.01,1.34,.36,1.09)
 block('barrel',5.38,-11.22,1.22,1.16,.36,1.3)
 block('planter',1.45,-12.1,1.03,1.05,.36,.72)
 if(grown(s)&&awake) {
   deck('living-wood','branch','wood',0,-17,1.05,8.55,.36)
 }
 deck('market','roof','stone',0,-28,14,14,.36)
 block('clock',-4.9,-31,2,2,.36,4.4)
 block('skylight',4.72,-24.45,2,3.6,.36,.88)
 // EXPAND
 return {decks,blocks}
}

// Segment/slab intersection with a little padding protects the near plane.
export function boom(plan:Plan,a:Position,b:Position) {
 let nearest=1
 const test=(r:Rect,low:number,high:number)=>{
  let min=0,max=nearest
  for(const key of ['x','z','y'] as const) {
   const d=b[key]-a[key],o=a[key]
   const half=key==='x'?r.w/2:r.d/2
   const lo=(key==='y'?low:r[key]-half)-.1,hi=(key==='y'?high:r[key]+half)+.1
   if(Math.abs(d)<.00001){if(o<lo||o>hi)return}
   else{
    const p=(lo-o)/d,q=(hi-o)/d
    min=Math.max(min,Math.min(p,q))
    max=Math.min(max,Math.max(p,q))
    if(min>max)return
   }
  }
  nearest=Math.min(nearest,min)
 }
 for(const r of plan.blocks)test(r,r.y,r.y+r.h)
 for(const r of plan.decks)if(r.kind==='roof'||r.kind==='room'||r.kind==='garden'||r.kind==='glass')test(r,-11,r.y)
 return nearest
}
export function closestStation(p:Point) {
 return stations.reduce((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)<Math.hypot(b.x-p.x,b.z-p.z)?a:b)
}
