import { useState } from 'react'
import { ArrowLeft, ChevronRight } from 'lucide-react'
import Reference from '../airliners/737/Reference'
import '../academy.css'
import { controls, zones, type Control } from '../airliners/737'
import { maxGuide, guideLocation } from './maxGuide'
import { useGuide } from './useGuide'
import Tools from './Tools'
import { classroomLabel } from '../classroom'
import ManualTitle from './ManualTitle'
import GuideChapter from './GuideChapter'

export default function MaxManual({id=''}:{id?:string}) {
  const guide=guideLocation(id)
  const item=controls.find(c=>c.id===(guide?.item??id))
  const {chapter,step=1}=guide??{}
  const current=chapter?.steps[step-1]
  const position=chapter?'guide/'+chapter.id+'/'+step:''
  const {progress,night,setNight,large,setLarge,warning,checked,toggle}=useGuide('737',maxGuide,position,chapter)
  const [reading,setReading]=useState<Control>()
  const text=chapter&&current&&!item?current.slice(1).join(' '):reading?reading.name+'。'+reading.position+'网页课堂，'+classroomLabel(reading.classroom)+'。'+(reading.classroomNote??'')+'资料用途，'+reading.note:''
  return <div className={'companion max-manual'+(night?' night':'')+(large?' large':'')}>
    <ManualTitle title={chapter?chapter.title+' · 737 MAX 8 伴学':(reading?reading.label+' · ':'')+'737 MAX 8 速查'}/>
    <header><div className="wrap masthead">
      <a href="#"><ArrowLeft/>返回伴学</a>
      <button aria-pressed={large} onClick={()=>setLarge(!large)}>大字</button>
      <button aria-pressed={night} onClick={()=>setNight(!night)}>夜读</button>
      <Tools topic={item?.id??chapter?.id??reading?.id} index={guide?`737/${id}`:reading?`737/${reading.id}`:'737'} text={text}
        path={chapter?'737 MAX 8 → '+chapter.title+' → 第 '+step+' 步':reading && '737 MAX 8 速查 → '+ reading.label}/>
    </div></header>
    <main>
      <div className="wrap air-handbook max-guide">
        <div className="guide-heading">
          {chapter&&<h1>737 MAX 8 伴学</h1>}
          {chapter&&item&&<button onClick={()=>{location.hash='737/'+position;window.scrollTo(0,0)}}>回到本步</button>}
          {!chapter&&<a href="#compare/power">空客与波音对照<ChevronRight/></a>}
          {chapter?<a href="#737">全部速查<ChevronRight/></a>:
            <a href={'#737/'+(guideLocation(progress.last)?progress.last:'guide/seat')}>分段伴学<ChevronRight/></a>}
        </div>
        {(warning||progress.warning) && <p role="alert">{warning||progress.warning}</p>}
        {id && !guide && !item && <p>没有这个条目，请在本机型内查找。</p>}
        {chapter && !item && <GuideChapter model="737" chapters={maxGuide} chapter={chapter} step={step}
          done={progress.done} checked={checked} toggle={toggle} control={id=>{
            const entry=controls.find(c=>c.id===id)!
            return {...entry,position:zones[entry.zone].name+' · '+entry.position}
          }}/>}
      </div>
      <Reference tablet={{item,related:guide?.related,onRead:setReading,choose:next=>{
        location.hash=chapter?'737/'+position+(next?'/'+next.id:''):next?'737/'+next.id:'737'
        window.scrollTo(0,0)
      }}}/>
    </main>
  </div>
}
