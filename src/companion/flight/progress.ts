import type { FlightLesson } from './course'

export type TaskId='setup'|'taxi'|'briefing'|'takeoff'|'climb'|'turns'|'mission'
export type FlightProgress={mode:'brief'|'practice'|'review'|'done';issue:string;night:boolean}

const damaged='飞行任务记录损坏，已从课前重新开始。'
const flightKey=(id:TaskId)=>`learning-airplane-driving:companion:c172-g1000:flight:${id}:v1`

export function readFlight(id:TaskId):{progress:FlightProgress;warning:string} {
  const progress:FlightProgress={mode:'brief',issue:'',night:false}
  let raw
  try {
    raw=localStorage.getItem(flightKey(id))
    if (raw===null) return {progress,warning:''}
    const value:unknown=JSON.parse(raw)
    if (value && typeof value==='object') {
      const {mode,issue,night}=value as Record<string,unknown>
      if ((mode==='brief' || mode==='practice' || mode==='review' || mode==='done') &&
        typeof issue==='string' && (!issue || /^[a-z][a-z0-9-]{0,47}$/.test(issue)) && typeof night==='boolean')
        return {progress:{mode,issue,night},warning:''}
    }
  } catch {
    if (raw===undefined) return {progress,warning:'本机存储不可用，飞行任务进度仅本次有效。'}
  }
  return {progress,warning:damaged}
}

export function readLesson({id,issues}:FlightLesson) {
  const {progress,warning}=readFlight(id)
  // 界面只展示本课可识别的疑问，写前比较仍需原始记录。
  if (progress.issue && !issues.some(item=>item.id===progress.issue))
    return {progress:{...progress,mode:'brief' as const,issue:''},base:progress,warning:damaged}
  return {progress,base:progress,warning}
}

export function saveFlight(id:TaskId,next:FlightProgress,base:FlightProgress,warning=''):string {
  // 损坏的记录可以从头保存。旧页和存储受限的页面只保留本次进度。
  if (warning && warning!==damaged) return warning
  const current=readFlight(id)
  if (current.warning && current.warning!==damaged) return current.warning
  const {mode,issue,night}=current.progress
  if (mode!==base.mode || issue!==base.issue || night!==base.night)
    return '其他页面已更改本课记录。本页新进度仅本次有效，刷新可读取最新记录。'
  try {
    localStorage.setItem(flightKey(id),JSON.stringify(next))
    return ''
  } catch {
    return '飞行任务记录保存失败，新进度仅本次有效。'
  }
}
