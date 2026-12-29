import type { Aircraft } from './homeStudy'

type Variant='A'|'B'
type Run={id:string;started:number;variant:Variant}
type Result={id:string;date:number;passed:boolean;detail:string}
type Section={paper:string;title:string;href:string;result?:Result}
const prefix='learning-airplane-driving:graduation:v1:'
const temporary=new Map<string,string>()
const unsaved='本机存储不可用，毕业考核仅本页有效，刷新后可能丢失。'
export const graduationHash=(aircraft:Aircraft)=>'#/path/graduation/'+aircraft
export function graduationRoute(hash:string) {
  return /^#\/path\/graduation\/(c172|a320|737)$/.exec(hash)?.[1] as Aircraft|undefined
}

export function graduationPapers(aircraft:Aircraft,variant:Variant):Section[] {
  const list=aircraft==='c172'?
    [['cold','冷舱启动与读表','#/cockpit/c172/cold/exam'],['cdi'+variant,'航电 · 导航源 '+variant],
      ['stop','关车核对'],['turnaround','地面综合','#/cockpit/turnaround']]:
    [['ground-'+variant,'地面整套 '+variant],['avionics-'+variant,'航电修改 '+variant],['modes-'+variant,'模式纠错 '+variant]]
  return list.map(([paper,title,href])=>({paper,title,href:href??'#/cockpit/'+aircraft+'/exam/'+paper}))
}

function read(key:string):{data?:unknown;warning:string} {
  let raw=temporary.get(key)
  try {
    if(raw===undefined) raw=localStorage.getItem(key)??undefined
  } catch {return {warning:unsaved}}
  try {return {data:raw===undefined?undefined:JSON.parse(raw),warning:temporary.has(key)?unsaved:''}}
  catch {return {warning:'毕业记录损坏，请重新开始本轮。'}}
}

function write(key:string,value:Run|Result) {
  const raw=JSON.stringify(value)
  try {localStorage.setItem(key,raw);temporary.delete(key)}
  catch {temporary.set(key,raw)}
}

function readRun(key:string) {
  const {data,warning}=read(key)
  const run=data as Run|undefined
  if(data!==undefined && (!run||typeof run.id!=='string'||!Number.isSafeInteger(run.started)||run.started<0||
    run.variant!=='A'&&run.variant!=='B')) return {warning:'毕业记录损坏，请重新开始本轮。'}
  return {run,warning}
}

export function readGraduation(aircraft:Aircraft) {
  const key=prefix+aircraft
  const {run,warning}=readRun(key)
  let notice=warning
  const variant=run?.variant??'A'
  const sections=graduationPapers(aircraft,variant)
  if(run) for(const section of sections) {
    const stored=read(key+':'+section.paper)
    notice ||= stored.warning
    const r=stored.data as Result|undefined
    if(r?.id===run.id) {
      if(Number.isSafeInteger(r.date)&&r.date>=run.started&&typeof r.passed==='boolean'&&typeof r.detail==='string') section.result=r
      else notice ||= '部分毕业分项记录损坏，可从该段原题重考。'
    }
  }
  const passed=sections.filter(s=>s.result?.passed).length
  return {started:run?.started,variant,sections,passed,complete:passed===sections.length,warning:notice}
}

export function beginGraduation(aircraft:Aircraft) {
  const key=prefix+aircraft
  const previous=readRun(key).run
  write(key,{id:crypto.randomUUID(),started:Date.now(),variant:previous?.variant==='A'?'B':'A'})
}

// 只从机型已有的交卷出口接收结果。每个分项独占一个键，跨页完成不同段时互不覆盖。
export function recordGraduation(aircraft:Aircraft,paper:string,kind:string,passed:boolean,detail='') {
  if(kind!==(aircraft==='c172'?'independent':'solo')) return
  const key=prefix+aircraft
  const {run}=readRun(key)
  if(!run || !graduationPapers(aircraft,run.variant).some(s=>s.paper===paper)) return
  const sectionKey=key+':'+paper
  const previous=read(sectionKey).data as Result|undefined
  if(previous?.id===run.id && previous.passed===true) return
  write(sectionKey,{id:run.id,date:Date.now(),passed,detail})
}
