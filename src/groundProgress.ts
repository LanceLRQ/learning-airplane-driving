import type { Attempt } from './progress'

export const exams = {
  dual:'双屏准备', reserve:'备用供电', stop:'关车核对', charge:'恢复发电'
}
export type Paper = keyof typeof exams
type Mark = Attempt & {paper:Paper}
type History = {total:number;passed:number;attempts:Mark[]}
export type GroundLog = {data:History;warning:string;source?:string|null}

const key='learning-airplane-driving:c172-ground:v1'
const empty:History={total:0,passed:0,attempts:[]}
const temporary='地面成绩仅本次有效。'

function valid(value:unknown):value is History {
  if (!value || typeof value!=='object' || Object.keys(value).length!==3) return false
  const {total,passed,attempts}=value as History
  if (!Number.isSafeInteger(total) || total<0 || !Number.isSafeInteger(passed) || passed<0 || passed>total ||
    !Array.isArray(attempts) || attempts.length!==Math.min(total,10) ||
    !attempts.every(m=>m && Object.keys(m).length===5 && typeof m.paper==='string' && Object.hasOwn(exams,m.paper) &&
      typeof m.passed==='boolean' && Number.isSafeInteger(m.date) && m.date>=0 && m.date<=8.64e15 &&
      Number.isSafeInteger(m.duration) && m.duration>=0 && Array.isArray(m.mistakes) &&
      m.passed===!m.mistakes.length && m.mistakes.every(s=>typeof s==='string' && s.trim()))) return false
  const recent=attempts.filter(m=>m.passed).length
  return passed>=recent && passed-recent<=total-attempts.length
}

export function readGroundLog():GroundLog {
  let raw
  try {
    raw=localStorage.getItem(key)
    if (raw===null) return {data:empty,warning:'',source:raw}
    const data:unknown=JSON.parse(raw)
    if (valid(data)) return {data,warning:'',source:raw}
  } catch {
    if (raw===undefined) return {data:empty,warning:'无法读取本机记录。'+temporary}
  }
  return {data:empty,source:raw,warning:'地面考核记录损坏，已保留原记录。'+temporary}
}

export function updateGroundLog(log:GroundLog,mark?:Mark):GroundLog {
  // 以本页读到的版本为基准。另一页新增或清空后，不用本页旧记录覆盖它。
  const old=log.data
  const data=mark ? {total:old.total+1,passed:old.passed+Number(mark.passed),
    attempts:[mark,...old.attempts.slice(0,9)]} : empty
  if (log.warning && mark) return {...log,data}
  const local={...log,data:mark?data:old}
  try {
    if (localStorage.getItem(key)!==log.source)
      return {...local,warning:'另一页已更改记录，刷新后可查看。'+temporary}
    const source=mark?JSON.stringify(data):null
    if (source===null) localStorage.removeItem(key)
    else localStorage.setItem(key,source)
    return {data,source,warning:''}
  } catch {
    return {...local,warning:(mark?'本机保存失败。':'未能清除记录。')+temporary}
  }
}
