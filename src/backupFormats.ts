import { validProgress } from './progress'
import { coachKey, decodeCoach } from './coach'
import { validGroundLog, validRadioLog, validAvionicsLog } from './groundProgress'
import { studyKey, validAnswers } from './studyBook'
import { lessonQuestions, validTaskBookmark } from './taskBookmark'
import { decodeFavorites, favoriteKey } from './favorites'
import { validLocateRecord } from './locateTraining'
import { graduationPapers } from './graduation'
import { sessionKey, restoreSession } from './companion/session'
import { workshopKey, readWorkshop } from './companion/workshopCards'
import { lessons } from './companion/flight/lessons'
import { flightKey, readLesson } from './companion/flight/progress'
import { a320Guide } from './companion/a320Guide'
import { maxGuide } from './companion/maxGuide'
import { isPack } from './companion/offlinePack'

export type BackupRow=[key:string,raw:string]
type Rule={group:string;valid:(raw:string)=>unknown}
class ReplayUnavailable extends Error {
  constructor() {super('校验所需的座舱课堂加载失败，请联网后重试。')}
}
const unavailable=():never=>{throw new ReplayUnavailable()}
const rules=new Map<string,Rule>()
const prefix='learning-airplane-driving:'
const date=(v:unknown):v is number=>typeof v==='number' && Number.isSafeInteger(v) && v>=0 && v<=8.64e15
const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/
function allow(key:string,group:string,valid:Rule['valid']) {rules.set(key,{group,valid})}
const oneOf=(...options:string[])=>(raw:string)=>options.includes(raw)

allow(prefix+'c172-g1000:v1','C172',raw=>validProgress(JSON.parse(raw)))
allow(prefix+'c172-ground:v1','C172',raw=>validGroundLog(JSON.parse(raw)))
allow(prefix+'c172-radio:v1','C172',raw=>validRadioLog(JSON.parse(raw)))
allow(prefix+'c172-avionics:v1','C172',raw=>validAvionicsLog(JSON.parse(raw)))
allow('c172.turnaround.v1','C172',async raw=>(await import('./turnaround').catch(unavailable)).decodeTurnaround(raw))
allow(studyKey,'航空基础',raw=>validAnswers(JSON.parse(raw)))
allow(prefix+'home-aircraft','偏好',oneOf('c172','a320','737'))
allow(coachKey,'偏好',decodeCoach)
allow('companion.offline.pack.v1','偏好',isPack)

for(const model of ['c172','a320','737'] as const) {
  const group={c172:'C172',a320:'A320neo','737':'737 MAX 8'}[model]
  const display=prefix+'display:'+model+':'
  allow(display+'light','偏好',model==='c172'?oneOf('day','dusk'):oneOf('day','dusk','night'))
  allow(display+'quality','偏好',oneOf('performance','standard','high'))
  allow(display+'turn','偏好',oneOf('auto','off'))
  allow(prefix+'task:v1:'+model,group,raw=>validTaskBookmark(model,JSON.parse(raw)))
  allow(favoriteKey(model),group+' 收藏',async raw=>{
    const ids=decodeFavorites(raw)
    if(!ids) return false
    if(!ids.size) return true
    if(model==='c172') {
      const {findDevices,deviceId}=await import('./devices').catch(unavailable)
      const catalog=new Set(findDevices('').map(deviceId))
      return [...ids].every(id=>catalog.has(id))
    }
    const {controls}=await (model==='a320'?import('./airliners/a320'):import('./airliners/737')).catch(unavailable)
    const catalog=new Set(controls.map(item=>item.id))
    return [...ids].every(id=>catalog.has(id))
  })
  for(const source of ['locate-training:','locate-extra:']) allow(prefix+source+model,group,raw=>{
    const data=JSON.parse(raw)
    return Array.isArray(data) && data.length<=80 && data.every(item=>validLocateRecord(model,item,source==='locate-extra:'))
  })
  const graduation=prefix+'graduation:v1:'+model
  allow(graduation,group,raw=>{
    const r=JSON.parse(raw)
    return typeof r?.id==='string' && uuid.test(r.id) && date(r.started) && (r.variant==='A'||r.variant==='B')
  })
  for(const variant of ['A','B'] as const) for(const {paper} of graduationPapers(model,variant)) {
    allow(graduation+':'+paper,group,raw=>{
      const r=JSON.parse(raw)
      return typeof r?.id==='string' && uuid.test(r.id) && date(r.date) && typeof r.passed==='boolean' && typeof r.detail==='string'
    })
  }
  if(model==='c172') continue
  for(const [lesson,questions] of Object.entries(lessonQuestions[model])) for(const id of questions) {
    const variant=model==='a320' && (lesson==='modes'||lesson==='avionics')
    const key=prefix+model+':'+lesson+':'+(variant?id.replace('-',':'):id)
    if(model==='a320' && lesson==='power') allow(key,group,oneOf('solo','guided'))
    else for(const mode of ['solo','guided']) allow(key+':'+mode,group,oneOf(model==='737'?'passed':'1'))
  }
  const chapters=model==='a320'?a320Guide:maxGuide
  const checks=prefix+model+':companion:'
  for(const chapter of chapters) allow(checks+chapter.id,'伴学',oneOf('1'))
  allow(checks+'last','伴学',raw=>chapters.some(c=>c.steps.some((_,i)=>raw==='guide/'+c.id+'/'+(i+1))))
}
for(const model of ['a320','737','compare']) allow(prefix+'companion:'+model+':reading','偏好',oneOf('','night','large','nightlarge'))
allow(prefix+'companion:density','偏好',oneOf('新手','熟练','检查单'))
allow(sessionKey,'伴学',raw=>restoreSession(JSON.parse(raw)))
allow(workshopKey,'伴学',raw=>!readWorkshop(raw).warning)
for(const lesson of lessons) allow(flightKey(lesson.id),'伴学',raw=>!readLesson(lesson,raw).warning)

export function validateGraduationDates(rows:BackupRow[],existing:(key:string)=>string|null=()=>null) {
  const imported=new Map(rows)
  function read(key:string) {
    const raw=imported.get(key)??existing(key)
    try {return raw===null?null:JSON.parse(raw)}
    catch {throw Error('毕业记录损坏：'+key)}
  }
  for(const model of ['c172','a320','737'] as const) {
    const key=prefix+'graduation:v1:'+model
    if(!rows.some(([k])=>k===key||k.startsWith(key+':'))) continue
    const run=read(key)
    if(!run) continue
    const sections=new Set((['A','B'] as const).flatMap(v=>graduationPapers(model,v).map(p=>key+':'+p.paper)))
    for(const section of sections) {
      if(!imported.has(key) && !imported.has(section)) continue
      const result=read(section)
      if(result?.id===run.id && result.date<run.started) throw Error('毕业分项时间早于本轮开考时间。')
    }
  }
}

const examKey=/^learning-airplane-driving:(a320|737):exam:v1:((?:ground|avionics|modes)-[AB]):(solo|retry|guided):([1-9]\d*):([a-z0-9]*)$/
export function backupRule(key:string):Rule|undefined {
  const fixed=rules.get(key)
  if(fixed) return fixed
  const integrated='c172.integration.v1:'
  if(key.startsWith(integrated) && uuid.test(key.slice(integrated.length))) {
    return {group:'C172',valid:async raw=>(await import('./integrationHistory').catch(unavailable)).decodeAttempt(raw)}
  }
  const match=examKey.exec(key)
  if(match) return {group:match[1]==='a320'?'A320neo':'737 MAX 8',valid:raw=>{
    const data=JSON.parse(raw)
    return data?.id===match[2] && data.kind===match[3] && date(data.date) && String(data.date)===match[4] &&
      Object.keys(data).every(k=>['id','kind','date','actions','rules'].includes(k))
  }}
}

export async function validateBackupRows(rows:BackupRow[]) {
  const groups=new Map<string,number>()
  const exams:{a320:BackupRow[];'737':BackupRow[]}={a320:[],'737':[]}
  for(const [key,raw] of rows) {
    const rule=backupRule(key)
    if(!rule) throw Error('备份含有未知记录键。')
    let valid
    try { valid=await rule.valid(raw) } catch(error) {
      if(error instanceof ReplayUnavailable) throw error
      valid=false
    }
    if(!valid) throw Error('记录格式损坏：'+key)
    groups.set(rule.group,(groups.get(rule.group)??0)+1)
    const model=examKey.exec(key)?.[1]
    if(model==='a320' || model==='737') exams[model].push([key,raw])
  }
  // 旧考卷与当前卷交由各自机型按原版本重放。仅提供文件中的键，不接触浏览器记录。
  for(const model of ['a320','737'] as const) {
    const entries=exams[model]
    if(!entries.length) continue
    const values=new Map(entries)
    const denied=()=>{throw Error('只读备份')}
    const view:Storage={length:entries.length,key:i=>entries[i]?.[0]??null,getItem:key=>values.get(key)??null,
      clear:denied,setItem:denied,removeItem:denied}
    const log=await (model==='a320'?import('./airliners/a320/examLog'):import('./airliners/737/examLog')).catch(unavailable)
    const {records,warning}=log.loadExams(view)
    if(warning || records.length!==entries.length) throw Error((model==='a320'?'A320neo':'737 MAX 8')+' 考卷格式损坏。')
  }
  return [...groups]
}
