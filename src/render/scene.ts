import {bazaar,swallowLoft,laundry,endOfLine} from './market'
import {canal,intake,mill} from './canal'
import {glasshouse,grove,optical} from './glasshouse'
import {bells,ridge,rotunda} from './heights'
import {gutter} from './cistern'
import type {City} from './city'
import {link} from './paths'
import {districtAt} from '../core/types'
import type {Props} from './props'
import {grown,has,living,type Save} from '../core/types'
import {type Plan,stations} from '../world/plan'
import {relics} from '../core/story'
import {curio} from './curios'
import {Kit,pi,turn,type Vec} from './kit'
import {brass,cap,chimney,clock,iron,ink,lamp,roof,skylight,solar,teal,tower,trim} from './architecture'
import {ivy,planter,spray,tree} from './garden'
import {gear,workshop} from './workshop'
import {observatory,vista} from './skyline'
import {horizon} from './horizon'

function rain(k:Kit,s:Save,props:Props) {
 const wet=has(s,'water')&&!living(s),leaf=has(s,'seed')
 const old=grown(s)&&living(s)
 if(!props.has('barrel')){
 k.cyl('plank',0xb48353,5.38,.98,-11.22,.55,1.26,.567,14)
 for(const y of [.5,1.36,1.59])k.cyl('iron',ink,5.38,y,-11.22,.58,.066,.58,14)
 }
 gutter(k,wet,living(s),old)
 if(!props.has('planter'))planter(k,1.45,.36,-12.1,.535,false,old?0x765d4c:0xb45e3b)
 else k.cyl('plain',0x3c291f,1.45,1.037,-12.1,.461,.058,.452,22)
 if(old){
  tree(k,1.45,.94,-12.12,8.46,true)
  const anchors:Vec[]=[[1.43,1.17,-12.14],[.56,.252,-12.67],[0,-.116,-13.39],[0,-.116,-16.2],[0,-.116,-19.2],[0,-.116,-21.6]]
  for(let i=1;i<(props.has('log')?3:anchors.length);i++)k.rod('bark',0xb5a180,anchors[i-1],anchors[i],.51,.51,14)
  for(const sign of [-1,1]){
   if(!props.has('log'))k.rod('bark',0xebd2a4,[sign*.31,.104,-12.39],[sign*.349,.11,-21.31],.254,.258,10)
   for(let j=0;j<4;j++){
    const z=-14-j*1.82+sign*.46+k.random()*.32,reach=.9+k.random()*.82,h=k.random()*.44+.091-(j===3?.154:0)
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
export function buildScene(s:Save,plan:Plan,city:City,props:Props){
 const future=living(s)
 city.begin(s.era)
 const make=city.make
 make('valley',k=>horizon(k,future))
 make('copper',k=>vista(k,future))
 make('star',k=>{observatory(k,7,9.96,-134,future);rotunda(k,future)})
 make('ridge',k=>ridge(k,future))
 make('bells',k=>bells(k,s),[has(s,'score'),s.bells].join())
 for(const d of plan.decks){
  if(['roof','garden','terrace','glass'].includes(d.kind))make('house-'+d.id,k=>roof(k,d,future))
  else if(['ramp','bridge','steps','float','beam'].includes(d.kind))make('path-'+d.id,k=>link(k,d,future))
  else if(d.kind==='room'||d.kind==='sill')make(d.id,k=>k.box('plank',d.id==='studio'?0xeac09b:0xdeaa7b,d.x,d.y-.12,d.z,d.w,.24,d.d),'',true)
 }
 make('timekeeper',k=>workshop(k,plan.blocks,future,props))
 for(let district=0;district<=2;district++)make('steel'+district,k=>{
  for(const b of plan.blocks){
   if(districtAt(b)!==district)continue
   const {x,y,z,w,h,d}=b
   if(b.tag==='chimney')chimney(k,x,y,z,w,h,d)
   if(b.tag==='skylight')skylight(k,b,future)
   if(b.tag==='clock')tower(k,x,y,z,1.02,4.49,true)
  }
  for(const a of stations)if(districtAt(a)===district)moon(k,a.x,a.y,a.z,future)
  if(district!==0)return
  if(!props.has('street'))lamp(k,-1.42,.36,-7.77,1.27,future)
  if(!props.has('street'))lamp(k,-1.41,.36,-26.74,1.55,future)
  planter(k,-5.22,.36,-11.72,.39)
  if(future){
   for(let j=0;j<5;j++)planter(k,6.43,.36,-4.7-j*1.18,.32+j*.041)
   for(let j=0;j<7;j++)ivy(k,-5.11+.129*j,2.44,-10.07,1.27+.6*k.random())
   tree(k,-5.94,.37,-2.14,4.86)
   for(const i of [-1,1])k.box('metal',iron,4.25+i*1.364,3.18,-28.16,.061,.799,.068)
   solar(k,4.25,3.17,-28.16,3.41,1.76)
  }
 })
 make('bazaar',k=>bazaar(k,plan.blocks,future))
 make('loft',k=>swallowLoft(k,s),String(s.vane))
 make('washing',k=>laundry(k,future))
 make('line',k=>endOfLine(k,s),[has(s,'tram'),has(s,'brake')].join())
 make('canal',k=>canal(k,s),String(has(s,'sluice')))
 make('mill',k=>mill(k,future))
 make('pumps',k=>intake(k,s),[s.west,s.east].join())
 make('glasshouse',k=>glasshouse(k,s,plan.blocks))
 make('grove',k=>grove(k,future))
 make('prism',k=>optical(k,s),[has(s,'prism'),has(s,'cached'),has(s,'retrieved'),has(s,'light')].join())
 make('seed',k=>rain(k,s,props),[has(s,'seed'),has(s,'water')].join())
 for(const a of relics){
  if(a.era!==s.era||a.require&&!a.require(s))continue
  if(a.id==='watch'&&(props.has('watch')||s.found.includes('watch')))continue
  make('item-'+a.id,k=>{k.lod(1);curio(k,a)})
 }
}

