import { useMemo, useState } from 'react'
import { Crosshair } from 'lucide-react'
import { useCockpitDisplay } from '../../CockpitDisplay'
import Cockpit, { type View } from '../Cockpit'
import { JetSound, useJetSound } from '../jetSound'
import PanelPractice from '../PanelPractice'
import { Model } from './Model'
import { aimAt, closeViews, pickPart } from './cockpit'
import { powerHold } from './direct'
import type { Pulse } from './motion'
import { initialSource, sourceLever, sourceLevers, sourceNeed, sourcePoints, sourceTouch } from './sourceLesson'
import { systemMotion } from './systemPanel'
import { systemLabels, systemPower, type Step } from './systems'
import { systemReading } from './systemsLesson'

const views={回正:closeViews.回正,抬头看顶板:closeViews.抬头看顶板,电源近看:closeViews.电源近看,配电:aimAt('apu-off-bus'),PFD:closeViews.PFD}
const nodes=[...sourcePoints,'ground-available',...sourceLevers] as const
const choices=['左侧汇流条刚恢复供电','补选左侧来源，两路原已受电','补选右侧来源，两路原已受电']

export default function SourceDeck() {
  return <JetSound><SourcePractice/></JetSound>
}

function SourcePractice() {
  const {play}=useJetSound()
  const night=useCockpitDisplay().light==='night'
  const [start]=useState(initialSource)
  const [targets,setTargets]=useState(()=>nodes.map(aimAt))
  const [round,update]=useState(start)
  const [direction,setDirection]=useState<Step>('forward')
  const [pulse,animate]=useState<Pulse>()
  const [aim,focus]=useState<View>()
  const [message,say]=useState('')
  const [help,guide]=useState<'none'|'show'|'hide'>('none')
  const [choice,select]=useState<number>()
  const [done,finish]=useState(false)
  const [review,show]=useState(false)
  const locked=review||done
  const state=review?start.state:round.state
  const power=useMemo(()=>systemPower(state),[state])
  const motion=useMemo(()=>systemMotion(state),[state])
  const need=sourceNeed(round)
  const {history,before,after}=round

  function reset() {
    update(start)
    setTargets(nodes.map(aimAt))
    setDirection('forward')
    animate(undefined)
    focus({...views.回正})
    say('')
    guide('none')
    select(undefined)
    finish(false)
    show(false)
  }
  function hit(name:string,step=direction) {
    if(locked) return
    const {node,label}=pickPart(name)
    const id=nodes.find(key=>key===(node==='grd-off'||node==='grd-on'?'grd-pwr':node))
    if(!id) return say((label||'此处')+' · 本段仅辨认')
    if(node==='grd-on') step='forward'
    if(node==='grd-off') step='back'
    if(sourceLever(id)) {
      if(!id.startsWith('apu-gen-')) {
        animate({node:id,sign:step==='forward'?1:-1})
        play(id)
      }
      select(undefined)
    }
    say('')
    update(r=>sourceTouch(r,id,step))
  }
  function check() {
    if(need) return say('还没完成选源和前后点读。可继续操作，或请求帮助。')
    if(choice===undefined) return say('请选择你对两侧变化的判断。')
    if(choice!==1) return say('判断与实读不符。对照两侧的来源灯和汇流条灯。')
    finish(true)
  }
  const panel=<>
    {review?<>
      <div role="status"><h1>本轮起点 · 只读</h1></div>
      <p>双发停机，APU 运转，BUS TRANSFER 固定 AUTO。</p>
      {done&&<div>{sourcePoints.map(id=><p key={id}>{systemLabels[id]} · {systemReading(state,id)}</p>)}</div>}
    </>:done?<>
      <div role="status"><h1>{help==='none'?'自己完成':'求助后完成'}</h1></div>
      <p>两根 APU GEN 杆共用一台发电机。补选左侧前后，交流来源都是 APU GEN。BUS TRANSFER 在 AUTO，两路原已受电，机长主屏两次都可读。外电可用，未带载。</p>
      <div>
        <h2>初查 → 复读</h2>
        {sourcePoints.map(id=><p key={id}>{systemLabels[id]} · {before[id]} → {after[id]}</p>)}
        {(before['ground-available']||after['ground-available'])&&<p>GRD POWER AVAILABLE · {before['ground-available']??'未点读'} → {after['ground-available']??'未点读'}</p>}
      </div>
      <small>本题两路汇流条共用受电结果，不模拟切换瞬断。</small>
    </>:<>
      <h1>保持 APU 供电</h1>
      <p>核对左右来源并补齐缺的一侧。</p>
      <div className="air-motion" role="group" aria-label="拨杆点击方向">
        <button aria-pressed={direction==='forward'} onClick={()=>setDirection('forward')}>下拨 ON</button>
        <button aria-pressed={direction==='back'} onClick={()=>setDirection('back')}>上拨 OFF</button>
      </div>
      {state.selfTest&&<button onClick={()=>{say('');update(r=>sourceTouch(r,'advance'))}}>推进模拟</button>}
      <p role="status" className="air-result">{message||history.at(-1)}</p>
      {help==='show'&&need&&<div className="air-cue">
        <p>{need.hint}</p>
        {need.id!=='advance'&&<button onClick={()=>{
          focus({...aimAt(need.id)})
          document.querySelector<HTMLCanvasElement>('.air-view canvas')?.focus({preventScroll:true})
        }}><Crosshair/>定位实物</button>}
      </div>}
      {!need&&<div className="air-question">
        <h2>这次改变了什么？</h2>
        {choices.map((label,index)=><button key={label} aria-pressed={choice===index}
          onClick={()=>{select(index);say('')}}>{label}</button>)}
      </div>}
      <div className="row">
        <button aria-expanded={help==='show'} onClick={()=>{guide(help==='show'?'hide':'show');say('')}}>
          {help==='none'?'请求帮助':help==='show'?'关闭提示':'显示提示'}
        </button>
        <button className="primary" onClick={check}>核对本段</button>
      </div>
    </>}
    <div className="row">
      {help!=='none'&&<span>已求助</span>}
      <button onClick={()=>{show(!review);animate(undefined)}}>{review?done?'返回本轮结果':'继续练习':'回看本轮起点'}</button>
    </div>
    {!review&&<details>
      <summary>操作记录 · {history.length}</summary>
      {history.map((text,i)=><p key={i}>{i+1} · {text}</p>)}
    </details>}
    {!locked&&<details>
      <summary>操作与课堂范围</summary>
      <p>点实物读数或拨杆。也可用 [ ] 选位、Enter 点按。拨杆按选定方向瞬拨，松手回中。</p>
      <p>固定停机位，双发停机，BUS TRANSFER 在 AUTO。仅供模拟学习，游戏操作待核。</p>
    </details>}
  </>
  return <PanelPractice aircraft="737" retry={reset} panel={panel}>
    <Cockpit label="737 MAX 8 三维座舱" night={night} views={views} targets={targets} aim={aim} lookup={false}
      hit={name=>hit(name)} hold={locked?undefined:name=>powerHold(name,animate,hit,direction,play)}
      onTarget={locked?undefined:index=>say('选位 · '+systemLabels[nodes[index]])}>
      <Model night={night} state={power} systems={state} motion={motion} pulse={locked?undefined:pulse} step={locked?undefined:history.length}/>
    </Cockpit>
  </PanelPractice>
}
