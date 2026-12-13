import {has,living,type Save} from '../core/types'
import {Kit,pi,turn,type Vec} from './kit'
import {brass,ink,iron,teal,trim,lamp} from './architecture'
import {flower,grass,ivy,spray,tree,planter} from './garden'
import {flume} from './cistern'
import {festoon} from './market'

export const waterline=1.515
function fountain(k:Kit,x:number,y:number,z:number,filled:boolean,future:boolean){
 k.box('stone',0xb7af8f,x,y+.31,z,2.77,.62,3.21)
 for(const i of [-1,1]){
  k.box('wall',0xf3cb98,x+1.317*i,y+.751,z,.19,.272,3.38)
  k.box('wall',0xfbe0c1,x,y+.749,z+1.531*i,2.77,.27,.198)
  k.box('copper',0x745428,x+1.405*i,y+.718,z,.038,.06,3.39)
  k.box('copper',0x745428,x,y+.718,z+1.632*i,2.89,.06,.044)
 }
 k.box(filled?'water':'brick',filled?0x589ea3:0x847361,x,y+.636,z,2.63,filled?.263:.055,3.15)
 if(!future||!filled){
  k.cyl('wall',trim,x,y+.81,z,.49,.281,.37)
  k.cyl('metal',iron,x,y+1.32,z,.215,.91,.126)
  k.cyl('gold',brass,x,y+1.8,z,.14,.23,.581)
  k.cyl('water',0x548ba3,x,y+1.91,z,.531,.011,.531)
  k.blob('copper',0x557868,x,y+2.031,z,.126,.136,.126)
  k.lod(2)
  if(filled)for(let i=0;i<9;i++){
   const a=i/9*turn
   const pt=(n:number):Vec=>[x+Math.sin(a)*(.544+n*.24),y+1.89-1.11*n*n,z+Math.cos(a)*(.544+n*.24)]
   for(let j=0;j<7;j++)k.rod('water',0x9edaed,pt(j/7),pt((j+1)/7),.018,.014,5,true)
  }
  k.lod(0)
 }else{
  tree(k,x,y+.65,z,6.65,x>18)
  k.lod(1)
  grass(k,x,y+.76,z,2.24,2.57,87)
  for(const sign of [-1,1])ivy(k,x+sign*.71,y+.91,z+1.66,1.08)
  k.lod(0)
 }
 k.shade(x,y,z,4.28,5.1)
}
export function spout(k:Kit,future:boolean){
 const x=0,y=0,z=0,dx=0,dz=-1
 const pos=(u:number,h:number,lift=0):Vec=>[-lift,h,-u]
 k.cyl('copper',teal,x,y+1.197,z,.39,.362,.39)
 k.cyl('water',0x7ab5a5,x,y+1.387,z,.34,.028,.34)
 k.ring('gold',brass,x,y+1.38,z,.389,.038)
 for(const i of [-1,1]){
  k.rod('gold',brass,pos(-.36,1.08,.22*i),pos(-.79,.74,.211*i),.034,.046)
  k.blob('copper',0x904120,...pos(-.79,.74,.211*i),.065,.082,.061)
 }
 k.rod('plank',0xc08651,pos(-.79,.74,-.21),pos(-.79,.74,.21),.055,.052)
 flume(k,pos(.32,1.26),pos(1.39,1.07),.19,true,future)
 const head=pos(1.37,.96)
 for(let i=0;i<5;i++){
  const side=(i-2)*.028
  k.rod('water',0xa3dbe8,[head[0]+side*dz,head[1],head[2]-side*dx],pos(1.48,.027,side*.44),.023,.013,6)
 }
}
/** A pair of spillways. Each nozzle visibly turns to one of the four inlaid bearings. */
function spillway(k:Kit,x:number,z:number,way:number,flow:boolean){
 const y=1.64
 k.cyl('stone',0xe8c392,x,y+.18,z,.738,.35,.645,14)
 k.cyl('verdigris',0xe3c89d,x,y+.593,z,.527,.57,.45,16)
 k.cyl('metal',ink,x,y+.91,z,.558,.101,.551,18)
 k.cyl('gold',brass,x,y+.994,z,.456,.082,.48)
 k.ring('copper',brass,x,y+.019,z,1.048,.019)
 for(let i=0;i<4;i++){
  const a=i*pi/2
  k.box(i===way?'light':'metal',i===way?(flow?0x92efe1:0xff9d46):iron,x+1.072*Math.sin(a),y+.023,z-1.072*Math.cos(a),.188,.021,.186,0,a+.78)
 }
 k.shade(x,y,z,2.55,2.55)
 k.lod(1)
 for(let i=0;i<12;i++){
  const a=i*pi/6
  k.rod('copper',0x71442b,[x+.526*Math.sin(a),y+.35,z+.526*Math.cos(a)],[x+.483*Math.sin(a),y+.86,z+.483*Math.cos(a)],.029)
  k.blob('gold',brass,x+.503*Math.sin(a),y+.976,z+.503*Math.cos(a),.027,.023,.025,5)
 }
 k.lod(0)
}
export function intake(k:Kit,s:Save){
 const full=has(s,'sluice')
 const y=1.64,z=-48.52
 for(const sign of [-1,1]){
  const X=18+sign*7.74,way=sign<0?s.west:s.east
  const aligned=sign<0?way===1:way===3
  spillway(k,X,z,way,aligned)
  const p=18+3.41*sign
  k.box('iron',ink,p,y+.008,z,6.16,.031,.298)
  k.box(aligned?'water':'wall',aligned?0x78cad8:0x7e7763,p,y+.037,z,6.16,.042,.192)
  for(let n=0;n<6;n++){
   const dx=18+sign*(1.71+n*.768)
   k.box('gold',brass,dx,y+.035,z,.048,.077,.338)
  }
  for(const j of [-1,1])k.box('copper',brass,p,y+.035,z+j*.139,6.16,.075,.05)
  const end=18+.971*sign
  k.box('metal',iron,end,y+.167,-49.37,.49,.049,1.34)
  for(const i of [-1,1])k.rod(aligned?'light':'metal',aligned?0xacfce7:brass,[end+i*.21,y+.236,-49.24],[end,y+.236,-49.75],.03)
 }
 k.box('brick',0x997d6d,18,y+.092,-49.46,2.74,.184,2.02)
 k.box(full?'water':'plank',full?0x5ca7a4:0x876b53,18,y+.183,-49.46,2.55,.041,1.84)
 for(const i of [-1,1]){
  k.box('wall',trim,18+i*1.325,y+.185,-49.46,.125,.11,2.06)
  k.box('wall',trim,18,y+.185,-49.46+i*.966,2.72,.11,.123)
 }
 k.ring('gold',brass,18,y+.21,-49.46,.59,.041)
 k.ring('metal',iron,18,y+.214,-49.46,.444,.03)
 for(let i=0;i<12;i++){
  const a=i*pi/6
  k.box('gold',brass,18+Math.sin(a)*.514,y+.211,-49.46+Math.cos(a)*.514,.043,.039,.174,0,a)
 }
 for(let i=0;i<3;i++)k.box(i>0||full?'light':'gold',full?0x85ecf7:0xd9a460,18,y+.023,-50.82-i*.37,.14,.028,.14,0,.785)
}
export function canal(k:Kit,s:Save){
 const future=living(s),full=has(s,'sluice'),filled=full&&future
 for(const x of [13.47,22.53])fountain(k,x,1.64,-42.14,full,future)
 // Raised aqueduct. The shallow bed is visible when it runs dry. Two side weirs
 // feed the lower canal running east and west between the housing blocks.
 k.box('water',0x33676d,11.5,-9.202,-58,113,.31,12)
 k.box('brick',0x9f8c65,18,-5.31,-58,19.94,10.33,12)
 k.box('stone',0x6a6958,18,-.099,-58,19.91,.163,12)
 if(filled)k.box('water',0x43898d,18,waterline-.328,-58,19.92,.652,12.05)
 for(const i of [-1,1]){
  const x=18+9.807*i
  k.box('brick',0xebe4c9,x,.611,-58,.486,1.81,12)
  k.box('wall',0xe6c693,x,1.524,-58,.54,.24,12)
  k.box('copper',brass,x,1.656,-58,.188,.052,12)
  for(const z of [-55,-58,-61]){
   k.box('wall',trim,x,1.672,z,.68,.481,.68)
   k.cyl('copper',teal,x,1.985,z,.24,.31,.141,9)
   k.blob('gold',brass,x,2.21,z,.111,.16,.111)
  }
 }
 if(!filled){
  // Former paths of water are pressed into the dry stone.
  for(let i=0;i<10;i++)k.box('verdigris',0x8e836c,9.45+i*1.9,.05,-58,.14,.091,11.86)
  k.lod(1)
  for(let i=0;i<64;i++){
   const x=8.68+k.random()*18.65,z=-63.7+k.random()*11.33
   k.blob('stone',0x746e61,x,.037,z,.077+k.random()*.37,k.random()*.246,.13+k.random()*.25,6)
  }
  k.lod(0)
 }else{
  for(const sign of [-1,1]){
   k.lod(1)
   for(let i=0;i<46;i++){
    const x=18+sign*(2.08+k.random()*6.72),z=-63.51+k.random()*11.15
    const r=.145+k.random()*.45
    const tint=k.random()>.5?0xa4cd9d:0xc2dfa9,rotation=k.random()*pi
    const radius=(a:number):Vec=>[x+Math.sin(a+rotation)*r,waterline+.016+.017*Math.cos(3*a)*r,z+Math.cos(a+rotation)*r]
    const uv=(a:number)=>[.5+.481*Math.sin(a),.5+.481*Math.cos(a)]
    for(let j=0;j<20;j++){
     const a=j*.305,b=a+.305
     k.tri('lily',tint,[x,waterline+.012,z],radius(a),radius(b),[.5,.5,...uv(a),...uv(b)])
    }
    if(i%3===0)flower(k,x,waterline+.038,z,.19+k.random()*.29,i%2?0xf9dfaa:0xd58691)
   }
   for(let i=0;i<8;i++){
    const z=-63.5+i*1.56
    grass(k,18+9.3*sign,waterline,z,.71,1.31,50)
    for(let j=0;j<9;j++){
     const x=18+(8.83+k.random()*.56)*sign,Y=waterline+.57+k.random()*.49
     k.rod('leaf',0x68883f,[x,waterline,z],[x+.065,Y,z+.161],.009,.005,4,true)
     k.blob('leaf',0x965934,x+.065,Y,z+.161,.033,.124,.038,7,.14,0,-.076)
     k.rod('leaf',0xa28245,[x+.065,Y+.094,z+.161],[x+.075,Y+.194,z+.174],.008,.0038,4,true)
    }
   }
   k.lod(0)
  }
 }
 for(const x of [13,23]){
  tree(k,x,1.64,-66.2,future&&full?7.54:4.37,false,!future)
  planter(k,x,1.64,-75.87,.508)
  k.lod(1)
  for(let i=0;i<6;i++)ivy(k,x-1.93+k.random()*3.32,1.67,-64.01,full?1.69:.52)
  k.lod(0)
 }
 if(filled){
  festoon(k,[13,6.02,-66.2],[23,6.24,-66.2],.76,22,true)
  for(let i=0;i<6;i++){
   const p=i/5, y=6.02+p*.22-3.04*p*(1-p)
   spray(k,13+10*p,y,-66.2,.53,30)
   ivy(k,13+10*p,y,-66.2,.88+k.random()*.67)
  }
 }
}
export function mill(k:Kit,future:boolean){
 const x=39.88,y=2.87,z=-43.1
 k.cyl('brick',0xf4ddbf,x,y+2.23,z,1.084,4.46,.657,14)
 for(const h of [.31,3.98,4.5])k.cyl('wall',0xf3debd,x,y+h,z,h>2?.88:1.142,.232,h>2?.88:1.122,12)
 k.cyl('copper',teal,x,y+5.23,z,1.03,1.47,.15,18)
 k.rod('metal',iron,[x,y+4.52,z],[x,y+4.52,z-1.14],.203,.203)
 for(let j=0;j<6;j++){
  const a=j*pi/3+.26,dx=Math.sin(a),dy=Math.cos(a)
  const point=(h:number,r:number):Vec=>[x+dx*h+dy*r,y+4.52+dy*h-dx*r,z-1.14]
  k.rod('iron',iron,point(.04,0),point(2.56,0),.054,.031)
  const c=future?0x417e87:0xd8c6a9
  k.tri('fabric',c,point(.76,0),point(2.53,0),point(2.36,.52))
  k.tri('fabric',c,point(.76,0),point(2.36,.52),point(.91,.18))
 }
 k.ring('copper',brass,x,y+4.52,z-1.132,2.57,.026,0)
 if(future)ivy(k,x+.51,6.81,z-.68,2.57)
}

