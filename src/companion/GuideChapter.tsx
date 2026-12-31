import SourceNotes from '../SourceNotes'
import { QuickRead, useReadingMode } from './ReadingMode'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import GameCheck from './GameCheck'
import SaveQuestion from './SaveQuestion'
import GuidePhotoViewer from './GuidePhotoViewer'
import { guidePhoto } from './guidePhotos'
import './a320Guide.css'

type Segment={compact:string;checklist:string;id:string;title:string;goal:string;steps:[string,string,string,string,string][]}
type Props={
  model:'a320'|'737'
  chapters:Segment[];chapter:Segment;step:number
  done:string[];checked?:boolean;toggle:()=>void
  control:(id:string)=>{id:string;label:string;name:string;position:string}
}

export default function GuideChapter({model,chapters,chapter,step,done,checked,toggle,control}:Props) {
  const {mode,picker,notice}=useReadingMode()
  const [closed,collapse]=useState(false)
  const overview=useRef<HTMLElement>(null)
  useLayoutEffect(()=>{
    overview.current?.scrollIntoView({block:'nearest'})
  },[chapter])
  useEffect(()=>collapse(false),[chapter,step])
  const index=chapters.indexOf(chapter)
  const next=chapters[index+1]
  const prefix=model+'/guide/'
  return <section className="air-guide">
    <div className="guide-count">
      <span>游戏自查 · 已确认 {done.length} / {chapters.length}</span>
      <span>第 {index+1} 段</span>{picker}
    </div>
    <select aria-label="伴学段落" value={chapter.id} onChange={e=>{location.hash=prefix+e.target.value;window.scrollTo(0,0)}}>
      {chapters.map((s,i)=><option key={s.id} value={s.id}>{i+1}　{s.title}{done.includes(s.id)?'　已确认':''}</option>)}
    </select>
    {notice}
    <section aria-label="本段要点" className="step-overview" ref={overview}>
      <p>{chapter.goal}</p>
      <QuickRead mode={mode} segment={chapter}/>
    </section>
    {chapter.steps.map(([id,operation,feedback,principle,recovery],i)=>{
      const entry=control(id)
      const open=i+1===step && !closed
      const photo=open && guidePhoto(model,chapter.id,i+1,id)
      return <details className="guide-step" key={chapter.id+i} open={open}>
        <summary onClick={e=>{
          e.preventDefault()
          if(i+1===step) return collapse(!closed)
          location.hash=prefix+chapter.id+'/'+(i+1)
        }}><span>{i+1}</span><strong>{entry.label}</strong>{entry.name}<ChevronRight/>
          {!open && i+1>=step && mode==='新手' && <small>{operation} {feedback}</small>}
        </summary>
        <div className={photo?'guide-illustrated':undefined}>
          {photo && <GuidePhotoViewer photo={photo} label={entry.label}/>}
          <dl>
            <dt>位置</dt><dd>{entry.position}</dd>
            <dt>操作</dt><dd>{operation}</dd>
            <dt>看哪里</dt><dd>{feedback}</dd>
            <dt>原理</dt><dd>{principle}</dd>
            <dt>没反应</dt><dd>{recovery}</dd>
          </dl>
        </div>
        <a href={'#'+prefix+chapter.id+'/'+step+'/'+entry.id}>查 {entry.label}<ChevronRight/></a>
      </details>
    })}
    <div className="guide-heading">
      <SaveQuestion aircraft={model} chapter={chapter.id} step={step}
        title={chapter.title} steps={chapter.steps.map(([id])=>control(id).label)}/>
      <button className="guide-confirm" aria-pressed={checked} onClick={toggle}>{checked?'撤销本段确认':'确认本段'}</button>
      {next && <a href={'#'+prefix+next.id} onClick={()=>window.scrollTo(0,0)}>下一段 · {next.title}<ChevronRight/></a>}
    </div>
    <GameCheck aircraft={model} chapter={chapter.id}/>
    <SourceNotes aircraft={model} topic={chapter.id}/>
    <p className="guide-boundary">仅供模拟学习。{model==='a320'?'iniBuilds A320neo V2 手册 1.0.4 早于 MSFS 2024，游戏差异待核。':'网页使用固定样本。默认机设置和时序游戏待核，请按本局 EFB 检查单复核。'}自查只存本机，不计网页考核。</p>
    {model==='a320'&&<h2>本机型速查</h2>}
  </section>
}
