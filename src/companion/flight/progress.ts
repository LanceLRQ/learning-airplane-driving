import { initialCircuit, validCircuit, type CircuitProgress } from './circuitModel'
import type { FlightLesson } from './course'

export type TaskId='setup'|'taxi'|'briefing'|'takeoff'|'climb'|'turns'|'mission'|'pattern'|'final'|'goaround'|'landing'|'parking'|'circuit'
export type FlightProgress={mode:'brief'|'practice'|'review'|'done';issue:string;night:boolean;others?:string[];circuit?:CircuitProgress}

// issue 保留单课存档的格式。只有综合复盘会同时标记多段，最近选择的留在首位。
export function markedIssues({issue,others}:FlightProgress) {
  return issue?[issue,...(others??[])]:[]
}

const damaged='飞行任务记录损坏，已从课前重新开始。'
export const flightKey=(id:TaskId)=>`learning-airplane-driving:companion:c172-g1000:flight:${id}:v1`

export function readFlight(id:TaskId,source?:string):{progress:FlightProgress;warning:string} {
  const progress:FlightProgress={mode:'brief',issue:'',night:false}
  if (id==='circuit') progress.circuit=initialCircuit
  let raw
  try {
    raw=source??localStorage.getItem(flightKey(id))
    if (raw===null) return {progress,warning:''}
    const value:unknown=JSON.parse(raw)
    if (value && typeof value==='object') {
      const {mode,issue,night,others,circuit}=value as Record<string,unknown>
      const validId=(v:unknown):v is string=>typeof v==='string' && /^[a-z][a-z0-9-]{0,47}$/.test(v)
      if ((mode==='brief' || mode==='practice' || mode==='review' || mode==='done') &&
        (issue==='' || validId(issue)) && typeof night==='boolean') {
        const parsed:FlightProgress={mode,issue,night}
        if (id==='circuit') {
          if (!validCircuit(circuit)) return {progress,warning:damaged}
          parsed.circuit={result:circuit.result,reason:circuit.reason,shutdown:circuit.shutdown}
        } else if (circuit!==undefined) return {progress,warning:damaged}
        if (others===undefined) return {progress:parsed,warning:''}
        if ((id==='mission'||id==='circuit') && issue && Array.isArray(others) && others.every(validId) &&
          new Set([issue,...others]).size===others.length+1)
          return {progress:{...parsed,others},warning:''}
      }
    }
  } catch {
    if (raw===undefined) return {progress,warning:'本机存储不可用，飞行任务进度仅本次有效。'}
  }
  return {progress,warning:damaged}
}

export function readLesson({id,issues}:FlightLesson,source?:string) {
  const {progress,warning}=readFlight(id,source)
  // 界面只展示本课可识别的疑问，写前比较仍需原始记录。
  if (markedIssues(progress).some(id=>!issues.some(item=>item.id===id)))
    return {progress:{mode:'brief' as const,issue:'',night:progress.night,circuit:id==='circuit'?initialCircuit:undefined},base:progress,warning:damaged}
  return {progress,base:progress,warning}
}

export function saveFlight(id:TaskId,next:FlightProgress,base:FlightProgress,warning=''):string {
  // 损坏的记录可以从头保存。旧页和存储受限的页面只保留本次进度。
  if (warning && warning!==damaged) return warning
  const current=readFlight(id)
  if (current.warning && current.warning!==damaged) return current.warning
  const {mode,night,circuit}=current.progress
  if (mode!==base.mode || night!==base.night || circuit?.result!==base.circuit?.result ||
    circuit?.reason!==base.circuit?.reason || circuit?.shutdown!==base.circuit?.shutdown ||
    markedIssues(current.progress).join()!==markedIssues(base).join())
    return '其他页面已更改本课记录。本页新进度仅本次有效，刷新可读取最新记录。'
  try {
    localStorage.setItem(flightKey(id),JSON.stringify(next))
    return ''
  } catch {
    return '飞行任务记录保存失败，新进度仅本次有效。'
  }
}
