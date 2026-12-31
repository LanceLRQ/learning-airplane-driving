import type { Play } from '../jetSound'
import SendGuide from '../../SendGuide'
import { currentReading } from './reading'
import { useCockpitDisplay } from '../../CockpitDisplay'
import { useAirlinerTask, useLessonBookmark } from '../useLessonBookmark'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useMachine } from '@xstate/react'
import { ArrowLeft, ChevronRight, Crosshair, RotateCcw } from 'lucide-react'
import Cockpit, { type View } from '../Cockpit'
import { ndMiss, pickPart } from './cockpit'
import { Model } from './Model'
import { headingDial } from './direct'
import Lookup from './Lookup'
import { useAvionicsPrinciple } from './useAvionicsPrinciple'
import type { AvionicsTopic } from './avionicsPrinciple'
import type { Pulse } from './motion'
import { modeNodes, modeReading, type ModeAction, type ModeStart, type ModeStep } from './modes'
import { modeCases, modeLesson, modesComplete, nextModeCheck, type ModeRound } from './modeLesson'
import { modeAction, modeLocation, modeMotion, modeView, modeViews } from './modePanel'
import { systemPower } from './systems'

type Props={
  night:boolean;header:(active:boolean,toggle:()=>void)=>ReactNode;play:Play;back:()=>void
  radio?:AudioContext|null;avionicsSample?:AvionicsTopic
}
export const targets=modeNodes.map(modeView)
const directions={back:'左转 / DN',forward:'右转 / UP',read:'点读'}
const label=(id:ModeAction)=>id==='pause'?'暂停 / 继续':id==='advance'?'推进模拟':pickPart(id).label||id
type Frame=ModeRound['history'][number]

export function feedback({state:s,id,step}:Frame) {
  if(!id) return ''
  if(id==='advance') return '已推进一个样本，请核对机上仪表。'
  if(id==='pause') return s.paused?'已暂停':'已继续'
  const name=label(id)+' · '
  const reading=modeReading(s,id)
  if(id.includes('reset-')&&reading) return reading
  if(reading) return name+reading
  if(step==='read') return name+'只读，未操作'
  if(id==='co') return name+modeReading(s,'speed')
  return name+'已按下，核对灯与主屏。'
}

export function modeEffect(play:Play,animate:(pulse?:Pulse)=>void,id:ModeAction,step?:ModeStep) {
  const spring=/^(cmd-[ab]|co|hdg-sel|alt-hld|lnav|vs-mode|speed-mode|(?:right-)?(?:ap-disc|reset-[01])|at-disc-[12])$/.test(id)
  animate(spring&&step!=='read'?{node:id,sign:1}:undefined)
  if(step!=='read'&&id!=='pfd'&&id!=='nd'&&id!=='advance'&&id!=='pause') play(id)
}

export function useAlert(radio:Props['radio'],alert:boolean) {
  const {interrupted}=useCockpitDisplay()
  useEffect(()=>{
    if(!alert||!radio||interrupted) return
    // 本地合成的短促非音乐提示，红色 A/P 指示在静音时仍可读。
    const buffer=radio.createBuffer(1,Math.round(radio.sampleRate*.68),radio.sampleRate)
    const samples=buffer.getChannelData(0)
    for(let i=0;i<samples.length;i++) {
      const t=i/radio.sampleRate
      samples[i]=.033*Math.sin(t*5215)*Math.max(0,Math.sin(15*t))**2
    }
    const source=radio.createBufferSource()
    source.buffer=buffer
    source.loop=true
    source.connect(radio.destination)
    source.start()
    return ()=>source.stop()
  },[radio,alert,interrupted])
}

export default function ModesDeck({night,header,play,back,radio,subject,avionicsSample}:Props&{subject?:string}) {
  const task=useAirlinerTask()
  const [snapshot,send]=useMachine(modeLesson,{input:task?.group==='modes'?task.question as ModeStart:subject==='disconnect'||avionicsSample==='cmd'?'ap':subject==='nav'||avionicsSample==='nav'?'nav':'manual'})
  const r=snapshot.context
  const item=modeCases[r.start]
  const [aim,focus]=useState<View>()
  const [direction,setDirection]=useState<ModeStep>()
  const [pulse,animate]=useState<Pulse>()
  const [guide,setGuide]=useState(true)
  const [lookup,inspect]=useState(false)
  const [reading,read]=useState<{id:string;view?:View;side?:string}>()
  const [hint,setHint]=useState(0)
  const [replay,review]=useState<number>()
  const [message,say]=useState('')
  const [note,save]=useState('')
  const turn=useRef<HTMLDialogElement>(null)
  const pending=useRef<()=>void>(()=>{})
  const recorded=useRef<ModeRound>(undefined)
  const record=replay===undefined?undefined:r.history[replay]
  const s=record?.state??r.state
  const trace=useAvionicsPrinciple({
    state:guide?s:undefined,start:r.start,frame:replay,initial:avionicsSample,
    lookup,card:reading?.id,exitCard:()=>inspect(false),focus,
    starts:Object.entries(modeCases).filter(([id])=>id!=='vertical').map(([id,c])=>({id,label:c.title,select:()=>reset(id as ModeStart)}))
  })
  const paused=r.state.paused
  const display=useMemo(()=>record||lookup?{...s,paused:true}:s,[s,lookup,record])
  const p=s.systems
  const power=useMemo(()=>systemPower(p),[p])
  const motion=useMemo(()=>modeMotion(s),[s])
  const current=nextModeCheck(r)
  const complete=modesComplete(r)
  useLessonBookmark('737','modes',r.start,complete,modeCases)
  const last=r.history.at(-1)
  const key='learning-airplane-driving:737:modes:'+r.start+':'+(guide?'guided':'solo')
  const alert=display.apAlert&&!display.paused
  useAlert(radio,alert)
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

  function reset(start:ModeStart) {
    trace.close()
    send({type:'reset',start})
    animate(undefined)
    setDirection(undefined)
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
    read(item?{id:node==='pfd'?'fma':id,view:modeView(node),side:[side,label!==item.label?label:''].filter(Boolean).join(' · ')}:undefined)
  }
  function touch(id:ModeAction,step?:ModeStep) {
    if(paused&&id!=='pause'||record||lookup||turn.current?.open) return
    modeEffect(play,animate,id,step)
    say('')
    setHint(0)
    trace.read(id,step)
    send({type:'touch',id,step})
  }
  function hit(name:string,uv?:{x:number}) {
    if(lookup) return card(name)
    if(paused||record) return
    const id=modeAction(name)
    if(!id) {
      const {node,label}=pickPart(name)
      const dial=node.endsWith('Window')&&modeAction(node.slice(0,-6))
      if(dial) return touch(dial,'read')
      return say((label||'此处')+' · 仅辨认')
    }
    const miss=ndMiss(id,uv?.x)
    if(miss) return say(miss)
    const dial=['heading','course','right-course','altitude','speed','vs'].includes(id)
    touch(id,direction==='read'||dial?direction:undefined)
  }
  const result=message||(complete?'核对通过':r.answer!==undefined?'尚未吻合，请重新核对操作和读数。':last?feedback(last):'')
  const target=record?.id&&modeAction(record.id)
  return <div className={'app air-deck max-deck'+(night?' night':'')} onKeyDown={e=>{
    if(e.key==='Escape'&&lookup) inspect(false)
  }}>
    {header(lookup,()=>lookup?inspect(false):help(()=>{read(undefined);inspect(true)}))}
    <main>
      <Cockpit label="737 MAX 8 三维座舱" lookup={lookup} views={modeViews} aim={aim} targets={targets} hit={hit} night={night}
        dial={paused||record||lookup||direction==='read'?undefined:name=>headingDial(name,touch)}>
        <Model step={paused||record||lookup?undefined:r.history.length}
          state={power} systems={p} modes={display} motion={motion} pulse={record?undefined:pulse} night={night}/>
      </Cockpit>
      <aside><div className="air-rail">
        {lookup?<>
          <div className="row"><button onClick={()=>inspect(false)}><ArrowLeft/>回到练习</button><span>只读 · 已暂停</span></div>
          {reading?.side&&<p>{reading.side}</p>}
          <Lookup principle={trace.panel} id={reading?.id} cockpit={{view:reading?.view,focus,covered:reading?.id==='bat'&&!power.guardOpen,
            status:currentReading(reading?.id,power,p,display)}}
            choose={(id,term)=>read(id?{id,view:modeLocation(id,term)}:undefined)}/>
        </>:<>
          <div className="row"><button onClick={back}><ArrowLeft/>地面供电</button>
            <button aria-label="重置本题" onClick={()=>reset(r.start)}><RotateCcw/>重置</button></div>
          <div className="row"><h1>MCP 与模式</h1>
            {!record&&<button onClick={()=>touch('pause')}>{paused?'继续练习':'暂停'}</button>}</div>
          <div className="row">
            <select value={r.start} aria-label="模式情景" onChange={e=>{
              if(!trace.open||window.confirm('切换情景将清除当前操作和点读，继续吗？')) reset(e.target.value as ModeStart)
            }}>
              {Object.entries(modeCases).map(([id,c])=><option key={id} value={id}>{c.title}</option>)}
            </select>
            {!record&&<button onClick={()=>{
              if(!guide) return help(()=>{})
              reset(r.start)
              setGuide(false)
            }}>{guide?'无提示重做':'重新带练'}</button>}
          </div>
          {trace.panel}
          {record?<div className="air-replay">
            <h2>回放 · 第 {replay!+1} 步</h2>
            <p>{record.id?feedback(record):'作答 · '+item.choices[record.choice!]}</p>
            <div className="row">
              {target&&<>
                <button onClick={()=>focus(modeView(target))}>定位实物</button>
                <button onClick={()=>{card(target);inspect(true)}}>查阅这一步</button>
              </>}
              <button onClick={()=>review(undefined)}>退出回放</button>
            </div>
          </div>:paused?<p role="status">已暂停，保留仪表与操作记录。</p>:<>
            <p>{item.task}</p>
            {!complete&&<div className="air-cue">
              {guide&&<p>{!current?'按实物读数选择答案。':hint===0?item.principle:hint===1?current.region:current.hint}</p>}
              {(!guide||current)&&hint<2?<button onClick={()=>help(()=>setHint(hint+1))}>{hint?'操作提示':'下一步提示'}<ChevronRight/></button>:
                current&&modeAction(current.target)&&<button onClick={()=>focus(modeView(current.target))}><Crosshair/>定位实物</button>}
            </div>}
            <div className="air-motion" role="group" aria-label="实物点击方式">
              <button aria-pressed={!direction} onClick={()=>setDirection(undefined)}>自动</button>
              {(Object.keys(directions) as ModeStep[]).map(step=><button key={step} aria-pressed={direction===step}
                onClick={()=>setDirection(direction===step?undefined:step)}>{directions[step]}</button>)}
            </div>
            <div className="row air-ground">
              <span>固定空中样本</span>
              <button onClick={()=>touch('advance')}>推进模拟<ChevronRight/></button>
            </div>
            <p role="status" className={complete?'air-met':'air-result'}>{result}</p>
            {complete && <SendGuide aircraft="737" chapter={r.start}/>}
            <div className="air-question">
              <h2>{item.question}</h2>
              {item.choices.map((choice,j)=><button key={choice} aria-pressed={r.answer===j}
                onClick={()=>{say('');send({type:'answer',choice:j})}}>{choice}<ChevronRight/></button>)}
            </div>
          </>}
          <details open={record?true:undefined}>
            <summary>操作记录 · {r.history.length}</summary>
            {r.history.map(({id,step,choice},j)=><button key={j} aria-current={replay===j?'step':undefined}
              onClick={()=>help(()=>{animate(undefined);review(j)})}>
              {j+1}　{id?label(id)+(step?' · '+directions[step]:''):'作答 · '+item.choices[choice!]}<ChevronRight/></button>)}
          </details>
          <details><summary>操作与课堂范围</summary>
            <p>拖动转头，双指或滚轮变焦。点屏和窗只读数。点拨杆切换位置，旋钮默认增加。按住 HEADING 内钮上下拖动或滚动，一格 1°。先选「点读」查灯，选「自动」按灯确认。</p>
            <p>Tab 聚焦画布，方括号逐件瞄准，Enter 操作，Home 回正。每次推进一个样本，转头和等待不会改变仪表。</p>
            <p>双发已供电，不接入游戏。仅练单通道，接通样本需已有横向和纵向指令。预位、截获和告警是课堂示意。复杂模式只辨认，游戏待核。</p>
          </details>
          <div className="row"><button onClick={()=>help(()=>window.open('/companion/#737/'+item.tablet,'_blank','noopener'))}>平板速查</button></div>
          <small>737 MAX 8 · 仅供模拟学习{note?'　'+note:''}</small>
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
