import {LatheGeometry,Vector2} from 'three'
import {has,living,type Save} from '../core/types'
import {melody} from '../core/story'
import {Kit,pi,turn,type Vec} from './kit'
import {brass,ink,iron,teal,trim,cap,solar,lamp} from './architecture'
import {grass,ivy,planter,spray} from './garden'
import {gear} from './workshop'
import {festoon} from './market'

export function symbol(k:Kit,i:number,x:number,y:number,z:number,r:number,lit:boolean,flat=false){
 const color=lit?k.tint(0xffe6a1,2.652):[0xc0e2e8,0xffcb76,0xe3b48c][i],mat=lit?'light':'gold'
 const p=(a:number,s:number,dx=0):Vec=>[x+Math.sin(a)*s*r+dx*r,y+(flat?0:Math.cos(a)*s*r),z+(flat?-Math.cos(a)*s*r:0)]
 if(i===2){
  for(let n=0;n<10;n++){
   const a=p(n*pi/5,n%2?.43:1),b=p((n+1)*pi/5,n%2?1:.43)
   k.tri(mat,color,[x,y,z],b,a)
   k.tri(mat,color,[x,y,z],a,b)
  }
 }else if(i===0){
  // Waxing crescent, concentric inner curve shifted toward the right.
  const a=(n:number,u:number):Vec=>p(n*.803*pi/12-pi-.787,.948-.125*u,.397*u)
  const pt=(n:number,inner:boolean):Vec=>{
   const t=n/18,phi=t*pi
   const h=Math.cos(phi)
   const f=(Math.sin(phi)*(inner?.36:.971))-.171
   return [x-r*f,y+(flat?0:r*h),z-(flat?r*h:0)]
  }
  for(let j=0;j<18;j++){
   const p=pt(j,false),q=pt(j+1,false),b=pt(j,true),c=pt(j+1,true)
   k.tri(mat,color,p,q,b);k.tri(mat,color,q,c,b)
   k.tri(mat,color,p,b,q);k.tri(mat,color,b,c,q)
  }
 }else{
  k.blob(mat,color,x,y,z,r*.51,r*(flat?.09:.51),r*(flat?.51:.09),14)
  for(let j=0;j<12;j++)k.rod(mat,color,p(turn*j/12,.623),p(turn*j/12,j%2?.87:1),.065*r,.028*r,5)
 }
}
export const belfries=[[-12,7.3,-111.16],[7,5.54,-111.12],[26,7.3,-111.16]] as const

// The bell and clapper share an axle, so the shell is modelled in axle
// coordinates. A single UV band follows the lip around into the hollow.
export function casting(k:Kit,i:number,active:boolean){
 const hue=[0x749e90,0xd7a35a,0xb77854][i]
 const r=[.713,.59,.526][i],Y=-1.357
 const profile=[
  [.08,.885],[.36,.837],[.457,.747],[.513,.426],[.587,.272],[.699,.164],[.848,.018],[.946,-.009],
  [1,.002],[1.018,.046],[.978,.092],[.923,.106],[.84,.151],[.765,.227],[.654,.366],[.594,.573],
  [.578,.781],[.522,.861],[.358,.918],[.222,.938],[.193,.985],[.171,1],[.076,1],[.08,.885]]
 const h=1.255
 const shape=profile.map(([width,elevation])=>new Vector2(width*r,elevation*h))
 const mesh=new LatheGeometry(shape,40)
 const {uv}=mesh.attributes
 let distance=0
 for(let j=0;j<shape.length;j++){
  if(j>0)distance+=shape[j-1].distanceTo(shape[j])
  for(let n=0;n<=40;n++)uv.setXY(n*shape.length+j,n/40*3.048,distance)
 }
 k.stamp(mesh,'bronze',hue,0,Y,0,1,1,1)
 mesh.dispose()
 k.rod('metal',iron,[0,Y-.53,0],[0,.068,0],.046)
 k.blob('bronze',0x945132,0,Y-.36,0,.159,.189,.159,16)
 k.ring('copper',brass,0,Y-.302,0,.151,.012)
 for(const [size,elevation] of [[1,.053],[.79,.215],[.709,.296],[.591,.724],[.589,.787]])
  k.ring('gold',brass,0,Y+elevation*h,0,r*size,.016,-pi/2,0,44)
 // Cast sprigs under the shoulder, and an engraved lozenge on each face.
 for(let n=0;n<28;n++){
  const a=n*turn/28
  k.blob('copper',brass,r*.583*Math.sin(a),Y+.755*h,r*.583*Math.cos(a),.017,.023,.017,6)
 }
 for(let n=0;n<40;n++){
  const a=n*turn/40
  const p=(angle:number,scale:number,up:number):Vec=>[Math.sin(angle)*r*scale,Y+up*h,Math.cos(angle)*r*scale]
  k.rod('gold',brass,p(a,.789,.212),p(a+turn/80,.873,.143),.007,.009,5,true)
  k.rod('gold',brass,p(a+turn/80,.873,.143),p(a+turn/40,.789,.212),.009,.007,5,true)
 }
 symbol(k,i,0,Y+.592,r*.648+.015,r*.334,active)
}

function bell(k:Kit,x:number,y:number,z:number,i:number,s:Save){
 const future=living(s)
 const active=melody.slice(0,s.bells).some(note=>note===i)

 k.cyl('brick',0xf3dbbb,x,y+.151,z,.877,.309,.859,16)
 k.cyl('wall',0xf4d9af,x,y+.314,z,.946,.12,.941,16)
 for(const j of [-1,1]){
  const X=x+j*.843
  k.box('plank',0x8e5e37,X,y+1.513,z,.167,2.52,.371)
  for(const h of [.48,.748,2.48,2.81])k.box('metal',iron,X,y+h,z,.182,.123,.408)
  k.rod('plank',0xb8834f,[X,y+2.18,z],[x+j*.35,y+2.853,z],.085,.08,6)
  k.box('metal',teal,X,y+.466,z,.28,.234,.54)
  k.blob('gold',brass,X,y+.74,z+.214,.055,.055,.035)
 }
 k.box('plank',0x805536,x,y+2.831,z,2.07,.272,.516)
 k.box('metal',iron,x,y+2.64,z,.64,.117,.37)
 k.ring('copper',brass,x,y+2.477,z,.148,.052,0)
 k.rod('iron',iron,[x-.281,y+2.477,z],[x+.281,y+2.477,z],.036)
 cap(k,x,y+3.073,z,2.08,1.343,.497,future?2:1,false)
 k.rod('copper',teal,[x,y+3.439,z],[x,y+4.41,z],.044)
 k.rod('metal',ink,[x,y+4.08,z-.045],[x,y+4.08,z+.055],.492,.49,24)
 k.ring('copper',brass,x,y+4.08,z+.056,.476,.048,0)
 symbol(k,i,x,y+4.08,z+.064,.336,active||future)
 k.shade(x,y,z,3.55,3.2)
 k.ring(active?'light':'copper',active?0xffdaa4:brass,x,y+.018,z,1.23,.019)
 k.lod(1)
 for(let j=0;j<28;j++){
  const a=j*turn/28
  k.box('metal',j%4?brass:ink,x+1.136*Math.sin(a),y+.019,z+1.136*Math.cos(a),.026,.018,j%4?.104:.21,0,a)
 }
 if(future)ivy(k,x-.89,y+2.97,z+.205,1.92)
 k.lod(0)
}

export function bells(k:Kit,s:Save){
 belfries.forEach(([x,y,z],i)=>bell(k,x,y,z,i,s))
 const x=4.13,y=5.54,z=-104.13
 // The stamp leaves three high-contrast shapes. Completed notes light up on the same dial.
 k.cyl('brick',0xb7926c,x,y+.264,z,.687,.527,.673,18)
 k.cyl('copper',0x896046,x,y+.587,z,.77,.132,.737,24)
 k.cyl('metal',ink,x,y+.675,z,.681,.069,.681,24)
 k.ring('gold',brass,x,y+.689,z,.697,.023)
 if(has(s,'score')){
  for(let n=0;n<3;n++)symbol(k,melody[n],x+(n-1)*.412,y+.714,z,.166,n<s.bells,true)
  for(const j of [-1,1])k.box('metal',brass,x,y+.712,z+j*.322,.689,.019,.012)
 }else{
  k.cyl('stone',0xd7b88c,x,y+.712,z,.67,.026,.66,24)
  for(let i=0;i<42;i++){
   const a=k.random()*turn,r=k.random()*.59
   k.blob('stone',0x897864,x+r*Math.cos(a),y+.741,z+r*Math.sin(a),.071,.029,.052,5)
  }
 }
 k.shade(x,y,z,2.43,2.43)
 for(let i=0;i<3;i++){
  const active=i<s.bells
  k.cyl('metal',ink,6.47+i*.53,5.57,-114.19,.233,.061,.231,18)
  if(has(s,'score'))symbol(k,melody[i],6.47+i*.53,5.61,-114.19,.171,active,true)
 }
}
function instrument(k:Kit,x:number,y:number,z:number,future:boolean){
 k.cyl('wall',trim,x,y+.47,z,.536,.934,.386,16)
 k.cyl('copper',teal,x,y+.966,z,.42,.153,.42,16)
 for(const i of [-1,1])k.rod('gold',brass,[x+.278*i,y+.989,z],[x+.28*i,y+1.618,z],.037,.041,8)
 const p=(t:number):Vec=>[x+.687*t,y+1.537+.221*t,z+.74*t]
 k.rod('metal',iron,p(-.672),p(.977),.178,.229,19)
 for(const t of [-.61,.14,.832,.954])k.rod('gold',brass,p(t-.041),p(t+.041),.225+.053*t,.225+.053*t,18)
 k.rod('metal',ink,p(-1),p(-.67),.081,.157,12)
 k.rod('window',0x315356,p(.965),p(1),.234,.23,18)
 k.ring('copper',brass,x,y+1.53,z,.348,.037,pi*.3,1.32)
 if(future)k.ring('light',0x92efe1,x,y+.157,z,.496,.016)
 k.shade(x,y,z,1.79,1.82)
}
export function ridge(k:Kit,future:boolean){
 for(const i of [-1,1]){
  const X=7+i*6.25,Y=5.54,Z=-99.41
  k.cyl('wall',trim,X,Y+.47,Z,.611,.957,.496,12)
  k.cyl('copper',0x755338,X,Y+2.91,Z,.25,4.117,.167,12)
  k.cyl('iron',ink,X,Y+5.623,Z,.102,2.282,.067)
  for(const h of [.85,1.328,2.303,4.408,4.863])k.cyl('gold',brass,X,Y+h,Z,.266,.124,.238,12)
  k.blob('gold',brass,X,Y+6.845,Z,.137,.197,.137)
  for(let j=0;j<3;j++)k.ring('copper',brass,X,Y+5.473,Z,1.072,.048,j*.864,j*.926)
  for(const s of [-1,1]){
   k.rod('copper',teal,[X,Y+4.759,Z],[X+s*1.124,Y+5.071,Z],.047,.062)
   k.blob('light',0xd8fff4,X+s*1.124,Y+5.116,Z,.098,.172,.098)
  }
  const station=7+i*19
  k.cable('metal',ink,[X,Y+5.111,Z],[station,11.31,-111.16],1.53,.022)
  k.lod(1)
  if(future){
   for(let j=0;j<3;j++)ivy(k,X+.194*i,Y+4.556,Z+j*.112,1.64+k.random()*2)
  }
  k.lod(0)
  for(let j=0;j<3;j++){
   const z=-114.67+j*.41
   k.box('copper',0xad7c4c,station+3.816*i,7.381,z,2.21,.134,.138)
  }
  // Slim vanes catch the same colour as the armillary dome.
  const a=station+3.416*i
  for(const z of [-114.44,-112.86])k.cyl('copper',teal,a,8.344,z,.049,2.132,.033,8)
  k.box('linen',future?0x2d756c:0xae4a32,a,8.836,-113.65,.035,.762,1.571)
 }
 instrument(k,-14.14,8.94,-123.86,future)
 for(let i=0;i<2;i++){
  const x=34.13+i*3.015
  k.cyl('copper',0x76513a,x,8.423,-110.885,.43,1.216,.268,12)
  k.box('metal',ink,x,9.359,-110.885,.146,1.352,.166)
  gear(k,x,9.81,-110.74,.61,20,i===0)
 }
 k.cable('iron',ink,[34.13,9.91,-110.885],[37.144,9.91,-110.885],.54)
}

export function rotunda(k:Kit,future:boolean){
 const x=7,y=9.96,z=-134
 const point=(a:number,r:number,h:number):Vec=>[x+Math.sin(a)*r,y+h,z+Math.cos(a)*r]
 // Inlaid dial under the oculus. Repeated on the clockmaker's carpet at the beginning.
 k.lod(1)
 for(const r of [1.32,1.37,1.72,2.51,2.565,3.126,6.422,6.48])k.ring('copper',brass,x,y+.006,z,r,r<2.5?.012:.017,-pi/2,0,72)
 for(let i=0;i<60;i++){
  const a=i/60*turn
  k.rod('gold',brass,point(a,1.391,.012),point(a,i%5?1.493:1.689,.012),i%5?.011:.019,undefined,5,true)
  k.box('copper',0x886538,...point(a,2.452,.012),.044,.009,i%5?.122:.263,0,a)
  if(i%5===0){
   const p=point(a,2.047,.015)
   k.ring('metal',iron,...p,.237,.016,-pi/2,0,24)
   symbol(k,[2,0,1][i%3],...p,.176,true,true)
   k.rod('gold',0xc79253,point(a,3.13,.012),point(a,6.41,.012),.013,.013,4,true)
  }
 }
 for(let i=0;i<88;i++){
  const a=k.random()*turn,r=3.37+k.random()*2.597
  if(Math.abs(Math.cos(a))>.87)continue
  k.blob('gold',0xfedcac,...point(a,r,.013),.029,.008,.031,7)
  if(i%2===0)k.rod('metal',0x835939,point(a,r,.012),point(a+.12,r-.233,.01),.009,.008,4,true)
 }
 // A stained ceiling hides the machinery only once inside the observatory.
 for(let i=0;i<26;i++){
  const a=i/26*turn
  k.rod('metal',iron,point(a,.88,3.84),point(a,7.63,3.824),.059,.067,6,true)
  if(i%2===1){
   const [X,Y,Z]=point(a,6.97,3.521)
   k.rod('metal',iron,[X,Y,Z],[X,Y+.29,Z],.026)
   k.blob('light',0xffe6ba,X,Y-.073,Z,.087,.164,.087)
   k.ring('gold',brass,X,Y-.114,Z,.114,.017)
  }
  for(const height of [.081,.534,3.343])k.cyl('copper',brass,...point(a,7.25,height),.329,.082,.329,10)
  if(i===0)continue
  if(future&&i%3===0)ivy(k,...point(a,7.02,3.627),1.647+k.random())
 }
 for(const r of [.88,1.57,3.527,6.72])k.ring('copper',0xb78353,x,y+3.837,z,r,.082,-pi/2,0,60)
 k.ring('light',0xfbe9c2,x,y+3.757,z,.879,.052,-pi/2,0,64)
 k.cyl('light',0xffedc4,x,y+3.803,z,.852,.072,.862,36)
 for(let i=0;i<26;i++){
  const a=i/26*turn,b=(i+1)/26*turn
  const p=point(a,.95,3.854),q=point(b,.95,3.854),r=point(b,6.74,3.854),m=point(a,6.74,3.854)
  k.tri('verdigris',0x697b80,p,q,r,[0,0,.24,0,.24,2.4])
  k.tri('verdigris',0x697b80,p,r,m,[0,0,.24,2.4,0,2.4])
 }
 for(const sign of [-1,1]){
  const X=x+sign*1.73
  k.rod('metal',ink,[X,y+2.68,z+7.13],[X,y+2.68,z+7.87],.059)
  k.rod('gold',brass,[X,y+2.68,z+7.87],[X,y+2.39,z+7.87],.027)
  k.blob('light',0xffedcb,X,y+2.218,z+7.87,.129,.215,.129)
 }
 k.box('iron',ink,x,y+3.42,z+7.647,3.334,.854,.214)
 k.panel('stars',0xffffff,x,y+3.42,z+7.761,3.26,.815,0)
 // The reverse of the enamel sign faces the camera inside the dome.
 for(const sign of [-1,1]){
  k.box('gold',brass,x,y+3.42+.359*sign,z+7.532,3.24,.021,.027)
  k.box('gold',brass,x+1.605*sign,y+3.42,z+7.532,.023,.738,.027)
  k.box('gold',brass,x+.901*sign,y+3.42,z+7.532,.982,.021,.027)
  symbol(k,2,x+1.418*sign,y+3.42,z+7.51,.086,true)
 }
 k.ring('gold',brass,x,y+3.42,z+7.506,.288,.018)
 symbol(k,1,x,y+3.42,z+7.5,.195,true)
 k.lod(0)
 // Tall drum, actual windows and full-height buttresses.
 for(let j=0;j<20;j++){
  const a=(j+.5)/20*turn
  k.box('wall',0xc6a37a,...point(a,7.52,-10.492),.724,19.932,.613,0,a)
  for(const h of [-5.62,-9.41,-13.216,-17.07]){
   k.box('palazzo',0xdcd9bf,...point(a+turn/40,7.531,h),2.073,3.8,.181,0,a+turn/40)
   k.box('copper',0x92603e,...point(a,7.61,h+1.94),.867,.171,.712,0,a)
  }
 }
 for(const h of [-7.64,-11.44,-15.19]){
  k.cyl('wall',0xb49c7a,x,y+h,z,7.826,.318,7.963,36)
  k.cyl('verdigris',0x879a68,x,y+h+.197,z,7.988,.151,7.796,36)
 }
}

