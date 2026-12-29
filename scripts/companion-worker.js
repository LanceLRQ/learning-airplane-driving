import { PrecacheController, PrecacheRoute } from 'workbox-precaching'
import { registerRoute } from 'workbox-routing'
import { isPack, offlineGroup, verifiedResponse } from '../src/companion/offlinePack'

const files=__COMPANION_FILES__
const controller=new PrecacheController()
controller.addToCacheList(files)
registerRoute(new PrecacheRoute(controller,{ignoreURLParametersMatching:[/^utm_/,/^fbclid$/,/^offline$/,/^pack$/]}))
const writing=new Map()

// 沿用第十八阶段 Workbox 的缓存名与修订键。每个通过 SRI 的文件立即落盘，断线后可复用。
async function scan(groups,download,progress) {
  const cache=await caches.open(controller.strategy.cacheName)
  const selected=files.filter(file=>groups.has('all') || groups.has(offlineGroup(file.url)) || offlineGroup(file.url)==='shared')
  const total=selected.length
  let done=0
  let pictures=0
  for (let offset=0;offset<total;offset+=8) {
    await Promise.all(selected.slice(offset,offset+8).map(async file=>{
      const key=controller.getCacheKeyForURL(file.url)
      if (!await verifiedResponse(await cache.match(key),file.revision)) {
        if (!download) return
        if (!writing.has(key)) {
          const save=fetch(file.url,{integrity:file.integrity,cache:'reload',redirect:'error'})
            .then(response=>{
              if (!response.ok) throw new Error('获取离线文件失败')
              return cache.put(key,response)
            }).finally(()=>writing.delete(key))
          writing.set(key,save)
        }
        try { await writing.get(key) } catch { return }
      }
      done++
      if (offlineGroup(file.url)!=='shared') pictures++
    }))
    progress?.({done,total})
  }
  return {done,total,pictures}
}

self.addEventListener('install',event=>event.waitUntil((async()=>{
  const mode=new URL(self.location.href).searchParams.get('pack')
  const groups=new Set([isPack(mode)?mode:'all'])
  // 升级时保留之前追加的机型，并补入该机型新增或改版的文件。
  if (!groups.has('all')) {
    const cache=await caches.open(controller.strategy.cacheName)
    for (const key of await cache.keys()) groups.add(offlineGroup(new URL(key.url).pathname))
  }
  const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true})
  const result=await scan(groups,true,counts=>{
    for (const client of clients) if (client.url.startsWith(self.registration.scope)) {
      client.postMessage({type:'companion-install',...counts})
    }
  })
  // 已有读者保留可用旧版，首次部分安装则允许在工具中补齐。
  if (result.done!==result.total && self.registration.active) throw new Error('新版离线包未完整安装')
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  await controller.activate(event)
  await self.clients.claim()
})()))

self.addEventListener('message',event=>{
  const port=event.ports[0]
  const task=event.data
  const legacy=task==='check-companion'
  if (!port || (!legacy && (!['check','repair'].includes(task?.action) || !isPack(task.pack)))) return
  event.waitUntil(scan(new Set([legacy?'all':task.pack]),task?.action==='repair',counts=>{
    if (!legacy) port.postMessage({type:'progress',...counts})
  }).then(result=>port.postMessage(legacy?result.done===result.total:{type:'complete',...result}),
    ()=>port.postMessage(false)))
})
