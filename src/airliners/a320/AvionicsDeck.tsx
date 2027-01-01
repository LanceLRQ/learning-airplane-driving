import SendGuide from '../../SendGuide'
import { useFlightPrinciple } from './FlightPrinciple'
import type { FlightTopic } from './flightPath'
import { currentReading } from './reading'
import { useAirlinerTask, useLessonBookmark } from '../useLessonBookmark'
import { useEffect, useMemo, useRef, useState, type ComponentProps } from 'react'
import { useMachine } from '@xstate/react'
import { ArrowLeft, ChevronRight, Crosshair, RotateCcw } from 'lucide-react'
import Cockpit, { type View } from '../Cockpit'
import Lookup from '../Lookup'
import { Model } from './Model'
import type SystemsDeck from './SystemsDeck'
import { closeViews, locatePart, resolvePart } from './cockpit'
import { systemPower } from './systems'
import { dialMoved, radioDials as rotary, type AvionicsStart } from './avionics'
import { avionicsLesson, exercises, nextAvionicsCheck, readback, type Exercise } from './avionicsLesson'
import { feedback, keyLabels, keyToNode } from './avionicsInput'

const up=closeViews.中央台.up
const views:Record<string,View>={
  回正:closeViews.回正,电源近看:closeViews.电源近看,机载平板:closeViews.机载平板,
  PFD:closeViews.PFD,ND:resolvePart('nd')!.view,中央台:closeViews.中央台,MCDU:closeViews.MCDU,
  'MCDU 屏':{...closeViews.MCDU,node:'mcdu',fov:16},
  键盘:{eye:[-.218,-.3,-.393],target:[-.19,-.642,-.512],up,fov:24},
  RMP:{eye:[-.23,-.35,-.306],target:[-.19,-.656,-.4],up,fov:21},
  应答机:{eye:[.087,-.328,-.107],target:[.19,-.689,-.177],up,fov:17}
}
const targets=Object.keys(keyLabels).map(node=>resolvePart(node)!.view)
const read=['efb','mcdu','pfd','nd','rmp','rmp-stby','xpdr']
type Help='lookup'|'tablet'|'guide'|'replay'

export default function AvionicsDeck({night,header,play,back,subject,flightSample}:ComponentProps<typeof SystemsDeck>&{subject?:string;flightSample?:FlightTopic}) {
  const task=useAirlinerTask()
  const [topic,start]=task?.group==='avionics'?task.question.split('-'):[]
  const sample=flightSample==='route'||flightSample==='radio'?flightSample:undefined
  const [snap,send,actor]=useMachine(avionicsLesson,{input:{start:(sample?'B':start??'A') as AvionicsStart,topic:(sample??topic??(subject==='plan'?'route':'init')) as Exercise}})
  const r=snap.context
  useLessonBookmark('a320','avionics',r.topic+'-'+r.start,r.complete,exercises)
  const item=exercises[r.topic],pending=nextAvionicsCheck(r)
  const [aim,focus]=useState<View>()
  const [press,animate]=useState<{id:string}>()
  const [direction,turn]=useState<1|-1>(1)
  const entry=useRef('')
  const [guide,setGuide]=useState(true)
  const [hint,setHint]=useState(0)
  const [paused,pause]=useState(false)
  const [lookup,inspect]=useState(false)
  const [card,choose]=useState<{id:string;view?:View}>()
  const [replay,review]=useState<number>()
  const [message,say]=useState('')
  const [saved,note]=useState('')
  const requested=useRef<Help>('lookup')
  const dialog=useRef<HTMLDialogElement>(null)
  const record=replay===undefined?undefined:r.history[replay]
  const state=record?.state??r.state
  const power=useMemo(()=>systemPower(state),[state])
  const trace=useFlightPrinciple({
    state,enabled:guide,replay,focus,initial:sample,exitCard:()=>inspect(false),
    suggested:r.topic==='radio'||r.topic==='code'?'radio':'route',
    starts:[
      {label:'A · 冷舱',select:()=>reset(r.topic,'A')},
      {label:'B · 已通电',select:()=>reset(r.topic,'B')}
    ]
  })
  const last=record?.event??r.history.at(-1)?.event
  const previous=r.history[(replay??r.history.length-1)-1]?.state
  const selected=last?.type==='touch'?resolvePart(last.id):undefined
  const key='learning-airplane-driving:a320:avionics:'+r.topic+':'+r.start+':'
  useEffect(()=>{
    function load() {
      try {
        note([localStorage.getItem(key+'guided')==='1'?'带练已核对':'',localStorage.getItem(key+'solo')==='1'?'无提示已核对':''].filter(Boolean).join(' · '))
      } catch {note('本机存储不可用')}
    }
    if(r.complete) {
      try {localStorage.setItem(key+(guide?'guided':'solo'),'1')} catch {note('本机存储不可用');return}
    }
    load()
    window.addEventListener('storage',load)
    return ()=>window.removeEventListener('storage',load)
  },[key,r.complete,guide])

  function reset(topic=r.topic,start=r.start) {
    trace.close()
    send({type:'reset',topic,start})
    setHint(0)
    pause(false)
    review(undefined)
    animate(undefined)
    turn(1)
    entry.current=''
    say('')
  }
  function open(help:Help) {
    if(help==='lookup') {choose(undefined);inspect(true)}
    if(help==='tablet') window.open('/companion/#a320/'+item.tablet,'_blank','noopener')
    if(help==='replay') {animate(undefined);review(r.history.length-1)}
  }
  function request(help:Help) {
    if(!guide && !r.complete) {
      requested.current=help
      dialog.current?.showModal()
    } else open(help)
  }
  function touch(id:string) {
    if(lookup||paused||record||dialog.current?.open) return
    const physical=!read.includes(id) && id!=='advance' && id!=='gpu'
    send({type:'touch',id,direction})
    if(physical && (!rotary.includes(id)||dialMoved(state,actor.getSnapshot().context.state))) play(id)
    animate(physical && !rotary.includes(id) && id!=='rmp-on'?{id}:undefined)
    entry.current=id.startsWith('mcdu')?'mcdu':id.startsWith('xpdr')?'xpdr':''
    setHint(0)
    say('')
  }
  function hit(name:string) {
    const part=resolvePart(name)
    if(lookup) return choose(part)
    if(!paused) trace.read(name)
    if(paused||record) return
    if(part?.lamp) return say(part.lamp)
    if(!part || !keyLabels[part.node] || name.endsWith('Label') || name.endsWith('Light') ||
      (name.endsWith('Legend') && ['bat-1','bat-2','ext-pwr'].includes(part.node))) {
      say(part?part.label+' · 仅辨认':'此处没有可操作的设备。')
      return
    }
    touch(part.node)
  }
  const result=message || (!last?'':last.type==='touch'?feedback(last.id,state,previous):r.complete?'核对通过':'尚未吻合，请重新核对操作和读数。')
  return <div className={'app air-deck'+(night?' night':'')}
    onBlurCapture={e=>{if(e.target instanceof HTMLCanvasElement) entry.current=''}}
    onPointerDown={()=>entry.current=''}
    onKeyDown={e=>{
      if(lookup && e.key==='Escape') return inspect(false)
      if(!(e.target instanceof HTMLCanvasElement) || lookup || paused || record || e.nativeEvent.isComposing) return
      if(e.defaultPrevented || e.key==='Escape') {
        if(e.key!=='Enter') entry.current=''
        return
      }
      const id=keyToNode(entry.current,e)
      if(id) {
        e.preventDefault()
        if(!e.repeat) touch(id)
      }
    }}>
    {header(lookup,lookup?()=>inspect(false):()=>request('lookup'))}
    <main>
      <Cockpit label="A320neo 三维座舱" views={views} targets={targets} night={night} lookup={lookup} aim={aim} hit={hit}>
        <Model step={paused||record||lookup?undefined:r.history.length}
          state={power} systems={state} night={night} press={press}/>
      </Cockpit>
      <aside><div className="air-rail">
        {lookup?<><div className="row"><button onClick={()=>inspect(false)}><ArrowLeft/>回到练习</button><span>只读 · 已暂停</span></div>
          <Lookup principle={trace.card(card?.id)} picked={card?.id} cockpit={{view:card?.view,focus,status:currentReading(card?.id,power,state)}}
            choose={(id,term)=>choose(id?{id,view:locatePart(id,term)?.view}:undefined)}/>
        </>:<>
          <div className="row"><button onClick={back}><ArrowLeft/>上电对照</button>
            <button aria-label="重置本题" onClick={()=>reset()}><RotateCcw/>重置</button></div>
          <div className="row"><h1>航电输入</h1>
            {!record && <button onClick={()=>pause(!paused)}>{paused?'继续练习':'暂停'}</button>}</div>
          <div className="row">
            <select aria-label="航电任务" value={r.topic} onChange={e=>trace.confirmChange() && reset(e.target.value as Exercise)}>
              {(Object.keys(exercises) as Exercise[]).map(k=><option key={k} value={k}>{exercises[k].title}</option>)}
            </select>
            <select aria-label="航电起点" value={r.start} onChange={e=>trace.confirmChange() && reset(r.topic,e.target.value as AvionicsStart)}>
              <option value="A">A　冷舱</option><option value="B">B　已通电</option>
            </select>
          </div>
          {trace.panel}
          {record?<div className="air-replay">
            <h2>回放 · 第 {replay!+1} 步</h2>
            <p>{record.event.type==='touch'?feedback(record.event.id,state,previous):'读回 · '+record.event.choice}</p>
            <div className="row">
              {selected && <>
                <button onClick={()=>focus({...selected.view})}>定位实物</button>
                <button onClick={()=>{choose(selected);inspect(true)}}>查阅该处</button>
              </>}
              <button onClick={()=>review(undefined)}>退出回放</button>
            </div>
            <details open><summary>操作记录</summary>
              {r.history.map(({event},j)=><button key={j} aria-current={replay===j?'step':undefined} onClick={()=>review(j)}>
                {j+1}　{event.type==='answer'?event.choice:event.id==='advance'?'推进模拟':event.id==='gpu'?'地勤 GPU':keyLabels[event.id]}
                {event.type==='touch' && rotary.includes(event.id) && (event.direction===1?'右转':'左转')}<ChevronRight/>
              </button>)}
            </details>
          </div>:paused?<p role="status">已暂停，机上状态和读数保留。</p>:<>
            <p>{r.start==='A'?'双电瓶选自动，接入外电，完成自检。':''}{item.task}</p>
            {guide && !r.complete && <div className="air-cue">
              <p>{!pending?'根据机上显示选择读回。':hint===0?item.principle:hint===1?pending.region:pending.hint}</p>
              {pending && (hint<2?<button onClick={()=>setHint(hint+1)}>{hint?'操作提示':'区域提示'}<ChevronRight/></button>:
                keyLabels[pending.target] && <button onClick={()=>focus(resolvePart(pending.target)?.view)}><Crosshair/>定位实物</button>)}
            </div>}
            <div className="row air-ground">
              <button onClick={()=>touch('gpu')}>{state.externalAvailable?'撤去 GPU':'请求 GPU'}</button>
              <button disabled={!state.selfTest} onClick={()=>touch('advance')}>推进模拟</button>
            </div>
            {(r.topic==='radio'||r.topic==='code'||last?.type==='touch' && rotary.includes(last.id)) &&
              <div className="air-motion"><button aria-pressed={direction<0} onClick={()=>turn(-1)}>左转</button>
                <button aria-pressed={direction>0} onClick={()=>turn(1)}>右转</button></div>}
            {(r.topic==='route'||r.topic==='init') && <small>点左 MCDU 后可打字。Shift + 1–6 选左行，Alt + 1–6 选右行。</small>}
            <p role="status" className={r.complete?'air-met':'air-result'}>{result}</p>
            {r.complete && <SendGuide aircraft="a320" chapter={r.topic==='route'?'plan':r.topic}/>}
            <div className="air-question"><h2>{item.question}</h2>
              {readback(r).choices.map(choice=><button key={choice} aria-pressed={r.answer===choice} onClick={()=>{
                say('')
                send({type:'answer',choice})
              }}>{choice}<ChevronRight/></button>)}
            </div>
            <div className="row">
              <button onClick={()=>{
                if(!guide&&!r.complete) return request('guide')
                reset()
                setGuide(!guide)
              }}>{guide?'无提示重做':'重新带练'}</button>
              <button disabled={!r.history.length} onClick={()=>request('replay')}>查看回放 · {r.history.length}</button>
            </div>
          </>}
          <div className="row"><button onClick={()=>request('tablet')}>平板速查</button><small>{saved}</small></div>
          <details>
            <summary>操作与课堂范围</summary>
            <p>拖动转头，滚轮或双指变焦。Tab 到画布，方括号瞄准，Enter 操作。点左 MCDU 屏或键帽后可打字，退格清除。Shift 加数字 1 至 6 选左行，Alt 或 Option 加数字选右行。点 ATC 码窗后可用退格清旧码，再按 0 至 7。移开焦点即退出输入。</p>
            <p>先选转向，再点对应旋钮。按屏面记录读数。固定航电样本取机长侧。EFB 只给虚构任务单，固定机位下复用外电自检。副驾侧仅作示意，无联网导入、音频通信或实际发射。</p>
          </details>
          <small>固定情景 · 游戏待核，仅供模拟学习</small>
        </>}
      </div></aside>
    </main>
    <dialog ref={dialog} aria-label="转为带练">
      <h2>转为带练？</h2><p>保留操作和读数，本轮不再计为无提示重做。</p>
      <div className="row">
        <button onClick={()=>dialog.current?.close()}>继续重做</button>
        <button className="primary" onClick={()=>{dialog.current?.close();setGuide(true);open(requested.current)}}>转为带练</button>
      </div>
    </dialog>
  </div>
}

export { views as avionicsViews, targets as avionicsTargets }
