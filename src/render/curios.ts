import type { Relic } from '../core/story'
import { Kit,pi,turn,type Vec } from './kit'
import { brass,ink,iron,teal } from './architecture'

/** These are memories the cat notices. The bird's home, chimes and plants
 * remain in the world once discovered. The journal keeps their impressions. */
export function curio(k:Kit,a:Relic){
 const {x,y,z}=a
 const p=(u:number,h:number,v:number):Vec=>[x+u,y+h,z+v]
 const lamp=(u:number,h:number,v:number,r:number)=>k.blob('light',0xffe6aa,...p(u,h,v),r,r,r,6)
 k.shade(x,y,z,.82,.82)
 switch(a.id){
 case 'watch':{
  k.cyl('gold',brass,x,y+.056,z,.133,.067,.144,20)
  k.panel('dial',0xffffff,x,y+.093,z,.207,.207)
  k.ring('gold',brass,x,y+.099,z,.132,.013)
  k.ring('gold',brass,x+.17,y+.05,z,.038,.0095)
  for(let i=0;i<21;i++)k.ring('gold',brass,x+.21+Math.sin(i*.27)*.11,y+.023,z+i*.021,.017,.007,-pi/2+i%2*.84,0,7)
  break
 }
 case 'nests':{
  k.cyl('bark',0x896249,x,y+.053,z,.21,.103,.288,12)
  for(let j=0;j<8;j++)k.ring('plank',0xefbc73,x,y+.1+j*.018,z,.28+k.random()*.09,.03,-pi*.5+k.random()*.25,k.random()*pi,10)
  for(let i=0;i<18;i++){
   const a=turn*i/18,b=a+.93
   k.rod('plank',i%3?0xb8874a:0xdfb57b,p(.378*Math.sin(a),.252,.378*Math.cos(a)),p(.314*Math.sin(b),.174,.314*Math.cos(b)),.012,.003,4)
  }
  for(let j=0;j<3;j++){
   const X=x+.131*Math.cos(j*2.08),Z=z+.134*Math.sin(j*2.08)
   k.blob('plain',0xcde1c7,X,y+.203,Z,.088,.116,.084,13,.4,j*.8)
   for(let i=0;i<6;i++)k.blob('plain',0x847055,X+k.random()*.04,y+.312-i*.003,Z+.01*i,.008,.007,.008,5)
  }
  const X=x+.095,Z=z+.264
  k.ring('gold',brass,X,y+.258,Z,.091,.022)
  for(let i=0;i<13;i++){
   const a=i/13*turn
   k.box('gold',brass,X+Math.sin(a)*.11,y+.258,Z+Math.cos(a)*.11,.019,.027,.039,0,a)
  }
  break
 }
 case 'chimes':{
  // Five small pipes hang from the bar on the gable, each tuned to a different length.
  for(let j=0;j<5;j++){
   const X=-23.95+j*.28,Y=3.324+j*.03,Z=-2.64
   const h=.68-j*.085
   k.rod('metal',iron,[X,4.114,Z],[X,Y,Z],.009,.007,4)
   k.cyl('gold',j%2?0xaacccd:brass,X,Y-h*.5,Z,.057,h,.057,12)
   for(const H of [Y-.056,Y-h+.032])k.ring('copper',brass,X,H,Z,.057,.009)
   k.cyl('plain',ink,X,Y-h-.002,Z,.044,.005,.044,9)
   k.rod('metal',ink,[X,Y-h,Z],[X,Y-h-.119,Z],.006)
   k.blob('gold',brass,X,Y-h-.125,Z,.045,.071,.044)
  }
  k.rod('metal',iron,[-23.392,3.83,-2.681],p(-.041,.578,.163),.008)
  k.ring('gold',brass,...p(-.041,.53,.163),.08,.014,0)
  k.box('linen',0xb23b21,...p(-.041,.353,.176),.097,.25,.016,.06,-.25)
  break
 }
 case 'feather':{
  const quill=(u:number,d=0):Vec=>p((u-.5)*.49+d*.83,.028+.185*u**2,.345-u*.72+d*.56)
  for(let j=1;j<=27;j++){
   const u=j/27,v=(j-1)/27
   k.rod('plain',0xf3dec2,quill(v),quill(u),.012*(1-v)+.002,.007*(1-v)+.002,6)
   if(j<5)continue
   for(const sign of [-1,1]){
    const width=sign*(.073+.042*sign*.46)*Math.sin(pi*(v-.13)/.87)**.58
    const a=quill(v),b=quill(u),c=quill(Math.min(1,u+.088),width),d=quill(Math.min(1,v+.077),width*.91)
    const color=j<10?0xe9e0ca:j>21?0x558aa3:0x233d61
    k.tri('fabric',color,a,b,c);k.tri('fabric',color,c,d,a)
   }
  }
  break
 }
 case 'lace':{
  // A spool, a loose end and the unfinished cuff on two crossed needles.
  k.cyl('plank',0xe8c08a,x,y+.167,z,.061,.302,.061,12)
  for(const h of [.027,.317])k.cyl('plank',0xdead6b,x,y+h,z,.124,.046,.124,20)
  for(let i=0;i<18;i++)k.ring('fabric',i%3?0x256fa2:0x3e92c5,x,y+.057+i*.014,z,.094,.013,-pi/2+.065*Math.sin(i),0,17)
  let last=p(.071,.117,.052)
  for(let i=0;i<=26;i++){
   const u=i/26,b=p(.044+u*.396+.097*Math.sin(u*turn*1.5),.016+.09*(1-u)**10,.065+u*.318)
   k.rod('fabric',0x2d87c7,last,b,.007,.007,4,true);last=b
  }
  for(const sign of [-1,1]){
   k.rod('plank',0xe8c28c,p(.238,.044,.322+.21*sign),p(.703,.086,.313-.21*sign),.006,.014)
   k.blob('plank',0xc78544,...p(.703,.086,.313-.21*sign),.022,.022,.022)
  }
  for(let i=0;i<14;i++)k.blob('linen',i===4||i===6?0xffe3ab:0x2279a8,...p(.441,.035,.28+i*.019),.092,.026,.024)
  break
 }
 case 'fig':{
  k.cyl('plain',0xd8d6ba,...p(0,.034,0),.193,.061,.323,32)
  k.ring('plain',0xffffe2,...p(0,.067,0),.309,.019)
  k.ring('plain',0x29435e,...p(0,.072,0),.273,.007)
  const core=p(.032,.174,.017)
  k.blob('plain',0x5c345a,...core,.132,.135,.129,14)
  k.cyl('plain',0x664561,...p(.032,.311,.017),.107,.145,.028,13)
  k.rod('plank',0x98714a,p(.032,.373,.017),p(.052,.415,.021),.021,.009)
  for(let j=0;j<7;j++){
   const a=turn*j/7
   k.rod('plain',0x81586b,p(.032+.132*Math.cos(a),.17,.017+.132*Math.sin(a)),p(.032+.032*Math.cos(a),.38,.017+.032*Math.sin(a)),.005,.003,5)
  }
  k.blob('plain',0x85394c,...p(-.134,.107,.099),.105,.056,.117,14)
  k.blob('plain',0xf8cf9b,...p(-.134,.138,.099),.1,.035,.104,14)
  k.blob('plain',0xea6654,...p(-.134,.153,.099),.087,.026,.093,14)
  for(let j=0;j<25;j++)lamp(-.134+k.random()*.113-.056,.178,.099+k.random()*.11-.055,.005)
  break
 }
 case 'ticket':{
  k.box('plank',0x8c4c30,...p(0,.047,0),.593,.092,.408,0,.25)
  k.box('fabric',0xe8c687,...p(0,.102,0),.578,.023,.386,0,.25)
  k.box('linen',0x2a5c60,...p(0,.143,.019),.53,.042,.382,0,.19)
  k.box('plain',0xffebbc,...p(.062,.177,.051),.521,.014,.196,0,-.209)
  k.panel('fare',0xffffff,...p(.062,.186,.051),.502,.155,-pi/2,-.209)
  for(let i=0;i<4;i++)k.cyl('plain',0x694839,...p(.268+i*.009,.187,.024-i*.035),.009,.004,.009,7)
  break
 }
 case 'boat':{
  for(const sign of [-1,1]){
   const A=p(-.35,.043,0),B=p(.35,.043,0),C=p(.494,.242,0),D=p(-.494,.242,0)
   const M=p(0,.171,.143*sign),L=p(-.302,.041,.093*sign),R=p(.302,.041,.093*sign)
   const paper=sign===1?0xf9dcac:0xe9c086
   k.tri('fabric',paper,L,R,M);k.tri('fabric',paper,L,M,D);k.tri('fabric',paper,M,R,C)
   k.tri('fabric',0xf0cd91,L,D,A);k.tri('fabric',0xf0cd91,R,B,C)
   k.tri('fabric',0xffedc4,p(-.31,.121,.043*sign),p(0,.442,0),p(.31,.121,.043*sign))
   k.rod('plain',0x994937,M,C,.006,.003,4)
   k.rod('plain',0x994937,D,M,.003,.006,4)
   k.rod('plain',0xe1b87c,A,L,.027,.012,4);k.rod('plain',0xe1b87c,B,R,.027,.012,4)
  }
  break
 }

case 'rain':{
  k.cyl('copper',0x815b3d,...p(0,.045,0),.228,.09,.19,21)
  k.cyl('copper',teal,...p(0,.128,0),.174,.122,.337,28)
  k.cyl('water',0xbadad2,...p(0,.188,0),.32,.014,.32,30)
  k.ring('gold',brass,...p(0,.196,0),.328,.018,-pi/2,0,24)
  k.rod('copper',teal,p(.249,.13,-.154),p(.249,.873,-.154),.027)
  k.rod('copper',teal,p(.249,.866,-.154),p(0,.781,0),.045,.032)
  k.cyl('gold',brass,...p(0,.773,0),.046,.078,.055,12)
  k.blob('wet',0xb9fbff,...p(0,.706,0),.03,.049,.03)
  for(const r of [.095,.156,.23])k.ring('wet',0xa7cddd,...p(0,.205,0),r,.006)
  break
 }
 case 'orchid':{
  k.cyl('clay',0x7d4838,...p(0,.156,0),.137,.278,.186,17)
  k.cyl('plank',0x352215,...p(0,.291,0),.182,.025,.184,19)
  k.ring('copper',brass,...p(0,.28,0),.188,.02)
  const stem=(t:number)=>p(-.197*Math.sin(t*3.67),.301+t*.595,-.089*Math.sin(t*4.4))
  for(let i=0;i<11;i++)k.rod('plain',0x658442,stem(i/11),stem((i+1)/11),.012,.011,5)
  for(let i=0;i<6;i++){
   const a=turn*i/6
   k.blob('plain',0x447542,...p(.148*Math.sin(a),.378,.148*Math.cos(a)),.067,.043,.211,8,-.321,a)
  }
  for(const t of [.596,.819,1]){
   const [u,h,v]=stem(t)
   for(let i=0;i<5;i++){
    const a=turn*i/5
    k.blob('plain',i===0?0xffbe53:0xffe6bc,u+.075*Math.sin(a),h+.066*Math.cos(a),v,.064,.082,.022,10,-.18,.06,-a)
   }
   k.blob('plain',0xf0a42c,u,h-.031,v+.036,.055,.083,.045)
   k.blob('light',0xffe681,u,h,v+.086,.031,.024,.021)
  }
  break
 }
 case 'letter':{
  k.box('linen',0xf0d4a2,...p(0,.039,0),.619,.064,.413,0,-.06)
  k.box('plain',0xffedc1,...p(0,.084,.013),.63,.023,.386)
  k.tri('fabric',0xfae0ab,p(-.31,.097,-.177),p(0,.119,.056),p(.31,.097,-.177))
  for(const sx of [-1,1])k.rod('plank',0xb29666,p(.31*sx,.097,-.177),p(0,.119,.056),.005)
  k.cyl('plain',0x992d21,...p(0,.129,.054),.084,.023,.079,12)
  k.ring('plain',0xd45532,...p(0,.145,.054),.062,.008)
  k.cyl('gold',brass,...p(0,.145,.054),.018,.006,.02,6)
  k.ring('metal',iron,...p(-.229,.115,.173),.066,.009,-pi/2,.27)
  k.rod('metal',iron,p(-.198,.115,.211),p(-.097,.105,.398),.012)
  for(let i=0;i<2;i++)k.rod('metal',iron,p(-.101-i*.011,.105,.39-i*.026),p(-.056-i*.011,.105,.365-i*.026),.009)
  break
 }
 case 'moth':{
  const c=0xe5edbf
  k.rod('plank',0xf9eccd,p(0,.065,-.127),p(0,.051,.157),.036,.017,9)
  for(const sign of [-1,1]){
   k.blob('plain',c,...p(.132*sign,.126,-.065),.167,.026,.097,14,.18,.232*sign,.453*sign)
   k.blob('plain',0xc7d4a3,...p(.111*sign,.121,.052),.129,.018,.112,14,.135,-.243*sign,.394*sign)
   k.rod('plain',0xcad09d,p(.132*sign,.092,.093),p(.16*sign,.054,.31),.057,.006,8)
   k.blob('plain',0x515e4d,...p(.159*sign,.157,-.059),.044,.009,.048,12,0,0,.456*sign)
   k.blob('plain',0xaa7b35,...p(.159*sign,.162,-.059),.032,.009,.033,12,0,0,.456*sign)
   lamp(.158*sign,.176,-.059,.015)
   k.rod('plank',0x6a4830,p(.019*sign,.068,-.117),p(.068*sign,.159,-.212),.006,.002,5)
  }
  break
 }
 case 'weight':{
  k.cyl('metal',0x9b713b,...p(0,.114,0),.243,.211,.216,18)
  k.cyl('gold',0xd69c46,...p(0,.237,0),.218,.059,.212,20)
  for(const h of [.031,.087,.227])k.ring('gold',brass,...p(0,h,0),h<.1?.237:.212,.017)
  k.ring('gold',brass,...p(0,.272,0),.176,.009)
  k.blob('metal',0x62412d,...p(0,.267,.043),.069,.004,.056,14)
  for(let i=0;i<4;i++){
   const t=(i-1.5)*.546
   k.blob('metal',0x694831,...p(.132*Math.sin(t),.267,.046-.137*Math.cos(t)),.023,.004,.032,10,0,-t)
  }
  for(let i=0;i<9;i++)k.ring('iron',ink,...p(-.218-i*.059,.049,.142*Math.sin(i*.281)),.047,.012,i%2?0:-pi*.5,0,9)
  break
 }
 case 'meteor':{
  // A splinter of night caught inside a glass sphere.
  k.cyl('verdigris',teal,...p(0,.092,0),.194,.164,.124,15)
  k.ring('gold',brass,...p(0,.17,0),.168,.021)
  k.blob('glass',0x6593a5,...p(0,.346,0),.233,.233,.233,24)
  k.ring('gold',0xe8c289,...p(0,.346,0),.254,.009,1.23,.69)
  k.ring('copper',brass,...p(0,.346,0),.25,.011,.201,-.537)
  k.rod('light',0xffbd51,p(-.173,.46,0),p(.12,.269,.046),.004,.026,8)
  lamp(.12,.269,.046,.039)
  for(let i=0;i<35;i++)lamp(k.random()*.302-.151,.23+k.random()*.241,k.random()*.22-.11,.004+k.random()*.007)
  break
 }
 case 'twins':{
  k.box('plank',0x754427,...p(0,.039,0),.843,.071,.561)
  k.box('fabric',0x1d394e,...p(0,.077,0),.776,.023,.507)
  k.ring('gold',brass,...p(0,.092,0),.227,.004)
  for(let i=0;i<38;i++)lamp(k.random()*.71-.355,.094,k.random()*.456-.228,.004)
  for(const side of [-1,1]){
   const stars=[[.11,-.165],[.16,-.05],[.073,.022],[.112,.105],[.227,.178]]
   const mark=(j:number)=>p(side*stars[j][0],.099,stars[j][1]+side*.023)
   for(let j=0;j<stars.length;j++){
    const A=mark(j)
    if(j)k.rod('gold',brass,mark(j-1),A,.005,.005,5)
    k.rod('metal',iron,A,[A[0],A[1]+.045,A[2]],.006,.004,6)
    k.blob('light',side===1?0xffda86:0xbcedff,A[0],A[1]+.045,A[2],.013,.014,.013)
   }
  }
  break
 }
 default: throw Error('Missing archive miniature '+a.id)
 }
}

