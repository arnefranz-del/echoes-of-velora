import type {Props} from './props'
import {Kit,pi,turn} from './kit'
import {iron,brass,cedar,trim,ink,teal,clock,cap,lamp,workshopFront} from './architecture'
import {planter,ivy} from './garden'
import type {Block} from '../world/plan'
export function gear(k:Kit,x:number,y:number,z:number,r:number,n=16,flipped=false){
 const color=flipped?0xac6840:brass
 k.ring('gold',color,x,y,z,r*.84,r*.079,0,0,n*2)
 k.ring('metal',color,x,y,z,r*.24,r*.09,0,0,n)
 for(let i=0;i<n;i++){
  const a=turn*i/n
  k.box('gold',color,x+r*Math.cos(a)*.938,y+r*Math.sin(a)*.938,z,r*.205,r*.154,.05,0,0,a)
  if(i%4===0)k.rod('gold',color,[x+Math.cos(a)*r*.23,y+Math.sin(a)*r*.23,z],[x+Math.cos(a)*r*.81,y+Math.sin(a)*r*.81,z],.05*r,.041*r,5)
 }
}
export function workshop(k:Kit,blocks:Block[],future:boolean,props:Props){
 for(const r of blocks){
  const {x,y,z,w,d,h}=r
  if(z<0||z>10||Math.abs(x)>4.01)continue
  if(['wall','facade','lintel','ceiling'].includes(r.tag)){
   k.box(r.tag==='ceiling'?'plank':'wall',future?0x9eb3a4:0xd9a970,x,y+h*.5,z,w,h,d)
   if(r.tag==='facade') {
    for(let i=0;i<8;i++){
     k.box('plank',0x945836,x-w*.5+(i+.5)*w/8,.49,.21,w/8-.012,1.08,.087)
    }
    k.box('plank',0xbd8b60,x,1.06,.22,w,.086,.154)
   }
  }
 }
 workshopFront(k,future)
 cap(k,0,4.87,5,8.48,10.48,2.1,future?2:1,true)
 for(const i of [-1,1]){
  const X=i*1.072
  k.box('plank',0x906042,X,1.35,0,.137,2.47,.56)
  k.box('plain',brass,X+i*.086,1.37,.296,.045,2.4,.067)
  for(const z of [.33,-.33])k.box('metal',0x514333,X,1.68,z,.057,2.06,.052)
  k.box('plank',0xad7543,i*3.79,1.27,5,.22,2.58,9.82)
  for(let j=0;j<4;j++) k.box('plank',0x825132,i*3.74,2.36,1.17+j*2.56,.36,4.7,.26)
  // Two open glazed leaves splay towards the rooftops.
  const A=i*.96,X0=X+.36*i
  k.box('glass',0xa3d5d9,X0,1.44,-.661,1.06,2.04,.04,0,A*i*i)
  for(const v of [-1,0,1]){
   k.box('plank',0x975839,X0+.29*v,1.44,-.661-.43*i*v,.061,2.06,.08,0,A)
   k.box('plank',0xb17444,X0,1.44+v,-.661,1.13,.076,.085,0,A)
  }
  for(const h of [.41,1.89,2.35]){
   k.cyl('gold',brass,X, h,-.263,.043,.157)
  }
  for(const j of [0,1,2])k.box('plank',0x965129,i*3.16,4.33,1.4+j*3,1.33,.32,.25,0,0,i*.7)
 }
 for(let i=0;i<5;i++)k.box('plank',0xa46744,0,4.42,.38+i*2.32,7.92,.34,.29)
 k.box('plank',0xb07842,0,2.52,0,2.46,.162,.67)
 k.box('plank',0x855239,0,.241,.15,2.48,.21,.76)
 k.box('plank',0xa77457,0,.094,.92,2.33,.16,.9)
 for(const i of [-1,1])k.box('plank',0xb68556,i*2.46,2.63,.24,2.78,.153,.17)
 // Shelves of clock cases, ledgers and brass components
 for(let j=0;j<5;j++){
  const y=.32+j*.66
  if(!props.has('shelf'))k.box('plank',0xdd9d6d,3.2,y,4.5,1.13,.096,6.93)
  for(let i=0;i<7;i++){
   const Z=1.6+i*.943
   if(props.has('shelf') && props.has('books')&&((j===0&&i>=2&&i<=4)||(j===2&&i>=5)))continue
   if((i+j)%3===0){
    k.box('plank',0x935236,3.14,y+.265,Z,.68,.43,.815)
    k.box('gold',brass,2.79,y+.27,Z,.026,.097,.325)
    k.box('metal',iron,2.755,y+.225,Z,.052,.044,.21)
   }else if((i+j)%3===1){
    for(let t=0;t<6;t++){
     const H=.29+k.random()*.23,X=3.085+k.random()*.09
     k.box('plain',[0x6a2c20,0x293f3c,0x813e34,0xbc8253,0x44332f,0x875032][t],X,y+.053+H*.5,Z-.3+t*.12,.43,H,.112)
     for(const yy of [.103,H-.026])k.box('gold',0xcfa45e,X-.219,y+yy,Z-.3+t*.12,.013,.018,.099)
    }
   }else{
    for(let t=0;t<3;t++){
     const H=.12+k.random()*.31
     k.cyl('metal',t===0?0xc39561:iron,3.09,y+H*.5+.054,Z-.28+t*.273,.12,H,.138,12)
     k.cyl('gold',brass,3.09,y+H+.074,Z-.28+t*.273,.145,.05)
    }
   }
  }
 }
 if(!props.has('shelf'))for(const z of [1.01,3.01,5.62,7.95])k.box('plank',0xb48c61,3.25,1.68,z,.96,3.36,.147)
 // Deep drawer units under a thick worktop
 k.box('plank',0xe8c08b,-2.974,.973,3.54,1.68,.189,5.14)
 if(!props.has('drawer'))for(const Z of [1.82,5.21]){
  k.box('plank',0x9b5932,-2.96,.435,Z,1.4,.89,1.51)
  for(let i=0;i<4;i++){
   k.box('plank',0xc28954,-2.246,.143+i*.198,Z,.1,.181,1.382)
   k.rod('gold',brass,[-2.2,.15+i*.198,Z],[-2.127,.15+i*.198,Z],.034,.052,9)
  }
 }
 for(let i=0;i<30;i++){
  const x=-2.37-k.random(),z=1.36+k.random()*4.32
  if(i%3)k.ring('gold',brass,x,1.088,z,.065+.08*k.random(),.017)
  else k.cyl('metal',0xa5723b,x,1.217,z,.111,.29,.12,10)
 }
 if(!props.has('regulator')){
 k.box('plain',0xa5713e,-2.93,1.44,7.83,1.24,2.88,.97)
 k.box('plank',0x6d3823,-2.93,1.45,7.34,1.01,2.66,.08)
 k.box('window',0x364043,-2.93,.984,7.284,.75,1.377,.053)
 k.box('gold',brass,-2.93,1.131,7.24,.058,1.19,.065)
 k.blob('gold',brass,-2.93,.568,7.208,.225,.225,.063)
 clock(k,-2.93,2.27,7.25,.482,true)
 }
 if(!props.has('case')){
 k.box('plank',0xd9af7a,2.18,.34,8.35,1.54,.68,.95)
 for(const x of [1.64,2.71])k.box('iron',ink,x,.37,8.35,.15,.72,.993)
 }
 clock(k,-2.55,1.868,.32,.614)
 clock(k,1.96,1.88,.327,.446)
 clock(k,2.99,2.22,.325,.28)
 clock(k,.27,3.463,.31,.674)
 for(const i of [-1,1])gear(k,i*1.63,3.46,.38,.55,16,i<0)
 gear(k,-1.62,1.576,.33,.31,12)
 gear(k,2.95,1.47,.33,.325,12,true)
 if(!props.has('lamp')){
 k.cyl('metal',iron,-2.706,1.15,1.7,.31,.086)
 k.rod('copper',brass,[-2.706,1.15,1.7],[-2.706,2.09,1.66],.046)
 k.rod('copper',brass,[-2.706,2.09,1.66],[-2.08,1.94,1.77],.046)
 k.cyl('metal',teal,-2.08,1.854,1.77,.346,.239,.116)
 k.blob('light',0xffd697,-2.08,1.728,1.77,.177,.125,.177)
 }
 for(let n=0;n<3;n++) {
  k.cyl('metal',iron,-2.01+n*2.01,3.98,5,.018,1.19)
  k.cyl('copper',0x86422e,-2.01+n*2.01,3.39,5,.394,.32,.09)
  k.blob('light',0xffda8c,-2.01+n*2.01,3.2,5,.164,.129,.164)
 }
 k.box('rug',0xffdbc2,0,.009,5.96,3.75,.018,3.19)
 for(let i=0;i<4;i++){
  const c=i%2?0xa95943:0xd99f66
  for(const j of [-1,1]){
   k.box('fabric',c,(1.82-i*.064)*j,.023,5.96,.027,.003,3.13-i*.128)
   k.box('fabric',c,0,.023,5.96+(1.54-i*.064)*j,3.65-i*.128,.003,.026)
  }
 }
 k.ring('fabric',0xf3cb8c,0,.022,5.96,.67,.009)
 for(let i=0;i<12;i++){
  const a=i/12*turn
  k.panel('fabric',0xc28961,Math.cos(a)*.786,.026,5.96+Math.sin(a)*.786,.09,.09,-pi/2,-a+pi*.25)
 }
 k.shade(-2.87,.01,3.58,3.56,6.86)
 k.shade(3,.01,4.55,3.33,9.6)
 for(let j=0;j<2;j++) {
  if(!props.has('bush')||j===0)planter(k,1.86+j*.47,0,.79+j*.48,.25,true)
  if(future)ivy(k,1.82+j*.22,4.32,.42,3.27)
 }
}
