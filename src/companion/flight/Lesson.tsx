import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowRight, Check, ChevronDown, ChevronUp, CircleHelp, ListOrdered, Monitor, RotateCcw } from 'lucide-react'
import { Inspection } from '../Figure'
import type { FlightLesson } from './course'
import { markedIssues, type FlightProgress } from './progress'
import { lessons } from './lessons'
import { initialCircuit } from './circuitModel'
import CircuitReport from './CircuitReport'

type Props={
  lesson:FlightLesson
  number:string
  progress:FlightProgress
  change:(patch:Partial<FlightProgress>)=>void
  next?:{href:string;title:string}
}

function Instructions({lesson,practice}:{lesson:FlightLesson;practice?:()=>void}) {
  const details=useRef<HTMLOListElement>(null)
  const toggle=useRef<HTMLButtonElement>(null)
  const [open,setOpen]=useState(false)
  useLayoutEffect(()=>{
    if (open) {
      details.current?.focus({preventScroll:true})
      details.current?.scrollIntoView({block:'start'})
    }
  },[open])
  const trigger=<button className="outlined" ref={toggle} aria-expanded={open} aria-controls="flight-instructions"
    onClick={()=>setOpen(!open)}><ListOrdered/>{open?'收起详解':'查看操作详解'}{open?<ChevronUp/>:<ChevronDown/>}</button>
  return <>
    {practice?<div className="fl-layout">
      <div className="fl-exercise"><lesson.Practice/></div>
      <div className="fl-plan">
        <h2>{lesson.goal}</h2>
        <p>{lesson.before}</p>
        <ul>{lesson.cues.map(cue=><li key={cue}>{cue}</li>)}</ul>
        <div className="fl-options">
          {trigger}
          <button className="primary" onClick={practice}>去游戏练习<ArrowRight/></button>
        </div>
        <p className="fl-note">仅供模拟 · 以游戏内的机型、检查单与许可为准。</p>
      </div>
    </div>:<div className="fl-options fl-revisit">{trigger}</div>}
    <ol className="fl-steps" id="flight-instructions" aria-label="操作详解" tabIndex={-1} hidden={!open} ref={details}>
      {open && lesson.steps.map(step=><li key={step.title}>
        <h3>{step.title}</h3>
        <div className="fl-detail">
          <p>{step.action}</p>
          {step.spot && <div className="fl-position"><Inspection spot={step.spot}/></div>}
          <dl><dt>位置</dt><dd>{step.where}</dd><dt>原理</dt><dd>{step.why}</dd><dt>反馈</dt><dd>{step.check}</dd></dl>
        </div>
      </li>)}
    </ol>
    {open && <button className="fl-close" onClick={()=>{setOpen(false);toggle.current?.focus()}}>
      {practice?'回到简报':'回到复盘'}<ChevronUp/>
    </button>}
  </>
}

function PracticeLink({id}:{id:string}) {
  const target=lessons.find(item=>item.id===id)
  return <a className="course-link" href={target?'#flight/'+target.id:'#'}>
    补练{target?target.title:'冷舱启动'}<ArrowRight/>
  </a>
}

export default function Lesson({lesson,number,progress,change,next}:Props) {
  const {mode,circuit}=progress
  const mission=lesson.id==='mission'
  const marked=markedIssues(progress)
  const selected=lesson.issues.filter(item=>marked.includes(item.id))
  // 选择时解释刚点的现象，结束后从飞行顺序最早的疑问补起。
  const issue=mode==='done'?selected[0]:selected.find(item=>item.id===progress.issue)
  const multiple=mission||!!circuit
  const label={brief:'课前简报',practice:'游戏练习',review:'练后回顾',done:circuit?'本趟复盘':issue?'待回看':'已核对'}
  function toggle(id:string) {
    if (!multiple) return change({issue:id===progress.issue?'':id})
    const [first='',...others]=marked.includes(id)?marked.filter(item=>item!==id):[id,...marked]
    change({issue:first,others:others.length?others:undefined})
  }
  const goBack=<button className="outlined" onClick={()=>change({mode:'brief'})}>回看简报</button>
  return <section className={'fl-lesson fl-'+mode}>
    <div className="kicker">C172 · {number}　/　{label[mode]}</div>
    <h1>{lesson.title}</h1>
    {mode==='brief'?<Instructions lesson={lesson} practice={()=>change({mode:'practice'})}/>:mode==='practice'?<>
      <p className="fl-quiet"><Monitor/>看主屏，连续操纵期间无需触屏</p>
      <ol>{lesson.cues.map(cue=><li key={cue}>{cue}</li>)}</ol>
      <div className="fl-actions">{goBack}
        <button className="primary" onClick={()=>change({mode:'review'})}>已暂停，去复盘<ArrowRight/></button>
      </div>
    </>:<>
      {circuit && <CircuitReport record={circuit} edit={mode==='review'?circuit=>change({circuit}):undefined}/>}
      {mode==='review' && <>
        <h2>{lesson.question}</h2>
        {multiple && <p className="fl-note">可选多段。再点一次取消，复盘时先看最早需要补练的一段。</p>}
        <div className="fl-symptoms">{lesson.issues.map(option=>
          <button key={option.id} aria-pressed={marked.includes(option.id)} onClick={()=>toggle(option.id)}>
            <CircleHelp/>{option.symptom}
          </button>)}</div>
      </>}
      {issue?<div className="fl-evidence" aria-live="polite">
        <h2>{issue.symptom}</h2>
        <p>{issue.explain}</p>
        <p><strong>下次观察</strong>{issue.next}</p>
        {((multiple && mode==='done') || issue.revisit) && <>
          <PracticeLink id={issue.revisit??issue.id}/>
          {selected.length>1 && <ul aria-label="其他待补练项目">
            {selected.slice(1).map(item=><li key={item.id}>{item.symptom}
              {circuit && <><p>{item.next}</p><PracticeLink id={item.id}/></>}
            </li>)}
          </ul>}
        </>}
      </div>:mode==='done' && !circuit && <div className="fl-evidence">
        <h2><Check/>本段已核对</h2><p>{lesson.question}</p>
        <p>能用自己的话说出判断依据，再继续下一项。</p>
      </div>}
      {mode==='review'?<div className="fl-actions">
        {goBack}
        <button className="primary" onClick={()=>change({mode:'done'})}>
          {circuit?'保存复盘':issue?'保留疑问':'本段已核对'}<Check/>
        </button>
      </div>:<div className="fl-actions">
        <button className="outlined" onClick={()=>change({mode:'brief',issue:'',others:undefined,circuit:circuit&&initialCircuit})}><RotateCcw/>重新练习</button>
        {multiple && <button className="outlined" onClick={()=>change({mode:'review'})}>调整标记</button>}
        {next&&!issue?<a className="primary" href={next.href}>{next.title}<ArrowRight/></a>:
          <a className="primary" href="#flight">返回任务中心<ArrowRight/></a>}
      </div>}
      {mode==='done' && lesson.id==='climb' && !issue &&
        <a className="course-link" href="#flight/turns" aria-label="基础机动" aria-description="选练">选练基础机动<ArrowRight/></a>}
      {mode==='done' && !mission && <Instructions lesson={lesson}/>}
      <p className="fl-note">只记录本次自查，不读取游戏或更新考核成绩。</p>
    </>}
  </section>
}
