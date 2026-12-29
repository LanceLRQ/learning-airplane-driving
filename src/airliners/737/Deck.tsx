import SendGuide from '../../SendGuide'
import { controls } from './index'
import { currentReading } from './reading'
import { useAirlinerTask, useLessonBookmark } from '../useLessonBookmark'
import { useEffect, useRef, useState } from 'react'
import { useMachine } from '@xstate/react'
import { ArrowLeft, ChevronRight, CircleCheck, RotateCcw, Search, Volume2, VolumeX } from 'lucide-react'
import { DisplaySettings, useCockpitDisplay } from '../../CockpitDisplay'
import Cockpit, { type View } from '../Cockpit'
import { aimAt, closeViews, locatePart, panelViews, pickPart, powerTargets, walkTargets } from './cockpit'
import { answers, initialPower, powerComplete, powerIndications, powerLesson, type PowerStart, type Touch } from './power'
import { Model } from './Model'
import { dragSwitch, groundHold, headingDial } from './direct'
import { directions, move, type Direction, type Motion, type Pulse } from './motion'
import Lookup from './Lookup'
import { avionicsCards } from './useAvionicsPrinciple'
import type { AvionicsTopic } from './avionicsPrinciple'
import { useGroundPrinciple, fixedGroundStarts, type GroundSample } from './useGroundPrinciple'
import ModesDeck from './ModesDeck'
import ExamDeck from './ExamDeck'
import AvionicsDeck from './AvionicsDeck'
import SystemsDeck, { EnginesDeck } from './SystemsDeck'
import './deck.css'

const supplied={...initialPower('available'),guardOpen:false,battery:true,externalInUse:true}
const cases={available:'A　外电可用',absent:'B　外电未到，可请求',apu:'C　APU 已供电'}
const tabletUrl='/companion/#737/grd-pwr'
const names:Record<Touch,string>={
  'bat':'BAT','bat-guard':'BAT 护盖','grd-pwr':'GRD PWR ↓ ON','grd-off':'GRD PWR ↑ OFF',
  'ground-available':'GRD POWER AVAILABLE','transfer-1':'左 TRANSFER BUS OFF','transfer-2':'右 TRANSFER BUS OFF',
  'source-1':'左 SOURCE OFF','source-2':'右 SOURCE OFF',
  'apu-off-bus':'APU GEN OFF BUS',meters:'AC / DC',pfd:'机长 PFD',gpu:'地勤 GPU'
}

function contact(ctx:AudioContext) {
  const buffer=ctx.createBuffer(1,Math.round(ctx.sampleRate*.078),ctx.sampleRate)
  const samples=buffer.getChannelData(0)
  for(let i=0;i<samples.length;i++) {
    const t=i/ctx.sampleRate
    samples[i]=(.24*Math.sin(t*4276)+.39*(Math.random()-.5))*
      (Math.exp(-t*227)+.56*Math.exp(-Math.abs(t-.032)*336))
  }
  const sound=ctx.createBufferSource()
  sound.buffer=buffer
  sound.connect(ctx.destination)
  sound.start()
}

export default function Deck({subject,lookupId,lookupTerm,startWalk}:{subject?:string;startWalk:boolean;lookupId?:string;lookupTerm?:string}) {
  const task=useAirlinerTask()
  const [snap,send]=useMachine(powerLesson,{input:task?.group==='power'?task.question as PowerStart:'available'})
  const r=snap.context
  const [motion,setMotion]=useState<Motion|undefined>(startWalk?{}:undefined)
  const [action,setAction]=useState<Direction>()
  const [pulse,animate]=useState<Pulse>()
  const [selection,select]=useState<{part:ReturnType<typeof pickPart>;message:string}>()
  function resetMotion() {
    setMotion({})
    animate(undefined)
    setAction(undefined)
    select(undefined)
  }
  const [course,setCourse]=useState<'systems'|'engines'|'avionics'|'modes'>()
  const [sample,setSample]=useState<GroundSample>()
  const [avionicsSample,setAvionicsSample]=useState<AvionicsTopic>()
  const night=useCockpitDisplay().light==='night'
  const [sound,setSound]=useState(false)
  const audio=useRef<AudioContext|null>(null)
  const [aim,focus]=useState<View>()
  const [lookup,inspect]=useState(!!lookupId)
  const [reading,read]=useState<{id:string;view?:View;side?:string}|undefined>(()=>
    lookupId&&controls.some(c=>c.id===lookupId)?{id:lookupId,view:locatePart(lookupId,lookupTerm)}:undefined)
  const [message,feedback]=useState('')
  const [guide,setGuide]=useState(true)
  const [hint,setHint]=useState(false)
  const [replay,review]=useState<number>()
  const [note,setNote]=useState('')
  const recorded=useRef<typeof r|undefined>(undefined)
  const turn=useRef<HTMLDialogElement>(null)
  const pending=useRef<()=>void>(()=>{})
  const state=replay===undefined?r.state:r.history[replay].state
  const trace=useGroundPrinciple({
    state:guide&&!course&&(!subject||subject==='power')?state:undefined,
    frame:replay,lookup,card:reading?.id,exitCard:()=>inspect(false),focus,
    starts:Object.entries(cases).map(([id,label])=>({id,label,select:()=>reset(id as PowerStart)})),
    enter:topic=>{
      const card=reading?.id
      let id:GroundSample|undefined
      if(topic==='air') id=card==='air-temp'||card==='temp-source'||card==='packs'?'packs':'right'
      else if(topic==='pumps') id='pumps'
      else if(card==='apu'||card==='apu-gen') id='generator'
      if(!id&&!motion) return true
      const title=id?fixedGroundStarts[id]:'地面供电 · 外电可用'
      if(!window.confirm('离开当前练习，切换到「'+title+'」固定起点？')) return false
      setMotion(undefined)
      setAction(undefined)
      animate(undefined)
      if(!id) {reset('available');return true}
      inspect(false)
      setSample(id)
      setCourse(id==='right'?'engines':'systems')
      return false
    }
  })
  const topic=guide&&replay===undefined&&reading&&avionicsCards[reading.id]
  const avionicsEntry=topic&&<button className="principle-entry" onClick={()=>{
    const title={radio:'航电输入 · 待用与现用',route:'航电输入 · 更正下一点',nav:'MCP 与模式 · 等待与跟随',cmd:'MCP 与模式 · 只断自动驾驶'}[topic]
    if(!window.confirm('离开当前练习，切换到「'+title+'」固定起点？')) return
    setMotion(undefined)
    setAction(undefined)
    animate(undefined)
    inspect(false)
    setAvionicsSample(topic)
    setCourse(topic==='radio'||topic==='route'?'avionics':'modes')
  }}>看工作原理</button>
  const s=powerIndications(state)
  const passed=powerComplete(r)
  useLessonBookmark('737','power',r.start,passed,cases,undefined,(!subject||subject==='power')&&!course&&!motion&&!lookup)
  const apu=r.start==='apu'
  const key='learning-airplane-driving:737:power:'+r.start+':'+(guide?'guided':'solo')
  useEffect(()=>()=>{void audio.current?.close()},[])
  useEffect(()=>{
    if(passed && recorded.current!==r) {
      recorded.current=r
      try {localStorage.setItem(key,'passed')}
      catch {setNote('本机存储不可用');return}
    }
    function saved() {
      try {
        setNote(localStorage.getItem(key)==='passed'?(guide?'带练已核对':'无提示已核对'):'')
      } catch {setNote('本机存储不可用')}
    }
    saved()
    window.addEventListener('storage',saved)
    return ()=>window.removeEventListener('storage',saved)
  },[passed,key,guide,r])

  function reset(start:PowerStart) {
    trace.close()
    send({type:'reset',start})
    feedback('')
    animate(undefined)
    review(undefined)
    setHint(false)
  }
  function help(fn:()=>void) {
    if(guide) return fn()
    pending.current=fn
    turn.current?.showModal()
  }
  function choose(id?:string,term?:string) {
    read(id?{id,view:locatePart(id,term)}:undefined)
  }
  function search() {
    if(lookup) inspect(false)
    else help(()=>{read(undefined);inspect(true)})
  }
  function touch(id:Touch) {
    if(lookup || replay!==undefined) return
    if(id==='grd-pwr'||id==='grd-off'||id==='bat'||id==='bat-guard') {
      if(id==='grd-pwr'||id==='grd-off') animate({node:'grd-pwr',sign:id==='grd-pwr'?1:-1})
      if(sound && audio.current) contact(audio.current)
    }
    feedback('')
    trace.read(id)
    send({type:'touch',id})
  }
  // 一次移动事件可跨多格。下一格基于前一格的结果，不能等画面提交才更新。
  let position=motion
  function hit(name:string,fromHistory=false,step=action) {
    const part=pickPart(name)
    const {node,id,item,touch:powerAction,side}=part
    if(lookup || fromHistory) {
      if(!item) return read(undefined)
      read({id,view:aimAt(node),side:[side,part.label!==item.label?part.label:''].filter(Boolean).join(' · ')})
      return
    }
    if(replay!==undefined) return
    if(position) {
      const result=move(position,node,step)
      if(sound&&audio.current&&(result.pulse||result.state!==position)) contact(audio.current)
      position=result.state
      setMotion(position)
      animate(result.pulse?{node:result.pulse,sign:result.sign??1}:undefined)
      select({part,message:[side,part.label,result.message].filter(Boolean).join(' · ')})
      return
    }
    if(powerAction) return touch(powerAction)
    feedback(item?[side,part.label,'此处仅辨认'].filter(Boolean).join(' · '):'该处仅作位置参照。')
  }

  function drag(name:string) {
    if(!motion) return dragSwitch(name,state,touch)
    const power={battery:!motion.bat,guardOpen:!!motion['bat-guard']}
    // 试拨按机构行程记正负，系统课按上拨 / 下拨记方向。
    function trial(id:string,step:'back'|'forward') {
      const reversed=step==='back'?'forward':'back'
      hit(id,false,id.startsWith('eng-')?step:reversed)
    }
    return dragSwitch(name,power,trial,trial)
  }
  const frozen=lookup||replay!==undefined
  const steps=[
    [state.battery && !state.guardOpen,'BAT 接通并合盖','点电表下方翻起的黑色护盖。合盖将开关带至 ON。可先单独拨 BAT 再合盖。'],
    [r.available,'点读地面电源可用灯',s.available?'点 GRD PWR 正上方的蓝色 GRD POWER AVAILABLE。':'可用灯灭。先请求地勤接入 GPU，再点读灯窗。'],
    [state.externalInUse,'选用 GRD PWR','点 GRD PWR 白色杆帽，向 ON 瞬拨。弹回中位后继续检查。'],
    [r.left && r.right,'点读两侧 TRANSFER BUS OFF','在浅色配电板的两组灯中，分别点最上方的灯窗。熄灭时也可读。'],
    ...(apu?[[r.apu,'点读 APU GEN OFF BUS','点两枚内侧发电机拨杆上方共用的蓝色灯窗。']] as const:[]),
    [r.pfd,'点读机长 PFD','回到机长正前方，点驾驶盘后的外侧大屏。先辨认姿态和高度带。']
  ] as const
  const current=steps.find(([done])=>!done)
  const replayAction=replay===undefined?undefined:r.history[replay].action
  const seen=r.history.at(-1)
  function describe() {
    if(message) return message
    if(!seen) return ''
    switch(seen.action) {
      case 'bat-guard':return '护盖'+(state.guardOpen?'已翻开':'已合上')+' · BAT '+(state.battery?'ON':'OFF')
      case 'bat':return 'BAT · '+(state.battery?'ON':'OFF')
      case 'grd-pwr':return s.available?'GRD PWR · ON 请求已发出，拨杆回中。':'GRD PWR · 外电不可用，请求未接入。'
      case 'grd-off':return 'GRD PWR · OFF 请求已发出，拨杆回中。'
      case 'gpu':return state.externalAvailable?'地面电源已就绪，尚未选用。':'地面电源已撤去。'
      case 'ground-available':return 'GRD POWER AVAILABLE · '+(s.available?'蓝灯亮':'灯灭')
      case 'source-1':case 'source-2':
      case 'transfer-1':case 'transfer-2':return names[seen.action]+' · '+(s.transferOff?'亮':'灭')
      case 'apu-off-bus':return 'APU GEN OFF BUS · '+(s.apuOffBus?'亮':'灭')
      case 'meters':return s.dc?'BAT '+s.dc+' V · GRD PWR '+(s.ac?s.ac+' V / 400 Hz':'无读数'):'电表无显示。'
      case 'pfd':return s.pfd?'机长 PFD · 姿态与高度带可见。':'机长 PFD · 无显示。'
    }
    return passed?'核对通过':guide?(current?'尚缺一项操作或读回。请核对未完成项。':'供电来源不符，请再查指示。'):'尚未吻合，请重新核对。'
  }

  const header=(active:boolean,toggle:()=>void)=>
    <header>
      <a href="#/hangar/737" className="brand"><ArrowLeft/>737 MAX 8<span className="model">机长位</span></a>
      <nav aria-label="座舱工具">
        <a href="#/courses">课程中心</a>
        <a href="#/cockpit">C172 座舱</a>
        <button aria-pressed={active} onClick={toggle}><Search/>辨认控件</button>
      </nav>
      <div className="tools">
        <DisplaySettings/>
        <button className="tool" aria-label="声音" aria-pressed={sound} disabled={typeof AudioContext==='undefined'} onClick={()=>{
          if(!sound) {
            audio.current??=new AudioContext()
            void audio.current.resume()
          }
          setSound(!sound)
        }}>{sound?<Volume2/>:<VolumeX/>}</button>
      </div>
    </header>
  if(subject && subject!=='power') {
    const Course=subject==='exam'?ExamDeck:subject==='plan'||subject==='avionics'?AvionicsDeck:subject==='systems'?SystemsDeck:subject==='engines'?EnginesDeck:ModesDeck
    return <Course key={subject} subject={subject} night={night} radio={sound?audio.current:null} header={header}
      back={()=>{location.hash='/cockpit/737'}} play={()=>{if(sound&&audio.current) contact(audio.current)}}/>
  }
  if(course) {
    const Course=course==='modes'?ModesDeck:course==='avionics'?AvionicsDeck:course==='engines'?EnginesDeck:SystemsDeck
    return <Course night={night} sample={sample} avionicsSample={avionicsSample} radio={sound?audio.current:null} header={header} back={()=>{setCourse(undefined);setSample(undefined);setAvionicsSample(undefined)}}
      play={()=>{if(sound&&audio.current) contact(audio.current)}}/>
  }

  return <div className={'app air-deck max-deck'+(night?' night':'')} onKeyDown={e=>{
    if(e.key==='Escape' && lookup) inspect(false)
  }}>
    {header(lookup,search)}
    <main>
      <Cockpit label="737 MAX 8 三维座舱" lookup={lookup} views={panelViews} aim={aim} targets={motion?walkTargets:powerTargets} hit={name=>hit(name)} night={night}
        hold={frozen||action==='press'?undefined:name=>groundHold(name,animate,hit,action)}
        drag={frozen?undefined:drag}
        dial={frozen||!motion?undefined:name=>headingDial(name,(id,step)=>hit(id,false,step))}>
        <Model step={frozen?undefined:motion?Number(!!selection):r.history.length}
          state={motion?supplied:state} motion={motion} pulse={frozen?undefined:pulse} night={night}/>
      </Cockpit>
      <aside><div className="air-rail">
        {lookup?<>
          <div className="row"><button onClick={()=>inspect(false)}><ArrowLeft/>回到练习</button><span>只读 · 已暂停</span></div>
          {reading?.side && <p>{reading.side}</p>}
          <Lookup principle={avionicsEntry||trace.panel} id={reading?.id} cockpit={{view:reading?.view,focus,covered:reading?.id==='bat'&&!(motion?motion['bat-guard']:state.guardOpen),
            status:motion?'固定受电示意，只演示机构行程':currentReading(reading?.id,state)}}
            choose={choose}/>
        </>:motion?<>
          <div className="row">
            <button onClick={()=>{setMotion(undefined);animate(undefined);setAction(undefined);focus({...panelViews.回正})}}><ArrowLeft/>地面供电</button>
            <button onClick={resetMotion}><RotateCcw/>还原机构</button>
          </div>
          <h1>认识座舱</h1>
          <div className="row">
            <label htmlFor="max-region">俯身近看</label>
            <select value="" id="max-region" onChange={e=>focus({...closeViews[e.target.value]})}>
              <option disabled value="">选择区域</option>
              {Object.keys(closeViews).map(k=><option key={k}>{k}</option>)}
            </select>
          </div>
          <div className="air-motion" role="group" aria-label="实物点击方式">
            <button aria-pressed={!action} onClick={()=>setAction(undefined)}>自动</button>
            {(Object.keys(directions) as Direction[]).map(a=><button key={a} aria-pressed={action===a}
              onClick={()=>setAction(a===action?undefined:a)}>{directions[a]}</button>)}
          </div>
          <p className="air-result" role="status">{selection?.message??'机构已还原。点实物试拨，或先选动作。'}</p>
          {selection?.part.item&&<div className="air-cue">
            <h2>{selection.part.item.name}</h2>
            <p>{selection.part.item.position}</p>
            <div className="row">
              <button onClick={()=>focus(aimAt(selection.part.node))}>近看实物</button>
              <button onClick={()=>{hit(selection.part.node,true);inspect(true)}}>查阅说明</button>
            </div>
          </div>}
          <p>下拖 ENGINE START 左转至 GRD。低头看推力杆后下方，上提同侧启动手柄至 IDLE。</p>
          <details><summary>键盘与触控板</summary>
            <p>拖动转头，双指滚动变焦。按住 HEADING 内钮上下拖动或滚动调节。Tab 到画布，方括号键依次瞄准两枚选择器、两根手柄和常用控件，Enter 操作，Home 回正。</p>
          </details>
          <small>固定受电画面，仅演示机构、预选窗与照明。发动机和航电系统不随试拨运行，供电题保留原状。游戏待核。</small>
        </>:<>
          {replay===undefined&&<div className="row max-courses"><button onClick={()=>help(resetMotion)}>认识座舱<ChevronRight/></button>
            <button onClick={()=>help(()=>{animate(undefined);setCourse('systems')})}>地面系统<ChevronRight/></button>
            <button onClick={()=>help(()=>{animate(undefined);setCourse('engines')})}>双发与关车<ChevronRight/></button>
            <button onClick={()=>help(()=>{animate(undefined);setCourse('avionics')})}>航电输入<ChevronRight/></button>
            <button onClick={()=>help(()=>{animate(undefined);setCourse('modes')})}>MCP 与模式<ChevronRight/></button>
            <button onClick={()=>{location.hash='/cockpit/737/exam'}}>独立重做<ChevronRight/></button></div>}
          <div className="row"><h1>地面供电</h1><button aria-label="重置本题" onClick={()=>reset(r.start)}><RotateCcw/>重置</button></div>
          <div className="row">
            <select aria-label="起始条件" value={r.start} onChange={e=>reset(e.target.value as PowerStart)}>
              {(Object.keys(cases) as PowerStart[]).map(k=><option key={k} value={k}>{cases[k]}</option>)}
            </select>
            <button onClick={()=>{
              if(!guide) return help(()=>{})
              reset(r.start)
              setGuide(false)
            }}>{guide?'无提示重做':'重新带练'}</button>
          </div>
          {trace.panel}
          {replay!==undefined?<div className="air-replay">
            <h2>回放 · 第 {replay+1} 步</h2>
            <p>BAT {state.battery?'ON':'OFF'} · 外电{s.available?'可用':'不可用'} · 当前交流来源 {s.source??'无'}</p>
            {replayAction && replayAction in names && replayAction!=='gpu' &&
              <button onClick={()=>{hit(replayAction,true);inspect(true)}}>查阅这一步</button>}
            <button onClick={()=>review(undefined)}>退出回放</button>
          </div>:<>
            <p>接通 BAT 并合盖，{apu?'从 APU 切换至地面电源':'接入地面电源'}。点读可用灯、两侧转换汇流条{apu?'、APU 发电机离线灯':''}和机长主屏。</p>
            {guide && <div className="air-progress">
              {steps.map(([done,label])=><div key={label} className={done?'air-met':''}><CircleCheck/>{label}</div>)}
            </div>}
            {current && <div className="air-cue">
              {guide && <p>{hint?current[2]:'可用灯只说明有外电可选。拨杆发出请求，汇流条与用电设备反映结果。'}</p>}
              <button onClick={()=>help(()=>setHint(!hint))}>{hint?'收起提示':'下一步提示'}<ChevronRight/></button>
            </div>}
            <div className="row air-ground"><span>机外条件</span><button onClick={()=>touch('gpu')}>{s.available?'撤去 GPU':'请求 GPU'}</button></div>
            <p role="status" className={passed?'air-met':'air-result'}>{describe()}</p>
            {passed && <SendGuide aircraft="737" chapter="power"/>}
            <div className="air-question">
              <h2>谁在给两路转换汇流条供电？</h2>
              {answers.map(choice=><button key={choice} aria-pressed={r.answer===choice}
                onClick={()=>{feedback('');send({type:'answer',choice})}}>{choice}<ChevronRight/></button>)}
            </div>
          </>}
          <details open={replay!==undefined || undefined}>
            <summary>操作记录 · {r.history.length}</summary>
            {r.history.map(({action},i)=><button key={i} aria-current={i===replay?'step':undefined}
              onClick={()=>help(()=>{animate(undefined);review(i)})}>
              {i+1}　{action in names?names[action as Touch]:'作答 · '+action}<ChevronRight/></button>)}
          </details>
          <details>
            <summary>操作与课堂范围</summary>
            <p>拖动转头，滚轮或双指滚动变焦。上下拖动 BAT 护盖或拨杆。按住 GRD PWR 杆帽或 ON 向下拨，按住 OFF 向上拨，松开回中。</p>
            <p>Tab 到画布，方向键转头，Shift 微调，Home 回正。方括号键依次瞄准护盖、接入杆、可用灯、左灯、右灯、机长主屏、APU 离线灯、BAT、外电 OFF、电表和左右来源灯，Enter 操作。</p>
            <p>固定机位，量测位预选 BAT 与 GRD PWR。指示与显示为课堂示例，未演示分侧跨供和自检过程。仅外电拨杆、BAT 及其护盖可操纵。游戏待核。</p>
          </details>
          <div className="row">
            <button onClick={()=>help(()=>window.open(tabletUrl,'_blank','noopener'))}>平板速查 · GRD PWR</button>
          </div>
          <small>固定情景 · 仅供模拟学习{note?'　'+note:''}</small>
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
