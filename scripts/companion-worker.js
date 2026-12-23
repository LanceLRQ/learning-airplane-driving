import { matchPrecache, precacheAndRoute } from 'workbox-precaching'

const files=__COMPANION_FILES__
precacheAndRoute(files)
// 首次安装后本页即可读未打开的图，更新仍等待旧版页面全部关闭。
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))

// 浏览器可能在安装成功后清理缓存，重新打开时以实际存储为准。
self.addEventListener('message',event=>{
  if (event.data!=='check-companion') return
  event.waitUntil(Promise.all(files.map(file=>matchPrecache(file.url))).then(
    responses=>event.ports[0].postMessage(responses.every(Boolean)),
    ()=>event.ports[0].postMessage(false)
  ))
})
