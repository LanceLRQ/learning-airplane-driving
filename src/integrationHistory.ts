import { recordGraduation } from './graduation'
import { saveTaskBookmark } from './taskBookmark'
import { createActor } from 'xstate'
import { items } from './catalog'
import { alternateDiagnostic, integrationTitle, diagnosticIds, type DiagnosticId } from './courseRoutes'
import { diagnosticPhase, diagnosticRead, diagnosticTransition, newDiagnostic } from './diagnostics'
import { controlValue, radioFeedback } from './controlFeedback'
import { diagnosticPanel, panel, type Panel } from './panel'
import { validView, type PracticeView } from './seatViews'
import { recorder, type Input } from './session'
import { beginTurnaround, flowIssues, groundFlow, validInput, type FlowCheck, type Snapshot } from './turnaround'

export function countsIndependent(kind:string) {
  return kind==='independent'
}

type Question=DiagnosticId|'turnaround'
type Action={type:'identify';target:'Bat'|'Bus2'|'Listen2'|null}
type Event=Omit<Snapshot['events'][number],'input'> & {input:Snapshot['events'][number]['input']|Action}
type Reading=Exclude<Event['input'],Input>
type Moment={at:number;camera?:PracticeView;p:Panel;stage:number;text:string;gaps?:{id:FlowCheck;detail:string}[];deviation?:string;recovered?:boolean;restart?:boolean}
type Attempt={id:Question;retryFrom?:DiagnosticId;events:Event[];kind:'independent'|'guided'|'drill';passed:boolean;date:number}
export type Review=Attempt & {frames:Moment[];first:number;issues:string[]}

// 短题的操作和实物指认共用机型时钟。操作回放不会触发 session.listen。
export function beginDiagnostic(session:ReturnType<typeof recorder>,id:DiagnosticId,changed=()=>{},camera?:()=>PracticeView) {
  const events:Event[]=[]
  let round=newDiagnostic(id),drill=false
  session.listen((at,before,after,input)=>{
    if (input) events.push({at,input,camera:camera?.()})
    round=diagnosticTransition(round,before,after)
  })
  function act(input:Reading) {
    if (session.playing() || session.frozen()) return
    const at=session.elapsed()
    events.push({at,input,camera:camera?.()})
    if (input.type==='identify') {
      round=input.target?diagnosticRead(round,session.state(),input.target,'display',at):
        {...round,message:'请指认对应的实体开关。'}
    } else if (input.type==='read') round=diagnosticRead(round,session.state(),input.row,input.screen,at)
    else if (input.type==='guide') round={...round,guided:true,hint:!round.hint}
    else if (input.type==='drill') {
      drill=true
      round={...round,guided:true,hint:false,after:[],captured:false,message:undefined}
    }
    changed()
  }
  let retryFrom:DiagnosticId|undefined
  function practice(source:Event[],original?:DiagnosticId) {
    retryFrom=original
    for (const {at,input} of source) {
      session.step(at-session.elapsed())
      if (input.type==='submit') break
      dispatch(input,session,act)
    }
    events.splice(0,events.length,...source.filter(e=>e.input.type!=='submit'))
    act({type:'drill'})
  }
  return {events,get retryFrom(){return retryFrom},get round(){return round},get drill(){return drill},act,practice}
}

function dispatch(input:Event['input'],session:ReturnType<typeof recorder>,act:(input:Reading)=>void) {
  switch (input.type) {
    case 'guide':case 'drill':case 'read':case 'identify':case 'next':case 'submit':act(input);break
    default:session.send(input)
  }
}

const problems={
  check:'初查证据不全',retry:'取证前改变了起点',missed:'错过自检或供电中断',
  wait:'右屏自检未结束',correct:'现场尚未恢复到题设条件',read:'纠正后复读不全',done:''
}

function describe(input:Event['input'],p:Panel) {
  switch (input.type) {
    case 'SET':return items[input.id].mark+' · '+controlValue(input.id,p)
    case 'COM':case 'NAV':return radioFeedback(input,p)
    case 'AFCS':return input.key+' · '+p.afcs?.lateral+' / '+p.afcs?.vertical
    case 'FMS':return 'FMS · '+input.action.toUpperCase()
    case 'EIS':case 'PFD':case 'XPDR':return input.type+' · 软键 '+input.key
    case 'guide':return '切换带练提示'
    case 'drill':return '进入补练'
    case 'next':return '确认本段'
    case 'submit':return '交卷'
    case 'RELEASE':return input.cause==='interruption'?'中断时控件自动回位':'松开'
    case 'GUIDANCE':return input.available?'恢复指引':'指引失效'
    case 'TRACK':return '导航偏差'
    default:return input.type
  }
}

// 只保存输入，不信任外部写入的飞机状态、偏差或分数。复盘和补练均从固定起点重放。
export function reviewAttempt(id:Question,events:Event[],date=Date.now()):Review {
  const actor=createActor(panel,{input:'cold'}).start()
  const session=recorder(actor)
  const turn=id==='turnaround'?beginTurnaround(session):undefined
  if (id!=='turnaround') {
    const {start,state}=diagnosticPanel(id)
    session.reset(start,state)
  }
  const short=id==='turnaround'?undefined:beginDiagnostic(session,id)
  const frames:Moment[]=[]
  const pending=new Map<string,number>()
  let issues:string[]=[]
  for (const {input,at,camera} of events) {
    session.step(at-session.elapsed())
    const stage=turn?.flow.stage??0
    const gaps:Moment['gaps']=input.type==='submit' && turn?[]:undefined
    const prior=turn && flowIssues(turn.flow,session.state(),gaps?(id,detail)=>gaps.push({id,detail}):undefined)
    const before=short?.round
    dispatch(input,session,action=>{
      if (short) short.act(action)
      else if (action.type!=='identify') turn!.act(action)
    })
    const p=session.state()
    const frame:Moment={at,camera,p,stage,text:describe(input,p)}
    if(gaps) frame.gaps=gaps
    // 13.3 保存了读数来源，但没有镜头。回看和补练使用同一表位。
    if (!camera && input.type==='read') frame.camera={view:input.row===17?'altimeter':input.screen,yoke:true}
    const phase=short && diagnosticPhase(short.round,p)
    // 自检和高度截获都只有一次，不能在已经结束的仪表状态里要求补读。
    if (phase==='missed' || id.startsWith('altitude') &&
        (p.afcs?.vertical==='ALTS' || p.afcs?.vertical==='ALT' && p.afcs.reference===4000)) frame.restart=true
    issues=turn?turn.flow.result?.issues??flowIssues(turn.flow,p):[problems[phase!]].filter(Boolean)
    // 确认或交卷时只看原段条件，避免把下一段的遗漏算到已经完成的现场。
    if (turn && (input.type==='next' || input.type==='submit'?prior:issues)?.length===0) frame.restart=true
    const deviation=id.startsWith('com2') && (p.com.active1!==118300 || p.controls.COM!==121700)?'COM1 现用或待用频率已改变':
      phase==='correct' && p.afcs?.ap===false?'AP 已断开':''
    if (deviation) issues.unshift(deviation)
    const reading=input.type==='read' || input.type==='identify'
    if (reading) {
      const pick=short ? before!.before!==short.round.before?short.round.before.at(-1):
        before!.after!==short.round.after?short.round.after.at(-1):undefined :
        !turn!.flow.message && turn!.flow.picks.at(-1)
      frame.text=pick?(short?(short.round.before!==before!.before?'初查 · ':'复读 · '):'')+pick.label+' '+pick.value:
        short?.round.message || turn?.flow.message || '未取得有效读数'
    } else if (turn && input.type==='next') frame.text=groundFlow[stage].title+' · '+frame.text
    // 只把尚未纠正的偏差列作本次遗漏。重复确认不挪动首次偏差时刻。
    for (const [issue,index] of pending) if (!issues.includes(issue)) {
      frames[index].recovered=true
      pending.delete(issue)
    }
    const check=input.type==='next' && turn?.flow.stage===stage || input.type==='submit'
    const invalidated=short && input.type!=='drill' && (phase==='retry' || phase==='missed' || before!.after.length>short.round.after.length)
    const issue=check || invalidated || deviation?issues[0]:
      turn?.flow.stage===stage?issues.find(item=>!prior!.includes(item)):undefined
    if (issue && !pending.has(issue)) {
      frame.deviation=issue
      pending.set(issue,frames.length)
    }
    frames.push(frame)
  }
  actor.stop()
  const drill=turn?.flow.drill || short?.drill
  const guided=turn?.flow.guided || short?.round.guided
  const first=pending.values().next().value??frames.length-1
  return {id,events,date,frames,first,issues,kind:drill?'drill':guided?'guided':'independent',passed:!issues.length}
}

export function drillTurn(review:Review,index:number) {
  const actor=createActor(panel,{input:'cold'}).start()
  const run=beginTurnaround(recorder(actor))
  const end=review.events[index].input.type==='next'?index:index+1
  const events=review.events.slice(0,end).filter(e=>e.input.type!=='submit') as Snapshot['events']
  const {at,stage,restart}=review.frames[index]
  run.play(events,at,restart?stage:undefined)
  if (!restart) run.act({type:'drill'})
  actor.stop()
  return run.snapshot()
}

function allowed(input:Event['input'],ground:boolean) {
  if (validInput(input)) return ground || input.type!=='next'
  if (ground || !input) return false
  switch (input.type) {
    case 'identify':return ['Bat','Bus2','Listen2',null].includes(input.target)
    case 'GUIDANCE':return typeof input.available==='boolean'
    case 'DISC':return true
    case 'TRACK':return (input.dots===undefined || [.5,1.5,2,null].includes(input.dots)) &&
      (input.path===undefined || ['before','above','invalid','susp','on'].includes(input.path))
    case 'AFCS':return (input.screen==='display' || input.screen==='mfd') &&
      ['NAV','APR','AP','FD','HDG','ALT','VS','FLC','NOSE +','NOSE −'].includes(input.key)
    default:return false
  }
}

export function decodeAttempt(raw:string) {
  try {
    const data:Attempt=JSON.parse(raw)
    const {date,id,events,retryFrom}=data
    if (Object.keys(data).length!==(retryFrom===undefined?5:6) || !Number.isSafeInteger(date) || date<0 || date>8.64e15 ||
        id!=='turnaround' && !diagnosticIds().includes(id) || !Array.isArray(events) || !events.length) return
    let last=0
    for (const event of events) {
      if (!Number.isSafeInteger(event.at) || event.at<last || event.at>864000 ||
          !allowed(event.input,id==='turnaround') || event.camera!==undefined && !validView(event.camera) ||
          event.input.type==='submit' && event!==events.at(-1)) return
      last=event.at
    }
    if (events.at(-1)?.input.type!=='submit') return
    const result=reviewAttempt(id,events,date)
    if (result.kind!==data.kind || result.passed!==data.passed) return
    if (retryFrom!==undefined) {
      if (id==='turnaround' || result.kind!=='drill' || alternateDiagnostic(id)!==retryFrom) return
      result.retryFrom=retryFrom
    }
    return result
  } catch {
    return
  }
}

// 每份试卷只写一次。清理时按用户实际看到的版本删除，不会覆盖另一页的新交卷。
export const historyPrefix='c172.integration.v1:'
export function submitAttempt(id:Question,events:Event[],retryFrom?:DiagnosticId) {
  const review=reviewAttempt(id,events)
  if (retryFrom) review.retryFrom=retryFrom
  const {date,kind,passed}=review
  if(events.at(-1)?.input.type==='submit') recordGraduation('c172',id,kind,passed,review.issues[0])
  let warning=''
  try {
    const key=historyPrefix+crypto.randomUUID()
    localStorage.setItem(key,JSON.stringify({id,events,kind,passed,date,retryFrom}))
    saveTaskBookmark('c172','#/cockpit/review/'+key.slice(historyPrefix.length),'复盘 · '+integrationTitle(id))
  } catch {
    warning='综合练习记录保存失败，仍可回看本轮。请检查存储空间或清除旧记录。'
  }
  return {review,warning}
}

export function readReview(key:string) {
  try {
    const raw=localStorage.getItem(historyPrefix+key)
    return raw?decodeAttempt(raw):undefined
  } catch {
    return
  }
}

// 只保留最近一次读取的已验原文及其问题摘要，不保留每帧的机舱状态。
let knownIssues=new Map<string,string[]>()
export function readHistory() {
  const next=new Map<string,string[]>()
  const attempts:(Attempt & {key:string;issues:string[]})[]=[]
  const sources=new Map<string,string>()
  let warning=''
  try {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(historyPrefix)) continue
      const raw=localStorage.getItem(key)
      if (raw===null) continue
      sources.set(key,raw)
      const known=knownIssues.get(raw)
      const review:Attempt & {issues:string[]}|undefined=known?{...JSON.parse(raw),issues:known}:decodeAttempt(raw)
      if (review) {
        const {id,kind,date,passed,events,issues,retryFrom}=review
        next.set(raw,issues)
        attempts.push({id,kind,date,passed,events,retryFrom,issues:[...issues],key:key.slice(historyPrefix.length)})
      } else warning='部分综合练习记录损坏，已保留原文。'
    }
  } catch {
    warning='本机存储不可用，无法读取综合练习记录。'
  }
  knownIssues=next
  return {attempts:attempts.sort((a,b)=>b.date-a.date),warning,sources}
}

export function clearHistory(sources:Map<string,string>) {
  try {
    for (const [key,raw] of sources) {
      if (localStorage.getItem(key)===raw) localStorage.removeItem(key)
    }
    return ''
  } catch {
    return '未能清除网页记录，请检查本机存储权限。'
  }
}
