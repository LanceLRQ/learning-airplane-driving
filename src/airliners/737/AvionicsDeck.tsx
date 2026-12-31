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
import { dragSwitch, groundHold } from './direct'
import Lookup from './Lookup'
import { useAvionicsPrinciple } from './useAvionicsPrinciple'
import type { AvionicsTopic } from './avionicsPrinciple'
import type { Pulse } from './motion'
import { avionicsReading, atcModes, trainingFixes, type AvionicsAction, type AvionicsStart, type AvionicsStep } from './avionics'
import { avionicsCases, avionicsComplete, avionicsLesson, nextAvionicsCheck, type AvionicsRound } from './avionicsLesson'
import { avionicsAction, avionicsKey, avionicsLocation, avionicsMotion, avionicsNodes, avionicsView, avionicsViews, radioReception } from './avionicsPanel'
import { systemIndications, systemPower } from './systems'

type Props={
  night:boolean;header:(active:boolean,toggle:()=>void)=>ReactNode;play:Play;back:()=>void
  radio?:AudioContext|null;avionicsSample?:AvionicsTopic
}
export const targets=avionicsNodes.map(avionicsView)
const directions={back:'左转',forward:'右转',read:'点读'}
const label=(id:AvionicsAction)=>id==='gpu'?'地勤 GPU':id==='advance'?'推进模拟':pickPart(id).label||id
type Frame=AvionicsRound['history'][number]

export function feedback({state:s,id,step}:Frame) {
  if(!id) return ''
  const name=label(id)+' · '
  const p=s.systems
  if(step==='read') return name+(avionicsReading(s,id)??'只读，未操作')
  switch(id) {
    case 'bat-guard':case 'bat':return name+(p.guardOpen?'护盖已翻开':'护盖已合上')+' · BAT '+(p.battery?'ON':'OFF')
    case 'gpu':return p.externalAvailable?'GPU 已连接':'GPU 已撤去'
    case 'grd-off':case 'grd-pwr':return name+(id==='grd-off'||step==='back'?'OFF 请求':p.externalInUse?'ON 请求':'外电不可用')
    case 'advance':return '已推进模拟'
    case 'ground-available':return name+avionicsReading(s,id)
  }
  if(!systemIndications(p).readable) return name+(p.selfTest?'自检中':'无显示')
  const value=avionicsReading(s,id)
  if(value) return name+value
  if(id.startsWith('cdu-')||id.startsWith('lsk-')||id==='exec') {
    if(s.message) return name+s.message+' · CLR 消去提示'
    if(s.scratchpad) return name+'暂存 '+s.scratchpad
    if(id==='exec') return name+'已按下，核对页名'
    const page=s.page==='VIA'?'RTE 2/2':s.page
    return page===label(id)?page+' · 已选页':name+page
  }
  if(id==='xpdr-ident') return name+'仅辨认，未发送'
  if(id.startsWith('xpdr-')) return name+avionicsReading(s,'xpdr')
  if(id==='rtp-coarse'||id==='rtp-fine') return name+'STANDBY '+avionicsReading(s,'rtp-standby')
  return name+'已按下'
}

export function avionicsEffect(play:Play,animate:(pulse?:Pulse)=>void,id:AvionicsAction,step?:AvionicsStep) {
  const request=id==='grd-off'?'grd-pwr':id
  const spring=/^(grd-pwr|cdu-.+|lsk-.+|exec|rtp-(swap|[01])|xpdr-([0-7]|clr|ident))$/.test(request)||id==='audio-1'&&!step
  animate(spring&&step!=='read'?{node:request,sign:step==='back'||id==='grd-off'?-1:1}:undefined)
  if(step!=='read'&&(spring||/^(bat|rtp-(coarse|fine)|audio-1|xpdr-(select|mode))/.test(id))) play(request)
}

export function useRadioSample(radio:Props['radio'],signal:ReturnType<typeof radioReception>,paused:boolean) {
  const {interrupted}=useCockpitDisplay()
  const previous=useRef('')
  useEffect(()=>{
    if(interrupted||paused) return
    if(!signal) {previous.current='';return}
    if(!radio) return
    // 离开回放或从后台恢复时，不能再播一遍刚才的短声。
    const key=signal.caption+' '+signal.volume
    if(previous.current===key) return
    previous.current=key
    // 本地编制的短促试音。换频、关闭接收或静音即时切断。
    const buffer=radio.createBuffer(1,Math.round(radio.sampleRate*.68),radio.sampleRate)
    const samples=buffer.getChannelData(0)
    for(let i=0;i<samples.length;i++) {
      const t=i/radio.sampleRate
      samples[i]=signal.volume*.036*(Math.random()-.5)*(.18+Math.sin(t*16)**2)
    }
    const source=radio.createBufferSource()
    source.buffer=buffer
    source.connect(radio.destination)
    source.start()
    return ()=>source.stop()
  },[radio,signal?.caption,signal?.volume,interrupted,paused])
}

export default function AvionicsDeck({night,header,play,back,radio,avionicsSample}:Props) {
  const task=useAirlinerTask()
  const [snapshot,send]=useMachine(avionicsLesson,{input:task?.group==='avionics'?task.question as AvionicsStart:avionicsSample==='radio'?'radio-A':avionicsSample==='route'?'B':'A'})
  const r=snapshot.context
  const item=avionicsCases[r.start]
  const [aim,focus]=useState<View>()
  const [direction,setDirection]=useState<AvionicsStep>()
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
  const recorded=useRef<AvionicsRound>(undefined)
  const record=replay===undefined?undefined:r.history[replay]
  const s=record?.state??r.state
  const trace=useAvionicsPrinciple({
    state:guide?s:undefined,start:r.start,frame:replay,initial:avionicsSample,
    lookup,card:reading?.id,exitCard:()=>inspect(false),focus,
    starts:Object.entries(avionicsCases).filter(([id])=>!id.startsWith('atc-')).map(([id,c])=>({id,label:c.title,select:()=>reset(id as AvionicsStart)}))
  })
  const p=s.systems
  const power=useMemo(()=>systemPower(p),[p])
  const motion=useMemo(()=>avionicsMotion(s),[p,s.coarse,s.fine,s.volume,s.mode,s.unit])
  const current=nextAvionicsCheck(r)
  const complete=avionicsComplete(r)
  useLessonBookmark('737','avionics',r.start,complete,avionicsCases)
  const last=r.history.at(-1)
  const key='learning-airplane-driving:737:avionics:'+r.start+':'+(guide?'guided':'solo')
  const atc=r.start.startsWith('atc')
  const signal=!record&&!paused&&!lookup?radioReception(s):undefined
  useRadioSample(radio,signal,!!record||paused||lookup)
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

  function reset(start:AvionicsStart) {
    trace.close()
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
    const related=node==='lsk-6l'&&s.page==='LEGS'&&s.pendingChange?'erase':id
    read(item?{id:related,view:avionicsView(node),side:[side,label!==item.label?label:''].filter(Boolean).join(' · ')}:undefined)
  }
  function touch(id:AvionicsAction,step?:AvionicsStep) {
    if(paused||record||lookup||turn.current?.open) return
    avionicsEffect(play,animate,id,step)
    say('')
    setHint(0)
    trace.read(id,step)
    send({type:'touch',id,step})
  }
  function hit(name:string,uv?:{x:number}) {
    if(lookup) return card(name)
    if(paused||record) return
    const id=avionicsAction(name)
    if(!id) return say((pickPart(name).label||'此处')+' · 仅辨认')
    const miss=ndMiss(id,uv?.x)
    if(miss) return say(miss)
    const dial=id==='audio-1'||id==='xpdr-mode'||id==='xpdr-select'||id==='rtp-coarse'||id==='rtp-fine'||id==='grd-pwr'
    touch(id,direction==='read'?'read':name==='grd-on'?'forward':dial?direction:undefined)
  }
  const result=message||(complete?'核对通过':r.answer!==undefined?'尚未吻合，请重新核对操作和读数。':last?feedback(last):'')
  const target=record?.id&&avionicsNodes.includes(record.id)?record.id:undefined
  return <div className={'app air-deck max-deck'+(night?' night':'')} onKeyDown={e=>{
    if(e.key==='Escape'&&lookup) inspect(false)
    if(!(e.target instanceof HTMLCanvasElement)||lookup||record||paused||e.altKey||e.ctrlKey||e.metaKey||e.nativeEvent.isComposing) return
    const id=avionicsKey(e,atc)
    if(id) {
      e.preventDefault()
      if(!e.repeat||e.key==='Backspace') hit(id)
    } else if(atc&&/^[89]$/.test(e.key)) say('ATC 数字键只有 0 至 7。')
  }}>
    {header(lookup,()=>lookup?inspect(false):help(()=>{read(undefined);inspect(true)}))}
    <main>
      <Cockpit label="737 MAX 8 三维座舱" lookup={lookup} views={avionicsViews} aim={aim} targets={targets} hit={hit} night={night}
        hold={paused||record||lookup||direction==='read'?undefined:name=>groundHold(name,animate,hit,direction,play)}
        drag={paused||record||lookup||direction==='read'?undefined:name=>dragSwitch(name,power,touch)}>
        <Model step={paused||record||lookup?undefined:r.history.length}
          state={power} systems={p} avionics={s} motion={motion} pulse={record?undefined:pulse} night={night}/>
      </Cockpit>
      <aside><div className="air-rail">
        {lookup?<>
          <div className="row"><button onClick={()=>inspect(false)}><ArrowLeft/>回到练习</button><span>只读 · 已暂停</span></div>
          {reading?.side&&<p>{reading.side}</p>}
          <Lookup principle={trace.panel} id={reading?.id} cockpit={{view:reading?.view,focus,covered:reading?.id==='bat'&&!power.guardOpen,
            status:currentReading(reading?.id,power,p)}}
            choose={(id,term)=>read(id?{id,view:avionicsLocation(id,term)}:undefined)}/>
        </>:<>
          <div className="row"><button onClick={back}><ArrowLeft/>地面供电</button>
            <button aria-label="重置本题" onClick={()=>reset(r.start)}><RotateCcw/>重置</button></div>
          <div className="row"><h1>航电输入</h1>
            {!record&&<button onClick={()=>pause(!paused)}>{paused?'继续练习':'暂停'}</button>}</div>
          <div className="row">
            <select value={r.start} aria-label="航电情景" onChange={e=>{
              if(!trace.open||window.confirm('切换情景将清除当前操作和点读，继续吗？')) reset(e.target.value as AvionicsStart)
            }}>
              {Object.entries(avionicsCases).map(([id,c])=><option key={id} value={id}>{c.title}</option>)}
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
                <button onClick={()=>focus(avionicsView(target))}>定位实物</button>
                <button onClick={()=>{card(target);inspect(true)}}>查阅这一步</button>
              </>}
              <button onClick={()=>review(undefined)}>退出回放</button>
            </div>
          </div>:paused?<p role="status">已暂停，保留仪表与操作记录。</p>:<>
            <p>{item.task}</p>
            {!complete&&<div className="air-cue">
              {guide&&<p>{!current?'按实物读数选择答案。':hint===0?item.principle:hint===1?current.region:current.hint}</p>}
              {(!guide||current)&&hint<2?<button onClick={()=>help(()=>setHint(hint+1))}>{hint?'操作提示':'下一步提示'}<ChevronRight/></button>:
                current&&avionicsNodes.includes(current.target)&&<button onClick={()=>focus(avionicsView(current.target))}><Crosshair/>定位实物</button>}
            </div>}
            <div className="air-motion" role="group" aria-label="实物点击方式">
              <button aria-pressed={!direction} onClick={()=>setDirection(undefined)}>自动</button>
              {(Object.keys(directions) as AvionicsStep[]).map(step=><button key={step} aria-pressed={direction===step}
                onClick={()=>setDirection(direction===step?undefined:step)}>{directions[step]}</button>)}
            </div>
            <div className="row air-ground">
              <button onClick={()=>touch('gpu')}>{p.externalAvailable?'撤去 GPU':'请求 GPU'}</button>
              <button disabled={!p.selfTest} onClick={()=>touch('advance')}>推进模拟</button>
            </div>
            <p role="status" className={complete?'air-met':'air-result'}>{result}</p>
            {complete && <SendGuide aircraft="737" chapter={atc?'code':r.start.startsWith('radio')?'radio':'plan'}
              control={r.start==='radio-B'?item.tablet:undefined}/>}
            {signal&&<small>{signal.caption} · 音量 {signal.volume}/4</small>}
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
            <p>拖动转头，双指或滚轮变焦。点屏或灯窗读回。读旋钮、拨杆时先选「点读」，再选「自动」恢复操作。按住 GRD PWR 的 ON 或 OFF，松开回中。「左转」也可向 OFF 拨外电。</p>
            <p>Tab 聚焦画布，方括号依次瞄准，Enter 操作，Home 回正。{atc?'数字 0 至 7 输入 ATC，退格改码。':'字母数字输入 CDU，退格为 CLR，Shift 加主键盘 1 至 6 按左行键，PageUp / PageDown 打开 RTE / LEGS。'}</p>
            <p>本地航点 {trainingFixes.join('、')}。机长侧可改前三行。仅 VHF 2 有试音，ATC 方式为 {atcModes.join('、')}。固定样例，游戏交互待核。</p>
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
