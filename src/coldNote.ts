import { pickedFuelFlow, type Answers } from './assessment'
import type { Panel } from './panelState'
import { clearColdNote, coldNoteKey, readProgress, type Progress } from './progress'
import type { Moment } from './timeline'

function encode(data:Progress,beacon:boolean,flow:boolean) {
  return JSON.stringify({total:data.total,attempt:data.attempts[0],beacon,flow})
}

export function readColdNote(data:Progress) {
  const latest=data.attempts[0]
  if(!latest || latest.passed) return
  try {
    const raw=localStorage.getItem(coldNoteKey)
    if(!raw) return
    const note=JSON.parse(raw)
    const beacon=note?.beacon,flow=note?.flow
    if(typeof beacon!=='boolean' || typeof flow!=='boolean') return
    if(beacon && !latest.mistakes.includes('点火准备') || flow && !latest.mistakes.includes('滑油压力')) return
    if(raw===encode(data,beacon,flow)) return {beacon,flow}
  } catch { /* 没有可信的本机附注时沿用原摘要。 */ }
}

export function saveColdNote(data:Progress,{moments,answers}:{moments:Moment[];answers:Answers},p:Panel) {
  const latest=data.attempts[0]
  if(!latest) return
  // 中断回位不记入时间线。若先看到下一次按下 START，松匙就不属于这次点火。
  const ignitions=moments.filter(m=>m.ignition)
  const last=ignitions.at(-1)
  const nextKey=last && moments.slice(moments.indexOf(last)+1).find(m=>m.startPressed || m.beforeRelease)
  const beacon=latest.mistakes.includes('点火准备') && p.engine==='running' && !!nextKey?.beforeRelease &&
    ignitions.every(m=>!m.snapshot.controls.Beacon)
  const flow=latest.mistakes.includes('滑油压力') && pickedFuelFlow(p,answers.oil)
  // 另一页可能已交新卷。只核对卷次与四字段摘要，忽略偏好和课程进度。
  const raw=encode(data,beacon,flow)
  if(raw!==encode(readProgress().data,beacon,flow)) return
  try {
    if(beacon || flow) localStorage.setItem(coldNoteKey,raw)
    else clearColdNote(localStorage)
  } catch { /* 成绩已保存，附注写入失败时仍可读原摘要。 */ }
}
