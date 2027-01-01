import { airlinerReviewHash, airlinerTaskRoute, c172ExamRoute, coldTaskRoute, examHash, type TaskBookmark } from './taskBookmark'
import { courseStatus, lessonTitles, recommended, type Course } from './courses'
import type { Mistake } from './mistakeBook'
import { afterC172Pass, coldPractice, diagnosticGroups, diagnosticHash, diagnosticRoute, integrationTitle, paperPractice, practiceRoute, practiceTitle, turnaroundHash } from './courseRoutes'
import { avionicsExams, exams, radioExams } from './groundProgress'
import type { Attempt, Progress } from './progress'
import { graduationPapers } from './graduation'
import { kinds } from './airliners/examLog'

export const aircraftNames={c172:'C172',a320:'A320neo','737':'737 MAX 8'}
export type Aircraft=keyof typeof aircraftNames
export type Airliner=Exclude<Aircraft,'c172'>
const selectionKey='learning-airplane-driving:home-aircraft'
let temporary:Aircraft|undefined

export function readAircraft():Aircraft {
  if(temporary) return temporary
  try {
    const id=localStorage.getItem(selectionKey)
    return id==='a320'||id==='737'?id:'c172'
  } catch {return 'c172'}
}
export function selectAircraft(id:Aircraft) {
  try {localStorage.setItem(selectionKey,id);temporary=undefined}
  catch {temporary=id}
}

const starts={
  a320:[
    ['顶板上电','power:available','','head'],
    ['修改离场','avionics:route:A','/plan','erased'],
    ['航向与预位','modes:track:A','/nav','course'],
    ['指引与断开','modes:manual:A','/disconnect','stick']
  ],
  '737':[
    ['地面供电','power:available','','head'],
    ['冷舱改航段','avionics:A','/plan','route'],
    ['等待与跟随','modes:nav','/nav','nav'],
    ['断开自动驾驶','modes:ap','/disconnect','apclear']
  ]
} as const

export function airlinerCourses(model:Airliner) {
  return starts[model].map(([title,key,subject,photo])=>{
    const prefix='learning-airplane-driving:'+model+':'+key
    let done=false
    try {
      if(model==='a320' && !subject) done=['guided','solo'].includes(localStorage.getItem(prefix)??'')
      else done=['guided','solo'].some(kind=>localStorage.getItem(prefix+':'+kind)===(model==='737'?'passed':'1'))
    } catch { /* 拒存时这四个入口仍可独立使用。 */ }
    return {title,href:'#/cockpit/'+model+subject,photo:'/companion/air-'+model+'-'+photo+'.webp',done}
  })
}

type Link={href:string;label:string}
type HomeResult={
  paper:string;title:string;passed:boolean;mistakes:string[];date:number;kind?:keyof typeof kinds
  link?:Link;next?:Link;retryHref:string
}
export type HomeHistory={recent?:HomeResult;review?:HomeResult;warning?:string;bookmarked?:HomeResult}

const paperTitles={...exams,...radioExams,...avionicsExams,cold:'冷舱启动'}
export function c172History(attempts:(Attempt & {paper:keyof typeof paperTitles})[],integrated:HomeHistory={}):HomeHistory {
  const sorted=[...attempts].sort((a,b)=>b.date-a.date)
  const result=(item:typeof sorted[number]):HomeResult=>({...item,title:paperTitles[item.paper],
    retryHref:item.paper==='cold'?'#/cockpit/c172/cold/exam':examHash('c172',item.paper),
    next:item.passed?afterC172Pass(item.paper):undefined,
    link:item.paper==='cold'?coldPractice(item.mistakes):paperPractice(item.paper,item.mistakes)})
  const review=sorted.find(item=>!item.passed && !sorted.some(a=>a.paper===item.paper && a.date>item.date))
  const latest=(one:HomeResult|undefined,other:HomeResult|undefined)=>!one || other &&
    (other.date>one.date || other.date===one.date && other===integrated.bookmarked)?other:one
  return {...integrated,recent:latest(sorted[0]&&result(sorted[0]),integrated.recent),
    review:latest(review&&result(review),integrated.review)}
}

// 卷已按时间从新到旧排列。独立通过也能结清同题更早的带练和补练。
export function pendingExam<T extends {id:string;kind:string;passed:boolean;date:number}>(records:T[],independent:string) {
  return records.find((item,i)=>!item.passed && !records.slice(0,i).some(newer=>newer.id===item.id && newer.date>item.date &&
    (newer.kind===item.kind || newer.kind===independent && newer.passed)))
}

function examHistory<T extends {id:string;kind:string;passed:boolean;date:number;key:string}>(records:T[],independent:string,
  key:string|undefined,result:(record:T)=>HomeResult,warning:string):HomeHistory {
  // 同毫秒内存储键的遍历顺序不代表交卷顺序。只有已按本机型规则重算的原卷可作依据。
  const marked=records.find(record=>record.key===key)
  const latest=marked && marked.date===records[0].date?marked:records[0]
  const pending=latest && !latest.passed?latest:pendingExam(records,independent)
  const recent=latest && result(latest)
  const review=pending===latest?recent:pending && result(pending)
  return {recent,review,bookmarked:marked===latest?recent:marked===pending?review:marked && result(marked),warning}
}

export async function loadHomeExams(model:Aircraft,mark?:TaskBookmark):Promise<HomeHistory> {
  const prefix=model==='c172'?'c172.integration.v1:':'learning-airplane-driving:'+model+':exam:v1:'
  try {
    if(!Array.from({length:localStorage.length},(_,i)=>localStorage.key(i)).some(key=>key?.startsWith(prefix))) return {}
  } catch {return {warning:'本机存储不可用，无法读取考卷。'}}
  if(model==='c172') {
    const [{readHistory},{workshopCards}]=await Promise.all([import('./integrationHistory'),import('./companion/workshopCards')])
    const {attempts,warning}=readHistory()
    const records=attempts.filter(record=>/^[a-f0-9-]{36}$/.test(record.key))
    const summary=(record:typeof records[number]):HomeResult=>{
      const card=workshopCards.find(card=>card.id===record.id)!
      return {paper:record.id,title:card.title,kind:record.kind==='independent'?'solo':record.kind==='drill'?'retry':'guided',
        date:record.date,passed:record.passed,mistakes:record.issues,
        retryHref:record.retryFrom?diagnosticHash(record.retryFrom):card.origin,
        next:record.kind==='independent' && record.passed?{href:'/companion/#'+card.segments[0].target,label:'带到游戏练'}:undefined,
        link:{href:'#/cockpit/review/'+record.key,label:'回看现场'}}
    }
    const key=mark?.href.startsWith('#/cockpit/review/')?mark.href.split('/').at(-1):undefined
    return examHistory(records,'independent',key,summary,warning)
  }
  const {loadExams,examCases,replayExam}=model==='737'?await import('./airliners/737/examLog'):await import('./airliners/a320/examLog')
  const {records,warning}=loadExams()
  const cases=examCases()
  const result=(record:typeof records[number]):HomeResult=>{
    const {date,passed,kind,id,actions,legacy}=record
    const r=replayExam(id,passed?[]:actions,legacy)
    const issue=r.frames.find(frame=>frame.outstanding)?.issue
    return {date,passed,kind,paper:id,title:cases.find(entry=>entry.id===id)!.title,
      mistakes:passed?[]:[issue?.hint??r.pending?.hint??r.question],retryHref:examHash(model,record.retryFrom??id),
      next:passed&&kind==='solo'?{href:'/companion/#'+model+'/guide/'+r.guide,label:'带到游戏练'}:undefined,
      link:{href:airlinerReviewHash(model,id,record.key),label:'查看考卷'}}
  }
  const key=mark && airlinerTaskRoute(mark.href)?.recordKey
  return examHistory(records,'solo',key,result,warning)
}

type Review=HomeResult & {practice?:Link;location?:boolean;card?:Mistake}
type HomeTask={title:string;description:string;label:string;review?:Review} &
  ({href:string;lesson?:never}|{href?:never;lesson:Course})

export function currentTask(model:Aircraft,data:Progress,history:HomeHistory,mark?:TaskBookmark,mistakes:Mistake[]=[],
  courses=model==='c172'?[]:airlinerCourses(model)):HomeTask {
  const {recent,bookmarked}=history
  const shortTitle=(paper:string,title:string)=>model==='c172'?title:
    graduationPapers(model,paper.endsWith('B')?'B':'A').find(section=>section.paper===paper)?.title??title
  let review:Review|undefined=history.review
  // 错题本按原卷、原时刻提供补练。整项采用同一条证据，不能只凭日期拼接两份试卷。
  const first=mistakes.find(item=>!item.resolved && (item.source!=='integration'||/^#\/cockpit\/review\/[a-f0-9-]{36}$/.test(item.reviewHref??'')))
  const mistake=bookmarked && first?.date===bookmarked.date?
    mistakes.find(item=>!item.resolved && item.reviewHref===bookmarked.link?.href)??first:first
  if(mistake && (!review || mistake.date>=review.date || review.kind && review.kind!=='solo')) {
    const {paper,paperTitle:title,date,reviewHref,practiceHref,source,retryHref}=mistake
    const href=reviewHref??(source==='location'?practiceHref:'#/courses/mistakes/'+model)
    review={paper,title,date,retryHref,location:source==='location',passed:false,mistakes:[mistake.title],kind:reviewHref?'solo':undefined,
      card:source==='summary'?mistake:undefined,
      link:href?{href,label:source==='location'?'定位补练':'查看首个待改项'}:undefined,
      practice:practiceHref?{href:practiceHref,label:source==='integration'?'从偏差处补练':mistake.practiceLabel??'针对补练'}:undefined}
  }
  const active=mark && mark.date>=Math.max(recent?.date??0,history.review?.date??0,review?.date??0)
  const cold=active && coldTaskRoute(mark.href)
  const examLabel=mark?.source==='lesson'?'开始独立考核':'重做本题'
  const restart={label:'重做本题',description:'上次没有交卷，将从本题起点开始。'}
  if(active && !cold) {
    const {href}=mark
    const air=airlinerTaskRoute(href)
    const paper=c172ExamRoute(href)?.paper
    const diagnostic=diagnosticGroups.find(group=>group.ids.some(id=>href===diagnosticHash(id)))
    if(air?.group==='exam') return {review,title:shortTitle(air.question,mark.label),href,...restart,
      ...air.question==='ground-A' && {label:examLabel,description:'从冷舱开始，独立完成地面操作，直到短停。'},
      ...air.retryFrom && {description:'从相近条件补练的起点开始，不计入独立成绩。',label:'重做补练'}}
    if(diagnostic || paper || href===turnaroundHash)
      return {review,title:diagnostic?.title??(paper?paperTitles[paper]:'地面综合练习'),href,...restart}
    if(href.startsWith('#/cockpit/review/') || air?.group==='review') {
      if(bookmarked && href!==recent?.link?.href && href!==review?.link?.href)
        return {review,title:shortTitle(bookmarked.paper,bookmarked.title),href,label:'查看考卷',description:'回到上次查看的原卷记录。'}
    } else {
      const scene=practiceRoute(href)
      return {review,title:scene?practiceTitle(scene):mark.label,href,label:'继续练习',
        description:air?'从上次保存的段落起点继续。':'从本题的固定起点开始。'}
    }
  }
  if(cold==='exam') return {review,title:'冷舱独立考核',lesson:cold,label:examLabel,description:'从全新冷舱开始，独立完成启动和读表。'}
  const lesson=cold && courseStatus(data,cold)!=='locked'?cold:undefined
  if(!lesson && review) {
    const issue=review.mistakes[0]??'未记录具体错项'
    const description=review.kind?issue:review.location?review.title:review.title+' · 仅有摘要'
    return {review,title:review.kind?shortTitle(review.paper,review.title):issue,description,...(review.link??{href:review.retryHref,label:'重做原题'})}
  }
  if(!lesson && recent?.passed) {
    const title=shortTitle(recent.paper,recent.title)
    if(recent.next) return {title:recent.paper==='cold'?'冷舱考核已通过':title+' · 已通过',...recent.next,
      description:recent.next.href.startsWith('/companion/')?'打开对应伴学，按游戏中的实际条件再练一次。':'回到同类练习，换个起点再核对。'}
    if(recent.kind) {
      const original=diagnosticRoute(recent.retryHref)
      const paper=airlinerTaskRoute(recent.retryHref)?.question??recent.paper
      return {title:original?integrationTitle(original):shortTitle(paper,recent.title),
        description:kinds[recent.kind]+'完成，试试从原题起点独立完成。',href:recent.retryHref,label:'独立重做'}
    }
  }
  if(model==='c172') {
    const next=lesson??recommended(data)
    if(next==='exam') return {title:'冷舱独立考核',lesson:next,label:'开始考核',description:'从冷舱开始，独立完成启动和读表。'}
    if(next===1 && !data.completed && !lesson) return {title:'从冷舱到启动',lesson:next,label:'开始第一课',description:'从断电的左座开始，先找到主屏、油门和选油器。'}
    return {review,title:lessonTitles[next],lesson:next,label:(next<=data.completed?'重练':'继续')+'第 '+next+' 课',
      description:next===1?'从断电的左座开始。':'从第 '+(next-1)+' 课结束时保存的机况开始。'}
  }
  const next=courses.find(course=>!course.done)
  if(!next) return {title:'地面整套考核',href:'#/cockpit/'+model+'/exam',label:'开始独立考核',description:'四个入门情景已核对，从原题起点独立完成。'}
  const firstCourse=next===courses[0]
  return {title:next.title,href:next.href,label:firstCourse?'开始学习':'继续学习',
    description:firstCourse?'从停机位开始，核对外电和显示器状态。':'从这节课的固定情景开始。'}
}
