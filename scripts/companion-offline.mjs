import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { build } from 'vite'

const manifest=JSON.parse(readFileSync('dist/.vite/manifest.json','utf8'))
const entry='companion/index.html'
const files=new Set([entry,'wing.svg','academy/skyhawk.webp','academy/home.webp'])
const chunks=new Set([entry])
for (const key of chunks) {
  const chunk=manifest[key]
  files.add(chunk.file)
  for (const css of chunk.css ?? []) files.add(css)
  for (const dep of chunk.imports ?? []) chunks.add(dep)
  // 伴学分路由在首次打开前也要能离线使用，不预缓存桌面座舱。
  for (const dep of chunk.dynamicImports ?? []) if (dep.startsWith('src/companion/')) chunks.add(dep)
}
for (const name of readdirSync('dist/companion')) {
  if (name.endsWith('.webp')) files.add('companion/'+name)
}
const entries=Array.from(files,file=>{
  const revision=createHash('sha256').update(readFileSync('dist/'+file)).digest('base64')
  return {url:'/'+file,revision,integrity:'sha256-'+revision}
})

await build({
  configFile:false,publicDir:false,
  define:{__COMPANION_FILES__:JSON.stringify(entries),'process.env.NODE_ENV':'"production"'},
  build:{
    outDir:'dist/companion',emptyOutDir:false,
    lib:{entry:'scripts/companion-worker.js',formats:['iife'],name:'CompanionWorker',fileName:()=>'sw.js'}
  }
})
