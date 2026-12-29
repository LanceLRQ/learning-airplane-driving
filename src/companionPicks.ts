import { controls as airbus } from './airliners/a320'
import { controls as boeing } from './airliners/737'
import { controlPosition } from './companion/positions'
import type { CompanionPick, PickItem } from './companion/pickGroups'
import { deviceId, findDevices } from './devices'
import type { Aircraft } from './homeStudy'
import type { Mistake, MistakeCategory } from './mistakeBook'

export { pickGroups, pickItems, type CompanionPick, type PickItem } from './companion/pickGroups'

const issues:Record<MistakeCategory,NonNullable<PickItem['issue']>>={
  位置:'find',遗漏:'miss',顺序:'order',误读:'read',未确认:'confirm',系统理解:'state',待核对:'check'
}

export function companionPicks(aircraft:Aircraft,mistakes:readonly Mistake[],favorites:ReadonlySet<string>) {
  const picks:CompanionPick[]=[]
  function item(control='',lesson?:string,issue?:PickItem['issue']):PickItem|undefined {
    const {chapter,step}=controlPosition(aircraft,control,lesson)
    if(chapter) return {chapter,...step&&{step},...issue&&{issue}}
  }
  for(const m of mistakes) {
    if(m.resolved||m.aircraft!==aircraft) continue
    // 仅定位题按控件默认落点查找。考卷和复盘须在原课内匹配，不能用回放帧号当作伴学步。
    const {companionChapter,companionControl}=m
    const target=companionChapter||m.source==='location'?item(companionControl,companionChapter,issues[m.category]):undefined
    const prerequisite=aircraft==='737'&&target?.chapter==='post'?(m.paper==='ground-B'?'recover':'start'):undefined
    picks.push({id:m.id,prerequisite,source:'错项',title:m.paperTitle+' · '+m.title,reason:m.reason,item:target,href:m.locateHref??m.practiceHref})
  }
  const cards=aircraft==='c172'?findDevices('').map(d=>({id:deviceId(d),name:d.name,label:d.mark,
    href:d.view?'#/cockpit/locate/'+encodeURIComponent(d.name):undefined})):
    (aircraft==='a320'?airbus:boeing).map(({id,name,label})=>({id,name,label,href:'/companion/#'+aircraft+'/'+id}))
  for(const {id,name,label,href} of cards) {
    if(favorites.has(id)) picks.push({id:'favorite:'+aircraft+':'+id,source:'收藏',title:name+' · '+label,
      reason:'',href,item:item(id)})
  }
  return picks
}
