import SendGuide from '../../SendGuide'
import { flightCard } from './FlightPrinciple'
import type { FlightTopic } from './flightPath'
import { useEnergyPrinciple } from './EnergyPrinciple'
import { controls } from './index'
import { currentReading } from './reading'
import { useAirlinerTask, useLessonBookmark } from '../useLessonBookmark'
import { useEffect, useRef, useState } from 'react'
import { useMachine } from '@xstate/react'
import { ArrowLeft, ChevronRight, CircleCheck, RotateCcw, Search, Volume2, VolumeX } from 'lucide-react'
import { DisplaySettings, useCockpitDisplay } from '../../CockpitDisplay'
import Cockpit, { type View } from '../Cockpit'
import Lookup from '../Lookup'
import { Model, target } from './Model'
import Walk from './Walk'
import ExamDeck from './ExamDeck'
import ModesDeck from './ModesDeck'
import AvionicsDeck from './AvionicsDeck'
import SystemsDeck, { EnginesDeck } from './SystemsDeck'
import { actionName, locatePart, movement, operations, panelViews, resolvePart, rest, walkViews, type Action, type Motion } from './cockpit'
import { fcuDials } from './modesInput'
import { answers, powerComplete, powerIndications, powerLesson, type PowerStart, type Touch } from './power'

const walkTargets=['hdg','ap-1','speed','alt','vs','idg-1','idg-2','ram-air','apu-bleed','pfd','nd','ewd','sd',
  'mcdu','mcdu-init','ecam-elec','rmp','xpdr','eng-1','eng-mode','eng-2','park-brk','efb','ap-disc'].map(name=>resolvePart(name)!.view)
const powered={bat1:true,bat2:true,externalAvailable:true,externalInUse:true,apu:false}
const targets=['bat-1','bat-2','ext-pwr','external-read','voltage-1','voltage-2','pfd','sd']
const cases={available:'A　外电可用',absent:'B　无外电',apu:'C　已有交流供电'}
const names:Record<Touch,string>={'bat-1':'BAT 1','bat-2':'BAT 2','ext-pwr':'EXT PWR',gpu:'地勤 GPU',pfd:'PFD',sd:'SD','voltage-1':'BAT 1 电压窗','voltage-2':'BAT 2 电压窗','external-read':'EXT PWR 灯态'}
const tabletUrl='/companion/#a320/ext-pwr'
const notebook='learning-airplane-driving:a320:power:'

// 一次按键只合成短促的机械触点声，查词和回放不触发。
function click(ctx:AudioContext) {
  const buffer=ctx.createBuffer(1,Math.round(ctx.sampleRate*.062),ctx.sampleRate)
  const samples=buffer.getChannelData(0)
  for(let i=0;i<samples.length;i++) {
    const t=i/ctx.sampleRate
    samples[i]=(.23*Math.sin(t*4050)+.28*(Math.random()-.5))*
      (Math.exp(-t*244)+.42*Math.exp(-Math.abs(t-.029)*354))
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
  const [walk,explore]=useState(startWalk)
  const [systems,studySystems]=useState<'ground'|'engines'|'avionics'|'modes'>()
  const [sample,setSample]=useState<'start'|'pumps'|FlightTopic>()
  const [aim,focus]=useState<View>()
  const [motion,move]=useState<Motion>(rest)
  const [action,setAction]=useState<Action>()
  const ring=motion.node==='alt-step'?(motion.action==='right'?1000:100):undefined
  const [part,select]=useState('')
  const [demo,describeMotion]=useState('')
  const night=useCockpitDisplay().light==='night'
  const [sound,setSound]=useState(false)
  const audio=useRef<AudioContext|null>(null)
  const [guide,setGuide]=useState(true)
  const [hint,setHint]=useState(false)
  const [lookup,inspect]=useState(!!lookupId)
  const [reading,setReading]=useState<{id:string;view?:View}|undefined>(()=>
    lookupId&&controls.some(c=>c.id===lookupId)?{id:lookupId,view:locatePart(lookupId,lookupTerm)?.view}:undefined)
  const picked=reading?.id,located=reading?.view
  const [press,animate]=useState<{id:Touch}>()
  const [replay,review]=useState<number>()
  const [note,setNote]=useState('')
  const [message,feedback]=useState('')
  const turn=useRef<HTMLDialogElement>(null)
  const requested=useRef<'lookup'|'tablet'|'guide'>('lookup')
  const seen=r.history.at(-1)
  const state=replay===undefined?r.state:r.history[replay].state
  const lights=powerIndications(state)
  const passed=powerComplete(r)
  useLessonBookmark('a320','power',r.start,passed,cases,undefined,(!subject||subject==='power')&&!systems&&!walk&&!lookup)
  const canReview=guide || passed
  const apu=r.start==='apu'
  const restore=apu && !state.externalAvailable?'点「请求 GPU」恢复外电可用，再点读 EXT PWR 铭牌。':
    apu && state.externalInUse?'再按一次 EXT PWR 解除外电选用，保留机外电源连接。':''
  const key=notebook+r.start
  useEffect(()=>()=>{void audio.current?.close()},[])
  useEffect(()=>{
    try {
      const independent=localStorage.getItem(key)==='solo'
      if(passed && !independent) localStorage.setItem(key,guide?'guided':'solo')
      const saved=localStorage.getItem(key)
      setNote(saved==='solo'?'无提示已核对':saved==='guided'?'带练已核对':'')
    } catch {setNote('本机存储不可用')}
  },[passed,key,guide])
  const energy=useEnergyPrinciple({
    state,enabled:guide && !systems && (!subject || subject==='power'),replay,focus,suggested:'power',
    exitCard:()=>inspect(false),
    starts:([['available','有外电'],['absent','无外电'],['apu','APU 已供电']] as const).map(([start,label])=>({label,select:()=>reset(start)})),
    enter:topic=>{
      if(!walk && topic==='power') return true
      const label=topic==='start'?'双发与关车 · 启动排查':topic==='pumps'?'地面能源 · 油泵与液压':'上电对照 · 外电可用'
      if(!window.confirm('离开当前练习，切换到「'+label+'」固定起点？')) return false
      explore(false)
      inspect(false)
      if(topic==='power') {reset('available');return true}
      setSample(topic)
      studySystems(topic==='start'?'engines':'ground')
      return false
    }
  })
  function enterFlight(topic:FlightTopic) {
    const label=topic==='track'?'航向交汇 A':topic==='radio'?'RMP 换频 B':'临时航路 B'
    if(!window.confirm('离开当前练习，切换到「'+label+'」固定起点？')) return
    explore(false)
    inspect(false)
    setSample(topic)
    studySystems(topic==='track'?'modes':'avionics')
  }
  function reset(start:PowerStart) {
    energy.close()
    send({type:'reset',start})
    review(undefined)
    setHint(false)
    feedback('')
    animate(undefined)
    choose(undefined)
    inspect(false)
  }
  function choose(id?:string,view?:View) {
    setReading(id?{id,view:view??locatePart(id)?.view}:undefined)
  }
  function request(help:typeof requested.current) {
    if(!guide) {
      requested.current=help
      return turn.current?.showModal()
    }
    inspect(true)
    choose(undefined)
  }
  function touch(id:Touch) {
    if(lookup || replay!==undefined) return
    if(id==='bat-1'||id==='bat-2'||id==='ext-pwr') {
      animate({id})
      if(sound && audio.current) click(audio.current)
    }
    feedback('')
    send({type:'touch',id})
  }
  function resetWalk() {
    select('')
    move(rest)
    describeMotion('')
    setAction(undefined)
    focus({...walkViews.回正})
  }
  function demoHit(name:string,selected=action) {
    const hit=resolvePart(name)
    select(name)
    if(!hit) return describeMotion('此处没有可演示的机构。')
    const {node,item}=hit
    const choices=operations(name,motion)
    const label=node.endsWith('Guard')?node.slice(0,-5):node
    const title=hit.right?'副驾驶侧 '+item.label:node.endsWith('Reverser')?(node==='thrust-1Reverser'?'左反推片':'右反推片'):
      label==='ap-disc'?'AP DISC':label.startsWith('mcdu-')?'MCDU '+label.slice(5).toUpperCase():
      /^(idg|eng|ap|gen|thrust)-[12]$/.test(label)?label.toUpperCase().replace('-',' '):item.label
    if(!choices.length) return describeMotion(hit.lamp??title+' · 仅辨认')
    const chosen=choices.length===1?choices[0]:selected??choices[0]
    if(!choices.includes(chosen)) return describeMotion(title+' · 请改选'+choices.map(key=>actionName[key]).join('、'))
    move(state=>movement(state,name,chosen))
    describeMotion(title+' · '+actionName[chosen])
    if(sound && audio.current) click(audio.current)
  }
  function hit(name:string) {
    const id=target(name,lookup)
    if(lookup) {
      const part=!walk && (id==='right-pfd'||id==='right-nd')?undefined:resolvePart(name)
      choose(part?.id??id,part?.view)
      return
    }
    if(walk) return demoHit(name)
    if(id) energy.read(id)
    if(replay!==undefined) return
    if(id==='bat-1'||id==='bat-2'||id==='ext-pwr'||id==='voltage-1'||id==='voltage-2'||id==='external-read'||id==='pfd'||id==='sd') touch(id)
    else feedback(resolvePart(name)?.lamp??'该处仅作位置参照。')
  }
  function describe() {
    if(message) return message
    if(!seen) return ''
    switch(seen.action) {
      case 'bat-1':return 'BAT 1 · '+(state.bat1?'AUTO，OFF 熄灭':'OFF')
      case 'bat-2':return 'BAT 2 · '+(state.bat2?'AUTO，OFF 熄灭':'OFF')
      case 'ext-pwr':return lights.external?'EXT PWR · '+lights.external:'没有 AVAIL，按键未接入外电。'
      case 'gpu':return state.externalAvailable?'机外电源已就绪，顶板尚未选用。':'地面电源已撤去。'
      case 'voltage-1':return 'BAT 1 · 26.5 V（课堂样例）'
      case 'voltage-2':return 'BAT 2 · 26.4 V（课堂样例）'
      case 'external-read':return 'EXT PWR · '+(lights.external??'灯灭')
      case 'pfd':return lights.pfd?'PFD · SELF TEST，自检中。':'PFD · 无可读显示。'
      case 'sd':return lights.sd?'SD · ELEC，已记录。':'SD · 无可读显示。'
    }
    return passed?'核对通过':guide?restore || '尚未吻合。检查条件、灯窗和显示。':'尚未吻合，请重新核对。'
  }
  const steps=[
    [state.bat1 && state.bat2,'两只电瓶选 AUTO','点 BAT 1 和 BAT 2 的键帽中央，确认白色 OFF 熄灭。点亮字或电压窗只读。'],
    [r.externalRead && state.externalAvailable && (apu?!state.externalInUse:state.externalInUse),
      '核对 EXT PWR 灯态',
      apu?restore || '点外电键上方的 EXT PWR 铭牌，读回当前灯态。':
      !state.externalAvailable?'缺少外电。请求地勤接入 GPU，再检查顶板。':
      state.externalInUse?'保持 ON，点外电键上方的 EXT PWR 铭牌，读回当前灯态。':
      'AVAIL 表示可用。按外电键选用，再点键上方的 EXT PWR 铭牌读灯态。'],
    [r.voltage1 && r.voltage2,'分别点读两侧电压窗',r.voltage1?'点 BAT 2 右侧的电压窗。':'点 BAT 1 左侧的电压窗，再核对 BAT 2 右侧电压。'],
    [r.pfd,'点读 PFD','回到机长正前方，点左屏的自检文字。自检只能证明屏幕已受电。'],
    [r.sd,'点读 SD','点中央下屏的 ELEC 电气图，核对绿色连线接到的交流电源。']
  ] as const
  const current=steps.find(([done])=>!done)
  function header(reading:boolean,toggle:()=>void) {
    return <header>
      <a className="brand" href="#/hangar/a320"><ArrowLeft/>A320neo <span className="model">机长位</span></a>
      <nav aria-label="座舱工具">
        <a href="#/courses">课程中心</a>
        <a href="#/cockpit">C172 座舱</a>
        <button aria-pressed={reading} onClick={toggle}><Search/>辨认控件</button>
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
  }
  if(subject==='exam') return <ExamDeck night={night} header={header} play={()=>{if(sound && audio.current) click(audio.current)}}
    back={()=>{location.hash='/cockpit/a320'}}/>
  if(subject && subject!=='power') {
    const Lesson=subject==='plan'||subject==='avionics'?AvionicsDeck:subject==='systems'?SystemsDeck:subject==='engines'?EnginesDeck:ModesDeck
    return <Lesson key={subject} night={night} header={header} subject={subject} back={()=>{location.hash='/cockpit/a320'}}
      play={()=>{if(sound && audio.current) click(audio.current)}}/>
  }
  if(systems) {
    const Lesson=systems==='modes'?ModesDeck:systems==='avionics'?AvionicsDeck:systems==='ground'?SystemsDeck:EnginesDeck
    return <Lesson night={night} header={header} {...(sample==='start'||sample==='pumps'?{sample}:{flightSample:sample})}
      play={()=>{if(sound && audio.current) click(audio.current)}} back={()=>{studySystems(undefined);setSample(undefined)}}/>
  }
  return <div className={'app air-deck'+(night?' night':'')} onKeyDown={e=>{
    if(e.key==='Escape' && lookup) inspect(false)
  }}>
    {header(lookup,lookup?()=>inspect(false):()=>request('lookup'))}
    <main>
      <Cockpit lookup={lookup} label="A320neo 三维座舱" views={walk?walkViews:panelViews} aim={aim} night={night} targets={walk?walkTargets:targets} hit={hit}
        dial={walk&&!lookup?fcuDials(demoHit,ring):undefined}>
        <Model step={lookup||replay!==undefined?undefined:walk?Number(motion!==rest):r.history.length}
          state={walk?powered:state} night={night} press={walk?undefined:press} motion={walk?motion:undefined}/>
      </Cockpit>
      <aside>
        {lookup?<div className="air-rail">
          <div className="row"><button onClick={()=>inspect(false)}><ArrowLeft/>回到练习</button><span>只读 · 已暂停</span></div>
          {(picked==='right-pfd'||picked==='right-nd') &&
            <p>副驾驶侧 {picked==='right-pfd'?'PFD':'ND'}，仅作位置参照。</p>}
          <Lookup principle={energy.card(picked)??(guide && replay===undefined && flightCard(picked,enterFlight))} picked={picked} cockpit={{view:located,focus,status:walk?'固定受电示意，只演示机构行程':currentReading(picked,state)}}
            choose={(id,term)=>choose(id,id?locatePart(id,term)?.view:undefined)}/>
        </div>:walk?<Walk hit={part} message={demo} action={action} setAction={setAction} focus={focus} reset={resetWalk}
          inspect={(id,view)=>{choose(id,view);inspect(true)}} back={()=>{explore(false);resetWalk()}}/>:<div className="air-rail">
          <div className="row"><h1>上电对照</h1><button aria-label="重置本题" onClick={()=>reset(r.start)}><RotateCcw/>重置</button></div>
          {guide && replay===undefined && <div className="row air-lessons">
            <button className="text" onClick={()=>{resetWalk();explore(true)}}>认识座舱</button>
            <button className="text" onClick={()=>studySystems('ground')}>地面能源</button>
            <button className="text" onClick={()=>studySystems('engines')}>双发与关车</button>
            <button className="text" onClick={()=>studySystems('avionics')}>航电输入</button>
            <button className="text" onClick={()=>studySystems('modes')}>FCU 与模式</button>
            <button className="text" onClick={()=>{location.hash='/cockpit/a320/exam'}}>独立重做</button>
          </div>}
          <div className="row">
            <select aria-label="起始条件" value={r.start} onChange={e=>reset(e.target.value as PowerStart)}>
              {(Object.keys(cases) as PowerStart[]).map(k=><option key={k} value={k}>{cases[k]}</option>)}
            </select>
            <button onClick={()=>{
              if(!guide && !passed) return request('guide')
              reset(r.start)
              setGuide(!guide)
            }}>{guide?'无提示重做':'重新带练'}</button>
          </div>
          {energy.panel}
          {replay!==undefined?<div className="air-replay">
            <h2>回放 · 第 {replay+1} 步</h2>
            {canReview && r.history[replay].action==='voltage-1' && <p>BAT 1 · 26.5 V</p>}
            {canReview && r.history[replay].action==='voltage-2' && <p>BAT 2 · 26.4 V</p>}
            {canReview && <p>EXT PWR　{lights.external??'灯灭'}　/　SD　{lights.source??'无显示'}</p>}
            <button onClick={()=>review(undefined)}>退出回放</button>
          </div>:<>
            <p>{apu?'保留原来的供电，保持外电可用。分别点读两侧电压窗、外电灯窗或铭牌、PFD 和 SD。':'两只电瓶选 AUTO，选用外电。分别点读两侧电压窗、EXT PWR 灯窗或铭牌、PFD 和 SD。操作顺序不限。'}</p>
            {guide && <>
              <div className="air-progress">
                {steps.map(([done,name])=><div key={name} className={done?'air-met':''}><CircleCheck/>{name}</div>)}
              </div>
              {current && <div className="air-cue">
                <p>{hint?current[2]:'电瓶窗读直流电压。外电灯窗看选择，实际受电看显示器。'}</p>
                <button onClick={()=>setHint(!hint)}>{hint?'收起提示':'下一步提示'}<ChevronRight/></button>
              </div>}
            </>}
            <div className="row air-ground"><span>机外条件</span>
              <button onClick={()=>touch('gpu')}>{state.externalAvailable?'撤去 GPU':'请求 GPU'}</button></div>
            <div className="air-question">
              <h2>外电灯态 · 当前交流电源</h2>
              {answers.map(choice=><button key={choice} aria-pressed={r.answer===choice} onClick={()=>{
                feedback('')
                send({type:'answer',choice})
              }}>{choice}<ChevronRight/></button>)}
            </div>
            <p role="status" className={passed?'air-met':'air-result'}>{describe()}</p>
            {passed && <SendGuide aircraft="a320" chapter="power"/>}
          </>}
          <details open={replay!==undefined || undefined}>
            <summary>操作记录 · {r.history.length}</summary>
            {r.history.map(({action},i)=><button key={i} aria-current={i===replay?'step':undefined}
              onClick={()=>review(i)}>{i+1}　{action in names?names[action as Touch]:action}<ChevronRight/></button>)}
          </details>
          <details>
            <summary>操作与课堂范围</summary>
            <p>拖动转头，滚轮或双指滚动变焦。Tab 到画布，用方向键转头，Shift 微调。方括号键依次瞄准电瓶键、外电键、EXT PWR 铭牌、左右电压窗和双屏，Enter 操作。Home 回正。</p>
            <p>固定机位。仅三个电源键可按，地勤仅切换机外条件。亮度正常，PFD 冻结自检，SD 预选简化 ELEC。示例数值、切源和灯态供课堂对照，游戏待核，不计游戏成绩。</p>
          </details>
          {canReview?<a href={tabletUrl} target="_blank" rel="noopener">平板速查 · EXT PWR</a>:
            <button onClick={()=>request('tablet')}>平板速查 · EXT PWR</button>}
          <small>固定情景 · 仅供模拟学习{note?'　'+note:''}</small>
        </div>}
      </aside>
    </main>
    <dialog ref={turn} aria-label="转为带练">
      <h2>转为带练？</h2>
      <p>保留当前操作和读数，本轮不计作无提示重做。</p>
      <div className="row">
        <button onClick={()=>turn.current?.close()}>继续重做</button>
        <button className="primary" onClick={()=>{
          turn.current?.close()
          setGuide(true)
          if(requested.current==='tablet') window.open(tabletUrl,'_blank','noopener')
          else if(requested.current==='lookup') {inspect(true);choose(undefined)}
          else review(undefined)
        }}>转为带练</button>
      </div>
    </dialog>
  </div>
}
