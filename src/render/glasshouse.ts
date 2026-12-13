import {has,living,type Save} from '../core/types'
import {Kit,pi,turn,type Vec} from './kit'
import {brass,ink,iron,teal,trim,cap,solar,lamp} from './architecture'
import {flower,grass,ivy,planter,spray,tree} from './garden'
import type {Block} from '../world/plan'
import {festoon} from './market'

function arch(k:Kit,x:number,y:number,z:number,r:number,h:number,len:number,div:number,ribs:number,closed:boolean,future:boolean){
 const paint=future?0x30675c:0x374940
 const arc=(i:number,j:number):Vec=>[x-r*Math.cos(pi*i/div),y+h*Math.sin(pi*i/div),z-len*.5+len*j/ribs]
 for(let i=0;i<div;i++){
  const p=arc(i,0),q=arc(i+1,0),a=arc(i+1,ribs),b=arc(i,ribs)
  const tint=i%2?0xa2c8ce:0xb8e0d8
  if(!future||i%5!==1){k.tri('glass',tint,p,q,a);k.tri('glass',tint,p,a,b)}
  k.rod('metal',paint,p,b,.037,.037,5,true)
  for(let j=0;j<=ribs;j++){
   const gauge=j===0||j===ribs||j%3===0?.077:.042
   k.rod('metal',paint,arc(i,j),arc(i+1,j),gauge,gauge,6,true)
  }
  if(closed)for(const j of [0,ribs]){
   const A=arc(i,j),B=arc(i+1,j)
   k.tri('glass',tint,A,B,[x,y,A[2]])
   if(i%2===0)k.rod('metal',paint,A,[x,y,A[2]],.036,.036,5)
  }
 }
 if(closed){
  k.lod(1)
  for(const sign of [-1,1]){
   const Z=z+sign*len*.5
   k.ring('copper',brass,x,y+.77,Z+sign*.058,.83,.052,0)
   k.ring('metal',ink,x,y+.77,Z+sign*.061,.664,.033,0)
   const mount:Vec=[x,y+.77,Z+sign*.065]
   for(let i=0;i<16;i++){
    const a=pi*i/8
    k.rod('metal',i%2?brass:ink,mount,[x+.65*Math.sin(a),y+.77+.65*Math.cos(a),mount[2]],.017,.017,5,true)
   }
  }
  k.lod(0)
 }
}
function beds(k:Kit,b:Block,future:boolean){
 const {x,y,z,w,d}=b
 const alongX=w>d
 const L=Math.max(w,d)
 const foot=y+.656
 k.box('brick',0x946951,x,y+.315,z,w,.638,d)
 k.box('wall',0xe8c99a,x,y+.615,z,w+.095,.123,d+.087)
 k.box('plank',0x34281a,x,y+.678,z,w-.19,.06,d-.19)
 const count=Math.floor(L/.516)
 for(let i=0;i<count;i++){
  const f=(i+.5)/count-.5
  const X=x+(alongX?f*w:(k.random()-.5)*.81),Z=z+(alongX?0:f*d)
  spray(k,X,foot+.26,Z,(alongX?.386:.564)+k.random()*.088,20)
  k.lod(2)
  const species=(i+(z< -75?1:0))%4
  const tone=[0xf1a064,0xffeded,0xffacb7,0xda9acf][species]
  for(let j=0;j<4;j++)flower(k,X+(k.random()-.5)*.34,foot+.134,Z+(k.random()-.5)*.347,.436+k.random()*.58,tone)
  if(i%4===0){
   const X0=X+.278,Z0=Z+.227
   k.rod('plank',0x955734,[X0,foot,Z0],[X0,foot+.63,Z0],.016,.016,4)
   k.box('wall',trim,X0,foot+.61,Z0,.206,.122,.014,-.286)
  }
  k.lod(0)
 }
 if(future&&!alongX){
  tree(k,x,foot,z-.09*L,3.051+k.random()*1.416,false,true)
  k.lod(1);ivy(k,x+(x>36?-1:1)*.84,foot+.17,z+.2,.93,x>36?1:0)
  k.lod(0)
 }
}
function shell(k:Kit,future:boolean,blocks:Block[]){
 const y=3.24,h=3.39,H=y+h
 const frame=future?0x30675c:0x374940
 arch(k,36,H,-74,5.977,3.78,14.93,18,10,true,future)
 for(const i of [-1,1]){
  const X=36+i*5.96,Z=-74+i*7.451
  k.box('metal',frame,X,H,-74,.16,.28,15.163)
  k.box('metal',frame,36,H,Z,12.25,.27,.15)
  k.box('wall',0xe8c494,36,y+.387,Z,12.04,.768,.213)
  k.box('glass',0xadcfc6,36,y+2.013,Z,11.89,2.61,.043)
  for(let j=0;j<=10;j++){
   const x=30.06+j*1.188,z=-81.45+j*1.49
   const door=i<0&&j>=5&&j<7
   k.box('metal',frame,x,y+h*.5,Z,.075,h,.111)
   if(i>0||j!==6){
    k.box('metal',frame,X,y+h*.5,z,.126,h,.082)
    if(j%2===0)k.cyl('copper',0x436458,X,y+.31,z,.14,.62,.107,9)
   }
   if(j===10||door)continue
   k.box('wall',0xc6a778,X,y+.38,z+.745,.231,.78,1.493)
   k.box('glass',0x98bfbf,X,y+2.024,z+.745,.038,2.64,1.49)
  }
  for(const j of [-1,1])k.rod('metal',frame,[36+5.8*j,H-.03,Z],[36+4.57*j,H-1.11,Z],.058)
  if(i>0){
   k.box('wall',trim,X,y+.73,-74,.267,.151,15.166)
   k.box('metal',frame,X,y+2.28,-74,.091,.052,14.91)
  }
  if(future){
   for(let j=0;j<7;j++){
    const z=-81.13+j*2.35
    ivy(k,X-i*.16,H,z,.684+k.random()*2.68)
    spray(k,X,H,z,.45,21)
   }
  }
 }
 k.rod('copper',teal,[36,H+3.81,-81.52],[36,H+3.81,-66.48],.098,.1,8)
 for(const z of [-81.5,-66.5]){
  k.cyl('gold',brass,36,H+4.13,z,.131,.72,.034,7)
  k.blob('gold',brass,36,H+4.57,z,.108,.146,.114,8)
 }
 k.box('metal',ink,30.01,6.53,-72.6,.096,.771,3.01)
 for(const i of [-1,1])k.panel('glasshouse',0xffffff,30.01+i*.054,6.53,-72.6,2.96,.74,0,pi*.5*i)
 for(const b of blocks)if(b.tag==='beds'||b.tag==='pots')beds(k,b,future)
 // The chute leaves a cat-sized opening underneath. There is no puzzle prompt here.
 k.box('plank',0x896348,36,3.868,-75.31,1.19,.115,.764)
 k.box('metal',teal,36,4.031,-75.31,1.17,.239,.624)
 for(const x of [35.512,36.488])k.box('plank',0xd1a677,x,3.53,-75.31,.085,.58,.762)
 for(const x of [35.61,35.88,36.184,36.396])flower(k,x,4.124,-75.21,.354+k.random()*.27,0xeb917f)
 for(const x of [33.92,38.08]){
  k.rod('metal',ink,[x,6.72,-81.44],[x,6.72,-66.56],.03)
  for(let j=0;j<6;j++){
   const z=-80.37+j*2.39,y=5.32+k.random()*.69
   for(const a of [-1,1])k.rod('iron',ink,[x,6.72,z],[x+.233*a,y,z],.007,.007,4,true)
   k.cyl('plain',0x884022,x,y-.11,z,.154,.247,.249,10)
   spray(k,x,y+.109,z,.383,22)
   if(j%2===0)ivy(k,x,y,z+.23,.87)
  }
 }
 festoon(k,[30.19,6.61,-78.86],[41.81,6.57,-78.86],1.29,17,future)
 // A copper rail in the floor leads through the scented opening to the prism.
 for(const x of [35.52,36.48])k.box('copper',brass,x,3.252,-74.18,.043,.018,7.84)
 for(const x of [31.96,34.41,37.66,40.11]){
  k.box('metal',frame,x,H,-74,.07,.07,15.09)
 }
}
export function crystal(k:Kit,x:number,y:number,z:number,size:number){
 const a:Vec=[x,y+size*1.56,z],b:Vec=[x,y-size*.89,z]
 for(let i=0;i<6;i++){
  const angle=i*pi/3
  const p=(u:number):Vec=>[x+Math.cos(u)*size,y,z+Math.sin(u)*size]
  const col=[0x86cce1,0xffdf98,0xb0f9f2,0x699cbc,0xfc9989,0xc0adf1][i]
  k.tri('frost',col,p(angle),a,p(angle+pi/3));k.tri('frost',col,p(angle),p(angle+pi/3),b)
  k.rod('light',0xccffff,p(angle),a,.009,.002,4,true)
 }
}
export function glasshouse(k:Kit,s:Save,blocks:Block[]){
 const future=living(s)
 shell(k,future,blocks)
 k.cyl('wall',trim,36,3.418,-78.02,.715,.36,.611,19)
 k.cyl('verdigris',0xf3ddcc,36,3.795,-78.02,.466,.555,.267,15)
 k.cyl('metal',iron,36,4.14,-78.02,.361,.196,.69,22)
 k.ring('gold',brass,36,4.243,-78.02,.663,.049)
 k.panel('mural',0xf3dba7,36,4.245,-78.02,.833,.833)
 k.ring('gold',brass,36,4.453,-78.17,.51,.027,pi*.22,.37)
 k.shade(36,3.24,-78.02,2.69,2.69)
}
export function grove(k:Kit,future:boolean){
 // Pergola above the first water crossing. The raised west return is a second way out.
 arch(k,18,4.72,-73.72,5.09,3.19,7.63,12,6,false,future)
 for(const i of [-1,1]){
  const X=18+i*5
  for(const z of [-77.54,-69.93]){
   k.cyl('metal',iron,X,3.16,z,.126,3.09,.091,10)
   for(const y of [1.804,4.415,4.704])k.cyl('copper',brass,X,y,z,.189,.27,.178,8)
  }
  k.box('metal',iron,X,4.73,-73.72,.218,.204,7.92)
  if(future){
   for(let i=0;i<8;i++){
    const Z=-77.21+k.random()*7.07
    spray(k,X,4.83,Z,.67,51)
    ivy(k,X-i*.01,4.83,Z,.592+k.random()*1.47)
   }
  }
 }
 if(future)for(let i=0;i<8;i++){
  const x=14.534+i*1.01
  const y=4.72+3.19*Math.sqrt(1-((x-18)/5.09)**2)
  ivy(k,x,y,-69.916,.756+k.random()*1.18)
 }
 // Dovecote.
 const x=-4.32,z=-74.7,y=1.64
 k.cyl('brick',0xf4d597,x,y+.621,z,.731,1.248,.642,12)
 k.box('plank',0x633825,x,y+1.79,z,1.31,1.26,1.16)
 for(const sign of [-1,1])for(const j of [0,1]){
  k.box('plank',0xbd8749,x,y+1.187+j*.61,z+sign*.49,1.47,.07,.91)
  for(const i of [-1,1]){
   const X=x+i*.31
   k.rod('plain',0x140e0d,[X,y+1.489+j*.61,z+sign*.562],[X,y+1.488+j*.61,z+sign*.601],.143,.142,12)
  }
 }
 cap(k,x,y+2.392,z,1.44,1.4,.74,2,false)
 for(let i=0;i<8;i++)k.ring('plank',0xce9161,x,y+.76+i*.032,z+.663,.231+.147*k.random(),.033,-pi/2-.117,k.random()*.82,12)
 if(future)for(const i of [-1,1])ivy(k,x+i*.629,y+2.371,z+.592,1.497)
 k.shade(x,y,z,2.532,2.7)
 tree(k,-5.87,1.64,-68.37,5.43,false,!future)
 tree(k,-18.67,3.28,-72.82,6.54,!future)
 for(const X of [-19.94,-14.13]){
  for(const Z of [-75.2,-79.79]){
   k.cyl('plank',0xb4875b,X,4.954,Z,.105,3.42,.091,8)
  }
  k.box('plank',0x967649,X,6.64,-77.51,.21,.21,5.55)
 }
 for(let i=0;i<10;i++){
  const Z=-79.96+i*.545
  k.box('plank',0xad7d55,-17,6.757,Z,6.48,.168,.143)
  if(future){
   spray(k,-17.07+k.random()*4-2,6.804,Z,.744,44)
   ivy(k,-19.94,6.83,Z,2.27)
  }
 }
}

export function optical(k:Kit,s:Save){
 const future=living(s),active=has(s,'light')&&future
 if(!future&&!has(s,'prism'))crystal(k,36,4.413,-78.02,.148)
 if(has(s,'cached')&&(!future||!has(s,'retrieved')))crystal(k,-4.32,2.638,-74.037,.134)
 // The collector is mounted in a real fork, with a triangular socket for the stone.
 const x=4.61,z=-86.34,y=3.54
 k.cyl('brick',0xefd5b3,x,y+.347,z,.546,.701,.432,14)
 k.cyl('metal',iron,x,y+.743,z,.552,.179,.517,18)
 k.cyl('copper',brass,x,y+.88,z,.422,.098,.422,18)
 k.cyl('metal',teal,x,y+.945,z,.342,.065,.336,14)
 for(const i of [-1,1]){
  const X=x+.796*i
  k.rod('metal',iron,[x+i*.267,y+.79,z],[X,y+1.273,z],.085,.054)
  k.rod('metal',iron,[X,y+1.273,z],[X,y+1.86,z],.054,.051)
  k.blob('gold',brass,X,y+1.86,z,.123,.123,.123)
 }
 const Y=y+1.86
 k.ring('copper',brass,x,Y,z,.719,.072,0,0,46)
 k.ring('metal',iron,x,Y,z,.646,.028,0,0,46)
 k.ring('copper',brass,x,Y,z,.62,.034,.256,.451,34)
 k.blob('glass',0xa2e6ef,x,Y,z,.654,.647,.18,22)
 k.ring('gold',brass,x,Y,z+.194,.178,.028,0,0,3)
 if(active){
  crystal(k,x,Y,z+.189,.169)
  k.ring('light',0xffdea1,x,Y,z,.724,.022,0)
  for(const i of [-1,0,1]){
   const tint=[0xa09dff,0x93f1c8,0xffcb76][i+1]
   k.rod('glow',tint,[x,Y,z],[7+i*.624,y+.084,-88.9],.009,.044,6,true)
  }
 }
 k.shade(x,y,z,2.08,2)
 k.cyl('iron',ink,10.43,5.245,-86.69,.176,3.54,.114)
 k.blob('copper',brass,10.43,7.034,-86.69,.194,.239,.194)
 festoon(k,[10.43,6.874,-86.69],[4.61,6.13,-86.34],.68,12,future)
 if(future&&!active)for(let i=0;i<10;i++){
  const sign=i%2?1:-1
  const X=7+sign*(1.09+.36*Math.sin(i)),Y=3.328+.18*i,Z=-89.5-i*.762
  k.box('frost',0x426884,X,Y,Z,1.52,.164,.692,.1,.036,sign*1.19)
  k.box('copper',brass,X,Y,Z,1.64,.204,.059,.1,.036,sign*1.19)
 }
 if(future)for(let i=0;i<6;i++)ivy(k,10.43+Math.cos(i)*.27,6.81-i*.22,-86.72+.1*i,.73)
}

