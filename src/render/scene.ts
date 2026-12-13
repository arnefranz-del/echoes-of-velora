import * as T from 'three'
import type {Props} from './props'
import {grown,has,living,type Save} from '../core/types'
import {type Plan,stations} from '../world/plan'
import {type Interaction,interactions} from '../core/story'
import {Kit,pi,turn,type Chunk,type Vec} from './kit'
import type {Palette} from './palette'
import {brass,cap,chimney,clock,iron,ink,lamp,roof,skylight,solar,teal,tower,trim} from './architecture'
import {ivy,planter,spray,tree} from './garden'
import {gear,workshop} from './workshop'
import {distant,observatory,vista} from './skyline'

function rain(k:Kit,s:Save,props:Props) {
 const wet=has(s,'water')&&!living(s),leaf=has(s,'seed')
 const old=grown(s)&&living(s)
 if(!props.has('barrel')){
 k.cyl('plank',0xb48353,5.38,.98,-11.22,.55,1.26,.567,14)
 for(const y of [.5,1.36,1.59])k.cyl('iron',ink,5.38,y,-11.22,.58,.066,.58,14)
 }
 k.cyl('water',0x71928c,5.38,1.622,-11.22,.536,.012)
 k.rod('copper',0xb37e49,[5.45,1.56,-11.08],[5.75,1.92,-4.65],.11,.117,10)
 const end:Vec=wet||old?[1.53,1.32,-12.1]:[2.52,1.85,-13.21]
 k.rod('copper',0xa76c39,[5.08,1.49,-11.41],end,.119,.114,12,true)
 k.rod('gold',brass,[5.03,1.49,-11.42],[4.71,1.28,-10.98],.049)
 k.blob('plain',0xc53e20,4.71,1.28,-10.98,.11,.11,.11)
 if(wet)k.rod('water',0x69bded,end,[1.52,1.08,-12.09],.037,.048)
 if(!props.has('planter'))planter(k,1.45,.36,-12.1,.535,false,old?0x765d4c:0xb45e3b)
 else k.cyl('plain',0x3c291f,1.45,1.037,-12.1,.461,.058,.452,22)
 if(old){
  tree(k,1.45,.94,-12.12,8.46,true)
  const anchors:Vec[]=[[1.43,1.17,-12.14],[.56,.252,-12.67],[0,-.116,-13.39],[0,-.116,-16.2],[0,-.116,-19.2],[0,-.116,-21.6]]
  for(let i=1;i<(props.has('log')?3:anchors.length);i++)k.rod('bark',0xb5a180,anchors[i-1],anchors[i],.51,.51,14)
  for(const sign of [-1,1]){
   if(!props.has('log'))k.rod('bark',0xebd2a4,[sign*.31,.104,-12.39],[sign*.349,.11,-21.31],.254,.258,10)
   for(let j=0;j<4;j++){
    const z=-14-j*1.82+sign*.46+k.random()*.32,reach=.9+k.random()*.82,h=k.random()*.57+.12
    k.rod('bark',0xcabc95,[.14*sign,-.07,z],[sign*.78,.086,z-.5],.182,.087,9)
    k.rod('bark',0xad9973,[sign*.78,.086,z-.5],[sign*reach,h,z-.81],.095,.032,8)
    spray(k,sign*reach,h,z-.81,.39,49,true)
   }
  }
  for(let i=0;i<32;i++){
   const x=(k.random()-.5)*4.3,z=-11.2+k.random()*4.6
   if(z> -13){
    const leaf=k.random()*.067+.042,a=k.random()*pi*2,X=x+Math.sin(a)*leaf,Z=z+Math.cos(a)*leaf
    k.tri('leaf',0xf29a2e,[x,.37,z],[X,.378,Z],[X+leaf*.57,.375,Z-leaf*.31])
    k.tri('leaf',0xd67024,[x,.37,z],[X,.378,Z],[X-leaf*.51,.373,Z+leaf*.31])
   }
  }
 }else if(leaf){
  k.rod('plain',0x729747,[1.47,1.08,-12.12],[1.41,1.41,-12.17],.016,.009)
  spray(k,1.41,1.43,-12.17,.094,8)
 }else if(!living(s)){
  if(!props.has('box'))k.box('plank',0xe8c593,1.51,.683,-11.51,.83,.642,.359)
  for(let i=0;i<9;i++)k.blob('gold',0xf7a32a,1.31+k.random()*.4,.956,-11.47-k.random()*.16,.046,.039,.08)
 }
 if(!props.has('planter'))k.ring('gold',brass,1.45,.87,-12.1,.493,.019)
}
export function moon(k:Kit,x:number,y:number,z:number,future:boolean){
 k.cyl('metal',iron,x,y+.015,z,.996,.029,.996,48)
 k.cyl('water',future?0x668dad:0x42737a,x,y+.034,z,.881,.019,.88,48)
 k.ring('gold',brass,x,y+.047,z,.894,.041,-pi/2,0,50)
 k.ring('light',future?0x71fff1:0xffe399,x,y+.058,z,.814,.01,-pi/2,0,48)
 for(let i=0;i<32;i++){
  const a=i/32*turn,C=Math.cos(a),S=Math.sin(a)
  k.box(i%4?'gold':'light',i%4?brass:0xffe4ad,x+C*.959,y+.045,z+S*.959,i%4?.05:.133,.013,.024,0,-a)
 }
 k.shade(x,y,z,2.9,2.9)
}
function relic(k:Kit,a:Interaction){
 const {x,y,z}=a
 k.shade(x,y,z,.82,.82)
 if(a.id==='watch'){
  k.cyl('gold',brass,x,y+.056,z,.133,.067,.144,20)
  k.panel('dial',0xffffff,x,y+.093,z,.207,.207)
  k.ring('gold',brass,x,y+.099,z,.132,.013)
  k.ring('gold',brass,x+.17,y+.05,z,.038,.0095)
  for(let i=0;i<21;i++)k.ring('gold',brass,x+.21+Math.sin(i*.27)*.11,y+.023,z+i*.021,.017,.007,-pi/2+i%2*.84,0,7)
 }else if(a.id==='nests'){
  for(let j=0;j<8;j++)k.ring('plank',0xefbc73,x,y+.1+j*.018,z,.28+k.random()*.09,.03,-pi*.5+k.random()*.25,k.random()*pi,10)
  for(let j=0;j<3;j++)k.blob('plain',0xcde1c7,x+.13*Math.cos(j*2.08),y+.136,z+.13*Math.sin(j*2.08),.088,.116,.084)
 }else {
  k.cyl('gold',brass,x,y+.081,z,.163,.157,.178)
  for(let j=0;j<3;j++)k.ring('gold',brass,x,y+.3,z,.21,.019,j*.88,j*.63)
  k.blob('light',0xffe394,x,y+.3,z,.087,.087,.087)
 }
}
export function buildScene(s:Save,plan:Plan,group:T.Group,pal:Palette,chunks:Chunk[],props:Props){
 const future=living(s)
 let seed=501
 function make(name:string,fn:(k:Kit)=>void){
  const k=new Kit(seed++);fn(k);k.build(pal,group,chunks,name)
 }
 make('valley',k=>distant(k,future))
 make('copper',k=>vista(k,future))
 make('star',k=>observatory(k,7,9.96,-134,future))
 for(const d of plan.decks){
  if(d.kind==='roof'||d.kind==='garden')make(d.id,k=>roof(k,d,future))
  else if(d.kind==='room'||d.kind==='sill')make(d.id,k=>k.box('plank',d.id==='studio'?0xeac09b:0xdeaa7b,d.x,d.y-.12,d.z,d.w,.24,d.d))
 }
 make('timekeeper',k=>workshop(k,plan.blocks,future,props))
 make('steel',k=>{
  for(const b of plan.blocks){
   const {x,y,z,w,h,d}=b
   if(b.tag==='chimney')chimney(k,x,y,z,w,h,d)
   if(b.tag==='skylight')skylight(k,b,future)
   if(b.tag==='clock')tower(k,x,y,z,1.02,4.49,true)
  }
  for(const a of stations)moon(k,a.x,a.y,a.z,future)
  if(!props.has('street'))lamp(k,-1.42,.36,-7.77,1.27,future)
  if(!props.has('street'))lamp(k,-1.41,.36,-26.74,1.55,future)
  planter(k,-5.22,.36,-11.72,.39)
  if(future){
   for(let j=0;j<5;j++)planter(k,6.43,.36,-4.7-j*1.18,.32+j*.041)
   for(let j=0;j<7;j++)ivy(k,-5.11+.129*j,2.44,-10.07,1.27+.6*k.random())
   tree(k,-5.94,.37,-2.14,4.86)
   solar(k,4.67,.36,-30.75,3.8,2.66)
  }
 })
 make('seed',k=>rain(k,s,props))
 make('memories',k=>{for(const a of interactions(s))if(a.kind==='relic'&&!(a.id==='watch'&&props.has('watch')))relic(k,a)})
}

