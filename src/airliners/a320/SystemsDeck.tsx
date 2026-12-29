import SendGuide from '../../SendGuide'
import { ContrastLink } from '../../ContrastLink'
import { useEnergyPrinciple } from './EnergyPrinciple'
import { currentReading } from './reading'
import { useAirlinerTask, useLessonBookmark } from '../useLessonBookmark'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useMachine } from '@xstate/react'
import { ArrowLeft, ChevronRight, Crosshair, RotateCcw } from 'lucide-react'
import Cockpit, { type View } from '../Cockpit'
import Lookup from '../Lookup'
import { locatePart, resolvePart, closeViews } from './cockpit'
import { Model, target } from './Model'
import { systemIndications, systemLabels, systemPower, type SystemAction, type Systems, type SystemStart } from './systems'
import { canAdvance, masterLocked, engineLabels, isEngines, type EngineAction, type EngineStart } from './engines'
import { engineCases, engineLesson, engineTasks, nextEngineCheck } from './enginesLesson'
import { nextSystemCheck, systemCases, systemComplete, systemLesson } from './systemsLesson'

const up=closeViews.顶板.up
const views:Record<string,View>={
  回正:closeViews.回正,抬头看顶板:closeViews.抬头看顶板,电源近看:closeViews.电源近看,
  'APU 与灯光':{eye:[-.071,.148,-.411],target:[0,.35,-.545],up,fov:50},
  气源区:{eye:[-.069,.161,-.284],target:[0,.405,-.441],up,fov:31},
  燃油与液压:{eye:[-.067,.209,-.045],target:[0,.515,-.225],up,fov:36},
  'ECAM 页键':closeViews.ECAM,'E/WD':{eye:[-.201,-.193,-.307],target:[0,-.283,-.707],fov:34},SD:closeViews.SD
}
const engineViews:Record<string,View>={
  回正:views.回正,启动面板:closeViews.启动面板,'E/WD':views['E/WD'],'ECAM 页键':views['ECAM 页键'],SD:views.SD,
  双发手柄:closeViews.双发手柄,襟翼与驻车:{...closeViews.襟翼与驻车,target:[0,-.677,-.049]},抬头看顶板:views.抬头看顶板,
  电源近看:views.电源近看,'APU 与灯光':views['APU 与灯光'],气源区:views.气源区,燃油与液压:views.燃油与液压,
  'IR 选择':resolvePart('adirs-3')!.view,机载平板:closeViews.机载平板
}
const engineNodes=Object.keys(engineLabels).filter(k=>k!=='advance' && k!=='gpu')
const engineTargets=engineNodes.map(id=>resolvePart(id)!.view)
const targets=Object.keys(systemLabels).filter(k=>k!=='advance' && k!=='gpu')
const toggles=['beacon','nav-logo','dome','seat-belts']
const notebook='learning-airplane-driving:a320:'
type Help='lookup'|'tablet'|'replay'|'guide'
type Props={sample?:'start'|'pumps';night:boolean;header:(active:boolean,toggle:()=>void)=>ReactNode;play:(node:string)=>void;back:()=>void}

function feedback(id:EngineAction,s:Systems,before?:Systems) {
  const i=systemIndications(s)
  const label=engineLabels[id]+' · '
  if(isEngines(s)) {
    switch(id) {
      case 'eng-mode':return label+(s.ignition?'IGN/START':'NORM')
      case 'eng-1':case 'eng-2':{
        const side=id==='eng-1'?s.left:s.right
        if(side.phase==='coasting') return label+'OFF · 已中断带转'
        return label+(side.master?'ON':'OFF')+(side.phase==='blocked'?' · 未带转':side.phase==='stopping'?' · 回落中':'')
      }
      case 'adirs-1':case 'adirs-2':case 'adirs-3':return label+(s.ir[id]?'NAV':'OFF')
      case 'park-brk':return label+(s.brake?'ON':'OFF')
      case 'flaps':return label+(s.flap1?'1':'0')
      case 'speed-brake':return label+(s.armed?'提起预位':'解除预位')
      case 'trim-l':case 'trim-r':return label+(s.trimUp?'UP 1':'0')
      case 'rud-trim-reset':return label+(i.ac?'按下':'未受电')
      case 'thrust-1':case 'thrust-2':return label+'IDLE · 已记录'
      case 'efb':case 'rud-trim-read':case 'ewd':return label+(i.readable?'已记录':i.sd??'无可读显示')
      case 'advance':if(!before?.starting && !before?.selfTest) return '发动机 · 已推进一幅，核对两侧读数。'
    }
  }
  switch(id) {
    case 'gpu':return s.externalAvailable?'机外电源可用。':'地勤电源已撤去。'
    case 'advance':return before?.starting?'APU START · AVAIL'+(s.selfTest?'，显示自检中':''):'显示自检结束'
    case 'bat-1':return label+(s.bat1?'AUTO':'OFF')
    case 'bat-2':return label+(s.bat2?'AUTO':'OFF')
    case 'ext-pwr':return label+(i.external??'无外电')
    case 'apu-master':return label+(s.master?'ON':'OFF')
    case 'apu-start':return label+(i.start??'未启动')
    case 'apu-gen':return label+(s.generator?'已选择':'OFF')
    case 'apu-bleed':return label+(s.bleed?'ON':'OFF')+(s.bleed && !i.bleedOn?' · 未受电':'')
    case 'fuel-l1':case 'fuel-l2':case 'fuel-r1':case 'fuel-r2':
      return label+(s.pumps[id]?'已选择':'OFF')+(i.ac?'':' · 未受电')
    case 'elec-pump-yellow':return label+(s.yellowPump?'ON':'OFF')+(i.ac?'':' · 未受电')
    case 'beacon':return label+(s.beacon?'ON':'OFF')+(i.ac?'':' · 未受电')
    case 'nav-logo':return label+(s.nav?'2':'OFF')+(i.ac?'':' · 未受电')
    case 'dome':return label+(s.dome?'BRT':'OFF')+(i.ac?'':' · 未受电')
    case 'seat-belts':return label+(s.belts?'ON':'OFF')+(i.ac?'':' · 未受电')
    case 'sd':if(i.sd==='APU' && i.apuN!==null) return label+'APU · N '+i.apuN+'% · EGT '+i.egt+' °C，已记录'
      return label+(i.readable?s.page+' 已记录':i.sd??'无可读显示')
    case 'ewd':return label+(i.readable?'备忘 已记录':i.sd??'无可读显示')
    default:return 'ECAM · '+(i.sd??'无可读显示')
  }
}

export default function SystemsDeck(props:Props) {
  const task=useAirlinerTask()
  const [snapshot,send]=useMachine(systemLesson,{input:task?.group==='systems'?task.question as SystemStart:props.sample==='pumps'?'pumps':'cold'})
  useLessonBookmark('a320','systems',snapshot.context.start,systemComplete(snapshot.context),systemCases)
  const round=snapshot.context
  return <Classroom<SystemStart,SystemAction> {...props} round={round} send={send} cases={systemCases}
    chapter={round.start==='pumps'||round.start==='lights'?'services':'apu'}
    item={systemCases[round.start]} complete={systemComplete(round)} pending={nextSystemCheck(round)}/>
}

export function EnginesDeck(props:Props) {
  const task=useAirlinerTask()
  const [snapshot,send]=useMachine(engineLesson,{input:task?.group==='engines'?{start:task.question as EngineStart,stage:task.stage}:props.sample==='start'?'air':'cold'})
  useLessonBookmark('a320','engines',snapshot.context.start,snapshot.context.complete,engineCases,snapshot.context.stage)
  const round=snapshot.context
  const item=engineTasks[round.stage]
  return <Classroom<EngineStart,EngineAction> {...props} round={round} send={send} cases={engineCases} stage={item.title}
    chapter={{prep:'prepare',dual:'start',fault:'start',single:'start',after:'after',parking:'parking',secure:'secure'}[round.stage]}
    item={item} complete={round.complete} pending={nextEngineCheck(round)}/>
}

type ClassProps<S extends string,A extends EngineAction>=Props & {
  round:{start:S;state:Systems;answer?:string;history:{id?:A;state:Systems;answer?:string;accepted?:boolean}[]}
  cases:Record<S,{title:string}>
  item:{task:string;principle:string;question:string;choices:string[];tablet:string}
  pending?:{target:A;region:string;hint:string}
  chapter:string
  stage?:string
  complete:boolean
  send:(event:{type:'reset';start:S}|{type:'touch';id:A}|{type:'answer';choice:string})=>void
}

function Classroom<S extends string,A extends EngineAction>({night,header,play,back,
  round,send,cases,stage,item,complete,pending,sample,chapter}:ClassProps<S,A>) {
  const nodes=stage?engineNodes:targets
  const [aim,focus]=useState<View>()
  const [guide,setGuide]=useState(true)
  const [lookup,inspect]=useState(false)
  const [card,choose]=useState<{id:string;view?:View}>()
  const [press,animate]=useState<{id:EngineAction}>()
  const [paused,pause]=useState(false)
  const [hint,setHint]=useState(0)
  const [replay,review]=useState<number>()
  const [message,say]=useState('')
  const [saved,note]=useState('')
  const dialog=useRef<HTMLDialogElement>(null)
  const requested=useRef<Help>('lookup')
  const history=round.history
  const latest=history.at(-1)
  const record=replay===undefined?undefined:history[replay]
  const selected=record?.id && nodes.includes(record.id)?resolvePart(record.id):undefined
  const state=record?.state??round.state
  const power=useMemo(()=>systemPower(state),[state])
  const indications=systemIndications(state)
  const key=notebook+(stage?'engines:':'systems:')+round.start+':'
  useEffect(()=>{
    function read() {
      try {
        note([localStorage.getItem(key+'guided')==='1'?'带练已核对':'',localStorage.getItem(key+'solo')==='1'?'无提示已核对':''].filter(Boolean).join(' · '))
      } catch {note('本机存储不可用')}
    }
    if(complete) {
      try {localStorage.setItem(key+(guide?'guided':'solo'),'1')} catch {note('本机存储不可用');return}
    }
    read()
    window.addEventListener('storage',read)
    return ()=>window.removeEventListener('storage',read)
  },[key,complete,guide])

  const energy=useEnergyPrinciple({
    state,enabled:guide,replay,focus,initial:sample,exitCard:()=>inspect(false),
    suggested:stage || round.start==='bleed'?'start':round.start==='pumps'?'pumps':'power',
    starts:(Object.keys(cases) as S[]).filter(start=>start!=='lights').map(start=>({
      label:!stage && start==='cold'?'有外电':start==='battery'?'无外电':start==='bleed'?'APU 已供电':cases[start].title,
      select:()=>reset(start),topic:start==='pumps'?'pumps':undefined
    }))
  })
  function reset(start:S) {
    energy.close()
    send({type:'reset',start})
    pause(false)
    review(undefined)
    animate(undefined)
    setHint(0)
    say('')
  }
  function open(help:Help) {
    if(help==='lookup') {
      choose(undefined)
      inspect(true)
    }
    if(help==='tablet') window.open('/companion/#a320/'+item.tablet,'_blank','noopener')
    if(help==='replay') {
      animate(undefined)
      review(history.length-1)
    }
  }
  function request(help:Help) {
    if(!guide && (!complete || help==='guide')) {
      requested.current=help
      dialog.current?.showModal()
    } else open(help)
  }
  function touch(id:EngineAction) {
    if(paused || record || lookup) return
    const physical=!['gpu','advance','ewd','sd','efb','thrust-1','thrust-2','rud-trim-read'].includes(id)
    const push=id in systemLabels || id.startsWith('ecam-') || id==='rud-trim-reset'
    animate(physical && push && !toggles.includes(id)?{id}:undefined)
    if(physical && !masterLocked(state,id)) play(id)
    setHint(0)
    say('')
    send({type:'touch',id:id as A})
  }
  function hit(name:string,uv?:{x:number;y:number}) {
    const part=resolvePart(name)
    if(lookup) {
      const id=part?.id??target(name,true)
      choose(id?{id,view:part?.view??locatePart(id)?.view}:undefined)
      return
    }
    if(paused) return
    const external=target(name,false)==='external-read'
    energy.read(external?'external-read':name,uv)
    if(record) return
    if(external) return say('EXT PWR · '+(indications.external??'灯灭'))
    if(part?.lamp) return say(part.lamp)
    const node=part?.node
    if(!node || !nodes.includes(node) || name.endsWith('Label') ||
      (name.endsWith('Legend') && !node.startsWith('ecam-') && !['eng-1','eng-2','park-brk'].includes(node))) {
      say(part?part.label+' · 仅辨认':'此处没有可操作的设备。')
      return
    }
    touch(node as A)
  }
  const result=message || (latest?.id?feedback(latest.id,state,history.at(-2)?.state):
    latest?.answer?complete?'核对通过':latest.accepted?'本段通过 · 继续'+stage:'尚未吻合，请重新核对操作和读数。':'')
  return <div className={'app air-deck'+(night?' night':'')} onKeyDown={e=>{
    if(e.key==='Escape' && lookup) inspect(false)
  }}>
    {header(lookup,lookup?()=>inspect(false):()=>request('lookup'))}
    <main>
      <Cockpit label="A320neo 三维座舱" views={stage?engineViews:views} aim={aim} lookup={lookup} night={night} targets={stage?engineTargets:targets} hit={hit}>
        <Model step={paused||record||lookup?undefined:history.length}
          state={power} night={night} systems={state} press={press}/>
      </Cockpit>
      <aside><div className="air-rail">
        {lookup?<><div className="row"><button onClick={()=>inspect(false)}><ArrowLeft/>回到练习</button><span>只读 · 已暂停</span></div>
          <Lookup principle={energy.card(card?.id)} picked={card?.id} cockpit={{view:card?.view,focus,status:currentReading(card?.id,power,state)}}
            choose={(id,term)=>choose(id?{id,view:locatePart(id,term)?.view}:undefined)}/>
        </>:<>
          <div className="row"><button onClick={back}><ArrowLeft/>上电对照</button>
            <button aria-label="重置本题" onClick={()=>reset(round.start)}><RotateCcw/>重置</button></div>
          <div className="row"><h1>{stage?'双发与关车':'地面能源'}</h1>
            {!record && <button onClick={()=>pause(!paused)}>{paused?'继续练习':'暂停'}</button>}</div>
          <div className="row">
            <select aria-label={stage?'双发情景':'能源情景'} value={round.start} onChange={e=>reset(e.target.value as S)}>
              {(Object.keys(cases) as S[]).map(k=><option key={k} value={k}>{cases[k].title}</option>)}
            </select>
            {!record && <button onClick={()=>{
              if(!guide && !complete) return request('guide')
              reset(round.start)
              setGuide(!guide)
            }}>{guide?'无提示重做':'重新带练'}</button>}
          </div>
          {energy.panel}
          {record?<div className="air-replay">
            <h2>回放 · 第 {replay!+1} 步</h2>
            <p>{record.id?feedback(record.id,state,history[replay!-1]?.state):'读回 · '+record.answer}</p>
            <p>SD　{indications.sd??'无显示'}{indications.sd==='ELEC' && '　/　交流来源　'+indications.source}</p>
            <div className="row">
              {selected && <>
                <button onClick={()=>focus({...selected.view})}>定位实物</button>
                <button onClick={()=>{choose(selected);inspect(true)}}>查阅该处</button>
              </>}
              <button onClick={()=>review(undefined)}>退出回放</button>
            </div>
            <details open><summary>操作记录</summary>
              {history.map(({id,answer},j)=><button key={j} aria-current={j===replay?'step':undefined}
                onClick={()=>review(j)}>{j+1}　{id?engineLabels[id]:answer}<ChevronRight/></button>)}
            </details>
          </div>:paused?<p role="status">已暂停，机上状态和读数保留。</p>:<>
            {stage && <h2>{stage}</h2>}
            <p>{item.task}</p>
            {guide && !complete && <div className="air-cue">
              <p>{!pending?'根据刚才的仪表和灯窗选择读回。':hint===0?item.principle:hint===1?pending.region:pending.hint}</p>
              {pending && (hint<2?<button onClick={()=>setHint(hint+1)}>{hint?'操作提示':'区域提示'}<ChevronRight/></button>:
                nodes.includes(pending.target) && <button onClick={()=>focus(resolvePart(pending.target)?.view)}><Crosshair/>定位实物</button>)}
            </div>}
            <div className="row air-ground">
              {state.gpuService?<button onClick={()=>touch('gpu')}>{state.externalAvailable?'撤去 GPU':'请求 GPU'}</button>:<span>地勤不可用</span>}
              <button disabled={isEngines(state)?!canAdvance(state):!state.selfTest && !state.starting} onClick={()=>touch('advance')}>推进模拟</button>
            </div>
            <p role="status" className={complete?'air-met':'air-result'}>{result}</p>
            {complete && <SendGuide aircraft="a320" chapter={chapter} control={round.start==='bleed'?item.tablet:undefined}/>}
            {stage && complete && <ContrastLink topic="a320"/>}
            <div className="air-question"><h2>{item.question}</h2>
              {item.choices.map(choice=><button key={choice} aria-pressed={round.answer===choice} onClick={()=>{
                say('')
                send({type:'answer',choice})
              }}>{choice}<ChevronRight/></button>)}
            </div>
            <div className="row"><span>已记录 {history.length} 步</span>
              <button disabled={!history.length} onClick={()=>request('replay')}>查看回放</button></div>
          </>}
          <div className="row"><button onClick={()=>request('tablet')}>平板速查</button><small>{saved}</small></div>
          <details>
            <summary>操作与课堂范围</summary>
            <p>拖动转头，滚轮或双指变焦。聚焦画布后用方括号键瞄准，方向键微调，Enter 操作。中央台按页键后，点中央下屏 SD 或上屏 E/WD 记录。</p>
            {stage?<p>点实物切换两档，点手柄、屏幕和数字窗取证。方括号键俯身瞄准。主开关 ON 后按「推进模拟」分幅观察。缺气未成须关回重试。两侧独立演示，未模拟共用气源的供气能力，不提供实机同时启动指导。机位、舱门、推力杆和油量固定，未模拟完整配电、自动选页、APU 冷却和 PTU。</p>:
              <p>启动和自检用「推进模拟」切换画面，不计时。灯光取两档，双发停机，油量固定。未模拟完整配电、PTU 和自动选页。</p>}
          </details>
          <small>ECAM 课堂示意 · 游戏待核，仅供模拟学习</small>
        </>}
      </div></aside>
    </main>
    <dialog ref={dialog} aria-label="转为带练">
      <h2>转为带练？</h2><p>保留操作和读数，本轮不再计为无提示重做。</p>
      <div className="row">
        <button onClick={()=>dialog.current?.close()}>继续重做</button>
        <button className="primary" onClick={()=>{
          dialog.current?.close()
          setGuide(true)
          open(requested.current)
        }}>转为带练</button>
      </div>
    </dialog>
  </div>
}

export { engineViews, engineTargets, feedback as engineFeedback }
