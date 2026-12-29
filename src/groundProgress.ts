import type { Attempt } from './progress'

export const exams = {
  dual:'双屏准备', reserve:'备用供电', stop:'关车核对', charge:'恢复发电'
}
export type Paper = keyof typeof exams
export const radioTargets={com:'通信换频',ptt:'监听与发话',nav:'导航换频',station:'台标识别',code:'应答机代码',mode:'应答机模式',read:'主屏读回'}
export const radioExams={
  comA:'通信 · A',comB:'通信 · B',navA:'导航 · A',navB:'导航 · B',xpdrA:'应答机 · A',xpdrB:'应答机 · B'
}
export const avionicsExams={
  freqA:'查频 · A',freqB:'查频 · B',altA:'校表 · A',altB:'校表 · B',
  cdiA:'导航源 · A',cdiB:'导航源 · B',eisA:'发动机读数 · A',eisB:'发动机读数 · B',
  directA:'直飞 · A',directB:'直飞 · B',fplA:'改计划 · A',fplB:'改计划 · B',
  legA:'恢复导航 · A',legB:'恢复导航 · B',procA:'辨认程序状态 · A',procB:'辨认程序状态 · B',
  pilotA:'谁在控制 · A',pilotB:'谁在控制 · B',holdA:'目标与模式 · A',holdB:'目标与模式 · B',
  trackA:'导航未截获 · A',trackB:'导航未截获 · B',disconnectA:'断开与确认 · A',disconnectB:'断开与确认 · B'
}
export type AvionicsLog=Log<keyof typeof avionicsExams>
type Mark<T>=Attempt & {paper:T}
type History<T>={total:number;passed:number;attempts:Mark<T>[]}
type Log<T>={data:History<T>;warning:string;source?:string|null}
export type GroundLog=Log<Paper>
export type RadioLog=Log<keyof typeof radioExams>

function historyStore<T extends string>(key:string,name:string,labels:Record<T,string>) {
  const empty:History<T>={total:0,passed:0,attempts:[]}
  const temporary=name+'成绩仅本次有效。'

  function valid(value:unknown):value is History<T> {
    if (!value || typeof value!=='object' || Object.keys(value).length!==3) return false
    const {total,passed,attempts}=value as History<T>
    if (!Number.isSafeInteger(total) || total<0 || !Number.isSafeInteger(passed) || passed<0 || passed>total ||
      !Array.isArray(attempts) || attempts.length!==Math.min(total,10) ||
      !attempts.every(m=>m && Object.keys(m).length===5 && typeof m.paper==='string' && Object.hasOwn(labels,m.paper) &&
        typeof m.passed==='boolean' && Number.isSafeInteger(m.date) && m.date>=0 && m.date<=8.64e15 &&
        Number.isSafeInteger(m.duration) && m.duration>=0 && Array.isArray(m.mistakes) &&
        m.passed===!m.mistakes.length && m.mistakes.every(s=>typeof s==='string' && s.trim()))) return false
    const recent=attempts.filter(m=>m.passed).length
    return passed>=recent && passed-recent<=total-attempts.length
  }

  function read():Log<T> {
    let raw
    try {
      raw=localStorage.getItem(key)
      if (raw===null) return {data:empty,warning:'',source:raw}
      const data:unknown=JSON.parse(raw)
      if (valid(data)) return {data,warning:'',source:raw}
    } catch {
      if (raw===undefined) return {data:empty,warning:'无法读取本机记录。'+temporary}
    }
    return {data:empty,source:raw,warning:name+'考核记录损坏，已保留原记录。'+temporary}
  }

  function update(log:Log<T>,mark?:Mark<T>):Log<T> {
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
  return {read,update,valid}
}

export const {read:readGroundLog,update:updateGroundLog,valid:validGroundLog}=historyStore('learning-airplane-driving:c172-ground:v1','地面',exams)
export const {read:readRadioLog,update:updateRadioLog,valid:validRadioLog}=historyStore('learning-airplane-driving:c172-radio:v1','无线电',radioExams)
export const {read:readAvionicsLog,update:updateAvionicsLog,valid:validAvionicsLog}=historyStore('learning-airplane-driving:c172-avionics:v1','航电',avionicsExams)
