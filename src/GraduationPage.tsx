import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ChevronRight } from 'lucide-react'
import { readAbilityMap, type CurrentC172 } from './abilityMap'
import { coldPractice, paperPractice } from './courseRoutes'
import { readSession } from './companion/session'
import { beginGraduation, readGraduation } from './graduation'
import { aircraftNames, selectAircraft, type Aircraft } from './homeStudy'
import { readMistakeBook, type Mistake } from './mistakeBook'
import { suggestPractice } from './recommendation'
import { reviewPlan } from './reviewPlan'
import type { StudyBook } from './studyBook'

type Props={aircraft:Aircraft;book:StudyBook}&CurrentC172
type Study={plan:ReturnType<typeof reviewPlan>;mistakes:Mistake[];warnings:string[]}

export default function GraduationPage({aircraft,book,data,log,radioLog,avionicsLog,warning}:Props) {
  const [report,setReport]=useState(()=>readGraduation(aircraft))
  const [study,setStudy]=useState<Study>()
  const heading=useRef<HTMLHeadingElement>(null)
  useEffect(()=>{selectAircraft(aircraft)},[aircraft])
  useEffect(()=>{
    let revision=0
    async function load(disk=false) {
      const request=++revision
      setReport(readGraduation(aircraft))
      const baseline=aircraft==='c172'?suggestPractice(data,book,readSession().session,'path'):undefined
      const [map,history]=await Promise.allSettled([
        readAbilityMap(aircraft,disk?undefined:{data,log,radioLog,avionicsLog,warning}),readMistakeBook(aircraft)
      ])
      if(revision!==request) return
      const abilities=map.status==='fulfilled'?map.value:{abilities:[],warnings:['无法读取能力地图。']}
      const attempts=history.status==='fulfilled'?history.value:{items:[],warnings:['无法读取独立考卷。']}
      setStudy({plan:reviewPlan(aircraft,abilities.abilities.flatMap(a=>a.checks),attempts.items,attempts.lastPass,baseline),
        mistakes:attempts.items,warnings:[...new Set([...abilities.warnings,...attempts.warnings])]})
    }
    void load()
    const refresh=()=>{void load(true)}
    window.addEventListener('storage',refresh)
    return ()=>{revision++;window.removeEventListener('storage',refresh)}
  },[aircraft,book,data,log,radioLog,avionicsLog,warning])

  function begin() {
    if(report.started && !window.confirm('开始新一轮毕业考核？本轮分项将重新计数，原考卷保留。')) return
    beginGraduation(aircraft)
    setReport(readGraduation(aircraft))
    heading.current?.focus()
  }
  const next=report.sections.find(s=>!s.result?.passed)
  return <div className="ac-wrap graduation">
    <a href="#/path" className="grad-back"><ArrowLeft/>学习路线</a>
    <h1>{aircraftNames[aircraft]} 复习与毕业考核</h1>
    <div className="grad-choices">
      {study?(['short','medium'] as const).map((size,i)=>{
        const choice=study.plan[size]
        return <article key={size}><h2>约 {i===0?'5':'15'} 分钟</h2><p>{choice.reason}</p>
          <a href={choice.href}>{choice.label}<ArrowRight/></a></article>
      }):<p role="status">正在读取复习建议</p>}
      <article><h2>完整练习</h2><p>{report.started?'回到本轮尚待核对的分项，已通过的分项保留。':'从固定原题分段交卷，核对整套座舱能力。'}</p>
        {!report.started?<button onClick={begin}>开始毕业考核<ArrowRight/></button>:next?
          <a href={next.href}>继续考核 · {next.title}<ArrowRight/></a>:<button onClick={begin}>换题重考<ArrowRight/></button>}
      </article>
    </div>
    <section className="grad-report" aria-label="毕业报告">
      <div className="grad-heading">
        <h2 ref={heading} tabIndex={-1}>毕业报告</h2>
        <strong data-pass={report.complete}>{report.complete?'毕业通过':report.started?'考核中':'尚未开始'} · {report.passed} / {report.sections.length} 项通过</strong>
      </div>
      <p>每项须在开始本轮后独立交卷通过。带练、单项补练和<a href={aircraft==='c172'?'/companion/':'/companion/#'+aircraft+'/guide/seat'}>平板自查</a>可用于复习。</p>
      <ol>{report.sections.map(s=>{
        const mistake=study?.mistakes.find(m=>m.paper===s.paper&&!m.resolved)
        let practice=mistake?.practiceHref??mistake?.reviewHref??mistake?.locateHref
        if(s.result && !s.result.passed && !practice) {
          if(aircraft==='c172') {
            practice=s.paper==='cold'?coldPractice([s.result.detail])?.href??'#/cockpit/c172/cold/1':
              s.paper==='turnaround'?s.href:paperPractice(s.paper==='stop'?'stop':report.variant==='A'?'cdiA':'cdiB',[s.result.detail]).href
          } else {
            const lesson=s.paper.startsWith('ground')?'power/available':s.paper.startsWith('avionics')?
              'avionics/'+(aircraft==='a320'?'route-':'')+report.variant:'modes/'+(aircraft==='a320'?'track-'+report.variant:'nav')
            practice='#/cockpit/'+aircraft+'/learn/'+lesson
          }
        }
        return <li key={s.paper} aria-label={s.title}>
          <div><h3>{s.title}</h3><small data-pass={s.result?.passed}>{s.result?.passed?'独立通过':s.result?'待补练':'待交卷'}
            {s.result?' · '+new Date(s.result.date).toLocaleString('zh-CN'):''}</small>
            {s.result&&!s.result.passed && <p>{s.result.detail||'尚未完成本段原题。'}</p>}</div>
          {report.started&&<div className="grad-links">
            {s.result&&!s.result.passed && practice && <a href={practice}>{mistake?'针对补练':s.paper==='turnaround'?'进入综合带练':'回到带练'}</a>}
            {!s.result?.passed && <a href={s.href}>{s.result?'原题重考':'开始本段'}<ChevronRight/></a>}
          </div>}
        </li>
      })}</ol>
      {report.started && !report.complete && <button className="grad-restart" onClick={begin}>整套重新开始</button>}
      {[...new Set([report.warning,...(study?.warnings??[])].filter(Boolean))].map(s=><p role="status" key={s}>{s}</p>)}
    </section>
  </div>
}
