import { ArrowLeft, ChevronRight } from 'lucide-react'
import Lookup from '../airliners/Lookup'
import { controls, panelName } from '../airliners/a320'
import { a320Guide, guideControls, guideLocation } from './a320Guide'
import { useGuide } from './useGuide'
import Tools from './Tools'
import { classroomLabel } from '../classroom'
import ManualTitle from './ManualTitle'
import GuideChapter from './GuideChapter'

export default function AirManual({id=''}:{id?:string}) {
  const guide=guideLocation(id)
  const item=controls.find(c=>c.id===(guide?.item??id))
  const {chapter,step=1}=guide??{}
  const current=chapter?.steps[step-1]
  const position=chapter?'guide/'+chapter.id+'/'+step:''
  const {progress,night,setNight,large,setLarge,warning,checked,toggle}=useGuide('a320',a320Guide,position,chapter)
  const related=chapter && guideControls(chapter)
  const text=item?item.name+'。'+item.position+'网页课堂，'+classroomLabel(item.classroom)+'。'+(item.classroomNote??'')+'资料用途，'+item.note:
    current?current.slice(1).join(' '):''
  return <div className={'companion air-handbook'+(night?' night':'')+(large?' large':'')}>
    <ManualTitle title={chapter?chapter.title+' · A320neo 伴学':(item?item.label+' · ':'')+'A320neo 速查'}/>
    <header><div className="wrap masthead">
      <a href="#"><ArrowLeft/>返回伴学</a>
      <button aria-pressed={large} onClick={()=>setLarge(!large)}>大字</button>
      <button aria-pressed={night} onClick={()=>setNight(!night)}>夜读</button>
      <Tools topic={item?.id??chapter?.id} index={guide||item?`a320/${id}`:'a320'} text={text}
        path={chapter?'A320neo → '+chapter.title+' → 第 '+step+' 步':item && 'A320neo 速查 → '+ item.label}/>
    </div></header>
    <main className="wrap">
      <div className="guide-heading">
        <h1>{chapter?'A320neo 伴学':'A320neo 速查'}</h1>
        {!chapter&&<a href="#compare/power">空客与波音对照<ChevronRight/></a>}
        {chapter?<a href="#a320">全部速查<ChevronRight/></a>:
          <a href={'#a320/'+(guideLocation(progress.last)?progress.last:'guide/seat')}>分段伴学<ChevronRight/></a>}
      </div>
      {(warning||progress.warning) && <p role="alert">{warning||progress.warning}</p>}
      {id && !guide && !item && <p>没有这个条目，请在本机型内查找。</p>}
      {chapter && !item && <GuideChapter model="a320" chapters={a320Guide} chapter={chapter} step={step}
        done={progress.done} checked={checked} toggle={toggle} control={id=>{
          const entry=controls.find(c=>c.id===id)!
          return {...entry,position:panelName(entry)+' · '+entry.position}
        }}/>}
      <Lookup tablet picked={item?.id} related={related} choose={next=>{
        location.hash=chapter?'a320/'+position+(next?'/'+next:''):next?'a320/'+next:'a320'
        window.scrollTo(0,0)
      }}/>
    </main>
  </div>
}
