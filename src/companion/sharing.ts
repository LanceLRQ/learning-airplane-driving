import type { TaskId } from './flight/progress'
import type { WorkshopTarget } from './workshopCards'

export type ShareTarget=`compare/${string}`|'a320'|`a320/${string}`|'737'|`737/${string}`|WorkshopTarget|number|'flight'|`flight/${TaskId}`

// 分享链接只指定本次的落点，刷新时继续实际练到的段落。
export function consumeSegmentLink() {
  if (!/^#[1-5]$/.test(location.hash)) return
  const index=Number(location.hash.slice(1))-1
  history.replaceState(null,'',location.pathname)
  return index
}

export function shareLink(url:URL,index:ShareTarget):string|undefined {
  if (url.protocol!=='https:' && url.protocol!=='http:') return
  const host=url.hostname.replace(/\.$/,'')
  if (host==='localhost' || host.endsWith('.localhost') || host.startsWith('127.') ||
    host==='0.0.0.0' || host==='[::]' || host==='[::1]' || /^\[::ffff:(7f..:|0:0\])/.test(host)) return
  return url.origin+'/companion/#'+(typeof index==='number'?index+1:index)
}
