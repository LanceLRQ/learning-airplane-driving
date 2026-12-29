import { a320Photos } from './a320Photos'
import { maxPhotos } from './maxPhotos'

export type PhotoFrame={file:string;box:[number,number,number,number];caption:string}
export type GuidePhoto={area:PhotoFrame;detail:PhotoFrame;result:PhotoFrame}
export type PhotoRow=[control:string,photo:GuidePhoto]

// 同一铭牌可能在不同段落出现。只有当前步骤和控件同时匹配才展示。
export function guidePhoto(model:'a320'|'737',chapter:string,step:number,id:string):GuidePhoto|undefined {
  const rows=model==='a320'?a320Photos[chapter]:maxPhotos[chapter]
  const row=rows?.[step-1]
  return row?.[0]===id ? row[1] : undefined
}
