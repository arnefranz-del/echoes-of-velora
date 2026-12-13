import {Kit,pi,type Vec} from './kit'
import {brass,ink,iron} from './architecture'

const lerp=(a:Vec,b:Vec,u:number):Vec=>[a[0]+u*(b[0]-a[0]),a[1]+u*(b[1]-a[1]),a[2]+u*(b[2]-a[2])]
/** Folded lips, brazed collars and dark interiors keep each channel readable from above. */
export function flume(k:Kit,a:Vec,b:Vec,r:number,water:boolean,old=false){
 const dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz)
 const hoop=old?0x639283:0xb17347
 const cross=(u:number,t:number,rad=r):Vec=>{
  const p=lerp(a,b,u)
  const angle=(t-.5)*pi*.94,v=rad*Math.sin(angle)
  p[0]+=v*dz/len;p[2]-=v*dx/len;p[1]-=rad*Math.cos(angle)
  return p
 }
 const length=11
 for(let j=0;j<length;j++){
  const t=j/length,v=(j+1)/length
  const p=cross(0,t),q=cross(0,v),s=cross(1,t),m=cross(1,v)
  const outer=old?0x809d81:0xe6a16c
  const aged=old?0x745a37:0x9d6947
  k.tri('verdigris',outer,p,q,s,[0,t*.32,0,v*.32,len*.47,t*.32])
  k.tri('verdigris',outer,q,m,s,[0,v*.32,len*.47,v*.32,len*.47,t*.32])
  k.tri('metal',aged,p,s,q);k.tri('metal',aged,s,m,q)
 }
 for(const i of [0,1])k.rod('copper',hoop,cross(0,i),cross(1,i),.017,.016,8)
 const n=Math.max(2,Math.round(len/1.26))
 for(let i=0;i<=n;i++){
  const f=i/n
  for(let j=0;j<length;j++)k.rod('copper',i===n?brass:hoop,cross(f,j/length,r+.005),cross(f,(j+1)/length,r+.005),.014,.014,5,true)
  for(const t of [0,1]){
   const [x,y,z]=cross(f,t)
   k.blob('gold',brass,x,y,z,.022,.019,.022,6)
  }
 }
 if(water){
  const A=cross(0,.15),B=cross(1,.15),C=cross(1,.85),D=cross(0,.85)
  k.tri('water',0xc2eeeb,A,C,B);k.tri('water',0xc2eeeb,A,D,C)
 }
}
export function tipping(k:Kit,water:boolean,future:boolean){
 const end:Vec=[-3.49,-.085,-.69]
 flume(k,[0,0,0],end,.127,water,future)
 k.rod('iron',iron,[-.07,-.681,.09],lerp([0,-.13,0],end,.406),.038,.029)
}
export function catchRing(k:Kit,future:boolean){
 const handle:Vec=[-.085,-.47,.27]
 k.rod('metal',iron,[0,0,0],handle,.042,.053)
 k.ring('gold',brass,...handle,.109,.024,0,.24)
 k.ring('metal',future?0x92b5ab:0xb22f1c,...handle,.084,.025,0,.24)
}
export function gutter(k:Kit,future:boolean){
 const paint=future?0x4c766b:0x996547
 k.cyl('water',0x71928c,5.38,1.622,-11.22,.536,.012)
 flume(k,[5.86,2.26,-4.57],[5.49,1.87,-11.18],.125,false,future)
 for(const i of [0,.45,.83]){
  const x=5.86-.37*i,z=-4.57-6.61*i,y=2.26-.39*i
  if(i===.45){
   k.box('plank',0x8c5a36,x+.02,(y+.26)/2,z,.135,y-.43,.139)
   k.box('iron',ink,x+.02,.44,z,.19,.16,.19)
   k.rod('plank',0xc5977c,[x,y-.78,z],[x+.04,y-.17,z+.86],.058,.064,5)
  }
  k.rod('metal',iron,[x-.15,y-.145,z],[x+.16,y-.145,z],.028)
 }
 // Board on the far edge. The loose catch pivots along the side of the butt.
 k.cyl('copper',paint,4.866,1.393,-11.45,.077,.32,.068)
 k.ring('gold',brass,4.866,1.56,-11.45,.076,.019)
 // A separate rotating assembly carries the open channel and brace.
 k.rod('metal',iron,[4.97,1.472,-11.25],[4.72,1.26,-11.04],.078,.045)
 for(const m of [.15,.58,.96]){
  const p=lerp([4.97,1.472,-11.25],[4.72,1.26,-11.04],m)
  k.cyl('gold',brass,...p,.073,.042,.073,8)
 }
}

export function fallingWater(k:Kit){
 k.rod('glass',0xc6f3fa,[0,0,0],[-.03,-.343,-.02],.05,.018,12)
 for(let i=0;i<5;i++){
  const a=i*pi*.4,x=.033*Math.cos(a),z=.033*Math.sin(a)
  k.rod('dew',0xb7e5ec,[x,-.018,z],[-.03+x*.83,-.317,-.02+z*.91],.019,.008,7)
 }
 for(let i=0;i<32;i++){
  const h=k.random(),a=i*2.39
  k.blob('dew',0x9ac4bb,-.03+Math.sin(a)*h*.16,-.329+(1-h)*k.random()*.15,-.02+Math.cos(a)*h*.16,.011,.021,.011,4)
 }
}

