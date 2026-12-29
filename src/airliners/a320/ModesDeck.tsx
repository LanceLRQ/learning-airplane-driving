import SendGuide from '../../SendGuide'
import { headingAction, useFlightPrinciple } from './FlightPrinciple'
import type { FlightTopic } from './flightPath'
import { currentReading } from './reading'
import { useCockpitDisplay } from '../../CockpitDisplay'
import { useAirlinerTask, useLessonBookmark } from '../useLessonBookmark'
import { useEffect, useMemo, useRef, useState, type ComponentProps } from 'react'
import { useMachine } from '@xstate/react'
import { ArrowLeft, ChevronRight, Crosshair, RotateCcw } from 'lucide-react'
import Cockpit, { type View } from '../Cockpit'
import Lookup from '../Lookup'
import { Model } from './Model'
import type SystemsDeck from './SystemsDeck'
import { actionName, closeViews, locatePart, resolvePart, type Action } from './cockpit'
import { systemPower } from './systems'
import { modeControls, operateModes, type ModeControl, type ModeVariant } from './modes'
import { modeLesson, modeTask, modeTopics, nextModeCheck, type ModeTopic } from './modesLesson'
import { fcuDials, modeDescription, readModeArea } from './modesInput'

const views:Record<string,View>={
  回正:closeViews.回正,
  FCU:{eye:[-.014,-.066,-.04],target:[0,-.085,-.546],fov:24.4},
  PFD:{...closeViews.PFD,fov:24},
  FMA:{eye:[-.58,-.18,-.245],target:[-.6,-.214,-.707],fov:16},
  ND:resolvePart('nd')!.view,EFIS:closeViews.EFIS,侧杆:closeViews.侧杆,双发手柄:closeViews.双发手柄
}
const modeViews:Record<string,View>={}
for(const node of [...Object.keys(modeControls),'fcu']) modeViews[node]=resolvePart(node)!.view
// 从有效屏面投射到各列中心。键盘 Enter 和点击都由同一条射线检验实际命中。
for(const [id,x] of Object.entries({thrust:82,vertical:265,lateral:431,status:688,'speed-band':73})) {
  modeViews[id]={...views.PFD,node:'pfd',offset:[(x/768-.5)*.178,id==='speed-band'?0:.075,0]}
}
const targets=Object.values(modeViews)
const actions=['left','right','push','pull'] as const
type Help='lookup'|'tablet'|'guide'|'replay'

export default function ModesDeck({night,header,play,back,subject,flightSample}:ComponentProps<typeof SystemsDeck>&{subject?:string;flightSample?:FlightTopic}) {
  const taskRoute=useAirlinerTask()
  const [topic,variant]=taskRoute?.group==='modes'?taskRoute.question.split('-'):[]
  const [snap,send]=useMachine(modeLesson,{input:{topic:(topic??(subject==='disconnect'?'manual':'track')) as ModeTopic,variant:(variant??'A') as ModeVariant}})
  const r=snap.context,item=modeTopics[r.topic],task=modeTask(r),pending=nextModeCheck(r)
  useLessonBookmark('a320','modes',r.topic+'-'+r.variant,r.complete,modeTopics)
  const [aim,focus]=useState<View>()
  const [press,animate]=useState<{id:string;action:Action}>()
  const [action,select]=useState<Action>('right')
  const [running,run]=useState(false)
  const {interrupted}=useCockpitDisplay()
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
    state,enabled:guide,replay,focus,initial:flightSample,suggested:'track',exitCard:()=>inspect(false),stop:()=>run(false),
    views:modeViews,motion:headingAction(r.history,record?replay!+1:r.history.length),
    starts:[
      {label:'航向交汇 A · 242°',select:()=>reset('track','A')},
      {label:'航向交汇 B · 118°',select:()=>reset('track','B')},
      {label:'仅指引 · AP 断开',select:()=>reset('manual',r.variant)}
    ]
  })
  const last=r.history.at(-1)
  const key='learning-airplane-driving:a320:modes:'+r.topic+':'+r.variant+':'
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

  useEffect(()=>{
    if(!running || interrupted) return
    const stop=()=>run(false)
    window.addEventListener('blur',stop)
    const timer=window.setTimeout(()=>{
      const next=operateModes(state,'tick')
      if(next===state) {
        say('画面已停，当前条件下没有下一帧。')
        return stop()
      }
      send({type:'tick'})
      if(state.navActive!==next.navActive || state.vertical!==next.vertical) stop()
    },280)
    return ()=>{window.removeEventListener('blur',stop);window.clearTimeout(timer)}
  },[running,state,send,interrupted])

  function reset(topic=r.topic,variant=r.variant) {
    trace.close()
    send({type:'reset',topic,variant})
    run(false)
    pause(false)
    setHint(0)
    review(undefined)
    animate(undefined)
    select('right')
    say('')
  }
  function open(help:Help) {
    if(help==='lookup') {choose(undefined);inspect(true)}
    if(help==='tablet') window.open('/companion/#a320/'+item.tablet,'_blank','noopener')
    if(help==='replay') {animate(undefined);review(r.history.length-1)}
  }
  function request(help:Help) {
    run(false)
    if(!guide && !r.complete) {
      requested.current=help
      dialog.current?.showModal()
    } else open(help)
  }
  function hit(name:string,uv?:{x:number;y:number},input=action) {
    const part=resolvePart(name)
    const area=readModeArea(name,uv)
    if(lookup) {
      if(area && area!=='speed-band' && area!=='fcu') choose({id:'fma',view:modeViews[area]})
      else choose(part)
      return
    }
    if(!paused && !interrupted && area) trace.read(area,uv)
    if(paused || record || interrupted || dialog.current?.open) return
    run(false)
    setHint(0)
    say('')
    animate(undefined)
    if(area) return send({type:'read',id:area})
    if(!part||!(part.node in modeControls)||name.endsWith('Label')) {
      say(part?part.label+' · 仅辨认':'此处没有可操作的设备。')
      return
    }
    const id=part.node as ModeControl
    const rotary=['speed','hdg','alt','alt-step','vs'].includes(id)
    const lever=id==='thrust-1'||id==='thrust-2'
    if(id==='alt-step' && (input==='push'||input==='pull')) return say('100 / 1000 · 选择环只能左右转动。')
    const motion=rotary?input:lever?(state.lever==='CL'?'advance':'retard'):'press'
    play(id)
    if(motion==='press'||motion==='push'||motion==='pull') animate({id,action:motion})
    send({type:'control',id,action:motion})
  }
  function replayTarget() {
    if(!record) return
    const event=record.event
    if(event.type==='tick'||event.type==='answer') return {id:'fma',view:views.FMA}
    const id=event.type==='control'?resolvePart(event.id)!.id:
      event.id==='fcu'?'fcu':event.id==='speed-band'?'pfd':'fma'
    return {id,view:modeViews[event.id]}
  }
  const selected=replayTarget()
  const result=message || (!last?'':last.event.type==='answer'?r.complete?'核对通过':'尚未吻合，请复查操作和读数。':
    last.event.type==='tick'?running?'仪表播放中':'画面已停，可点读或继续播放。':modeDescription(last))
  return <div className={'app air-deck'+(night?' night':'')} onKeyDown={e=>{
    if(lookup && e.key==='Escape') return inspect(false)
    if(!(e.target instanceof HTMLCanvasElement) || lookup || paused || record || e.ctrlKey || e.metaKey || e.altKey) return
    if(/^[1-4]$/.test(e.key)) select(actions[Number(e.key)-1])
  }}>
    {header(lookup,lookup?()=>inspect(false):()=>request('lookup'))}
    <main>
      <Cockpit label="A320neo 三维座舱" views={views} targets={targets} night={night} lookup={lookup} aim={aim} hit={hit}
        dial={paused||record||lookup||interrupted?undefined:fcuDials((node,action)=>hit(node,undefined,action),state.step)}>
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
          <div className="row"><h1>FCU 与模式</h1>
            {!record && <button onClick={()=>{run(false);pause(!paused)}}>{paused?'继续练习':'暂停'}</button>}</div>
          <div className="row">
            <select aria-label="模式任务" value={r.topic} onChange={e=>trace.confirmChange() && reset(e.target.value as ModeTopic)}>
              {(Object.keys(modeTopics) as ModeTopic[]).map(k=><option key={k} value={k}>{modeTopics[k].title}</option>)}
            </select>
            <select aria-label="模式起点" value={r.variant} onChange={e=>trace.confirmChange() && reset(r.topic,e.target.value as ModeVariant)}>
              <option value="A">A　8 000 ft</option><option value="B">B　9 000 ft</option>
            </select>
          </div>
          {trace.panel}
          {record?<div className="air-replay">
            <h2>回放 · 第 {replay!+1} 步</h2><p>{modeDescription(record)}</p>
            <div className="row">
              {selected && <>
                <button onClick={()=>focus({...selected.view})}>定位实物</button>
                <button onClick={()=>{choose(selected);inspect(true)}}>查阅该处</button>
              </>}
              <button onClick={()=>review(undefined)}>退出回放</button>
            </div>
            <details open><summary>操作记录</summary>
              {r.history.map((f,j)=><button key={j} aria-current={replay===j?'step':undefined} onClick={()=>review(j)}>
                {j+1}　{modeDescription(f)}<ChevronRight/>
              </button>)}
            </details>
          </div>:paused?<p role="status">已暂停，机上状态和读数保留。</p>:<>
            <p>{task.task}</p>
            {guide && !r.complete && <div className="air-cue">
              <p>{!pending?'根据机上显示选择读回。':hint===0?item.principle:hint===1?pending.region:pending.hint}</p>
              {pending && (hint<2?<button onClick={()=>setHint(hint+1)}>{hint?'操作提示':'区域提示'}<ChevronRight/></button>:
                modeViews[pending.target] && <button onClick={()=>focus({...modeViews[pending.target]})}><Crosshair/>定位实物</button>)}
            </div>}
            <div className="air-motion">{actions.map(k=><button key={k} aria-pressed={action===k} onClick={()=>select(k)}>{actionName[k]}</button>)}</div>
            <div className="row air-ground">
              <button onClick={()=>{say('');animate(undefined);run(!running)}}>{running?'停住仪表':'播放仪表'}</button>
              <small>选动作再点，HDG 和 ALT 也可拖动</small>
            </div>
            <p role="status" className={r.complete?'air-met':'air-result'}>{result}</p>
            {r.complete && <SendGuide aircraft="a320" chapter={{track:'heading',profile:'profile',level:'level',thrust:'speed',manual:'handover'}[r.topic]}/>}
            <div className="air-question"><h2>模式读回</h2>
              {task.choices.map(choice=><button key={choice} aria-pressed={r.answer===choice} onClick={()=>{
                run(false)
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
            <p>按住 HDG、ALT 或步进环上下拖动，向上增大，也可用滚轮精调。指向 HDG 或 ALT 可点推入或拉出。也可先选动作，再点旋钮。拖动空白处转头，滚轮或双指变焦。Tab 切到画布，方括号瞄准，数字 1 至 4 选左转、右转、推入、拉出，Enter 操作。点主屏顶端对应列取证。点任一推力手柄，两杆在 MCT 和 CL 间同步切换。</p>
            <p>双发供电，窗外固定。无风片段限初始高度上下各 300 ft，右 FD 常开。交汇需 AP 跟随给定航向。播放到模式切换会停住，操作、查词与失焦也会停住。仅练节、英尺与单 AP，未模拟进近、告警或真实飞行。</p>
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

export { views as flightViews, modeViews, targets as flightTargets }
