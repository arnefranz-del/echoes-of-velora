import {add,at,dist,grown,has,living,other,type Position,type Save,type Text} from './types'
import {stations} from '../world/plan'
export type Interaction=Position & {id:string,action:Text,kind:'shift'|'relic'|'puzzle',range:number}
export type Outcome={line:Text,sound:'solve'|'discovery'|'nudge'|'take'|'shift'|'water'|'bell'|'finale'|'purr',note?:number}
export type Relic=Position & { id:string,era:1926|2126,title:Text,detail:Text,require?:(s:Save)=>boolean }
export const relics:Relic[]=[
 {id:'watch',era:1926,...at(-1.65,0,4.2),title:['Die Taschenuhr','The pocket watch'],detail:['Ein winziges Haar hält den Zeiger fest.','A tiny hair has caught the hand.']},
 {id:'nests',era:2126,...at(-5.65,.36,-8.65),title:['Ein weiches Nest','A soft nest'],detail:['Zwischen den Zweigen glänzt ein Zahnrad.','A cog glints between the twigs.']},
]
export function interactions(s:Save):Interaction[]{
 const all:Interaction[]=[]
 function put(id:string,p:Position,action:Text,range=1.42,kind:Interaction['kind']='puzzle'){all.push({...p,id,kind,action,range})}
 for(const a of stations) put(a.id,a,living(s)?['Zurück nach 1926','Return to 1926']:['Ins Jahr 2126','Cross to 2126'],1.32,'shift')
 if(living(s)){
  if(!grown(s))put('gap',at(.8,.36,-11.55),['Kübel beschnuppern','Sniff the planter'],1.72)
 } else {
  if(!has(s,'seed'))put('seed',at(1.42,.36,-11.33),['Samen anstupsen','Nudge the seeds'],1.6)
  if(!has(s,'water'))put('water',at(4.62,.36,-11.05),['Regenrinne kippen','Tip the gutter'],1.65)
 }
 // MORE_ACTIONS
 for(const a of relics)if(a.era===s.era&&!s.found.includes(a.id)&&(!a.require||a.require(s)))put(a.id,a,a.title,1.26,'relic')
 return all
}
export function nearby(all:Interaction[],p:Position) {
 let best,score=Infinity
 for(const a of all){
  const r=dist(p,a)
  if(Math.abs(p.y-a.y)<.8 && r<=a.range&&r<score){score=r;best=a}
 }
 return best
}
export const ok=(de:string,en:string,sound:Outcome['sound']='nudge',note?:number):Outcome=>({line:[de,en],sound,note})
export function interact(s:Save,id:string,p:Position):Outcome|undefined{
 const a=interactions(s).find(i=>i.id===id)
 if(!a||dist(a,p)>a.range||Math.abs(a.y-p.y)>.8)return
 if(a.kind==='shift'){
  s.era=other(s.era);if(!s.visited.includes(id))s.visited.push(id)
  return ok(String(s.era),String(s.era),'shift')
 }
 if(a.kind==='relic'){
  const r=relics.find(i=>i.id===id)!
  s.found.push(r.id)
  return {line:r.detail,sound:'discovery'}
 }
 switch(id){
  case 'gap':add(s,'gap');return ok('Eine Wurzelspur. Hier hätte ein Baum stehen können.','A root mark. A tree could have grown here.','purr')
  case 'seed':
   if(!has(s,'gap'))return ok('Im Wasser bewegt sich ein fremdes Gesicht.','Another face stirs in the water.')
   add(s,'seed');return ok('Ein Samenkorn landet in der Erde.','One seed tumbles into the soil.')
  case 'water':
   if(!has(s,'seed'))return ok('Erst die Samen.','Seeds first.')
   add(s,'water');return ok('Das erste Blatt. Wie groß wird es wohl?','The first leaf. How tall will it grow?','water')
  // MORE_RULES
 }
}
export function target(s:Save,p:Position):[string,Text]{
 if(!has(s,'gap')){
  if(living(s))return ['gap',['Untersuche den Kübel an der Dachkante.','Inspect the planter at the roof edge.']]
  if(p.z>0)return ['well',['Durchs offene Fenster.','Slip through the open window.']]
  return ['well',['Sieh in die Mondschale.','Look into the moon basin.']]
 }
 if(!grown(s)){
  if(living(s))return ['well',['Kehre zur Mondschale zurück.','Return to the moon basin.']]
  if(!has(s,'seed'))return ['seed',['Stupse die Samen in den Kübel.','Nudge the seeds into the planter.']]
  return ['water',['Wo fließt der Regen hin?','Where does the rain go?']]
 }
 if(s.era===1926&&p.z> -17)return ['well',['Gib dem Baum zweihundert Jahre.','Give the tree two hundred years.']]
 if(p.z> -21)return ['market',['Balanciere über den Ast.','Balance along the branch.']]
 // MORE_TARGETS
 return ['market',['Folge dem Licht der Sternwarte.','Follow the light of the observatory.']]
}
