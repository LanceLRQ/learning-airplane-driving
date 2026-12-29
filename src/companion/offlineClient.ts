import { isPack, type OfflinePack } from './offlinePack'

const preferenceKey='companion.offline.pack.v1'
export const failed='离线准备失败，请联网阅读'
export const ready='本任务可离线阅读'

export function initialPack():OfflinePack {
  const query=new URLSearchParams(location.search).get('pack')
  if (isPack(query)) return query
  try {
    const pack=localStorage.getItem(preferenceKey)
    if (isPack(pack)) return pack
  } catch { /* 隐私模式仍可使用链接指定机型。 */ }
  return 'all'
}

export function openPack(pack:OfflinePack) {
  let search=''
  try { localStorage.setItem(preferenceKey,pack) } catch { search='?pack='+pack }
  location.replace('/companion/'+search+(pack==='a320'||pack==='737'?'#'+pack:''))
}

export async function prepareOffline():Promise<ServiceWorkerRegistration|string> {
  if (!import.meta.env.PROD || !window.isSecureContext || !navigator.serviceWorker) {
    return '当前环境仅支持在线阅读'
  }
  const pack=initialPack()
  // 断网切机时仍由当前伴学 worker 检查已下载的图解。
  const registration=await navigator.serviceWorker.register('/companion/sw.js'+(pack==='all'?'':'?pack='+pack),{scope:'/companion/'})
    .catch(()=>navigator.serviceWorker.controller?navigator.serviceWorker.ready:undefined)
  if(!registration) return failed
  const worker=registration.active ?? registration.installing ?? registration.waiting
  if (!worker) return failed
  return new Promise(resolve=>{
    const check=()=>{
      if (worker.state!=='activated' && worker.state!=='redundant') return
      worker.removeEventListener('statechange',check)
      resolve(worker.state==='activated'?registration:failed)
    }
    worker.addEventListener('statechange',check)
    check()
  })
}
