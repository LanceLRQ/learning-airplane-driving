import { useEffect, useState } from 'react'
import { ArrowLeft, ChevronRight } from 'lucide-react'
import Lookup from '../airliners/Lookup'
import { controls, panelName } from '../airliners/a320'
import { a320Guide, guideControls, guideLocation } from './a320Guide'
import Tools from './Tools'
import './a320Guide.css'

const preferences='learning-airplane-driving:companion:a320:reading'
const checks='learning-airplane-driving:a320:companion:'
function read() {
  const done:string[]=[]
  let warning=''
  let saved=''
  let last=''
  try {
    saved=localStorage.getItem(preferences)??''
    last=localStorage.getItem(checks+'last')??''
    for(const step of a320Guide) {
      const value=localStorage.getItem(checks+step.id)
      if(value==='1') done.push(step.id)
      else if(value!==null) warning='部分自查记录损坏，已跳过。'
    }
  } catch {warning='本机存储不可用，自查进度无法保存。'}
  return {saved,done,warning,last}
}

export default function AirManual({id=''}:{id?:string}) {
  const guide=guideLocation(id)
  const item=controls.find(c=>c.id===(guide?.item??id))
  const [progress,setProgress]=useState(read)
  const [night,setNight]=useState(()=>progress.saved.includes('night'))
  const [large,setLarge]=useState(()=>progress.saved.includes('large'))
  const [warning,warn]=useState('')
  const [closed,collapse]=useState(false)
  const {chapter,step=1}=guide??{}
  const current=chapter?.steps[step-1]
  const position=chapter?'guide/'+chapter.id+'/'+step:''
  const index=chapter?a320Guide.indexOf(chapter):-1
  const next=a320Guide[index+1]
  const checked=chapter && progress.done.includes(chapter.id)
  const related=chapter && guideControls(chapter)
  const text=item?item.name+'。'+item.position+item.note:
    current?current.slice(1).join(' '):''
  useEffect(()=>{
    try {
      localStorage.setItem(preferences,(night?'night':'')+(large?'large':''))
    } catch {warn('阅读设置未保存，请检查浏览器存储权限。')}
  },[night,large])
  useEffect(()=>{
    if(!position) return
    collapse(false)
    try {
      localStorage.setItem(checks+'last',position)
      setProgress(p=>({...p,last:position}))
    } catch {warn('本机存储不可用，阅读位置无法保存。')}
  },[position])
  useEffect(()=>{
    const reload=(e:StorageEvent)=>{
      if(!e.key||e.key.startsWith(checks)) setProgress(read())
    }
    window.addEventListener('storage',reload)
    return ()=>window.removeEventListener('storage',reload)
  },[])
  useEffect(()=>{
    const title=document.title
    document.title=(chapter?chapter.title:item?.name??'速查')+' · A320neo 伴学'
    return ()=>{document.title=title}
  },[chapter,item])
  function toggle() {
    if(!chapter) return
    const done=checked?progress.done.filter(k=>k!==chapter.id):[...progress.done,chapter.id]
    setProgress({...progress,done})
    try {
      if(checked) localStorage.removeItem(checks+chapter.id)
      else localStorage.setItem(checks+chapter.id,'1')
      warn('')
    } catch {warn('本段自查未保存，请检查浏览器存储权限。')}
  }
  return <div className={'companion air-handbook'+(night?' night':'')+(large?' large':'')}>
    <header><div className="wrap masthead">
      <a href="#"><ArrowLeft/>返回伴学</a>
      <button aria-pressed={large} onClick={()=>setLarge(!large)}>大字</button>
      <button aria-pressed={night} onClick={()=>setNight(!night)}>夜读</button>
      <Tools index={guide||item?`a320/${id}`:'a320'} text={text}/>
    </div></header>
    <main className="wrap">
      <div className="guide-heading">
        <h1>{chapter?'A320neo 伴学':'A320neo 速查'}</h1>
        {chapter?<a href="#a320">全部速查<ChevronRight/></a>:
          <a href={'#a320/'+(guideLocation(progress.last)?progress.last:'guide/seat')}>分段伴学<ChevronRight/></a>}
      </div>
      {(warning||progress.warning) && <p role="alert">{warning||progress.warning}</p>}
      {id && !guide && !item && <p>没有这个条目，请在本机型内查找。</p>}
      {chapter && !item && <section className="a320-guide">
        <div className="guide-count">
          <span>游戏自查 · 已确认 {progress.done.length} / {a320Guide.length}</span>
          <span>第 {index+1} 段</span>
        </div>
        <select aria-label="伴学段落" value={chapter.id} onChange={e=>{location.hash='a320/guide/'+e.target.value;window.scrollTo(0,0)}}>
          {a320Guide.map((s,i)=><option key={s.id} value={s.id}>{i+1}　{s.title}{progress.done.includes(s.id)?'　已确认':''}</option>)}
        </select>
        <p>{chapter.goal}</p>
        {chapter.steps.map(([control,operation,feedback,principle,recovery],i)=>{
          const entry=controls.find(c=>c.id===control)!
          const open=i+1===step && !closed
          return <details className="guide-step" key={chapter.id+i} open={open}>
            <summary onClick={e=>{
              e.preventDefault()
              if(i+1===step) return collapse(!closed)
              location.hash='a320/guide/'+chapter.id+'/'+(i+1)
            }}><span>{i+1}</span><strong>{entry.label}</strong>{entry.name}<ChevronRight/></summary>
            <dl>
              <dt>位置</dt><dd>{panelName(entry)} · {entry.position}</dd>
              <dt>操作</dt><dd>{operation}</dd>
              <dt>看哪里</dt><dd>{feedback}</dd>
              <dt>原理</dt><dd>{principle}</dd>
              <dt>没反应</dt><dd>{recovery}</dd>
            </dl>
            <a href={'#a320/'+position+'/'+entry.id}>查 {entry.label}<ChevronRight/></a>
          </details>
        })}
        <div className="guide-heading">
          <button className="guide-confirm" aria-pressed={checked} onClick={toggle}>{checked?'撤销本段确认':'确认本段'}</button>
          {next && <a href={'#a320/guide/'+next.id} onClick={()=>window.scrollTo(0,0)}>下一段 · {next.title}<ChevronRight/></a>}
        </div>
        <p className="guide-boundary">仅供模拟学习。iniBuilds A320neo V2 手册 1.0.4 早于 MSFS 2024，游戏差异待核。自查只存本机，不计网页考核。</p>
        <h2>本机型速查</h2>
      </section>}
      <Lookup tablet picked={item?.id} related={related} choose={next=>{
        location.hash=chapter?'a320/'+position+(next?'/'+next:''):next?'a320/'+next:'a320'
        window.scrollTo(0,0)
      }}/>
    </main>
  </div>
}
