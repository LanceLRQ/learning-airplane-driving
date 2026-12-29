import { segments } from './course'

export type Mark = {state:'todo'|'done'|'later'; issueId?:string}
export type Session = {index:number; view:number; marks:Mark[]; screen:'guide'|'summary'|'review'; night:boolean}
export type Action = {type:'jump'|'view';index:number}|{type:'remember';issueId:string}|{type:'done'|'later'|'undo'|'summary'|'reset'|'night'}
export const sessionKey='learning-airplane-driving:companion:c172-g1000:start:v1'

export function freshSession():Session {
  return {index:0,view:0,marks:segments.map(()=>({state:'todo'})),screen:'guide',night:false}
}

export function pendingIndex({marks}:Session) {
  const issue=marks.findIndex(mark=>mark.issueId)
  const later=marks.findIndex(mark=>mark.state==='later')
  return issue>=0?issue:later>=0?later:marks.findIndex(mark=>mark.state==='todo')
}

export function changeSession(session:Session, action:Action):Session {
  const {index,screen,night}=session
  switch (action.type) {
    case 'reset': return {...freshSession(),night}
    case 'night': return {...session,night:!night}
    case 'summary': return {...session,screen:'summary'}
    case 'jump': return {...session,index:action.index,view:0,screen:screen==='guide'?'guide':'review'}
    case 'view': return {...session,view:action.index}
  }

  const marks=session.marks.slice()
  if (action.type==='remember' || action.type==='undo') {
    marks[index]=action.type==='remember'?{state:'later',issueId:action.issueId}:{state:'todo'}
    return {...session,marks}
  }
  marks[index]=action.type==='done'?{state:'done'}:{...marks[index],state:'later'}
  if (screen==='review' || index===segments.length-1) return {...session,marks,screen:'summary'}
  return {...session,marks,index:index+1,view:0}
}

export function restoreSession(value:unknown):Session|undefined {
  if (!value || typeof value!=='object') return
  const {index,view,marks,screen,night}=value as Record<string,unknown>
  if (typeof index!=='number' || !Number.isInteger(index) || index<0 || index>=segments.length ||
    typeof view!=='number' || !Number.isInteger(view) || view<0 || view>=segments[index].views.length ||
    (screen!=='guide' && screen!=='summary' && screen!=='review') || typeof night!=='boolean' ||
    !Array.isArray(marks) || marks.length!==segments.length) return

  const restored:Mark[]=[]
  for (const [i,mark] of marks.entries()) {
    if (!mark || typeof mark!=='object') return
    const {state,issueId}=mark
    if (state!=='todo' && state!=='done' && state!=='later') return
    if (issueId===undefined) restored.push({state})
    else {
      if (state!=='later' || !segments[i].issues.some(issue=>issue.id===issueId)) return
      restored.push({state,issueId})
    }
  }
  return {index,view,marks:restored,screen,night}
}

const damaged='伴学记录损坏，已从第一段重新开始。'

export function readSession():{session:Session; warning:string} {
  let raw
  try {
    raw=localStorage.getItem(sessionKey)
    if (raw===null) return {session:freshSession(),warning:''}
    const session=restoreSession(JSON.parse(raw))
    if (session) return {session,warning:''}
  } catch {
    if (raw===undefined) return {session:freshSession(),warning:'本机存储不可用，伴学进度仅本次有效。'}
  }
  return {session:freshSession(),warning:damaged}
}

export function saveSession(session:Session,base:Session,warning=''):string {
  // 坏档允许从头保存。旧页或存储受限时只更新页内进度，直到刷新。
  if (warning && warning!==damaged) return warning
  const current=readSession()
  if (current.warning && current.warning!==damaged) return current.warning
  if (JSON.stringify(current.session)!==JSON.stringify(base))
    return '其他页面已更改伴学记录。本页新进度仅本次有效，刷新可读取最新记录。'
  try {
    localStorage.setItem(sessionKey,JSON.stringify(session))
    return ''
  } catch {
    return '伴学记录保存失败，新进度仅本次有效。'
  }
}
