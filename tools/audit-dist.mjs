import { readdir, stat, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { strict as assert } from 'node:assert'
const paths = (await readdir('dist',{recursive:true,withFileTypes:true})).filter(f=>!f.isDirectory())
assert(paths.length<=20000, 'Too many assets on Workers Free')
let max=0,bytes=0
const hash=createHash('sha256')
for (const path of paths.map(p=>join(p.parentPath,p.name)).sort()) {
  const size=(await stat(path)).size
  assert(size>0 && size<25*1024**2,'Invalid size: '+path)
  assert(!/\.(?:map|pem|key|env|ts|toml|log)$|\/\.|_worker\.js/i.test(path),'Private or unsafe path: '+path)
  max=Math.max(max,size)
  bytes+=size
  hash.update(path).update(await readFile(path))
}
for(const p of ['index.html','play/index.html','404.html','_headers','version.json','credits.txt','media/share.jpg','media/velora.mp4']) await stat('dist/'+p)
console.log({files:paths.length,bytes,largest:max,sha256:hash.digest('hex')})

