import { segments } from './course'
import { chaptersFor } from './positions'
import { workshopCards } from './workshopCards'
import type { Aircraft } from '../homeStudy'

import type { Item as PickItem } from './exchange'
export type { PickItem }
export type CompanionPick={id:string;source:'错项'|'收藏';title:string;reason:string;href?:string;prerequisite?:string;item?:PickItem}

// 只有这些段落沿用上段机况。诊断 A/B、独立系统题、空中模式样本各有自己的起点。
const sequences:Record<Aircraft,{title:string;ids:string[]}[]>={
  c172:[
    {title:'冷舱启动',ids:segments.map((_,i)=>String(i+1))},
    {title:'地面综合练习',ids:workshopCards.find(c=>c.id==='turnaround')!.segments.map(s=>s.target)}
  ],
  a320:[
    {title:'冷舱供电',ids:['power','apu']},
    {title:'双发启动',ids:['prepare','start','after']},
    {title:'短停与离机',ids:['parking','secure']}
  ],
  '737':[
    {title:'冷舱供电',ids:['power','apu']},
    {title:'短停与离机',ids:['turn','secure']}
  ]
}

export function pickGroups<T extends {item?:PickItem;prerequisite?:string}>(aircraft:Aircraft,selected:readonly T[]) {
  const needed=new Set(selected.flatMap(p=>p.item?[p.item.chapter]:[]))
  if(aircraft==='c172'&&needed.has('3')) needed.add('4')
  if(aircraft==='a320') {
    if(['prepare','start','after'].some(id=>needed.has(id))) needed.add('services')
    if(needed.has('services')) needed.add('apu')
  }
  if(aircraft==='737') {
    // 正常启动和单侧故障恢复都以双发稳定结束，不能把两个起点串起来。
    for(const {prerequisite} of selected) if(prerequisite) needed.add(prerequisite)
    if(needed.has('post')&&!needed.has('recover')) needed.add('start')
    if(needed.has('start')) needed.add('air').add('pumps')
    if(needed.has('air')||needed.has('pumps')) needed.add('apu')
  }

  const groups:{title:string;chapters:{chapter:string;picks:T[]}[]}[]=[]
  for(const {id,title} of chaptersFor(aircraft)) {
    if(!needed.has(id)) continue
    const sequence=sequences[aircraft].find(s=>s.ids.includes(id))
    const ids=sequence?.ids??[id]
    const end=ids.reduce((end,key,i)=>needed.has(key)?i+1:end,0)
    const chapters=ids.slice(0,end).map(chapter=>{
      needed.delete(chapter)
      const picks=selected.filter(p=>p.item?.chapter===chapter).sort((a,b)=>(a.item?.step??0)-(b.item?.step??0))
      return {chapter,picks}
    })
    groups.push({title:sequence?.title??'独立情景 · '+title,chapters})
  }
  return groups
}

// 预览保留每个疑点。跨设备时只带课程坐标和问题代码，同一坐标的同一问题只带一次。
export function pickItems(aircraft:Aircraft,selected:readonly CompanionPick[]):PickItem[] {
  const items=new Map<string,PickItem>()
  for(const group of pickGroups(aircraft,selected)) for(const {chapter,picks} of group.chapters) {
    if(!picks.length) items.set(chapter,{chapter})
    for(const pick of picks) {
      const {step,issue}=pick.item!
      items.set(JSON.stringify([chapter,step,issue]),{chapter,...step&&{step},...issue&&{issue}})
    }
  }
  return [...items.values()]
}
