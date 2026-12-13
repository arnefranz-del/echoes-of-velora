/** A route through the shipped UI. The only read from the app is veloraStatus(). */
import { strict as assert } from 'node:assert'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import {firefox,chromium} from 'playwright'
const cfg=process.env
const site=cfg.SITE||'http://127.0.0.1:4173'
const url=new URL('/play/',site)
const dir=cfg.RECORD||''
if(dir)await mkdir(dir,{recursive:true})
const settings={headless:true}
const browser=cfg.CHROME?await chromium.launch({...settings,channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']}):await firefox.launch(settings)
const page=await browser.newPage({viewport:{width:Number(cfg.W||1080),height:Number(cfg.H||608)}})
page.setDefaultTimeout(45000)
const errors=[],issues=[],steps=[],resources=new Set(),started=Date.now()
page.on('pageerror',e=>errors.push(String(e)))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
page.on('response',r=>{
 const resource=new URL(r.url())
 if(r.status()>=400)issues.push([r.status(),resource.pathname])
 if(resource.host===url.host)resources.add(resource.pathname)
})
page.on('requestfailed',r=>{if(!r.failure()?.errorText.includes('ABORT'))issues.push([r.failure()?.errorText,new URL(r.url()).pathname])})
const read=()=>page.evaluate(()=>window.veloraStatus())
const down=key=>page.keyboard.down(key),up=key=>page.keyboard.up(key),press=key=>page.keyboard.press(key)
const wait=async (test,arg,timeout=45000)=>{const ticket=await page.waitForFunction(test,arg,{timeout});await ticket.dispose()}
const mode=state=>wait(m=>window.veloraStatus?.().mode===m,state,90000)
const snap=async label=>{
 if(dir)await page.screenshot({path:path.join(dir,label+'.jpg'),quality:95})
 const s=await read(),p=s.position
 assert.equal(s.issue,undefined,'Local save error')
 assert.deepEqual(s.warnings,[],'Load warnings')
 const item={step:label,seconds:(Date.now()-started)/1000,era:s.save?.era,district:s.district,
  at:p?[p.x,p.y,p.z].map(n=>Number(n.toFixed(2))):null,flags:s.save?.flags,found:s.save?.found,metrics:s.metrics,frames:s.frames}
 steps.push(item)
 console.log(label,item.seconds,item.era,item.at,s.selected||'',s.audio)
 return s
}
const idle=()=>wait(()=>{const s=window.veloraStatus();return s.onGround&&Math.hypot(s.velocity[0],s.velocity[2])<.045&&s.shift===0},null,15000)
async function axis(prop,to,{slow=false,run=true,jump=false,wide=.15}={}){
 let state=await read()
 for(let pass=0;pass<4;pass++){
  const gap=to-state.position[prop],sign=Math.sign(gap)
  if(Math.abs(gap)<wide)return
  const key=prop==='z'?(sign<0?'w':'s'):(sign<0?'a':'d')
  const sprint=pass===0&&run&&!slow&&Math.abs(gap)>3.4
  const modifier=sprint?'Shift':slow||pass?'x':undefined
  const lead=sprint?.197:modifier?.05:.102
  if(modifier)await down(modifier)
  await down(key)
  if(!pass&&jump)await press('Space')
  try{
   await wait(({prop,sign,to,lead})=>{
    const s=window.veloraStatus()
    return s.mode!=='play'||s.fall>0||sign*(to-s.position[prop])<=lead
   },{prop,sign,to,lead},Math.max(8000,Math.abs(gap)*(modifier==='x'?2700:1400)))
  }finally{
   await up(key)
   if(modifier)await up(modifier)
  }
  await idle()
  state=await read()
  if(cfg.TRACE)console.log('move',prop,to,JSON.stringify(state.position))
 }
 assert.ok(Math.abs(to-state.position[prop])<wide*1.5,`Missed ${prop}=${to}`)
}
const z=(value,opts)=>axis('z',value,opts)
const x=(value,opts)=>axis('x',value,opts)
async function act(id,flag){
 await idle()
 const before=await read()
 assert.equal(before.selected,id)
 await press('e')
 const shift=before.save.era===1926?2126:1926
 if(flag==='swap'){
  await wait(e=>{const s=window.veloraStatus();return s.save?.era===e&&s.shift===0},shift)
  const after=await read()
  assert.equal(after.yaw,before.yaw)
  assert.ok(Math.abs(after.position.z-before.position.z)<.1)
 }else if(flag){
  await wait(f=>{const s=window.veloraStatus();return s.save.flags.includes(f)||s.save.found.includes(f)},flag,7000)
 }
 if(flag!=='together')await wait(t=>window.veloraStatus().time>t+.42,before.time)
 assert.equal((await read()).issue,undefined)
}
async function reload(){
 await press('Escape')
 await mode('pause')
 const before=await read()
 await page.reload()
 await mode('home')
 await page.click('#continue')
 await mode('play')
 await idle()
 const after=await read()
 assert.deepEqual(after.save,before.save)
 assert.deepEqual(after.position,before.save.place)
 assert.equal(after.audio,'running')
}
async function first(){
 await page.goto(url.href)
 await mode('home')
 assert.equal((await read()).audio,'locked')
 assert.equal(await page.isVisible('#continue'),false)
 if(cfg.Q){
  await page.click('[data-open=settings]')
  await page.selectOption('#pref-quality',cfg.Q)
  await page.click('#done')
 }
 await page.click('#start');await mode('play')
 await wait(()=>window.veloraStatus().audio==='running')
 await snap('01-awake')
 await z(4.2);await x(-1.35);await act('watch','watch');await x(0)
 await z(-4.45)
 await snap('02-workshop-roof')
 await z(-6.19,{run:false})
 await snap('03-reflection')
 await act('well','swap')
 await z(-10.93)
 await act('gap','gap')
 await snap('04-empty')
 await z(-7.3)
 await act('well','swap')
 await z(-10.71);await x(1.43)
 await act('seed','seed')
 await x(4.33)
 await act('water','water')
 await snap('05-sprout')
 await x(0);await z(-7.35)
 await act('well','swap')
 await snap('06-growth')
 await z(-16.5)
 assert.equal((await read()).balance,true)
 await snap('07-branch')
 await z(-23.1)
 await snap('08-market')
}
try{
 await first()
 // MORE_JOURNEY
 assert.deepEqual(errors,[]);assert.deepEqual(issues,[])
 console.log('PASS',browser.version(),url.origin,resources.size,'resources')
 if(dir)await writeFile(path.join(dir,'route.json'),JSON.stringify({site:url.href,version:browser.version(),quality:(await read()).options.quality,issues,errors,steps},null,2))
}catch(e){
 console.error('At failure',JSON.stringify(await read().catch(()=>({}))),issues,errors)
 if(dir)await page.screenshot({path:path.join(dir,'failed.jpg')}).catch(()=>{})
 throw e
}finally{await browser.close()}

