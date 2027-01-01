import type { Aircraft } from '../homeStudy'
import { chaptersFor } from './positions'

export const issueLabels={
  find:'找不到',read:'读不懂',state:'状态不同',miss:'漏做',order:'顺序有误',confirm:'漏确认',check:'需复核'
}
export type Item={chapter:string;step?:number;issue?:keyof typeof issueLabels}
export type Kind='checklist'|'questions'
export type Preview={
  kind:Kind;aircraft:Aircraft;added:Item[];duplicates:number;skipped:number[]
  before:string|null;after:string
}

function validItem(value:unknown):value is Item {
  if(!value || typeof value!=='object' || Object.keys(value).some(k=>!['chapter','step','issue'].includes(k))) return false
  const {chapter,step,issue}=value as Item
  return typeof chapter==='string' && /^(?:workshop\/(?:turnaround\/)?)?[a-z0-9-]+$/.test(chapter) &&
    (step===undefined || Number.isSafeInteger(step) && step>=1) &&
    (issue===undefined || typeof issue==='string' && Object.hasOwn(issueLabels,issue))
}

function available(aircraft:Aircraft,{chapter,step}:Item) {
  return chaptersFor(aircraft).some(c=>c.id===chapter && (step===undefined || step<=c.steps.length))
}

function decode(raw:string,kind:Kind,aircraft:Aircraft):Item[] {
  let file
  try {file=JSON.parse(raw)} catch {throw Error('无法解析伴学文件，请选择完整的 JSON 文件。')}
  if(file?.version!==1) throw Error('不支持此伴学文件版本。')
  if(file.kind!==kind) throw Error(kind==='checklist'?'请选择伴学清单文件。':'请选择练习疑问文件。')
  if(file.aircraft!==aircraft) throw Error('文件机型与当前机型不符。')
  if(Object.keys(file).length!==4 || !Array.isArray(file.items) || !file.items.every(validItem))
    throw Error('伴学文件格式有误，请重新导出。')
  return file.items
}

export function encode(kind:Kind,aircraft:Aircraft,items:readonly Item[]) {
  const selected=items.map(({chapter,step,issue})=>({chapter,step,issue}))
  if(!selected.every(item=>validItem(item) && available(aircraft,item))) throw Error('所选条目有误，请重新选择。')
  return JSON.stringify({version:1,kind,aircraft,items:selected})
}

export const storageKey=(kind:Kind,aircraft:Aircraft)=>'learning-airplane-driving:exchange:v1:'+kind+':'+aircraft
const itemKey=({chapter,step,issue}:Item)=>[chapter,step,issue].join(':')

function readRaw(key:string) {
  try {return localStorage.getItem(key)}
  catch {throw Error('浏览器拒绝读取本机伴学记录。')}
}

function snapshot(kind:Kind,aircraft:Aircraft) {
  const before=readRaw(storageKey(kind,aircraft))
  try {return {before,items:before===null?[]:decode(before,kind,aircraft)}}
  catch {throw Error('本机伴学记录损坏或版本不符，已保留原记录。')}
}

export function readItems(kind:Kind,aircraft:Aircraft) {
  return snapshot(kind,aircraft).items.filter(item=>available(aircraft,item))
}

export function preview(raw:string,kind:Kind,aircraft:Aircraft):Preview {
  const incoming=decode(raw,kind,aircraft)
  const {before,items}=snapshot(kind,aircraft)
  const seen=new Set(items.map(itemKey))
  const added:Item[]=[],skipped:number[]=[]
  let duplicates=0
  for(const [i,item] of incoming.entries()) {
    const key=itemKey(item)
    if(!available(aircraft,item)) skipped.push(i+1)
    else if(seen.has(key)) duplicates++
    else {
      seen.add(key)
      added.push(item)
    }
  }
  // 本机旧章节可能暂时无法打开，合并时保留，文件中已下架的条目只报序号。
  const after=JSON.stringify({version:1,kind,aircraft,items:[...items,...added]})
  return {kind,aircraft,added,duplicates,skipped,before,after}
}

export function confirmImport({kind,aircraft,before,after,added}:Preview) {
  const key=storageKey(kind,aircraft)
  if(readRaw(key)!==before) throw Error('本机伴学记录已更改，请重新预览。')
  if(!added.length) return
  try {localStorage.setItem(key,after)}
  catch {throw Error('存储空间不足或浏览器拒绝写入，已保留原记录。')}
}
