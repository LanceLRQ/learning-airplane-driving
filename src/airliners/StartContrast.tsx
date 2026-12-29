import { useJetSound } from './jetSound'
import SendGuide from '../SendGuide'
import { useState, type ReactNode } from 'react'
import { ArrowLeft, CircleCheck, Crosshair, RotateCcw } from 'lucide-react'
import { DisplaySettings, useCockpitDisplay } from '../CockpitDisplay'
import type { View } from './Cockpit'
import type { Airliner } from '../taskBookmark'

export type ContrastProps={group:'a'|'b'}

export function useContrastPanel() {
  const [aim,setAim]=useState<View>()
  const [seen,mark]=useState<string[]>([])
  const [correcting,correct]=useState(false)
  const [review,show]=useState(false)
  const [message,say]=useState('')
  return {aim,seen,correcting,review,show,message,say,
    focus(view:View) {
      const canvas=document.querySelector<HTMLCanvasElement>('.air-view canvas[aria-label]')
      if(!canvas) return say('座舱加载中，画面出现后再定位。')
      setAim({...view})
      canvas.focus({preventScroll:true})
    },
    read(id?:string) {
      if(review) return
      if(!id) return say('请点读列出的实物或对应的 N2 数字。')
      say('')
      if(!seen.includes(id)) mark([...seen,id])
    },
    change(action:boolean) {
      correct(action)
      show(false)
      mark([])
      say('')
    }
  }
}

type Props=ContrastProps & {
  aircraft:Airliner
  title:string
  panel:ReturnType<typeof useContrastPanel>
  checks:[id:string,label:string,detail:string,view:View][]
  choices:[string,string]
  correction:{label:string;view:View;hint:string}
  restored:boolean
  reset:()=>void
  children:ReactNode
}

export function StartContrast({aircraft,group,title,panel,checks,choices,correction,restored,reset,children}:Props) {
  const {correcting,review,show,focus,seen,say}=panel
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
      <aside><div className="air-rail">
        <div className="row"><span>{group.toUpperCase()} 组 · 课后补练</span>
          <button onClick={()=>{panel.change(false);reset()}}><RotateCcw/>重新开始</button></div>
        <h1>{done?stage:title}</h1>
        {!done&&<h2>{stage}</h2>}
        {changing?<div className="air-cue">
          <p>{correction.hint}</p>
          <button onClick={()=>focus(correction.view)}><Crosshair/>定位 {correction.label}</button>
        </div>:<>
          {!review&&!done&&<p>定位后点实物或按 Enter 读数。</p>}
          <div className="air-progress">{checks.map(([id,label,detail,view])=>{
            const read=review||seen.includes(id)
            return <div key={id} className={read?'air-met':''}>
              <button className={read?'text air-met':'text'} aria-label={'定位 '+label} onClick={()=>focus(view)}>{read?<CircleCheck/>:<Crosshair/>}{label}</button>
              {read&&<span>{detail}</span>}
            </div>
          })}</div>
        </>}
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
      </div></aside>
    </main>
  </div>
}
