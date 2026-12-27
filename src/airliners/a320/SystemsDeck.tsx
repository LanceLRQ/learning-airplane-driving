import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useMachine } from '@xstate/react'
import { ArrowLeft, ChevronRight, Crosshair, RotateCcw } from 'lucide-react'
import Cockpit, { type View } from '../Cockpit'
import Lookup from '../Lookup'
import { locatePart, resolvePart, closeViews } from './cockpit'
import { Model, target } from './Model'
import { systemIndications, systemLabels, systemPower, type SystemAction, type Systems, type SystemStart } from './systems'
import { nextSystemCheck, systemCases, systemComplete, systemLesson } from './systemsLesson'

const up=closeViews.顶板.up
const views:Record<string,View>={
  回正:closeViews.回正,抬头看顶板:closeViews.抬头看顶板,电源近看:closeViews.电源近看,
  'APU 与灯光':{eye:[-.071,.148,-.411],target:[0,.35,-.545],up,fov:50},
  气源区:{eye:[-.069,.161,-.284],target:[0,.405,-.441],up,fov:31},
  燃油与液压:{eye:[-.067,.209,-.045],target:[0,.515,-.225],up,fov:36},
  'ECAM 页键':closeViews.ECAM,'E/WD':{eye:[-.201,-.193,-.307],target:[0,-.283,-.707],fov:34},SD:closeViews.SD
}
const targets=Object.keys(systemLabels).filter(k=>k!=='advance' && k!=='gpu')
const toggles=['beacon','nav-logo','dome','seat-belts']
const notebook='learning-airplane-driving:a320:systems:'
type Help='lookup'|'tablet'|'replay'|'guide'
type Props={night:boolean;header:(active:boolean,toggle:()=>void)=>ReactNode;play:()=>void;back:()=>void}

function feedback(id:SystemAction,s:Systems,before?:Systems) {
  const i=systemIndications(s)
  const label=systemLabels[id]+' · '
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
    case 'sd':case 'ewd':return label+(i.readable?(id==='sd'?s.page:'备忘')+' 已记录':i.sd??'无可读显示')
    default:return 'ECAM · '+(i.sd??'无可读显示')
  }
}

export default function SystemsDeck({night,header,play,back}:Props) {
  const [snapshot,send]=useMachine(systemLesson,{input:'cold'})
  const round=snapshot.context
  const item=systemCases[round.start]
  const [aim,focus]=useState<View>()
  const [guide,setGuide]=useState(true)
  const [lookup,inspect]=useState(false)
  const [card,choose]=useState<{id:string;view?:View}>()
  const [press,animate]=useState<{id:SystemAction}>()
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
  const selected=record?.id && targets.includes(record.id)?resolvePart(record.id):undefined
  const state=record?.state??round.state
  const power=useMemo(()=>systemPower(state),[state])
  const indications=systemIndications(state)
  const pending=nextSystemCheck(round)
  const complete=systemComplete(round)
  const key=notebook+round.start+':'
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

  function reset(start:SystemStart) {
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
  function touch(id:SystemAction) {
    if(paused || record || lookup) return
    const physical=!['gpu','advance','ewd','sd'].includes(id)
    animate(physical && !toggles.includes(id)?{id}:undefined)
    if(physical) play()
    setHint(0)
    say('')
    send({type:'touch',id})
  }
  function hit(name:string) {
    const part=resolvePart(name)
    if(lookup) {
      const id=part?.id??target(name,true)
      choose(id?{id,view:part?.view??locatePart(id)?.view}:undefined)
      return
    }
    if(paused || record) return
    const node=part?.node
    if(!node || !targets.includes(node) || name.endsWith('Label') ||
      (name.endsWith('Legend') && !node.startsWith('ecam-'))) {
      say(part?part.label+' · 仅辨认':'此处没有可操作的设备。')
      return
    }
    touch(node as SystemAction)
  }
  const result=message || (latest?.id?feedback(latest.id,state,history.at(-2)?.state):
    latest?.answer?complete?'核对通过':'尚未吻合，请重新核对操作和读数。':'')
  return <div className={'app air-deck'+(night?' night':'')} onKeyDown={e=>{
    if(e.key==='Escape' && lookup) inspect(false)
  }}>
    {header(lookup,lookup?()=>inspect(false):()=>request('lookup'))}
    <main>
      <Cockpit label="A320neo 三维座舱" views={views} aim={aim} lookup={lookup} night={night} targets={targets} hit={hit}>
        <Model state={power} night={night} systems={state} press={press}/>
      </Cockpit>
      <aside><div className="air-rail">
        {lookup?<><div className="row"><button onClick={()=>inspect(false)}><ArrowLeft/>回到练习</button><span>只读 · 已暂停</span></div>
          {card?.view && <button className="text" onClick={()=>focus({...card.view!})}>定位实物</button>}
          <Lookup picked={card?.id} choose={(id,term)=>choose(id?{id,view:locatePart(id,term)?.view}:undefined)}/>
        </>:<>
          <div className="row"><button onClick={back}><ArrowLeft/>上电对照</button>
            <button aria-label="重置本题" onClick={()=>reset(round.start)}><RotateCcw/>重置</button></div>
          <div className="row"><h1>地面能源</h1>
            {!record && <button onClick={()=>pause(!paused)}>{paused?'继续练习':'暂停'}</button>}</div>
          <div className="row">
            <select aria-label="能源情景" value={round.start} onChange={e=>reset(e.target.value as SystemStart)}>
              {(Object.keys(systemCases) as SystemStart[]).map(k=><option key={k} value={k}>{systemCases[k].title}</option>)}
            </select>
            {!record && <button onClick={()=>{
              if(!guide && !complete) return request('guide')
              reset(round.start)
              setGuide(!guide)
            }}>{guide?'无提示重做':'重新带练'}</button>}
          </div>
          {record?<div className="air-replay">
            <h2>回放 · 第 {replay!+1} 步</h2>
            <p>{record.id?feedback(record.id,state,history[replay!-1]?.state):'读回 · '+record.answer}</p>
            <p>交流来源　{indications.source??'无'}　/　SD　{indications.sd??'无显示'}</p>
            <div className="row">
              {selected && <>
                <button onClick={()=>focus({...selected.view})}>定位实物</button>
                <button onClick={()=>{choose(selected);inspect(true)}}>查阅该处</button>
              </>}
              <button onClick={()=>review(undefined)}>退出回放</button>
            </div>
            <details open><summary>操作记录</summary>
              {history.map(({id,answer},j)=><button key={j} aria-current={j===replay?'step':undefined}
                onClick={()=>review(j)}>{j+1}　{id?systemLabels[id]:answer}<ChevronRight/></button>)}
            </details>
          </div>:paused?<p role="status">已暂停，机上状态和读数保留。</p>:<>
            <p>{item.task}</p>
            {guide && !complete && <div className="air-cue">
              <p>{!pending?'根据刚才的仪表和灯窗选择读回。':hint===0?item.principle:hint===1?pending.region:pending.hint}</p>
              {pending && (hint<2?<button onClick={()=>setHint(hint+1)}>{hint?'操作提示':'区域提示'}<ChevronRight/></button>:
                targets.includes(pending.target) && <button onClick={()=>focus(resolvePart(pending.target)?.view)}><Crosshair/>定位实物</button>)}
            </div>}
            <div className="row air-ground">
              {state.gpuService?<button onClick={()=>touch('gpu')}>{state.externalAvailable?'撤去 GPU':'请求 GPU'}</button>:<span>地勤不可用</span>}
              <button disabled={!state.selfTest && !state.starting} onClick={()=>touch('advance')}>推进模拟</button>
            </div>
            <p role="status" className={complete?'air-met':'air-result'}>{result}</p>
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
            <p>启动和自检用「推进模拟」切换画面，不计时。灯光取两档，双发停机，油量固定。未模拟完整配电、PTU 和自动选页。</p>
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
