import { locateHash, allLocateTargets, readLocateHistory } from './locateTraining'
import type { Aircraft } from './homeStudy'

export const mistakeCategories=['位置','遗漏','顺序','误读','未确认','系统理解','待核对'] as const
export type MistakeCategory=typeof mistakeCategories[number]
export type MistakeEvidence={
  title:string;category:MistakeCategory;reason:string;principle?:string
  locateHref?:string;locateLabel?:string;practiceHref?:string;practiceLabel?:string;step?:number;targetKey?:string
  companionChapter?:string;companionControl?:string
}
export type MistakeAttempt={
  paper:string;paperTitle:string;date:number;passed:boolean;retryHref:string;reviewHref?:string
  source:'location'|'summary'|'integration'|'airliner';duration?:number;summary?:string[];mistakes:MistakeEvidence[]
}
export type Mistake=Omit<MistakeAttempt,'mistakes'|'passed'> & MistakeEvidence & {
  id:string;aircraft:Aircraft;count:number;resolved:boolean;resolvedAt?:number
}

// 只投影原机独立成绩。后来失败的其他项目不能证明这一项已通过。
export async function readMistakeBook(aircraft:Aircraft):Promise<{items:Mistake[];warnings:string[];lastPass?:Pick<MistakeAttempt,'paper'|'paperTitle'|'date'>}> {
  // 空存档的首页和路线无需加载机型回放器。
  const prefix='learning-airplane-driving:'+aircraft
  try {
    const keys=Array.from({length:localStorage.length},(_,i)=>localStorage.key(i))
    const present=aircraft==='c172'?keys.some(key=>key?.startsWith(prefix+'-')||key?.startsWith('c172.integration.v1:')):
      keys.some(key=>key?.startsWith(prefix+':exam:v1:'))
    if(!present&&!keys.includes('learning-airplane-driving:locate-training:'+aircraft)&&!keys.includes('learning-airplane-driving:locate-extra:'+aircraft)) return {items:[],warnings:[]}
  } catch {return {items:[],warnings:['本机存储不可用，无法读取错题记录。']}}
  const {attempts,warnings}=aircraft==='c172'?await (await import('./c172Mistakes')).c172Mistakes():
    await (await import('./airlinerMistakes')).airlinerMistakes(aircraft)
  const targets=allLocateTargets(aircraft)
  for(const record of [...readLocateHistory(aircraft),...readLocateHistory(aircraft,undefined,true)]) {
    if(record.correct && record.level!=='independent') continue
    const target=targets.find(item=>item.id===record.target)!
    const href=locateHash(aircraft,target.id)
    const term=target.id==='voltage-1'?'电压':target.id==='ext-pwr'?'铭牌':''
    const locateHref=aircraft==='c172'?'#/cockpit/locate/'+target.card:
      '#/cockpit/'+aircraft+'/lookup/'+target.card+(term?'?q='+encodeURIComponent(term):'')
    attempts.push({paper:'locate-'+target.id,paperTitle:'控件定位训练',date:record.at,passed:record.correct,
      retryHref:href+'/independent',source:'location',mistakes:record.correct?[]:[{
        title:target.name+' · '+target.mark,category:'位置',reason:'上次没有正确找到目标或完成指定动作。',
        principle:target.region+'。'+target.goal,companionControl:target.card,locateHref,practiceHref:href,practiceLabel:'定位补练'
      }]})
  }
  const passingDates=new Map<string,number>()
  const grouped=new Map<string,Mistake>()
  for(const {mistakes,passed,...attempt} of attempts.sort((a,b)=>b.date-a.date)) {
    if(passed) {
      if(!passingDates.has(attempt.paper)) passingDates.set(attempt.paper,attempt.date)
      continue
    }
    const seen=new Set<string>()
    for(const issue of mistakes) {
      const id=JSON.stringify([aircraft,attempt.paper,issue.category,issue.targetKey??issue.title])
      if(seen.has(id)) continue
      seen.add(id)
      const existing=grouped.get(id)
      if(existing) existing.count++
      else {
        const pass=passingDates.get(attempt.paper)
        const resolvedAt=pass!==undefined && pass>attempt.date?pass:undefined
        grouped.set(id,{...attempt,...issue,id,aircraft,count:1,resolved:resolvedAt!==undefined,resolvedAt})
      }
    }
  }
  const pass=attempts.find(item=>item.passed)
  return {items:[...grouped.values()],lastPass:pass&&{paper:pass.paper,paperTitle:pass.paperTitle,date:pass.date},warnings:[...new Set(warnings.filter(Boolean))]}
}
