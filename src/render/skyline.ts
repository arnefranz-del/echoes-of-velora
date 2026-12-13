import {Kit,pi,turn,type Vec} from './kit'
import {cap,tower,tenement,brass,trim,ink,iron,teal,pick} from './architecture'
import {tree} from './garden'

export function distant(k:Kit,future:boolean){
 k.lod(3)
 // Colour breaks at the water's edge keep the entire town legible from above.
 k.box('plain',0x7d8170,0,-11.64,-59,440,.5,425)
 for(let i=0;i<310;i++){
  const X=k.random()*218-109,Z=k.random()*286-58-143
  if(Math.abs(X)<42&&Z> -145 && Z<22)continue
  const w=8+k.random()*9,d=8+k.random()*5,y=-6+k.random()*12+Math.max(0,-Z-83)*.067
  k.box('palazzo',pick(k,[0xd6c9b8,0xfffcf4,0xe1bda7,0xf2e5d6,0xcdddd7,0xf4cbac]),X,(y-12)/2,Z,w,y+12,d)
  const h=2+k.random()*4
  const c=pick(k,[0x935c42,0x634b43,0x526364,0x846152,0x42645d])
  for(const i of [-1,1])k.box(i>0?'clay':'slate',0xd6c6bd,X,y+h*.5,Z+i*d*.25,w+.3,.3,Math.hypot(d*.5,h)+.22,Math.atan2(h,d*.5)*i)
  k.box('far',c,X,y-.12,Z,w+.22,.31,d+.44)
  k.box('far',0xb19577,X+w*.22,y+h*.8,Z+1,.89,h+1,.87)
  if(future&&i%8===0){
   k.cyl('far',0x789794,X,y+2,Z,3,7,2.16,8)
   k.cyl('far',0x587753,X,y+5.33,Z,3.33,.46)
   k.blob('far',0x496249,X,y+7.13,Z,4,3.73,3.84,7)
  }
 }
 for(const [x,z,r,h] of [[-52,-13,2.5,20],[63,-50,3,26],[-57,-91,3.7,30],[52,19,3,19],[-21,-164,4,32],[50,-159,3.12,26]])tower(k,x,-10,z,r,h)
}
export function vista(k:Kit,future:boolean){
 for(const [x,z,w,d,h] of [[-14,4,8.4,8,-.4],[13,5,9.3,9,.5],[17,-10,8.4,9,-2.6],[-15,-16,8,8,1.4],[14,-22,7,10,-.1],[25,-2,7,8,.35],[-28,-19,8,9,-3.3],[2,17,11,8,1.25]]){
  tenement(k,x,h,z,w,d,future)
 }
 // At a distance the tram line runs just below the playable roof.
 k.box('wall',0xc9986b,0,-7.59,-17,105,4.49,5.17)
 k.box('paving',0xd3c2a8,0,-5.36,-17,106,.23,5.34)
 for(const i of [-1,1]){
  k.box('metal',iron,0,-5.21,-17+i*.78,106,.076,.11)
  for(let x=-42;x<=42;x+=5){
   k.box('wall',0xb29c78,x,-5.06,-17+i*2.6,.24,.63,.24)
   k.box('metal',ink,x,-4.73,-17+i*2.6,5,.074,.084)
  }
 }
 for(let x=-44;x<49;x+=11){
  k.rod('metal',iron,[x,-5.36,-18.96],[x,.25,-18.96],.089,.046,7)
  k.rod('metal',iron,[x,.04,-18.96],[x,.08,-16.31],.048)
  k.cable('metal',ink,[x,.04,-17],[x+11,.04,-17],.25)
  if(future)tree(k,x,-5.21,-15.27,3.46,false,true)
 }
 if(!future)tram(k,-3,-5.17,-17)
 k.box('water',0x366273,-10,-10.07,-28,6,.16,99)
 for(let i=0;i<9;i++)tenement(k,(-1)**i*(27+k.random()*7),k.random()*6-4,9-i*5.7,7+k.random()*4,7,future,false)
 k.cable('iron',ink,[-12,2.91,2.45],[-4.8,2.37,-3],.66,.02)
 k.cable('iron',ink,[5.75,2.26,-4.1],[15,2,-20],1.13,.018)
 k.lod(1)
 for(let i=0;i<9;i++){
  const t=(i+1)/11
  k.box('fabric',pick(k,[0xddd4af,0xd59983,0x9aafab,0xebd2b7]),5.75+t*9.25,1.81-t*.26-4.52*t*(1-t),-4.1-t*15.9,.78,.9+k.random()*.4,.031,-.04,1.06,.08)
 }
 k.lod(0)
}
export function tram(k:Kit,x:number,y:number,z:number){
 k.box('plain',0x912f23,x,y+.82,z,6.4,1.28,2.2)
 k.box('plain',0xf3d398,x,y+1.91,z,6.38,1.27,2.18)
 for(let i=-1;i<=1;i+=2){
  k.box('window',0x294956,x+i*3.21,y+1.93,z,.065,.947,1.8)
  k.blob('light',0xffd690,x+i*3.212,y+.76,z,.15,.17,.17)
  for(let j=0;j<6;j++)k.box('window',0x385459,x-2.58+1.04*j,y+1.92,z+i*1.1,.884,.96,.029)
  k.box('gold',brass,x,y+1.33,z+i*1.12,6.39,.082,.043)
 }
 k.box('metal',0x53645a,x,y+2.63,z,6.81,.27,2.37)
 k.rod('iron',iron,[x-1.6,y+2.69,z],[x+.34,y+4.99,z],.044)
}
export function observatory(k:Kit,x:number,y:number,z:number,future:boolean){
 const radius=7.6
 k.cyl('wall',0xffdeb4,x,(y-12)*.5,z,radius,y+12,radius,38)
 for(const dy of [-3.23,-.52,-.1,3.92,4.4]){
  k.cyl('wall',0xc89b62,x,y+dy,z,radius+.33,.34,radius+.33,38)
 }
 for(let i=0;i<26;i++){
  const a=i*turn/26,X=x+Math.sin(a)*7.25,Z=z+Math.cos(a)*7.25
  if(i!==0){
   k.cyl('wall',0xffe6bc,X,y+2,Z,.293,4.14,.239,9)
   k.cyl('gold',brass,X,y+3.69,Z,.365,.185,.365,9)
   k.cyl('plain',trim,X,y+.28,Z,.4,.49,.35,9)
  }
  if(i%2===0)k.box('window',0x183744,X,y-1.885,Z,1.09,2.22,1.07,0,a)
 }
 k.cyl('metal',ink,x,y+4.32,z,7.99,.85,7.99,42)
 k.ring('light',0xffdd85,x,y+4.34,z,8.01,.058,-pi*.5,0,52)
 k.blob('copper',future?0x2d8076:0x538979,x,y+4.15,z,7.43,7.43,7.43,34)
 for(let i=0;i<16;i++){
  const a=i*turn/16
  let last:Vec=[x,y+11.68,z]
  for(let j=1;j<=10;j++){
   const t=j*pi/20,p:Vec=[x+7.51*Math.sin(t)*Math.cos(a),y+4.15+7.51*Math.cos(t),z+7.51*Math.sin(t)*Math.sin(a)]
   k.rod('gold',0xe6b167,last,p,.062,.062,5);last=p
  }
 }
 k.rod('metal',0x43362d,[x,y+7.44,z],[x+3.27,y+12.96,z+7.56],1.23,1.54,24)
 k.rod('gold',brass,[x+3.11,y+12.68,z+7.27],[x+3.4,y+13.19,z+7.82],1.64,1.67,24)
 k.blob('light',0xffea95,x+3.4,y+13.18,z+7.82,1.44,1.44,1.44,18)
 k.cyl('metal',iron,x,y+12.09,z,.58,2,.4)
 k.ring('gold',brass,x,y+13.43,z,1.48,.085,0,.16)
 k.ring('gold',brass,x,y+13.43,z,1.55,.085,.52,1.05)
 k.blob('light',0xfff1a2,x,y+13.43,z,.67,.67,.67)
}

