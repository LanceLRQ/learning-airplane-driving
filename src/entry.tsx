import { Component, lazy, Suspense, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { chapters } from './basics'
import { readBook, routePractice } from './studyBook'
import { turnaroundHash, diagnosticRoute, courseSection, drillRoute, practiceRoute } from './courseRoutes'
import { courseStatus, type Course } from './courses'
import { readAvionicsLog, readGroundLog, readRadioLog } from './groundProgress'
import { readProgress } from './progress'
import { CockpitDisplay } from './CockpitDisplay'
import './screen.css'
import Academy from './Academy'

const MaxDeck=lazy(()=>import('./airliners/737/Deck'))
const A320Deck=lazy(()=>import('./airliners/a320/Deck'))
const Cockpit = lazy(()=>import('./main'))
const titles = {
  max:'737 MAX 8 地面供电 · 左座课堂',
  a320:'A320neo 上电对照 · 左座课堂',path:'学习路线 · 左座课堂',home:'学习首页 · 左座课堂',basics:'航空基础 · 左座课堂',courses:'课程中心 · 左座课堂',
  hangar:'飞机机库 · 左座课堂',cockpit:'左座课堂 · Cessna 172 G1000'
}

class CockpitBoundary extends Component<{children:ReactNode}> {
  state = {failed:false}
  static getDerivedStateFromError() { return {failed:true} }
  render() {
    if (!this.state.failed) return this.props.children
    return <div className="placeholder" role="alert">
      <h2>座舱加载失败</h2>
      <p>请检查网络后重新加载。</p>
      <div className="inline">
        <button className="text" onClick={()=>{location.hash='/'}}>返回学习首页</button>
        <button className="primary" onClick={()=>location.reload()}>重新加载</button>
      </div>
    </div>
  }
}

function pageFor(hash:string) {
  if (/^#\/cockpit\/737(?:\/(exam|plan|nav|disconnect))?$/.test(hash)) return 'max'
  if (/^#\/cockpit\/a320(?:\/(exam|plan|nav|disconnect))?$/.test(hash)) return 'a320'
  if (hash==='#/path' || routePractice(hash)) return 'path'
  if (hash==='#/basics' || chapters.some(topic=>hash==='#/basics/'+topic)) return 'basics'
  if (hash==='#/cockpit' || /^#\/cockpit\/locate\/[^/]+$/.test(hash)) return 'cockpit'
  if (courseSection(hash) || /^#\/courses(?:\/(?:[1-5]|exam|history))?$/.test(hash)) return 'courses'
  if (/^#\/hangar\/compare(?:\/(power|plan|nav|disconnect))?$/.test(hash)) return 'hangar'
  if (/^#\/hangar(?:\/(?:c172(?:\/3d)?|(?:737|a320)(?:\/reference)?))?$/.test(hash)) return 'hangar'
  return 'home'
}

function Entry() {
  const [storage,setStorage] = useState(readProgress)
  const [avionicsLog,setAvionicsLog] = useState(readAvionicsLog)
  const [radioLog,setRadioLog] = useState(readRadioLog)
  const [log,setLog] = useState(readGroundLog)
  const [book,setBook] = useState(readBook)
  const [{hash,index},setRoute] = useState({hash:location.hash,index:history.state?.index ?? 0})
  const [mode,setMode] = useState<Course|'free'|'ground'|'radio'|'avionics'>('free')
  const leave = useRef('')
  const scroll = useRef<Partial<Record<keyof typeof titles,number>>>({})
  const practice=practiceRoute(hash),drill=drillRoute(hash),diagnostic=diagnosticRoute(hash)
  const turnaround=hash===turnaroundHash
  const reviewId=/^#\/cockpit\/review\/([a-f0-9-]{36})$/.exec(hash)?.[1]
  const page = reviewId || practice || drill || diagnostic || turnaround ? 'cockpit' : pageFor(hash)

  useLayoutEffect(()=>{
    history.scrollRestoration = 'manual'
    history.replaceState({index},'')
    function change() {
      // 取消后退或前进时回到原历史项，保留座舱和另一方向的历史。
      const next = history.state?.index ?? index+1
      if (next===index) return
      if (leave.current && !window.confirm(leave.current)) return history.go(index-next)
      scroll.current[page] = window.scrollY
      if (location.hash!=='#/cockpit') setMode('free')
      setRoute({hash:location.hash,index:next})
    }
    window.addEventListener('hashchange',change)
    return ()=>window.removeEventListener('hashchange',change)
  },[index,page])
  const reference=hash==='#/hangar/737/reference'?'737 MAX 8':hash==='#/hangar/a320/reference'?'A320neo':''
  const compare=hash.startsWith('#/hangar/compare')
  const subject=hash.split('/')[3]
  const airliner=page==='max'||page==='a320'
  const subjectTitle=subject==='exam'?'独立重做':subject==='plan'?'航电输入':subject==='nav'?'模式确认':'断开'
  const topic=reference || compare || airliner || hash==='#/courses/history' || page==='basics' || page==='path'?hash:''
  useLayoutEffect(()=>{
    document.title=compare?'空客与波音对照 · 左座课堂':airliner&&subject?
      (page==='max'?'737 MAX 8':'A320neo')+' '+subjectTitle+' · 左座课堂':reference?reference+' 座舱面板索引 · 左座课堂':routePractice(hash)?'知识练习 · 左座课堂':titles[page]
    window.scrollTo(0,topic?0:scroll.current[page] ?? 0)
  },[page,topic])

  function launch(choice:Course|'free'|'ground'|'radio'|'avionics') {
    if (choice!=='free' && choice!=='ground' && choice!=='radio' && choice!=='avionics' && courseStatus(storage.data,choice)==='locked') return
    setMode(choice)
    location.hash = '/cockpit'
  }

  function bookmark(next:string) {
    if (next===hash) return
    history.replaceState({index},'',next)
    setRoute({hash:next,index})
  }

  if (page==='max') return <CockpitBoundary key="737">
    <Suspense fallback={<div className="placeholder" role="status">正在加载 737 MAX 8 座舱</div>}>
      <CockpitDisplay aircraft="737"><MaxDeck subject={subject}/></CockpitDisplay>
    </Suspense>
  </CockpitBoundary>
  if (page==='a320') return <CockpitBoundary key="a320">
    <Suspense fallback={<div className="placeholder" role="status">正在加载 A320neo 座舱</div>}>
      <CockpitDisplay aircraft="a320"><A320Deck subject={subject}/></CockpitDisplay>
    </Suspense>
  </CockpitBoundary>
  if (page!=='cockpit') return <Academy avionicsLog={avionicsLog} log={log} radioLog={radioLog} page={page} hash={hash} {...storage} book={book} setBook={setBook} launch={launch}/>
  return <CockpitBoundary>
    <Suspense fallback={<div className="placeholder" role="status">正在加载座舱</div>}>
      <CockpitDisplay aircraft="c172" night={storage.data.night}>
        <Cockpit avionicsLog={avionicsLog} setAvionicsLog={setAvionicsLog} radioLog={radioLog} setRadioLog={setRadioLog} log={log} setLog={setLog} key={index}
          reviewId={reviewId} practice={practice} turnaround={turnaround} diagnostic={diagnostic} drill={drill} bookmark={bookmark}
          locate={hash.startsWith('#/cockpit/locate/')?hash.split('/')[3]:undefined} storage={storage} setStorage={setStorage} mode={mode} leave={leave}/>
      </CockpitDisplay>
    </Suspense>
  </CockpitBoundary>
}

createRoot(document.getElementById('root')!).render(<Entry/>)
