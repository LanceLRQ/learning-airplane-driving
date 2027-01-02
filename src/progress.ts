import { defaultEis } from './eis'
import { defaultAltimeter } from './altimeter'
import { standby } from './transponder'
import { atSetting } from './catalog'
import type { Checks } from './assessment'
import type { Lesson } from './lessons'
import { emptyProc } from './procedures'
import { emptyPlan } from './flightPlan'
import { emptyDirect } from './directTo'
import { audioKeys, constrain, defaultCom, defaultNav, defaultNearest, defaultMfd, navKeys, initial, initialPanel, readings, supplied, throttleOpen, type Control, type Panel } from './panelState'

export type Checkpoint = {p:Panel; checks:Checks}
export type SegmentLesson = Lesson
export type Attempt = {date:number; passed:boolean; duration:number; mistakes:string[]}
export type Progress = {
  completed:number; current:Lesson; starts:Partial<Record<Lesson,Checkpoint>>
  attempts:Attempt[]; total:number; passed:number; night:boolean; sound:boolean
}

export const progressKey = 'learning-airplane-driving:c172-g1000:v1'
export const coldNoteKey = 'learning-airplane-driving:c172-cold-note:v1'
const controls = Object.keys(initial) as Control[]
export const storageUnavailable = '本机存储不可用，进度仅本次有效。'
const damaged = '本机记录损坏，已保留原记录，新进度仅本次有效。'
export const damagedOnSave = damaged+'请刷新后再继续。'
export const progressChanged = '其他页面已更新学习记录，本页操作仅本次有效。请刷新后再继续。'

export function emptyProgress():Progress {
  return {completed:0,current:1,starts:{},attempts:[],total:0,passed:0,night:false,sound:false}
}

function stable(p:Panel) {
  const c = p.controls
  if (p.afcs || c.PttL || c.PttR || c.Key===4 || c.Standby===-1 || c.Roll || c.Pitch || c.Rudder || c.BrakeL || c.BrakeR ||
    p.crankTicks || p.flareTicks) return false
  const r = readings(p)
  if ((r.pfd==='off' && p.pfdTicks) || (r.mfd==='off' && p.mfdTicks)) return false
  return (p.engine==='stopped' && !p.rpm && !p.steadyTicks) ||
    (p.engine==='running' && p.rpm>0 && r.steady && c.Key>0 && supplied(c))
}

export function segmentStart(data:Progress,lesson:SegmentLesson):Checkpoint|undefined {
  if (data.completed<lesson) return
  if (lesson===1) return {p:initialPanel('cold'),checks:{tested:false,primed:false,startReady:false}}
  const point=data.starts[lesson]
  if (!point || !stable(point.p)) return
  const {p,checks}=point, c=p.controls
  if (c.FuelPump || lesson!==5 && (c.Bus1 || c.Bus2)) return
  if (lesson===2 || lesson===3) {
    if (p.engine!=='stopped' || c.Key || c.Bat || c.Alt || c.Standby) return
    if (lesson===2) return structuredClone(point)
    if (!c.ParkBrake ||
        c.FuelSelector || !c.FuelShutoff || !atSetting('Mixture',c.Mixture,0) || !throttleOpen(c) || c.Throttle>.25) return
    // 即使上一课试过 TEST，本轮也要亲自观察灯亮。
    return structuredClone({p,checks:{...checks,tested:false}})
  }
  if (readings(p).pfd!=='on' || !checks.tested || c.Standby!==1 || !c.Bat || !c.Alt || !c.Beacon) return
  if (lesson===4 && (p.engine!=='stopped' || c.Key)) return
  if (lesson===5 && (p.engine!=='running' || c.Key!==3 || !checks.primed || !checks.startReady)) return
  return structuredClone(point)
}

export function finishLesson(data:Progress,lesson:Lesson,checkpoint:Checkpoint):Progress {
  if (lesson>data.completed+1 || !stable(checkpoint.p)) return data
  const current = Math.min(5,lesson+1) as Lesson
  const {p,checks} = checkpoint
  const starts = lesson===5 ? data.starts : {...data.starts,[current]:structuredClone({p:{...p,proc:emptyProc,plan:emptyPlan,direct:{...emptyDirect},eis:{...defaultEis},altimeter:{...p.altimeter,menu:null},mfdPage:{...defaultMfd},nearest:{...defaultNearest},xpdr:{...standby,code:p.xpdr.code,mode:p.xpdr.mode}},checks})}
  return {...data,completed:Math.max(data.completed,lesson),current,starts}
}

export function addAttempt(data:Progress,attempt:Attempt):Progress {
  const {date,passed,duration,mistakes} = attempt
  const attempts = [{date,passed,duration,mistakes:[...mistakes]},...data.attempts.slice(0,9)]
  return {...data,attempts,total:data.total+1,passed:data.passed+Number(passed)}
}

function record(value:unknown,size:number):value is Record<string,unknown> {
  return typeof value==='object' && value!==null && !Array.isArray(value) && Object.keys(value).length===size
}

function count(value:unknown,max=Number.MAX_SAFE_INTEGER):value is number {
  return typeof value==='number' && Number.isSafeInteger(value) && value>=0 && value<=max
}

function validPanel(p:unknown):p is Panel {
  if (!p || typeof p!=='object' || Array.isArray(p)) return false
  if (!('xpdr' in p)) Object.assign(p,{xpdr:{...standby}})
  if (!('nearest' in p)) Object.assign(p,{nearest:{...defaultNearest}})
  if (!('mfdPage' in p)) Object.assign(p,{mfdPage:{...defaultMfd}})
  if (!('altimeter' in p) && 'controls' in p && p.controls && typeof p.controls==='object' && !('StandbyBaro' in p.controls)) {
    Object.assign(p.controls,{StandbyBaro:initial.StandbyBaro})
    Object.assign(p,{altimeter:{...defaultAltimeter}})
  }
  if (!('navSource' in p)) Object.assign(p,{navSource:1})
  if (!('eis' in p)) Object.assign(p,{eis:{...defaultEis}})
  if (!('direct' in p)) Object.assign(p,{direct:{...emptyDirect}})
  if (!('plan' in p)) Object.assign(p,{plan:{...emptyPlan,points:[]}})
  if (!('proc' in p)) Object.assign(p,{proc:{...emptyProc}})
  if (!('afcs' in p)) Object.assign(p,{afcs:null})
  if (record(p,21) && !('com' in p)) p.com={...defaultCom}
  if (record(p,22) && !('nav' in p)) {
    p.nav={...defaultNav}
    if (record(p.controls,controls.length-Object.keys(audioKeys).length)) p.controls={...audioKeys,...p.controls}
    else if (record(p.controls,controls.length-Object.keys(navKeys).length)) p.controls={...navKeys,...p.controls}
    else return false
  }
  if (!record(p,23) || p.afcs!==null || !record(p.proc,2) || p.proc.display!==null || p.proc.mfd!==null || !count(p.navSource,2)) return false
  const plan=p.plan
  if (!record(plan,4) || plan.display!==null || plan.mfd!==null || plan.leg!==null || !Array.isArray(plan.points) || plan.points.length) return false
  const direct=p.direct
  if (!record(direct,3) || direct.display!==null || direct.mfd!==null || direct.active!==null) return false
  const eis=p.eis
  if (!record(eis,3) || eis.sample!==null || eis.display!=='home' || eis.mfd!=='home') return false
  const a=p.altimeter
  if (record(a,4) && !('previous' in a)) a.previous=2992
  if (!record(a,5) || typeof a.previous!=='number' || !Number.isFinite(a.previous) || a.previous<2800 || a.previous>3100 ||
    a.sample!==null || a.menu!==null || a.unit!=='IN' && a.unit!=='HPA' ||
    typeof a.standard!=='boolean' || a.standard && (!record(p.controls,controls.length) || p.controls.Baro!==2992)) return false
  const m=p.mfdPage
  if (!record(m,Object.keys(defaultMfd).length) || Object.entries(defaultMfd).some(([key,value])=>m[key]!==value)) return false
  if (!record(p.nearest,4) || p.nearest.alternate!==false || p.nearest.list!==null ||
      p.nearest.inner!==0 || p.nearest.outer!==0) return false
  const x=p.xpdr
  if (!record(x,6) || typeof x.code!=='string' || !/^[0-7]{4}$/.test(x.code) ||
    x.mode!=='STBY' && x.mode!=='ON' && x.mode!=='ALT' ||
    x.page!=='home' || x.timeout!==0 || x.draft!=='' || x.ident!==0) return false
  const nav=p.nav
  if (!record(nav,9) || !count(nav.vol1Ticks,20) || !count(nav.vol2Ticks,20) ||
    typeof nav.volume2!=='number' || constrain('NAVVolume',nav.volume2)!==nav.volume2 ||
    typeof nav.id1!=='boolean' || typeof nav.id2!=='boolean' || (nav.selected!==1 && nav.selected!==2) ||
    ![nav.active1,nav.active2,nav.standby2].every(n=>typeof n==='number' && constrain('NAV',n)===n)) return false
  if (record(p.com,4) && 'selected' in p.com && 'active1' in p.com && 'active2' in p.com && 'standby2' in p.com)
    p.com={...defaultCom,...p.com}
  if (!record(p.com,7) || !count(p.com.vol1Ticks,20) || !count(p.com.vol2Ticks,20) ||
    typeof p.com.volume2!=='number' || constrain('COMVolume',p.com.volume2)!==p.com.volume2) return false
  const {selected,active1,active2,standby2}=p.com
  if ((selected!==1 && selected!==2) || ![active1,active2,standby2].every(n=>typeof n==='number' && constrain('COM',n)===n)) return false
  const c = p.controls
  return record(c,controls.length) && controls.every(id=>{
    const n = c[id]
    return typeof n==='number' && n===constrain(id,n)
  }) && (c.Mic1===1 && c.Mic2===0 && c.Listen1===1 || c.Mic2===1 && c.Mic1===0 && c.Listen2===1) &&
    !(c.Alt && !c.Bat) && (p.engine==='stopped' || p.engine==='running') &&
    count(p.pfdTicks,24) && count(p.mfdTicks,24) && count(p.prime,24) && count(p.steadyTicks,30) &&
    p.crankTicks===0 && p.flareTicks===0 && count(p.rpm,2400) && count(p.oil,76) &&
    typeof p.flapAngle==='number' && count(p.flapAngle*2,60)
}

function validCheckpoint(value:unknown):value is Checkpoint {
  if (!record(value,2)) return false
  const {p,checks} = value
  return validPanel(p) && stable(p) && record(checks,3) && typeof checks.tested==='boolean' &&
    typeof checks.primed==='boolean' && typeof checks.startReady==='boolean'
}

function validAttempt(value:unknown):value is Attempt {
  return record(value,4) && count(value.date) && Number.isFinite(new Date(value.date).getTime()) &&
    count(value.duration) && typeof value.passed==='boolean' && Array.isArray(value.mistakes) &&
    value.mistakes.every(title=>typeof title==='string' && title.trim())
}

export function validProgress(value:unknown):value is Progress {
  if (!record(value,8)) return false
  const {completed,current,starts,attempts,total,passed,night,sound} = value
  if (!count(completed,5) || !count(current,5) || current<1 || current>completed+1 ||
    !record(starts,Math.min(completed,4)) || typeof night!=='boolean' || typeof sound!=='boolean') return false
  for (let lesson=2;lesson<=Math.min(5,completed+1);lesson++) {
    if (!validCheckpoint(starts[lesson])) return false
  }
  if (!count(total) || !count(passed,total) || !Array.isArray(attempts) ||
    attempts.length!==Math.min(total,10) || !attempts.every(validAttempt)) return false
  const recent = attempts.filter(a=>a.passed).length
  return recent<=passed && passed-recent<=total-attempts.length
}

export function readProgress():{data:Progress; warning:string} {
  let raw
  try {
    raw = localStorage.getItem(progressKey)
    if (raw===null) return {data:emptyProgress(),warning:''}
    const data:unknown = JSON.parse(raw)
    if (validProgress(data)) return {data,warning:''}
  } catch {
    if (raw===undefined) return {data:emptyProgress(),warning:storageUnavailable}
  }
  return {data:emptyProgress(),warning:damaged}
}

export function writeProgress(data:Progress,base=emptyProgress()):string {
  const {data:old,warning} = readProgress()
  if (warning===damaged) return damagedOnSave
  if (warning) return warning
  // 次数相同也可能是另一页的新成绩，清除后也不能用旧页的偏好写回整份记录。
  if (JSON.stringify(old)!==JSON.stringify(base)) return progressChanged
  if (!validProgress(data) || old.completed>data.completed || old.total>data.total || old.passed>data.passed)
    return '已保留原记录，新进度仅本次有效。'
  try {
    localStorage.setItem(progressKey,JSON.stringify(data))
    return ''
  } catch {
    return '本机保存失败，新进度仅本次有效。'
  }
}

export function clearColdNote(store:Pick<Storage,'removeItem'>) {
  try { store.removeItem(coldNoteKey) } catch { /* 附注可丢弃，不影响正式记录。 */ }
}

export function clearProgress():string {
  try {
    localStorage.removeItem(progressKey)
    clearColdNote(localStorage)
    return ''
  } catch {
    return '本机记录未能清除，操作仅本次有效。'
  }
}
