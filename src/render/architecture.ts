import {Kit,pi,turn,type Vec,type Tint} from './kit'
import {grass,ivy,planter,spray,tree} from './garden'
import type {Deck,Block} from '../world/plan'
import type {Paint} from './palette'

export const iron=0x30464a,brass=0xe5a453,cedar=0x7d4227,trim=0xedd4a7,ink=0x172b32,teal=0x266c67
export const rooftops=[0x85482a,0x6ba08f,0x63767b,0x4d686b,0xb86a38]
const plaster=[0xe9a76e,0xefe1c9,0xc88d74,0xf5c188,0xc8d4b8,0xe0d5c1,0xc88963]
export const pick=<T>(k:Kit,items:T[])=>items[Math.floor(k.random()*items.length)]

export function clock(k:Kit,x:number,y:number,z:number,r:number,back=false){
 const dz=back?-1:1
 k.rod('metal',iron,[x,y,z-.07*dz],[x,y,z+.03*dz],r*1.17,r*1.17,28)
 k.ring('gold',brass,x,y,z+dz*.045,r*1.055,r*.076,0,0,36)
 // The square face is inscribed inside the dark clock surround.
 k.panel('dial',0xffffff,x,y,z+dz*.065,r*1.87,r*1.87,0,back?pi:0)
 k.ring('iron',ink,x,y,z+dz*.078,r*.88,r*.05,0,0,36)
 k.blob('gold',0xfed484,x,y,z+dz*.095,r*.076,r*.076,r*.076,8)
}
export function chimney(k:Kit,x:number,y:number,z:number,w:number,h:number,d:number,tip=true) {
 k.box('brick',0xffffff,x,y+h*.48,z,w,h*.96,d)
 for(const j of [0,.82,.955]) k.box('wall',j===0?0x685949:0xd9b991,x,y+h*j+.052,z,w+.16,.135,d+.16)
 if(tip) for(const side of [-.23,.23]){
  k.cyl('plain',0x944632,x+w*side,y+h+.194,z,w*.17,.46,w*.145,10)
  k.cyl('plain',0x472e29,x+w*side,y+h+.412,z,w*.178,.087,w*.19,10)
  k.cyl('black',0x180d12,x+w*side,y+h+.46,z,w*.125,.004,w*.125,10)
 }
 k.shade(x,y,z,w*2.8,d*2.8)
}
export function skylight(k:Kit,r:Block,future:boolean){
 const {x,y,z,w,d,h}=r
 k.box('brick',0xcebba8,x,y+h*.24,z,w,h*.48,d)
 const slope=Math.atan2(h*.53,w*.5),len=Math.hypot(w*.5,h*.53)
 for(const i of [-1,1]){
  const X=x+i*w*.25,Y=y+h*.74
  k.box('window',future?0x396581:0x9dbcb7,X,Y,z,len,.048,d,0,0,-slope*i)
  for(let b=0;b<=5;b++)k.box('metal',iron,X,Y+.025,z+d*(b/5-.5),len+.065,.07,.058,0,0,-slope*i)
  if(future)for(let b=0;b<14;b++)k.box('metal',0x61929d,X,Y+.035,z+d*(b/14-.5),len,.014,.014,0,0,-slope*i)
  k.box('metal',iron,x+i*w*.5,y+h*.495,z,.081,.071,d)
 }
 k.box('copper',brass,x,y+h,z,.11,.08,d+.12)
 k.shade(x,y,z,w*1.65,d*1.65)
}
export function solar(k:Kit,x:number,y:number,z:number,w:number,d:number){
 k.box('metal',ink,x,y+.51,z,w+.08,.11,d+.08,-.24)
 k.box('window',0x26546b,x,y+.58,z,w,.06,d,-.24)
 for(let i=0;i<=6;i++)k.box('metal',0x6b92a2,x-w*.5+w*i/6,y+.62,z,.023,.023,d,-.24)
 for(let i=-3;i<=3;i++)k.box('metal',0x9ebcc0,x,y+.625+d*i*.0395,z+d*i*.162,w,.014,.019)
 for(const sign of [-1,1])k.box('metal',ink,x+sign*w*.4,y+.28,z,.079,.55,.31)
}
export function lamp(k:Kit,x:number,y:number,z:number,h=1.86,future=false) {
 k.cyl('iron',ink,x,y+h*.5,z,.039,h,.027,7)
 k.cyl('iron',iron,x,y+.18,z,.103,.38,.07,9)
 k.cyl('gold',brass,x,y+h-.045,z,.127,.072,.16,8)
 k.cyl('light',future?0xceffeb:0xffdd94,x,y+h+.123,z,.105,.29,.145,8)
 k.cyl('metal',iron,x,y+h+.312,z,.195,.134,.034,8)
 k.blob('gold',brass,x,y+h+.4,z,.043,.074,.043)
 for(let j=0;j<4;j++){
  const dx=Math.cos(pi*j/2)*.13,dz=Math.sin(pi*j/2)*.13
  k.rod('iron',ink,[x+dx*.79,y+h,z+dz*.79],[x+dx*1.12,y+h+.27,z+dz*1.12],.013,.013,5)
 }
}
export function cap(k:Kit,x:number,y:number,z:number,w:number,d:number,h:number,kind:number,details:boolean){
 const sloped=kind<=1,mat:Paint=kind===0?'clay':kind===1?'slate':kind===2?'verdigris':'copper'
 const c=sloped?0xffffff:kind===2?0xcfffea:0xb26d48
 const a=Math.atan2(h,d*.5),len=Math.hypot(d*.5,h)
 for(const i of [-1,1]){
  k.box(mat,c,x,y+h*.5,z+i*d*.25,w+.3,.17,len+.25,a*i)
  k.box('iron',iron,x,y-.044,z+i*(d*.5+.14),w+.44,.15,.15)
  if(details){
   if(!sloped) for(let j=.1;j<w;j+=.63)k.box('metal',kind===2?0x618f7a:0x75442f,x-w*.5+j,y+h*.5+.074,z+i*d*.25,.039,.096,len+.25,a*i)
   const n=Math.floor(w/3.5)
   for(let j=0;j<n;j++){
    const X=x+w*((j+.5)/n-.5),Z=z+i*d*.312,Y=y+h*.32
    k.box('wall',trim,X,Y+.28,Z,1.22,1.55,1.89)
    k.box('window',0x345056,X,Y+.328,Z+i*.953,.83,.94,.06)
    k.box('metal',iron,X,Y+.32,Z+i*1.01,.061,.98,.039)
    k.box('metal',iron,X,Y+.46,Z+i*1.018,.85,.058,.039)
    k.box('copper',0x395451,X,Y+1.12,Z,1.52,.185,2.2)
   }
  }
  const X=x+i*w*.5
  k.tri('wall',trim,[X,y,z+i*d*.5],[X,y,z-i*d*.5],[X,y+h,z],[0,0,d*.25,0,d*.125,h*.25])
 }
 k.box('copper',kind===2?0x7d9179:0x744132,x,y+h+.085,z,w+.45,.176,.24)
}
export function facade(k:Kit,x:number,y:number,z:number,w:number,d:number,c:Tint,detail:boolean,future:boolean,base=-11) {
 const h=y-base
 k.box('wall',c,x,base+h*.5,z,w,h,d)
 k.box('wall',trim,x,y-.37,z,w+.25,.32,d+.25)
 k.box('metal',iron,x,y-.13,z,w+.36,.137,d+.36)
 for(let Y=y-2.26;Y>base+.6;Y-=3.17){
  if(detail)k.box('wall',0xc2a987,x,Y-1.42,z,w+.14,.147,d+.14)
  for(const [a,b] of [[0,1],[0,-1],[1,0],[-1,0]]){
   const span=b?w:d,N=Math.max(1,Math.floor(span/2.5))
   for(let i=0;i<N;i++){
    const t=((i+.5)/N-.5)*span,X=x+a*(w*.5+.04)+b*t,Z=z+b*(d*.5+.04)+a*t
    const light=k.random()<.14
    const col=light?0xffcd83:pick(k,[0x26373c,0x354447,0x335660,0x202c31])
    k.box(light?'light':detail?'window':'plain',col,X,Y,Z,b?1.18:.09,1.89,a?1.18:.09)
    if(!detail)continue
    for(const j of [-1,1]){
     k.box('wall',trim,X+b*j*.62,Y,Z+a*j*.62,b?.108:.17,2.08,a?.108:.17)
     k.box('wall',j>0?trim:0xc2a584,X+a*.055,Y+j*.996,Z+b*.055,b?1.51:.28,.14,a?1.51:.28)
    }
    k.box('plain',0xbaa890,X+a*.066,Y,Z+b*.066,b?.059:.06,1.9,a?.059:.06)
    k.box('plain',0xbaa890,X+a*.066,Y+.34,Z+b*.066,b?1.2:.06,.063,a?1.2:.06)
    if(k.random()<(future?.37:.11)){
     k.box('plain',0x744534,X+a*.23,Y-.81,Z+b*.23,b?1.43:.41,.345,a?1.43:.41)
     spray(k,X+a*.34,Y-.51,Z+b*.34,.35,18)
    }
   }
  }
 }
 if(detail) for(const i of [-1,1])for(const j of [-1,1]){
  k.cyl('metal',0x724935,x+i*(w*.5+.11),base+h*.5,z+j*(d*.5-.3),.074,h,.074,6)
  if(future)ivy(k,x+i*(w*.5+.17),y,z+j*(d*.5-.8),1+k.random()*4)
 }
}
export function tenement(k:Kit,x:number,y:number,z:number,w:number,d:number,future:boolean,detail=true) {
 facade(k,x,y,z,w,d,pick(k,plaster),detail,future)
 if(future&&k.random()>.51) {
  k.box('grass',0x9eda75,x,y,z,w+.1,.17,d+.1)
  if(detail)solar(k,x-w*.21,y,z+.72,3.8,2.3)
  tree(k,x+w*.24,y,z-.48,3+k.random()*5,false,true)
  if(detail){grass(k,x,y+.02,z+d*.46,w,.7,180);ivy(k,x,y,z+d*.51,4.76)}
 } else {
  const h=d*(.205+.16*k.random())
  cap(k,x,y,z,w,d,h,Math.floor(k.random()*4),detail)
  if(detail)chimney(k,x+w*.3,y+h*.54,z-d*.22,1.11,h*.61+1.6,.89)
 }
}
export function tower(k:Kit,x:number,y:number,z:number,r:number,h:number,clockface=false) {
 k.box('brick',0xf9d2bc,x,y+h*.5,z,r*2,h,r*2)
 k.box('wall',trim,x,y+h-r,z,r*2.15,r*2.1,r*2.15)
 for(const level of [0,.54,1])k.box('wall',trim,x,y+h*level,z,r*2.38,.26,r*2.38)
 for(const i of [-1,1])for(const j of [-1,1]){
  k.box('wall',0xd8bd94,x+i*r*.93,y+h*.5,z+j*r*.93,r*.22,h,r*.22)
  k.cyl('gold',brass,x+i*r,y+h+.49,z+j*r,.114,1.25,0,6)
 }
 if(clockface){clock(k,x,y+h-r,z+r*1.09,r*.8);clock(k,x,y+h-r,z-r*1.09,r*.8,true)}
 k.cyl('copper',0x37786c,x,y+h+r*.7,z,r*1.73,r*1.53,r*.85,4)
 k.blob('copper',0x548379,x,y+h+r*1.54,z,r*.86,r,r*.86,12)
 k.cyl('gold',brass,x,y+h+r*2.84,z,r*.25,r*1.72,.02,8)
 k.blob('gold',0xfad184,x,y+h+r*3.7,z,.14,.14,.14)
}
export function roof(k:Kit,r:Deck,future:boolean){
 const {x,y,z,w,d,id}=r
 facade(k,x,y-.095,z,w,d,pick(k,plaster),true,future)
 const mat:Paint=r.surface==='wood'?'plank':r.surface==='leaf'?'grass':r.surface==='metal'?'verdigris':r.id==='atelier'?'stone':'paving'
 k.box(mat,0xf8eade,x,y-.112,z,w,.224,d)
 for(const i of [-1,1]){
  k.box('wall',trim,x+i*(w*.5-.1),y-.07,z,.26,.18,d+.01)
  k.box('wall',trim,x,y-.07,z+i*(d*.5-.1),w-.3,.18,.26)
 }
 k.lod(1)
 for(let i=0;i<14;i++){
  const X=x+(k.random()-.5)*(w-.32),Z=z+(k.random()-.5)*(d-.32)
  k.shade(X,y,Z,k.random()*1.6+.1,k.random()*.8+.1)
  if(i%3===0)k.blob('wet',0x92b5b6,X,y+.003,Z,k.random()*1.44,.002,k.random()*.62,12)
 }
 if(future)for(let i=0;i<11;i++){
  const X=x+(k.random()-.5)*w,Z=z+(k.random()-.5)*d
  grass(k,X,y,Z,.7,.5,16)
 }
 k.lod(0)
}

