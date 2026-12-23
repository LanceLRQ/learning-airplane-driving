import { useEffect, useLayoutEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, ChevronRight, Moon, Sun } from 'lucide-react'
import { currentSession } from '../currentSession'
import Tools from '../Tools'
import { independentSource, parseObservation, type FlightObservation, type FlightSource } from './observation'
import { readLesson, saveFlight, type FlightProgress, type TaskId } from './progress'
import { lessons } from './lessons'
import Lesson from './Lesson'
import './flight.css'

const temporary=new Map<TaskId,ReturnType<typeof readLesson>>()

function Source({source}:{source:FlightSource}) {
  const [sample,setSample]=useState<FlightObservation|null>(null)
  useEffect(()=>source.subscribe(value=>setSample(parseObservation(value))),[source])
  return <span className="fl-source">{sample?'只读观测 · '+sample.build:'独立伴学'}</span>
}

function Startup() {
  const {marks}=currentSession().session
  const count=marks.filter(m=>m.state==='done').length
  const status=`${count} / ${marks.length} 段`
  return <a href="#" aria-label="冷舱启动" aria-description={status}>
    <span className="fl-number">{count===marks.length?<Check/>:'02'}</span>
    <span>冷舱启动<small>从断电座舱到读懂启动后的仪表</small></span>
    <span className="fl-status">{status}</span><ChevronRight/>
  </a>
}

export default function Flights({task,source=independentSource}:{task?:string;source?:FlightSource}) {
  const [records,setRecords]=useState(()=>lessons.map(item=>temporary.get(item.id) ?? readLesson(item)))
  const active=lessons.findIndex(item=>item.id===task)
  const lesson=lessons[active]
  const following=lessons[active+1]
  const record=records[active]
  const progress=record?.progress
  const number=(i:number)=>lessons[i].id==='turns'?'选练':i===0?'01':String(i+2).padStart(2,'0')

  useLayoutEffect(()=>{
    const title=document.title
    document.title=(lesson?.title??'飞行任务')+' · 左座课堂'
    window.scrollTo(0,0)
    return ()=>{document.title=title}
  },[lesson,progress?.mode])

  function change(patch:Partial<FlightProgress>) {
    const next={...progress,...patch}
    const warning=saveFlight(lesson.id,next,record.base,record.warning)
    const updated={progress:next,base:next,warning}
    if (warning) temporary.set(lesson.id,updated)
    setRecords(records.map((r,i)=>i===active?updated:r))
  }

  const text=lesson && (progress.mode==='brief'||progress.mode==='practice')
    ? [lesson.title,lesson.before,...lesson.cues].join('。'):''
  return <div className={'companion flight'+(progress?.night?' night':'')}>
    <header><div className="wrap masthead">
      {lesson?<a href="#flight" className="fl-back"><ArrowLeft/>任务中心</a>:
        <a href="/#/" className="brand" aria-label="返回学习首页"><img src="/wing.svg" alt=""/>左座课堂</a>}
      <div className="settings">
        {lesson?<button aria-label="夜读" aria-pressed={progress.night} onClick={()=>change({night:!progress.night})}>
          {progress.night?<Sun/>:<Moon/>}<span>夜读</span>
        </button>:<a href="/#/courses">课程中心</a>}
        <Tools index={lesson?`flight/${lesson.id}`:'flight'} text={text}/>
      </div>
    </div></header>
    <main className="wrap">
      {lesson?<>
        {record.warning && <p className="warning" role="status">{record.warning}</p>}
        <Lesson key={lesson.id} lesson={lesson} number={number(active)} progress={progress} change={change}
          next={active===0?{title:'冷舱启动',href:'#'}:following && following.id!=='turns'?
            {title:following.title,href:'#flight/'+following.id}:undefined}/>
      </>:<>
        <section className="fl-cover">
          <img src="/academy/skyhawk.webp" alt=""/>
          <div><div className="kicker">C172 G1000　·　MSFS 2024</div>
            <h1>飞行任务</h1><p>先读简报，再回游戏练习。</p>
            <Source source={source}/>
          </div>
        </section>
        <nav className="fl-list" aria-label="分段飞行任务">
          {lessons.map((item,i)=>{
            const {mode,issue}=records[i].progress
            const checked=mode==='done' && !issue
            const status=checked?'已核对':issue?'待回看':mode==='brief'?'简报':'继续'
            return <div key={item.id}>
              <a href={'#flight/'+item.id} aria-label={item.title}
                aria-description={item.id==='turns'?'选练，'+status:status}>
                <span className="fl-number">{checked&&item.id!=='turns'?<Check/>:number(i)}</span>
                <span>{item.title}<small>{item.goal}</small></span>
                <span className={'fl-status'+(checked?' checked':'')}>{status}</span>
                {mode==='brief'&&!issue?<ArrowRight/>:<ChevronRight/>}
              </a>
              {i===0 && <Startup/>}
            </div>
          })}
        </nav>
        <p className="fl-note">仅供游戏学习 · 各任务独立保存，自查不计入考核。</p>
      </>}
    </main>
  </div>
}
