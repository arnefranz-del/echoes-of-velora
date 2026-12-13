import {Kit,pi,turn,type Vec} from './kit'
import {iron,brass,ink,trim,teal,cedar,solar,pick,cap,tower,lamp} from './architecture'
import {flower,ivy,grass,tree,spray,planter,treeBed,railingBox} from './garden'
import type {Block} from '../world/plan'
import {living,has,type Save} from '../core/types'

function produce(k:Kit,x:number,y:number,z:number,r:number,kind:number){
 const count=3
 const color=[0xbd3d21,0xc0ad4a,0x793d47,0xdf861c,0x797d30][kind%5]
 k.box('plank',0xc49c73,x,y+.05,z,r*6,.141,r*5)
 for(const i of [-1,1]){
  k.box('plank',0xab7961,x,y+.14,z+i*r*2.52,r*6,.14,.026)
  k.box('plank',0xb9865e,x+r*3*i,y+.14,z,.026,.13,r*5.49)
 }
 for(let i=0;i<count*count+3;i++){
  const X=x+((i%3)-1)*r*1.846+k.random()*.033
  const Z=z+(((i/3|0)%3)-1)*r*1.49+(i>8?r:0)+k.random()*.037
  const Y=y+.174+k.random()*.03+(i>8?r*1.31:0)
  k.blob('plain',k.tint(color,.7+k.random()*.64),X,Y,Z,r*.93,r,r*.94,6)
  if(i%3)k.rod('leaf',0x444c29,[X,Y+r*.94,Z],[X+.028,Y+r*1.27,Z-.014],.009,.005,4,true)
 }
}
export function festoon(k:Kit,a:Vec,b:Vec,sag:number,n:number,future:boolean,pennants=false){
 k.cable('metal',ink,a,b,sag,.013,n)
 for(let i=1;i<n;i++){
  const f=i/n,x=a[0]+(b[0]-a[0])*f,y=a[1]+(b[1]-a[1])*f-sag*4*f*(1-f),z=a[2]+(b[2]-a[2])*f
  const dx=(b[0]-a[0])/(3*n),dz=(b[2]-a[2])/(3*n)
  if(pennants&&i%2){
   const col=pick(k,future?[0x73987c,0xd18e4b,0x5e9f9e,0xedd293]:[0xb65436,0x9f4b39,0xdcbf89,0x3c6560])
   k.tri('fabric',col,[x-dx,y-.025,z-dz],[x+dx,y-.025,z+dz],[x-.048,y-.43-k.random()*.17,z+.1])
  }else{
   k.cyl('iron',ink,x,y-.091,z,.028,.182,.014,5)
   k.blob('light',future?0xffebb2:k.tint(0xffcf78,2.1),x,y-.204,z,.061,.084,.061,6)
  }
 }
}
function stall(k:Kit,b:Block,future:boolean){
 const {x,y,z,w,d}=b
 const color=x< -2?0xa03424:x>0?0x2d6969:0xb78a31
 k.box('plank',0x804d36,x,y+.38,z,w-.47,.74,d-.37)
 k.box('plank',0xc99564,x,y+.761,z,w-.11,.111,d-.14)
 for(const sign of [-1,1]){
  const X=x+sign*(w*.5-.124)
  for(const s of [-1,1]){
   k.box('plank',0x91512e,X,y+1.27,z+s*d*.38,.116,2.54,.116)
   k.box('iron',ink,X,y+.09,z+s*d*.38,.14,.18,.14)
   k.rod('plank',cedar,[X,y+1.8,z+s*d*.38],[X-sign*.446,y+2.18,z+s*d*.38],.047,.048,5)
  }
  k.box('plank',0x89512d,x,y+2.21,z+sign*d*.39,w,.132,.148)
 }
 const peak=y+2.89
 const awning=(u:number,v:number):Vec=>[x+u*(w+.44),peak-.514*v-.127*Math.sin(v*pi),z-.96+v*2.15]
 k.box('iron',ink,x,peak-.019,z-.96,w+.44,.081,.069)
 for(let i=0;i<13;i++){
  const l=i/13-.5,r=(i+1)/13-.5,dx=(w+.44)/13
  const stripe=i%2?0xffdfae:future?0x508078:color
  for(let j=0;j<4;j++){
   const a=awning(l,j/4),c=awning(r,j/4),d=awning(r,(j+1)/4),b=awning(l,(j+1)/4)
   k.tri('fabric',stripe,a,c,d);k.tri('fabric',stripe,a,d,b)
  }
  const [X,Y,Z]=awning((r+l)/2,1)
  k.box('fabric',stripe,X,Y-.073,Z,dx,.152,.02)
  k.blob('fabric',stripe,X,Y-.149,Z,dx*.499,.102,.018,8)
 }
 const sign=x>0?'bakery':x> -2?'market':future?'glasshouse':'groceries'
 k.box('plank',0x513122,x,y+1.87,z-.53,2.26,.62,.066)
 k.panel(sign,0xffffff,x,y+1.87,z-.488,2.2,.55,0)
 k.lod(1)
 for(let i=0;i<4;i++){
  const X=x+(i/3-.5)*(w-.98)
  if(!future&&x>0){
   for(let j=0;j<4;j++){
    const Z=z+.24+(j-2)*.24
    k.blob('plain',j%2?0xd89843:0xd9a160,X,y+.92,Z,.27,.11,.104,10,.045,.02*j,-.05)
    for(const delta of [-.118,0,.118])k.blob('plain',0xf3da97,X+delta,y+1.02-Math.abs(delta)*.122,Z,.014,.009,.061,6,0,-.367)
   }
  }else if(!future)produce(k,X,y+.83,z+.27,.101,i+(x<0?2:0))
  else{
   planter(k,X,y+.81,z+.28,.24,i%3!==0)
   if(i%3===0)for(let f=0;f<6;f++)flower(k,X+k.random()*.21-.1,y+1.11,z+.19+k.random()*.18,.28+k.random()*.34,pick(k,[0xffd99b,0xef9471,0x9871af]))
  }
 }
 k.shade(x,y,z,w*1.45,d*1.67)
 for(let i=0;i<8;i++){
  const X=x-w*.39+w*.112*i
  k.box('plank',k.tint(0xb78b5f,.92+k.random()*.24),X,y+.37,z+d*.425,w*.107,.684,.07)
 }
 if(future)for(const sign of [-1,1])ivy(k,x+sign*w*.42,y+2.41,z+1.18,1.67)
 k.lod(0)
}

export function bazaar(k:Kit,blocks:Block[],future:boolean){
 for(const b of blocks.filter(b=>b.tag==='stall'))stall(k,b,future)
 for(const s of [-1,1]){
  const x=s*5.6
  k.cyl('metal',ink,x,2.44,-27.42,.067,4.14,.046,8)
  k.blob('gold',brass,x,4.56,-27.42,.11,.142,.11)
 }
 festoon(k,[-5.6,4.47,-27.42],[5.6,4.47,-27.42],.834,20,future,true)
 festoon(k,[-5.6,4.4,-27.42],[-4.8,5.08,-30.83],.41,6,future)
 festoon(k,[5.6,4.38,-27.42],[15.11,4.85,-34.58],1.26,16,future)
 if(future){
  tree(k,-3.34,.36,-33,5.26,false,true)
  k.lod(1);spray(k,2.91,.54,-34.3,1.4,64)
  for(let i=0;i<3;i++)ivy(k,-4.59+.42*i,3.98,-29.86,2.45+i*.41)
  k.lod(0)
 }
 // Old market entrance leading to the greenhouses.
 for(const x of [15.11,20.88]){
  k.cyl('wall',0xf3dcaa,x,3.24,-34.58,.246,3.21,.223,12)
  for(const y of [1.73,2,4.55,4.83])k.cyl('wall',trim,x,y,-34.58,.373,.21,.343,8)
 }
 k.box('copper',teal,18,4.95,-34.58,6.53,.39,.87)
 k.box('copper',iron,18,5.18,-34.58,6.85,.154,1.09)
 k.box('copper',0x916241,18,4.62,-34.57,3.51,.94,.33)
 for(const sign of [-1,1])k.panel('market',0xffffff,18,4.62,-34.57+sign*.172,3.42,.855,0,sign<0?pi:0)
 festoon(k,[15.11,4.78,-34.47],[20.88,4.78,-34.47],1.44,12,future)
 k.box('plank',0x623e27,20.49,2.71,-30.39,1.39,2.14,3.24)
 for(const i of [-1,1]){
  k.box('window',0x487882,20.49+i*.71,3.02,-30.39,.06,1.11,2.66)
  for(let j=-1;j<2;j++)k.box('plank',0x80552f,20.49+i*.745,3.04,-30.39+.74*j,.067,1.176,.068)
 }
 cap(k,20.49,3.82,-30.39,1.78,3.71,.69,future?2:1,false)
 if(future){
  for(const x of [15.41,20.21])ivy(k,x,4.97,-34.08,1.95)
  k.lod(1);planter(k,20.43,1.64,-32.44,.37)
 }
}
export function swallowLoft(k:Kit,s:Save){
 const future=living(s)
 tower(k,-20.55,1.36,-4.23,1.03,4.27)
 const x=-21.51,y=1.36,z=-9.41
 k.cyl('brick',0xfce7d7,x,y+.34,z,.411,.68,.358,10)
 k.cyl('wall',trim,x,y+.69,z,.481,.143,.481,10)
 k.cyl('gold',brass,x,y+.91,z,.196,.48,.123,10)
 k.cyl('metal',iron,x,y+1.59,z,.055,2.02,.04)
 k.ring('copper',brass,x,y+2.23,z,.78,.024)
 for(const i of [-1,1]){
  k.rod('metal',iron,[x+i*.78,y+2.23,z],[x-i*.78,y+2.23,z],.017)
  k.rod('metal',iron,[x,y+2.23,z+i*.78],[x,y+2.23,z-i*.78],.017)
 }
 const a=s.vane*pi/2
 const point=(u:number,h:number,lift=0):Vec=>[x+Math.sin(a)*u+Math.cos(a)*lift,y+h,z-Math.cos(a)*u+Math.sin(a)*lift]
 k.rod('gold',brass,point(-.95,2.61),point(.96,2.61),.043,.038)
 k.tri('fabric',0xe8a43f,point(.68,2.86),point(1.13,2.61),point(.68,2.37))
 for(let i=0;i<6;i++)k.tri('fabric',i%2?0xd2833e:0xf4c26c,point(-.45,2.61),point(-.96,2.29+.111*i),point(-.96,2.41+.111*i))
 k.blob('gold',0xf4c97b,x,y+2.72,z,.116,.147,.116)
 for(let i=0;i<6;i++){
  const t=turn*i/6
  k.box('gold',brass,x+Math.cos(t)*.32,y+.81,z+Math.sin(t)*.32,.11,.085,.082,0,-t)
 }
 k.ring('gold',brass,x,y+.094,z,.64,.035)
 if(has(s,'vane'))k.ring('light',0xffcf79,x,y+.101,z,.62,.015)
 if(future){
  tree(k,-20.61,1.36,-2.36,5.65,false,true)
  treeBed(k,[-20.61,1.36,-2.36],.47)
  for(let j=0;j<5;j++)ivy(k,-21.54+k.random()*2,4.7,-5.27,2+k.random())
 }
 // A number of roosts tucked into the eaves.
 k.lod(1)
 for(let i=0;i<3;i++){
  k.box('plank',0x623d2a,-21.21+i*.634,3.15,-5.4,.51,.51,.416)
  k.box('copper',iron,-21.21+i*.634,3.48,-5.4,.62,.109,.57,.14)
  k.rod('plain',0x110e0d,[-21.21+i*.634,3.21,-5.56],[-21.21+i*.634,3.21,-5.615],.102,.102,10)
 }
 for(let i=0;i<5;i++){
  const X=-23.95+i*.28
  k.rod('iron',iron,[X,4.19,-2.63],[X-.63,3.69,-2.64],.012)
 }
 for(const i of [-1,1]){
  k.cyl('metal',ink,-23.53+i*.78,2.74,-2.61,.043,2.77,.043)
  k.rod('iron',ink,[-24.31,4.11,-2.61],[-22.75,4.11,-2.61],.043)
 }
}
export function laundry(k:Kit,future:boolean){
 k.cyl('plank',0xbb8b59,20.85,2.12,-3.11,.88,2.38,.88,18)
 for(const y of [1.24,2.89,3.31])k.cyl('iron',iron,20.85,y,-3.11,.918,.087,.918,18)
 k.cyl('copper',iron,20.85,3.72,-3.11,1.1,.77,.15,18)
 const a:Vec=[15.74,2.86,-3.78],b:Vec=[20.85,3.12,-3.11]
 k.box('metal',ink,a[0],2.08,a[2],.062,1.63,.068)
 k.cable('iron',ink,a,b,.42,.015)
 for(let j=0;j<8;j++){
  const f=.1+j*.109
  const X=15.74+f*5.11,Z=-3.78+f*.67
  const h=.63+k.random()*.47,Y=2.86+.26*f-.42*4*f*(1-f)
  k.box('linen',pick(k,[0x97aaa6,0xeed6aa,0xefe9db,0xa26b58]),X,Y-h*.5,Z,.47,h,.029,.08,-.14,.055)
 }
 k.lod(1)
 if(future){planter(k,20.56,.95,-4.36,.41);grass(k,21,.961,-3,1.32,2.51,128)}
}

// Irregular, flush pieces of old paving, worn back to the moss in places.
function steppingStone(k:Kit,x:number,y:number,z:number,w:number,d:number){
 const outline:Vec[]=[]
 for(const [u,v] of [[-1,-1],[-1,1],[1,1],[1,-1]]){
  const cut=.075+k.random()*.104
  const a:Vec=[x+u*(w*.5-cut),y,z+v*d*.5],b:Vec=[x+u*w*.5,y,z+v*(d*.5-cut*.74)]
  outline.push(...(u*v>0?[a,b]:[b,a]))
 }
 const tint=k.tint(pick(k,[0xdbe0cb,0xe5d0b1,0xcacaba,0xeddfc1]),1.03+k.random()*.425)
 const [a]=outline
 for(let i=1;i<outline.length-1;i++){
  const b=outline[i],c=outline[i+1]
  k.tri('stone',tint,a,b,c,[a[0]/2,a[2]/2,b[0]/2,b[2]/2,c[0]/2,c[2]/2])
 }
}

function hangingGarden(k:Kit){
 const level=k.lodLevel,y=2.92
 for(const X of [-22.25,-15.86])tree(k,X,y,-52.44,6.14,X< -20)
 // Set the large clay pot off-axis so it doesn't cover the cat when
 // looking back from the end of the walk.
 planter(k,-17.32,y,-57.407,.401)
 k.lod(1)
 for(const side of [-1,1]){
  const x=-19+side*5.5,a=side===1?0:pi
  railingBox(k,[x,y,-55.97],a,2.833,side===1?1:6)
  railingBox(k,[x,y,-49.94],a,2.58,side===1?7:2)
  railingBox(k,[-19+side*3.642,y,-58],-pi/2,2.88,side===1?6:1)
 }
 // Leave the ticket's corner and the viaduct landing clear.
 for(let i=0;i<14;i++){
  const z=-48.519-i*.622,x=-19+.272*Math.sin(i*.394)+.11*(k.random()-.5)
  const w=(i>=11?1.683:1.168)+k.random()*.23,d=.501+k.random()*.066
  const cut=w*(.437+.134*k.random())
  if(i%3===0)steppingStone(k,x,y+.005,z,w,d)
  else{
   steppingStone(k,x+(cut-w)*.5,y+.005,z,cut-.028,d)
   steppingStone(k,x+cut*.5,y+.005,z,w-cut-.027,d-.021)
  }
  if(i<11&&k.random()>.34){
   k.lod(2)
   const side=k.random()>.5?1:-1
   grass(k,x+side*(w*.5+.21),y,z,.38,.53,5)
   k.lod(1)
  }
 }
 festoon(k,[-22.25,6.13,-52.44],[-15.86,6.21,-52.44],1.09,12,true)
 k.lod(level)
}

export function endOfLine(k:Kit,s:Save){
 const future=living(s),saved=has(s,'brake'),out=future&&has(s,'tram')
 const x=-20.1,z=-31.66,y=1.8
 for(const sign of [-1,1]){
  k.box('iron',ink,-19,y+.027,z+sign*.676,12,.061,.116)
  k.box('copper',0xcaa174,-19,y+.061,z+sign*.676,12,.016,.063)
 }
 for(let i=0;i<20;i++)k.box('plank',0x92633d,-24.76+i*.6,y+.009,z,.192,.042,1.96)
 k.cyl('iron',ink,-15.6,3.8,-30.46,.079,4.03,.055)
 k.box('metal',iron,-15.6,5.75,-31.12,.069,.083,2.13)
 k.cable('metal',ink,[-15.6,5.74,z],[-36.43,6.14,z],.41,.016)
 if(!future||saved){
  // The roofline and greened carriage use the same track gauge and teak body.
  const cream=future?0xdec99d:0xf9dfaa
  const red=future?0x376b5d:0x91251c
  k.box('iron',ink,x,y+.31,z,5.81,.32,1.85)
  for(const a of [-2.1,-1.47,1.47,2.1])for(const i of [-1,1]){
   const X=x+a
   k.rod('iron',0x242629,[X,y+.31,z+.64*i],[X,y+.31,z+.82*i],.294,.294,16)
   k.ring('metal',iron,X,y+.31,z+.827*i,.209,.029,0)
   k.rod('copper',brass,[X,y+.31,z+.79*i],[X,y+.31,z+.867*i],.082,.071,11)
  }
  k.box('metal',red,x,y+.867,z,6.28,.836,2.13)
  k.box('wall',cream,x,y+1.86,z,6.301,1.172,2.142)
  for(const i of [-1,1]){
   const Z=z+i*1.081
   for(const h of [.59,1.14,1.33,2.35]){
    k.box(h===1.33?'copper':'gold',brass,x,y+h,Z,6.36,.047,.045)
   }
   for(let j=0;j<7;j++){
    const X=x-2.58+.86*j
    k.box('plank',0x744429,X,y+1.857,Z,.737,.933,.066)
    k.box('window',0x3a565a,X,y+1.865,Z+.038*i,.643,.851,.034)
    k.box('plank',0xa87659,X,y+2.043,Z+.056*i,.677,.033,.031)
    if(j%2===0)k.box('gold',brass,X,y+1.434,Z+.067*i,.71,.023,.037)
   }
   k.ring('gold',brass,x,y+.872,Z+.041*i,.214,.022,0)
   k.panel('terminus',0xffffff,x+.011,y+.888,Z+.056*i,1.18,.295,0,i===1?0:pi)
   for(const j of [-1,0,1])k.box('window',0x3a565a,x+i*3.165,y+1.88,z+j*.633,.048,.826,j===0?.655:.511)
   k.rod('gold',brass,[x+i*3.12,y+.973,z],[x+i*3.322,y+.973,z],.174,.187,14)
   k.blob('light',0xffda8b,x+i*3.327,y+.974,z,.067,.135,.135)
   k.box('iron',ink,x+i*3.22,y+.542,z,.221,.153,2.1)
  }
  k.box('metal',ink,x,y+2.515,z,6.58,.164,2.31)
  k.box('metal',0x939990,x,y+2.639,z,6.32,.154,1.95)
  k.box('metal',iron,x,y+2.76,z,4.81,.17,1.3)
  for(const j of [-1,1])k.rod('metal',iron,[x+j*1.19,y+2.85,z],[x+j*.48,y+3.89,z],.034)
  k.rod('copper',brass,[x-.56,y+3.88,z],[x+.56,y+3.88,z],.055)
  k.shade(x,y+.046,z,8.35,3.16)
  if(future){
   k.lod(1)
   for(let i=0;i<16;i++){
    const X=x+k.random()*6
    ivy(k,X-3,y+2.61,z+(i%2?1:-1)*1.13,.46+k.random()*2)
   }
   for(let i=0;i<5;i++)spray(k,x+(i-2)*1.16,y+2.89,z,.646,48)
   k.lod(0)
  }
 }else{
  k.box('brick',0x998360,x,y+.241,z,6.29,.453,2.03)
  k.box('wall',trim,x,y+.527,z,6.61,.13,2.27)
  for(let i=0;i<9;i++)spray(k,x-2.47+k.random()*4.99,y+.67,z+k.random()-.5,.49,34)
  grass(k,x,y+.597,z,5.76,1.59,214)
  k.cyl('metal',iron,-19.1,2.414,-30.5,.053,1.229,.045,10)
 }
 const X=-19.08,Y=y+.81,Z=-30.46
 if(future){
  k.cyl('gold',0xd3a559,X,Y+.16,Z,.187,.246,.047)
  k.blob('gold',brass,X,Y+.279,Z,.072,.052,.072)
  k.ring('gold',brass,X,Y+.066,Z,.19,.023)
  k.cyl('iron',ink,X,Y,Z,.018,.21,.019)
  k.blob('copper',brass,X,Y-.124,Z,.044,.048,.044)
 }else{
  const x=saved?-18.18:-19.1,z=saved?-30.834:-30.281
  k.box('plank',0xd9a75b,x,1.941,z,.424,.252,.248,0,0,-.418)
  k.ring('gold',brass,x-.258,1.965,z,.115,.019,0)
 }
 if(out)hangingGarden(k)
}

