import { diagnosticRoute, drillRoute, practiceRoute, turnaroundHash } from './courseRoutes'
import { avionicsExams, exams, radioExams } from './groundProgress'
import type { AvionicsRound } from './avionicsExam'
import { lessons } from './courses'

export type Airliner='a320'|'737'
type Aircraft=Airliner|'c172'
export type LessonGroup='power'|'systems'|'engines'|'avionics'|'modes'
const groups:LessonGroup[]=['power','systems','engines','avionics','modes']
const both=(topics:string[])=>topics.flatMap(topic=>[topic+'-A',topic+'-B'])
const power=['available','absent','apu']
export const lessonQuestions:Record<Airliner,Record<LessonGroup,string[]>>={
  a320:{power,systems:['cold','battery','bleed','pumps','lights'],engines:['cold','air','one','after','parking','secure'],
    avionics:both(['init','route','radio','code']),modes:both(['track','profile','level','thrust','manual'])},
  '737':{power,systems:['cold','battery','generator','bleed','packs','pumps'],engines:['cold','ready','left','right','running','turn','secure'],
    avionics:['A','B','radio-A','radio-B','radio-C','atc-A','atc-B'],modes:['manual','nav','vertical','speed','ap','at','bar']}
}
const stages:Record<Airliner,Record<string,string[]>>={
  a320:{cold:['dual','after','parking','secure'],air:['dual'],one:['dual']},
  '737':{cold:['post','turn','secure']}
}
export const lessonNames={power:'地面供电',systems:'地面系统',engines:'双发与关车',avionics:'航电输入',modes:'模式带练'}
type AirlinerTask={aircraft:Airliner;group:LessonGroup|'exam'|'review';question:string;stage?:string;recordKey?:string;retryFrom?:string}
export const airlinerReviewHash=(model:Airliner,paper:string,key:string)=>
  '#/cockpit/'+model+'/review/'+paper+'/'+encodeURIComponent(key)
export const examHash=(model:Aircraft,paper:string,retryFrom?:string)=>
  '#/cockpit/'+model+'/exam/'+paper+(retryFrom?'/retry/'+retryFrom:'')

export function airlinerTaskRoute(hash:string):AirlinerTask|undefined {
  const [,base,model,kind,...parts]=hash.split('/')
  if(!hash.startsWith('#/')||base!=='cockpit'||model!=='a320'&&model!=='737') return
  const [group,id,stage]=parts
  if(kind==='exam'||kind==='review') {
    if(!/^(ground|avionics|modes)-[AB]$/.test(group)) return
    if(kind==='exam'&&parts.length===3&&id==='retry') {
      const retryFrom=group.slice(0,-1)+(group.endsWith('A')?'B':'A')
      if(stage!==retryFrom) return
      return {aircraft:model,group:kind,question:group,retryFrom}
    }
    const withStep=kind==='review'&&parts.length===4&&parts[2]==='step'&&/^\d+$/.test(parts[3])
    if(!withStep&&parts.length!==(kind==='exam'?1:2)) return
    let recordKey:string|undefined
    if(kind==='review') {
      try {recordKey=decodeURIComponent(id)} catch {return}
      if(!recordKey.startsWith('learning-airplane-driving:'+model+':exam:v1:')) return
    }
    return {aircraft:model,group:kind,question:group,recordKey}
  }
  const lesson=groups.find(item=>item===group)
  if(kind!=='learn'||!lesson||!lessonQuestions[model][lesson].includes(id)) return
  if(parts.length!==2 && !(parts.length===3 && lesson==='engines' && stages[model][id]?.includes(stage))) return
  return {aircraft:model,group:lesson,question:id,stage}
}

export function lessonDestination(model:Airliner,group:LessonGroup,question:string,complete:boolean,stage?:string) {
  let id=question
  const prefix='#/cockpit/'+model+'/learn/'
  if(complete) {
    const variants=model==='a320'&&(group==='avionics'||group==='modes')
    const list=lessonQuestions[model][group].filter(candidate=>!variants||candidate.at(-1)===id.at(-1))
    const next=list[list.indexOf(id)+1]
    if(next) id=next
    else {
      const nextGroup=groups[groups.indexOf(group)+1]
      if(!nextGroup) return examHash(model,'ground-A')
      group=nextGroup
      id=lessonQuestions[model][group][0]
    }
  }
  const tail=!complete&&group==='engines'&&stage&&stages[model][id]?.includes(stage)?'/'+stage:''
  return prefix+group+'/'+id+tail
}

// 与该卷评分项对应。读数补练有自己的固定起点，不能把另一卷的目标带进来。
const avionicsDrills:Record<string,NonNullable<AvionicsRound['drill']>[]>={
  freqA:['load','receive'],freqB:['load','map'],alt:['baro','standby','altitude'],cdi:['source','course'],
  eis:['rpm','tanks','remaining'],direct:['directSet','route','gps'],fpl:['edit','rows','gps'],
  leg:['before','cancel','gps'],proc:['procedure','entry','gps'],pilot:['apBefore','lateral','engaged','vertical'],
  hold:['bug','selected','lateral','vertical'],trackA:['navSource','lateral','armed','captured'],
  trackB:['navSource','lateral','vertical','armed','captured'],disconnectA:['ack','engaged','lateral'],disconnectB:['alert','ack','engaged']
}
export function avionicsDrillRoute(hash:string) {
  const parts=/^#\/cockpit\/drill\/(\w+)\/(\w+)$/.exec(hash)
  if(!parts||!Object.hasOwn(avionicsExams,parts[1])) return
  const paper=parts[1] as keyof typeof avionicsExams
  const target=(avionicsDrills[paper]??avionicsDrills[paper.slice(0,-1)]).find(id=>id===parts[2])
  if(target) return {paper,target}
}
export function c172ExamRoute(hash:string) {
  const id=/^#\/cockpit\/c172\/exam\/([\w-]+)$/.exec(hash)?.[1]
  if(!id) return
  if(Object.hasOwn(exams,id)) return {group:'ground' as const,paper:id as keyof typeof exams}
  if(Object.hasOwn(radioExams,id)) return {group:'radio' as const,paper:id as keyof typeof radioExams}
  if(Object.hasOwn(avionicsExams,id)) return {group:'avionics' as const,paper:id as keyof typeof avionicsExams}
}

export function coldTaskRoute(hash:string) {
  if(hash==='#/cockpit/c172/cold/exam') return 'exam'
  return lessons.find(id=>hash==='#/cockpit/c172/cold/'+id)
}

const prefix='learning-airplane-driving:task:v1:'
export type TaskBookmark={href:string;label:string;date:number;source?:'lesson'}
export const bookmarkEvent='task-bookmark-change'
function validHref(aircraft:Aircraft,href:string) {
  if(aircraft!=='c172') return airlinerTaskRoute(href)?.aircraft===aircraft
  return !!(practiceRoute(href)||drillRoute(href)||avionicsDrillRoute(href)||diagnosticRoute(href)||coldTaskRoute(href)||c172ExamRoute(href)||
    href===turnaroundHash||/^#\/cockpit\/review\/[a-f0-9-]{36}$/.test(href))
}
export function validTaskBookmark(aircraft:Aircraft,data:TaskBookmark|null):boolean {
  return !!data && typeof data.href==='string' && validHref(aircraft,data.href) && typeof data.label==='string' && !!data.label.trim() &&
    (data.source===undefined || data.source==='lesson' && data.href===(aircraft==='c172'?'#/cockpit/c172/cold/exam':examHash(aircraft,'ground-A'))) &&
    Number.isSafeInteger(data.date) && data.date>=0 && data.date<=8.64e15
}
export function readTaskBookmark(aircraft:Aircraft,unavailable?:()=>void):TaskBookmark|undefined {
  let raw
  try {
    raw=localStorage.getItem(prefix+aircraft)
    if(raw===null) return
    const data=JSON.parse(raw)
    if(!validTaskBookmark(aircraft,data)) {unavailable?.();return}
    if(aircraft==='c172'&&data.href.startsWith('#/cockpit/review/')) {
      if(!localStorage.getItem('c172.integration.v1:'+data.href.split('/').at(-1))) return
    } else {
      const target=airlinerTaskRoute(data.href)
      if(target?.recordKey) {
        const record=JSON.parse(localStorage.getItem(target.recordKey)??'null')
        if(record?.id!==target.question||!Array.isArray(record.actions)) return
      }
    }
    return {href:data.href,label:data.label,date:data.date,source:data.source}
  } catch {if(raw!==undefined) unavailable?.()}
}

export function saveTaskBookmark(aircraft:Aircraft,href:string,label:string,source?:TaskBookmark['source']) {
  try {
    if(!validHref(aircraft,href)) return
    // 当前标签只记自己的段首或考卷，刷新不受另一标签页的首页书签影响。
    if(aircraft!=='c172' && typeof window!=='undefined' && location.hash.startsWith('#/cockpit/'+aircraft)) {
      history.replaceState({...history.state,resume:href},'')
    }
    localStorage.setItem(prefix+aircraft,JSON.stringify({href,label,date:Date.now(),source}))
    if(typeof window!=='undefined') window.dispatchEvent(new Event(bookmarkEvent))
  } catch { /* 拒存时仍可完成本轮练习。 */ }
}

export function clearTaskBookmark(aircraft:Aircraft,matches?:(href:string)=>boolean) {
  try {
    const mark=readTaskBookmark(aircraft)
    if(matches&&(!mark||!matches(mark.href))) return
    localStorage.removeItem(prefix+aircraft)
    if(typeof window!=='undefined') window.dispatchEvent(new Event(bookmarkEvent))
  } catch { /* 与原设置一致，拒存不会阻断课堂。 */ }
}

export function linkedReviewStep(hash:string,last:number) {
  const step=/^#\/cockpit\/(?:a320\/|737\/)?review\/.+\/step\/(\d+)$/.exec(hash)?.[1]
  if(step!==undefined && Number(step)<=last) return Number(step)
}

export function firstReviewStep(frames:{outstanding?:boolean}[],hash='',recordKey?:string) {
  // 标签页切卷后地址栏可能还指向上一份考卷，只接受同一份原卷的显式时刻。
  const step=linkedReviewStep(hash,frames.length)
  if(step!==undefined&&(!recordKey||airlinerTaskRoute(hash)?.recordKey===recordKey)) return step
  return frames.findIndex(frame=>frame.outstanding)+1
}
