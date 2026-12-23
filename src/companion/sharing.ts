export function shareLink(url:URL,index:number):string|undefined {
  if (url.protocol!=='https:' && url.protocol!=='http:') return
  const host=url.hostname.replace(/\.$/,'')
  if (host==='localhost' || host.endsWith('.localhost') || host.startsWith('127.') ||
    host==='0.0.0.0' || host==='[::]' || host==='[::1]' || /^\[::ffff:(7f..:|0:0\])/.test(host)) return
  return url.origin+'/companion/#'+(index+1)
}
