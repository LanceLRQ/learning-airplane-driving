import { useState } from 'react'

const key='learning-airplane-driving:companion:density'
const levels=['新手','熟练','检查单'] as const
type Level=typeof levels[number]

export function useReadingMode() {
  const [mode,setMode]=useState<Level>(()=>{
    try {
      const saved=localStorage.getItem(key)
      return levels.find(level=>level===saved)??'新手'
    } catch {return '新手'}
  })
  const [warning,warn]=useState(false)
  const picker=<select className="reading-mode" aria-label="阅读详略" value={mode} onChange={event=>{
    const next=levels[event.currentTarget.selectedIndex]
    setMode(next)
    try {
      localStorage.setItem(key,next)
      warn(false)
    } catch {warn(true)}
  }}>{levels.map(level=><option key={level}>{level}</option>)}</select>
  return {mode,picker,notice:warning&&<p className="warning" role="status">阅读详略仅本页有效。</p>}
}

export function QuickRead({mode,segment}:{mode:Level;segment:{compact:string;checklist:string}}) {
  const brief=mode==='检查单'?segment.checklist:segment.compact
  return <div className="quick-read">
    {brief.split(' · ').map((part,i)=><p key={i}>{part}</p>)}
  </div>
}

export function StepOverview({mode,segment}:{mode:Level;segment:{
  action:string;observe:string;compact:string;checklist:string;replace?:string
}}) {
  return <section className="step-overview" aria-label="本段要点">
    {segment.replace && <p className="ws-replace">{segment.replace}</p>}
    {mode==='新手'?<><p>{segment.action}</p><p>{segment.observe}</p></>:<QuickRead mode={mode} segment={segment}/>}
  </section>
}
