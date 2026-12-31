import { JetSound, useJetSound } from './jetSound'
import SendGuide from '../SendGuide'
import { useRef, useState, type ComponentType, type ReactNode } from 'react'
import { ArrowLeft, CircleCheck, Crosshair, RotateCcw } from 'lucide-react'
import { DisplaySettings, useCockpitDisplay } from '../CockpitDisplay'
import type { View } from './Cockpit'
import { airlinerTaskRoute, readTaskBookmark, type Airliner } from '../taskBookmark'
import { checkStart, type StartEntry } from './startPractice'

export type ContrastProps={group?:'a'|'b'}
export type ScenarioProps={group:'a'|'b';restart?:(swap:boolean)=>void}
export type Check=[id:string,label:string,detail:string,view:View]

export function ContrastRound({group,deck:Deck}:ContrastProps & {deck:ComponentType<ScenarioProps>}) {
  const [side,setSide]=useState(()=>group??(crypto.getRandomValues(new Uint8Array(1))[0]&1?'b':'a'))
  const [turn,next]=useState(0)
  function restart(swap:boolean) {
    if(swap) setSide(side==='a'?'b':'a')
    next(turn+1)
  }
  return <JetSound><Deck key={turn} group={side} restart={group?undefined:restart}/></JetSound>
}

export function useContrastPanel(practice:boolean) {
  const [aim,setAim]=useState<View>()
  const [seen,mark]=useState<string[]>([])
  const [correcting,correct]=useState(false)
  const [review,show]=useState(false)
  const [message,say]=useState('')
  const [history,record]=useState<StartEntry[]>([])
  const [result,finish]=useState<ReturnType<typeof checkStart>>()
  const [paused,pause]=useState(false)
  const locked=review||paused||!!result
  function note(text:string,entry:Omit<StartEntry,'text'>={}) {
    if(locked) return
    if(practice) record(log=>[...log,{...entry,text}])
    say(text)
  }
  return {aim,seen,correcting,review,show,message,say,history,note,result,finish,locked,paused,pause,
    focus(view:View) {
      const canvas=document.querySelector<HTMLCanvasElement>('.air-view canvas[aria-label]')
      if(!canvas) return say('座舱加载中，画面出现后再定位。')
      setAim({...view})
      canvas.focus({preventScroll:true})
    },
    preview([,label,detail]:Check) {
      say('选位 · '+label+' · '+detail)
    },
    read(id:string|undefined,readings:Check[]) {
      if(locked) return
      const reading=readings.find(check=>check[0]===id)
      if(!reading) return note(practice?'未取得读数。':'请点读列出的实物或对应的 N2 数字。')
      if(practice) note(reading[1]+' · '+reading[2],{read:reading[0]})
      else say('')
      if(!seen.includes(reading[0])) mark([...seen,reading[0]])
    },
    change(action:boolean) {
      correct(action)
      show(false)
      mark([])
      say('')
    },
    action(text:string) {
      mark([])
      note(text,{action:true})
    }
  }
}

type Props=ScenarioProps & {
  aircraft:Airliner
  title:string
  panel:ReturnType<typeof useContrastPanel>
  checks:Check[]
  choices:[string,string]
  correction:{label:string;view:View;hint:string}
  restored:boolean
  reset:()=>void
  children:ReactNode
}

function Guidance({panel,checks,restored,correction}:Props) {
  const {correcting,review,focus,seen}=panel
  return correcting&&!restored&&!review?<div className="air-cue">
    <p>{correction.hint}</p>
    <button onClick={()=>focus(correction.view)}><Crosshair/>定位 {correction.label}</button>
  </div>:<div className="air-progress">{checks.map(([id,label,detail,view])=>{
    const read=review||seen.includes(id)
    return <div key={id} className={read?'air-met':''}>
      <button className={read?'text air-met':'text'} aria-label={'定位 '+label} onClick={()=>focus(view)}>{read?<CircleCheck/>:<Crosshair/>}{label}</button>
      {read&&<span>{detail}</span>}
    </div>
  })}</div>
}

function StartPractice(props:Props) {
  const {aircraft,group,title,panel,checks,choices,restored,restart}=props
  const {seen,review,show,history,correcting,change,note,result,finish,say}=panel
  const [asking,ask]=useState(false)
  const [assisted,help]=useState(false)
  const [hidden,hide]=useState(false)
  const guiding=assisted&&!hidden
  const dialog=useRef<HTMLDialogElement>(null)
  const rail=useRef<HTMLDivElement>(null)
  const answer=group==='a'?0:1
  const missing=checks.filter(([id])=>!seen.includes(id)).map(([,label])=>label)
  const choice=history.filter(entry=>entry.choice!==undefined).at(-1)?.choice
  const readings=history.filter(entry=>entry.read)
  const outcome=result?.issue?'还需重练':assisted?'求助后完成':'自己完成'
  return <div className="air-rail air-practice" ref={rail}>
    <div className="row"><span>{assisted?'已求助':'不看组别练'} · 不计分</span>
      <button onClick={()=>restart!(false)}><RotateCcw/>本段再来</button></div>
    {result?<>
      <div role="status"><h1>{review?'本轮起点 · 只读':outcome}</h1></div>
      {result.issue&&<strong>{result.issue}</strong>}
      <p>你的判断 · {result.choice===undefined?'未选择':choices[result.choice]}<br/>起点 · {choices[answer]}</p>
      {result.first!==result.choice&&<p>首次判断 · {choices[result.first!]}，后来改选。</p>}
      <div>{review?checks.map(([id,label,detail])=><p key={id}>{label} · {detail}</p>):
        readings.length?readings.map(({text},i)=><p key={i}>{text}</p>):<p>本轮没有读数。</p>}</div>
      {restored&&!review&&<p>N2 已上升，只能确认带转，还不能判断已点火或稳定运转。</p>}
      {history.length>0&&<details><summary>操作记录</summary>
        {history.map(({text},i)=><p key={i}>{i+1} · {text}</p>)}
      </details>}
      <div className="row"><button onClick={()=>show(!review)}>{review?'返回本轮结果':'回看本轮起点'}</button>
        <a href={'#/cockpit/'+aircraft+'/exam'} onClick={event=>{
          const prior=readTaskBookmark(aircraft)
          if (!prior || airlinerTaskRoute(prior.href)?.group!=='exam') return
          event.preventDefault()
          if (window.confirm('离开本轮练习，从上次考卷开头重做？未交卷的操作不会保留。')) location.hash=prior.href
        }}>离开并去独立重做</a></div>
    </>:<>
      <h1>{title}</h1>
      <p>{aircraft==='737'?'点读 DUCT PRESS、两侧启动选择器和 2 号 N2。判断原因并修正，再读双针与 2 号 N2。':
        '点读 E/WD 备忘、SD BLEED、右发 N2 和 ENG 2 MASTER。判断原因并修正，再读 BLEED 与右发 N2。'}</p>
      <small>只练到带转。点实物，或用 [ ] 选位、Enter 点按。</small>
      {guiding&&<Guidance {...props}/>}
      {!correcting&&readings.length>0&&<div>{[...new Map(readings.map(entry=>[entry.read,entry.text]))].map(([id,text])=>
        <p key={id}>{text}</p>)}</div>}
      {asking?<div className="air-question">
        <h2>起点缺少哪项条件？</h2>
        {choices.map((label,j)=><button key={label} aria-pressed={choice===j} onClick={()=>{
          if(!correcting) change(true)
          note('判断 · '+label,{choice:j})
          if(guiding&&j!==answer) say('再核对管路压力和右侧的启动请求。')
        }}>{label}</button>)}
      </div>:<button className="primary" onClick={()=>{
        if(missing.length) return say('初查读数不足，可继续点读。')
        ask(true)
        say('')
      }}>结束初查</button>}
      <p role="status">{panel.message}</p>
      <div className="row">
        {assisted?<button aria-expanded={guiding} onClick={()=>{hide(!hidden);say('')}}>{guiding?'关闭提示':'显示提示'}</button>:
          <button onClick={()=>dialog.current?.showModal()}>请求帮助</button>}
        <button className="primary" onClick={()=>{
          finish(checkStart(history,answer,restored,checks))
          rail.current!.scrollTop=0
        }}>核对本段</button>
      </div>
      <dialog ref={dialog} aria-label="转为带练">
        <h2>转为带练？</h2><p>保留现场和读数，本轮将标为「已求助」。</p>
        <div className="row"><button onClick={()=>dialog.current?.close()}>取消</button>
          <button className="primary" onClick={()=>{dialog.current?.close();help(true);note('已求助')}}>转为带练</button>
        </div>
      </dialog>
    </>}
    <div className="row"><button onClick={()=>restart!(true)}>换个起点</button>
      {!result&&<button onClick={()=>panel.pause(true)}>暂停</button>}</div>
    {panel.paused&&<dialog ref={node=>{node?.showModal()}} aria-label="练习已暂停" onCancel={()=>panel.pause(false)}>
      <h2>练习已暂停</h2><button className="primary" onClick={()=>panel.pause(false)}>继续练习</button>
    </dialog>}
  </div>
}

export function StartContrast(props:Props) {
  const {aircraft,group,title,panel,checks,choices,restored,reset,children}=props
  const {correcting,review,show,seen,say}=panel
  const {button}=useJetSound()
  const night=useCockpitDisplay().light==='night'
  const ready=checks.every(([id])=>seen.includes(id))
  const done=restored&&ready
  const changing=correcting&&!restored&&!review
  const stage=review?'本轮起点 · 只读':done?'已确认带转':restored?'复读 · 只读':changing?'修正条件':'初查 · 只读'
  const answer=group==='a'?0:1
  return <div className={'app air-deck'+(night?' night':'')}>
    <header>
      <a href="#/courses/integrated" className="brand"><ArrowLeft/>哪里卡住了</a>
      <nav>{aircraft==='737'?'737 MAX 8':'A320neo'} · 启动排查</nav>
      <div className="tools"><DisplaySettings/>{button}</div>
    </header>
    <main>
      {children}
      <aside>{props.restart?<StartPractice {...props}/>:<div className="air-rail">
        <div className="row"><span>{group.toUpperCase()} 组 · 课后补练</span>
          <button onClick={()=>{panel.change(false);reset()}}><RotateCcw/>重新开始</button></div>
        <h1>{done?stage:title}</h1>
        {!done&&<h2>{stage}</h2>}
        {!changing&&!review&&!done&&<p>定位后点实物或按 Enter 读数。</p>}
        <Guidance {...props}/>
        {!correcting&&ready&&<div className="air-question">
          <h2>缺少哪项条件？</h2>
          {choices.map((choice,j)=><button key={choice} onClick={()=>j===answer?panel.change(true):say('再核对管路压力和右侧的启动请求。')}>{choice}</button>)}
        </div>}
        {!review&&<p role="status" className="air-result">{panel.message}</p>}
        {(done||review)&&<>
          <p>{'起点 · '+choices[answer]}。{!review&&'N2 已上升，还不能判断已点火或稳定运转。'}</p>
          {aircraft==='a320'?<SendGuide aircraft={aircraft} chapter="apu" next="start"/>:
            <SendGuide aircraft={aircraft} chapter={group==='a'?'recover':'start'} step={2}/>}
          <div className="row"><button onClick={()=>show(!review)}>{review?'返回本轮结果':'回看本轮起点'}</button></div>
        </>}
        <div className="row">
          <button onClick={()=>{location.hash='/cockpit/'+aircraft+'/contrast/'+(group==='a'?'b':'a')}}>换组对照</button>
          <small>固定情景 · 不计分</small>
        </div>
      </div>}</aside>
    </main>
  </div>
}
