import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useMachine } from '@xstate/react'
import { ArrowLeft, ChevronRight, Crosshair, RotateCcw } from 'lucide-react'
import Cockpit, { type View } from '../Cockpit'
import { aimAt, closeViews, locatePart, pickPart } from './cockpit'
import { Model } from './Model'
import Lookup from './Lookup'
import type { Pulse } from './motion'
import { systemAction, systemMotion, systemNodes } from './systemPanel'
import { airSettings, systemLabels, systemPower, type Step, type SystemAction, type SystemStart } from './systems'
import { nextSystemCheck, systemCases, systemComplete, systemLesson, systemReading, type SystemRound } from './systemsLesson'

type Props={night:boolean;header:(active:boolean,toggle:()=>void)=>ReactNode;play:()=>void;back:()=>void}
const views={
  回正:closeViews.回正,抬头看顶板:closeViews.抬头看顶板,电源近看:closeViews.电源近看,
  配电:aimAt('apu-off-bus'),启动:aimAt('apu'),气源:aimAt('isolation'),温度:aimAt('air-temp'),
  燃油:aimAt('fuel-fwd-2Low'),液压:aimAt('hyd-1'),MFD:aimAt('mfd-sys'),
  机长内屏:aimAt('nd'),副驾驶内屏:aimAt('right-nd'),PFD:closeViews.PFD
}
const targets=systemNodes.map(aimAt)
const steps={back:'上拨 / 左转',forward:'下拨 / 右转'}
type RecordItem=SystemRound['history'][number]

function feedback({id,step,state:s}:RecordItem) {
  if(!id) return ''
  const label=systemLabels[id]+' · '
  const read=systemReading(s,id)
  if(read) return label+read
  const off=step==='back'||id==='grd-off'
  if(id in s.switches) return label+(s.switches[id as keyof typeof s.switches]?'ON':'OFF')
  if(id in airSettings) {
    const key=id as keyof typeof airSettings
    return label+airSettings[key][s.air[key]]
  }
  switch(id) {
    case 'gpu':return s.externalAvailable?'外电已连接。':'地勤已撤去 GPU。'
    case 'advance':return '已推进到下一幅仪表画面。'
    case 'bat-guard':return (s.guardOpen?'已翻开':'已合上')+' · BAT '+(s.battery?'ON':'OFF')
    case 'bat':return label+(s.battery?'ON':'OFF')
    case 'apu':return label+({off:'OFF',on:'ON · 未启动',starting:'START 请求 · 回到 ON',running:'ON',cooling:'OFF · 冷却中'})[s.apu]
    case 'grd-off':case 'grd-pwr':return label+(off?'OFF 请求':s.externalAvailable?'ON 请求':'外电不可用，未接入')
    case 'apu-gen-1':case 'apu-gen-2':case 'gen-1':case 'gen-2':
      return label+(off?'OFF 请求':'ON 请求'+(id.startsWith('gen-')||s.apu!=='running'?' · 未接入':''))
    case 'mfd-sys':return label+(s.sys?'已选页':'未显示')
    case 'pfd':case 'nd':case 'right-nd':
      return label+(s.selfTest?'自检中':id==='right-nd'&&!s.sys?'无 SYS 读数':'无显示')
    default:return label+'无有效读数'
  }
}

export default function SystemsDeck({night,header,play,back}:Props) {
  const [snapshot,send]=useMachine(systemLesson,{input:'cold'})
  const r=snapshot.context
  const item=systemCases[r.start]
  const [aim,focus]=useState<View>()
  const [direction,setDirection]=useState<Step>()
  const [pulse,animate]=useState<Pulse>()
  const [guide,setGuide]=useState(true)
  const [paused,pause]=useState(false)
  const [lookup,inspect]=useState(false)
  const [reading,read]=useState<{id:string;view?:View;side?:string}>()
  const [hint,setHint]=useState(0)
  const [replay,review]=useState<number>()
  const [message,say]=useState('')
  const [note,save]=useState('')
  const turn=useRef<HTMLDialogElement>(null)
  const pending=useRef<()=>void>(()=>{})
  const recorded=useRef<SystemRound>(undefined)
  const record=replay===undefined?undefined:r.history[replay]
  const state=record?.state??r.state
  const power=useMemo(()=>systemPower(state),[state.guardOpen,state.battery,state.externalAvailable,
    state.externalInUse,state.apu,state.apuGen[0],state.apuGen[1]])
  const motion=useMemo(()=>systemMotion(state),[state])
  const current=nextSystemCheck(r)
  const complete=systemComplete(r)
  const last=r.history.at(-1)
  const key='learning-airplane-driving:737:systems:'+r.start+':'+(guide?'guided':'solo')
  useEffect(()=>{
    if(complete&&recorded.current!==r) {
      recorded.current=r
      try {localStorage.setItem(key,'passed')} catch {save('本机存储不可用');return}
    }
    function saved() {
      try {save(localStorage.getItem(key)==='passed'?(guide?'带练已核对':'无提示已核对'):'')}
      catch {save('本机存储不可用')}
    }
    saved()
    window.addEventListener('storage',saved)
    return ()=>window.removeEventListener('storage',saved)
  },[complete,guide,key,r])

  function reset(start:SystemStart) {
    send({type:'reset',start})
    animate(undefined)
    setDirection(undefined)
    pause(false)
    review(undefined)
    say('')
    setHint(0)
  }
  function help(fn:()=>void) {
    if(guide) return fn()
    pending.current=fn
    turn.current?.showModal()
  }
  function card(name:string) {
    const {node,id,item,side,label}=pickPart(name)
    const display=node==='nd'?'fuel-qty':node==='right-nd'&&state.sys?'hyd-display':id
    read(item?{id:display,view:aimAt(node),side:[side,label!==item.label?label:''].filter(Boolean).join(' · ')}:undefined)
  }
  function touch(id:SystemAction,step=direction) {
    if(paused||record||lookup) return
    const request=id==='grd-off'?'grd-pwr':id
    const spring=/^(grd-pwr|apu-gen-[12]|gen-[12]|mfd-sys)$/.test(request)
    const start=id==='apu'&&step!=='back'&&(state.apu==='on'||state.apu==='off'&&!step)
    animate(spring||start?{node:request,sign:step==='back'||id==='grd-off'?-1:1}:undefined)
    if(spring||id==='apu'||id==='bat'||id==='bat-guard'||id in state.switches||id in airSettings) play()
    say('')
    setHint(0)
    send({type:'touch',id,step})
  }
  function hit(name:string) {
    if(lookup) return card(name)
    if(paused||record) return
    const id=systemAction(name)
    if(id) return touch(id,name==='grd-on'?'forward':direction)
    say((pickPart(name).label||'此处')+' · 仅辨认')
  }
  const result=message||(complete?'核对通过':r.answer!==undefined?'尚未吻合，请重新核对操作和读数。':last?feedback(last):'')
  const pendingFrame=state.selfTest||state.apu==='starting'||state.apu==='cooling'
  const target=record?.id&&systemNodes.includes(record.id)?record.id:undefined
  return <div className={'app air-deck max-deck'+(night?' night':'')} onKeyDown={e=>{
    if(e.key==='Escape'&&lookup) inspect(false)
  }}>
    {header(lookup,()=>lookup?inspect(false):help(()=>{read(undefined);inspect(true)}))}
    <main>
      <Cockpit label="737 MAX 8 三维座舱" lookup={lookup} views={views} aim={aim} targets={targets} hit={hit} night={night}>
        <Model state={power} systems={state} motion={motion} pulse={record?undefined:pulse} night={night}/>
      </Cockpit>
      <aside><div className="air-rail">
        {lookup?<>
          <div className="row"><button onClick={()=>inspect(false)}><ArrowLeft/>回到练习</button><span>只读 · 已暂停</span></div>
          {reading?.side&&<p>{reading.side}</p>}
          {reading?.view&&<button className="text" onClick={()=>focus({...reading.view!})}>定位实物</button>}
          <Lookup id={reading?.id} choose={id=>read(id?{id,view:id==='mfd'?views.MFD:locatePart(id)}:undefined)}/>
        </>:<>
          <div className="row"><button onClick={back}><ArrowLeft/>地面供电</button>
            <button aria-label="重置本题" onClick={()=>reset(r.start)}><RotateCcw/>重置</button></div>
          <div className="row"><h1>地面系统</h1>
            {!record&&<button onClick={()=>pause(!paused)}>{paused?'继续练习':'暂停'}</button>}</div>
          <div className="row">
            <select value={r.start} aria-label="系统情景" onChange={e=>reset(e.target.value as SystemStart)}>
              {(Object.keys(systemCases) as SystemStart[]).map(id=><option key={id} value={id}>{systemCases[id].title}</option>)}
            </select>
            {!record&&<button onClick={()=>{
              if(!guide) return help(()=>{})
              reset(r.start)
              setGuide(false)
            }}>{guide?'无提示重做':'重新带练'}</button>}
          </div>
          {record?<div className="air-replay">
            <h2>回放 · 第 {replay!+1} 步</h2>
            <p>{record.id?feedback(record):'作答 · '+item.choices[record.choice!]}</p>
            <div className="row">
              {target&&<>
                <button onClick={()=>focus(aimAt(target))}>定位实物</button>
                <button onClick={()=>{card(target);inspect(true)}}>查阅这一步</button>
              </>}
              <button onClick={()=>review(undefined)}>退出回放</button>
            </div>
          </div>:paused?<p role="status">已暂停，保留仪表与操作记录。</p>:<>
            <p>{item.task}</p>
            {!complete&&<div className="air-cue">
              {guide&&<p>{!current?'按实物读数选择答案。':hint===0?item.principle:hint===1?current.region:current.hint}</p>}
              {(!guide||current)&&hint<2?<button onClick={()=>help(()=>setHint(hint+1))}>{hint?'操作提示':'下一步提示'}<ChevronRight/></button>:
                current&&systemNodes.includes(current.target)&&<button onClick={()=>focus(aimAt(current.target))}><Crosshair/>定位实物</button>}
            </div>}
            <div className="air-motion" role="group" aria-label="实物点击方式">
              <button aria-pressed={!direction} onClick={()=>setDirection(undefined)}>自动</button>
              {(Object.keys(steps) as Step[]).map(step=><button key={step} aria-pressed={direction===step}
                onClick={()=>setDirection(direction===step?undefined:step)}>{steps[step]}</button>)}
            </div>
            <div className="row air-ground">
              <button disabled={r.start==='battery'} onClick={()=>touch('gpu')}>{state.externalAvailable?'撤去 GPU':'请求 GPU'}</button>
              <button disabled={!pendingFrame} onClick={()=>touch('advance')}>推进模拟</button>
            </div>
            <p role="status" className={complete?'air-met':'air-result'}>{result}</p>
            <div className="air-question">
              <h2>{item.question}</h2>
              {item.choices.map((choice,j)=><button key={choice} aria-pressed={r.answer===j}
                onClick={()=>{say('');send({type:'answer',choice:j})}}>{choice}<ChevronRight/></button>)}
            </div>
          </>}
          <details open={record?true:undefined}>
            <summary>操作记录 · {r.history.length}</summary>
            {r.history.map(({id,choice},j)=><button key={j} aria-current={replay===j?'step':undefined}
              onClick={()=>help(()=>{animate(undefined);review(j)})}>
              {j+1}　{id?systemLabels[id]:'作答 · '+item.choices[choice!]}<ChevronRight/></button>)}
          </details>
          <details><summary>操作与课堂范围</summary>
            <p>拖动转头，滚轮或双指变焦。点击切换或先选方向再点杆帽。自动时点 APU 启动，再点停止。瞬时拨杆默认向 ON。三档件可先选方向移一档。</p>
            <p>Tab 到画布，方括号键逐个瞄准，Enter 操作，Home 回正，方向键转头。启动、冷却和显示自检后点「推进模拟」。仅在机上点读才记录。</p>
            <p>双发停机，APU 直流供油条件已备。仪表、自检、跨供和动作使用固定样例，游戏待核，不计游戏成绩。</p>
          </details>
          <div className="row"><button onClick={()=>help(()=>window.open('/companion/#737/'+item.tablet,'_blank','noopener'))}>平板速查</button></div>
          <small>固定停机位 · 仅供模拟学习{note?'　'+note:''}</small>
        </>}
      </div></aside>
    </main>
    <dialog ref={turn} aria-label="转为带练">
      <h2>转为带练？</h2>
      <p>保留当前操作和读数，本轮不计作无提示重做。</p>
      <div className="row">
        <button onClick={()=>turn.current?.close()}>继续重做</button>
        <button className="primary" onClick={()=>{turn.current?.close();setGuide(true);pending.current()}}>转为带练</button>
      </div>
    </dialog>
  </div>
}
