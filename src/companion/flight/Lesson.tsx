import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowRight, Check, ChevronDown, ChevronUp, CircleHelp, ListOrdered, Monitor, RotateCcw } from 'lucide-react'
import { Inspection } from '../Figure'
import type { FlightLesson } from './course'
import type { FlightProgress } from './progress'

type Props={
  lesson:FlightLesson
  number:string
  progress:FlightProgress
  change:(patch:Partial<FlightProgress>)=>void
  next?:{href:string;title:string}
}

function Steps({lesson}:{lesson:FlightLesson}) {
  const details=useRef<HTMLOListElement>(null)
  const toggle=useRef<HTMLButtonElement>(null)
  const [open,setOpen]=useState(false)
  useLayoutEffect(()=>{
    if (open) {
      details.current?.focus({preventScroll:true})
      details.current?.scrollIntoView({block:'start'})
    }
  },[open])
  return <>
    <button className="outlined" ref={toggle} aria-expanded={open} aria-controls="flight-instructions"
      onClick={()=>setOpen(!open)}><ListOrdered/>{open?'收起详解':'查看操作详解'}{open?<ChevronUp/>:<ChevronDown/>}</button>
    <ol className="fl-steps" id="flight-instructions" aria-label="操作详解" tabIndex={-1} hidden={!open} ref={details}>
      {lesson.steps.map(step=><li key={step.title}>
        <h3>{step.title}</h3>
        <p>{step.action}</p>
        {open && step.spot && <div className="fl-position"><Inspection spot={step.spot}/></div>}
        <dl><dt>位置</dt><dd>{step.where}</dd><dt>原理</dt><dd>{step.why}</dd><dt>反馈</dt><dd>{step.check}</dd></dl>
      </li>)}
    </ol>
    {open && <button className="fl-close" onClick={()=>{setOpen(false);toggle.current?.focus()}}>回到简报<ChevronUp/></button>}
  </>
}

export default function Lesson({lesson,number,progress,change,next}:Props) {
  const {mode}=progress
  const issue=lesson.issues.find(item=>item.id===progress.issue)
  const label={brief:'课前简报',practice:'游戏练习',review:'练后回顾',done:issue?'待回看':'已核对'}
  const goBack=<button className="outlined" onClick={()=>change({mode:'brief'})}>回看简报</button>
  return <section className={'fl-lesson fl-'+mode}>
    <div className="kicker">C172 · {number}　/　{label[mode]}</div>
    <h1>{lesson.title}</h1>
    {mode==='brief'?<div className="fl-layout">
      <div className="fl-exercise"><lesson.Practice/></div>
      <div className="fl-plan">
        <h2>{lesson.goal}</h2>
        <p>{lesson.before}</p>
        <ul>{lesson.cues.map(cue=><li key={cue}>{cue}</li>)}</ul>
        <div className="fl-options">
          <Steps lesson={lesson}/>
          <button className="primary" onClick={()=>change({mode:'practice'})}>去游戏练习<ArrowRight/></button>
        </div>
        <p className="fl-note">仅供模拟 · 以游戏内的机型、检查单与许可为准。</p>
      </div>
    </div>:mode==='practice'?<>
      <p className="fl-quiet"><Monitor/>看主屏，连续操纵期间无需触屏</p>
      <ol>{lesson.cues.map(cue=><li key={cue}>{cue}</li>)}</ol>
      <div className="fl-actions">{goBack}
        <button className="primary" onClick={()=>change({mode:'review'})}>已暂停，去复盘<ArrowRight/></button>
      </div>
    </>:<>
      {mode==='review' && <>
        <h2>{lesson.question}</h2>
        <div className="fl-symptoms">{lesson.issues.map(option=>
          <button key={option.id} aria-pressed={option===issue} onClick={()=>change({issue:issue===option?'':option.id})}>
            <CircleHelp/>{option.symptom}
          </button>)}</div>
      </>}
      {issue?<div className="fl-evidence" aria-live="polite">
        <h2>{issue.symptom}</h2>
        <p>{issue.explain}</p>
        <p><strong>下次观察</strong>{issue.next}</p>
      </div>:mode==='done' && <div className="fl-evidence">
        <h2><Check/>本段已核对</h2><p>{lesson.question}</p>
        <p>能用自己的话说出判断依据，再继续下一项。</p>
      </div>}
      {mode==='review'?<div className="fl-actions">
        {goBack}
        <button className="primary" onClick={()=>change({mode:'done',issue:issue?.id??''})}>
          {issue?'保留疑问':'本段已核对'}<Check/>
        </button>
      </div>:<div className="fl-actions">
        <button className="outlined" onClick={()=>change({mode:'brief',issue:''})}><RotateCcw/>重新练习</button>
        {next&&!issue?<a className="primary" href={next.href}>{next.title}<ArrowRight/></a>:
          <a className="primary" href="#flight">返回任务中心<ArrowRight/></a>}
      </div>}
      {mode==='done' && lesson.id==='climb' && !issue &&
        <a className="course-link" href="#flight/turns" aria-label="基础机动">选练基础机动<ArrowRight/></a>}
      <p className="fl-note">只记录本次自查，不读取游戏或更新考核成绩。</p>
    </>}
  </section>
}
