import type { TaskId } from './flight/progress'
import type { WorkshopTarget } from './workshopCards'
import { segments } from './course'

export type ShareTarget=`compare/${string}`|'a320'|`a320/${string}`|'737'|`737/${string}`|'flight'|`flight/${TaskId}`
  |number|`${number}/${number}`|WorkshopTarget|`${Exclude<WorkshopTarget,'workshop'>}/step/${number}`

export function stepNumber(raw:string|undefined,count:number) {
  if (raw && /^[1-9]\d*$/.test(raw) && Number(raw)<=count) return Number(raw)
}

export function segmentLocation(path:string) {
  const match=/^([1-9]\d*)(?:\/([^/]*))?$/.exec(path)
  if (!match) return
  const index=Number(match[1])-1
  if (segments[index]) return {index,step:stepNumber(match[2],segments[index].steps.length)}
}

// 分享链接只指定本次的落点，刷新时继续实际练到的段落。
export function consumeSegmentLink() {
  const target=segmentLocation(location.hash.slice(1))
  if (target) history.replaceState(null,'',location.pathname)
  return target
}

export function shareOrigin(url:URL):string|undefined {
  if (url.protocol!=='https:' && url.protocol!=='http:') return
  const host=url.hostname.replace(/\.$/,'')
  if (host==='localhost' || host.endsWith('.localhost') || host.startsWith('127.') ||
    host==='0.0.0.0' || host==='[::]' || host==='[::1]' || /^\[::ffff:(7f..:|0:0\])/.test(host)) return
  return url.origin
}

export function shareLink(url:URL,index:ShareTarget) {
  const origin=shareOrigin(url)
  if(origin) return origin+'/companion/#'+(typeof index==='number'?index+1:index)
}
