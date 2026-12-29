export const packLabels={all:'全量包',c172:'C172 G1000',a320:'A320neo','737':'737 MAX 8'} as const
export type OfflinePack=keyof typeof packLabels

export function isPack(value:unknown):value is OfflinePack {
  return typeof value==='string' && Object.hasOwn(packLabels,value)
}

export function offlineGroup(url:string) {
  if (!url.startsWith('/companion/') || !url.endsWith('.webp')) return 'shared'
  if (url.startsWith('/companion/air-a320-')) return 'a320'
  if (url.startsWith('/companion/air-737-')) return '737'
  return 'c172'
}

export async function verifiedResponse(response:Response|undefined,revision:string) {
  if (!response?.ok) return false
  const body=await response.arrayBuffer().catch(()=>undefined)
  if (!body) return false
  const digest=await crypto.subtle.digest('SHA-256',body)
  return btoa(String.fromCharCode(...new Uint8Array(digest)))===revision
}
