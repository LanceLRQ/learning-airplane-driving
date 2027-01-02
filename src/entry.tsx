import { clearPracticeOrigin } from './practiceOrigin'
import { jetReturn, rememberContrast } from './ContrastLink'
import { openCockpit } from './openCockpit'
import { selectAircraft } from './homeStudy'
import { graduationRoute } from './graduation'
import { Component, lazy, Suspense, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { avionicsDrillRoute, airlinerTaskRoute, c172ExamRoute, coldTaskRoute, lessonNames } from './taskBookmark'
import { AirlinerTaskContext } from './airliners/useLessonBookmark'
import { chapters } from './basics'
import { readBook, routePractice } from './studyBook'
import { observationRoute, diagnosticReturn, contrastRoute, turnaroundHash, diagnosticHash, diagnosticIds, diagnosticRoute, courseSection, drillRoute, practiceRoute } from './courseRoutes'
import { courseStatus, lessons, type Course } from './courses'
import { readAvionicsLog, readGroundLog, readRadioLog } from './groundProgress'
import { readProgress, segmentStart } from './progress'
import { CockpitDisplay } from './CockpitDisplay'
import './screen.css'
import Academy, { type AcademyChoice } from './Academy'
import { locateRoute } from './locateTraining'

const LocateTrainingDeck=lazy(()=>import('./LocateTrainingDeck'))
const MaxContrast=lazy(()=>openCockpit('737',import('./airliners/737/ContrastDeck')))
const A320Contrast=lazy(()=>openCockpit('a320',import('./airliners/a320/ContrastDeck')))
const ListenDeck=lazy(()=>openCockpit('a320',import('./airliners/a320/ListenDeck')))
const SourceDeck=lazy(()=>openCockpit('737',import('./airliners/737/SourceDeck')))
const MaxDeck=lazy(()=>openCockpit('737',import('./airliners/737/Deck')))
const A320Deck=lazy(()=>openCockpit('a320',import('./airliners/a320/Deck')))
const Cockpit=lazy(()=>openCockpit('c172',import('./main')))
const titles = {
  locate:'控件定位训练 · 左座课堂',
  max:'737 MAX 8 地面供电 · 左座课堂',
  a320:'A320neo 上电对照 · 左座课堂',path:'学习路线 · 左座课堂',home:'学习首页 · 左座课堂',basics:'航空基础 · 左座课堂',courses:'课程中心 · 左座课堂',
  hangar:'飞机机库 · 左座课堂',cockpit:'左座课堂 · Cessna 172 G1000'
}

class CockpitBoundary extends Component<{children:ReactNode}> {
  state = {reason:''}
  static getDerivedStateFromError(error:Error) {
    if(error.message.includes('cockpit.glb')) return {reason:'无法加载座舱模型，请检查 cockpit.glb。'}
    if(error.message.includes('airfield.hdr')) return {reason:'无法加载环境贴图，请检查 airfield.hdr。'}
    if(error.message.includes('Error creating WebGL context')) return {reason:'无法创建三维视图，请检查 WebGL 2 和浏览器硬件加速设置。'}
    return {reason:'请检查网络后重新加载。'}
  }
  render() {
    if (!this.state.reason) return this.props.children
    return <div className="placeholder" role="alert">
      <h2>座舱加载失败</h2>
      <p>{this.state.reason}</p>
      <div className="inline">
        <button className="text" onClick={()=>{location.hash='/'}}>返回学习首页</button>
        <button className="primary" onClick={()=>location.reload()}>重新加载</button>
      </div>
    </div>
  }
}

function pageFor(hash:string) {
  if (/^#\/cockpit\/737(?:\/(walk|source|exam|plan|nav|disconnect|contrast\/(?:[ab]|practice)|lookup\/[a-zA-Z0-9-]+(?:\?q=[^/]+)?))?$/.test(hash)) return 'max'
  if (/^#\/cockpit\/a320(?:\/(walk|listen(?:\/volume)?|exam|plan|nav|disconnect|contrast\/(?:[ab]|practice)|lookup\/[a-zA-Z0-9-]+(?:\?q=[^/]+)?))?$/.test(hash)) return 'a320'
  if (hash==='#/path' || graduationRoute(hash) || routePractice(hash)) return 'path'
  if (hash==='#/basics' || chapters.some(topic=>hash==='#/basics/'+topic)) return 'basics'
  if (hash==='#/cockpit' || /^#\/cockpit\/locate\/[^/]+$/.test(hash)) return 'cockpit'
  if (/^#\/courses\/(?:mistakes|companion)(?:\/(?:c172|a320|737))?$/.test(hash)) return 'courses'
  if (courseSection(hash) || /^#\/courses(?:\/(?:[1-5]|exam|history))?$/.test(hash)) return 'courses'
  if (/^#\/hangar\/compare(?:\/(power|plan|nav|disconnect))?$/.test(hash)) return 'hangar'
  if (/^#\/hangar(?:\/(?:c172(?:\/3d)?|(?:737|a320)(?:\/reference)?))?$/.test(hash)) return 'hangar'
  return 'home'
}

function historyHash():string {
  const resume=history.state?.resume
  const task=typeof resume==='string' && airlinerTaskRoute(resume)
  if(!task || !location.hash.startsWith('#/cockpit/'+task.aircraft)) return location.hash
  if(task.recordKey && location.hash.startsWith(resume+'/step/') && airlinerTaskRoute(location.hash)) return location.hash
  return resume
}

function segmentRoute(hash:string) {
  return lessons.find(lesson=>hash==='#/cockpit/segment/'+lesson)
}

function Entry() {
  const [storage,setStorage] = useState<ReturnType<typeof readProgress> & {unsaved?:boolean}>(readProgress)
  const [avionicsLog,setAvionicsLog] = useState(readAvionicsLog)
  const [radioLog,setRadioLog] = useState(readRadioLog)
  const [log,setLog] = useState(readGroundLog)
  const [book,setBook] = useState(readBook)
  const [{hash,index},setRoute] = useState(()=>{
    const lesson=segmentRoute(location.hash)
    return {hash:lesson?'#/courses/'+lesson:diagnosticReturn(location.hash)??jetReturn(location.hash)??historyHash(),index:history.state?.index??0}
  })
  const choice=useRef<AcademyChoice>(undefined)
  const changedDuringLesson=useRef(false)
  const [mode,setMode] = useState<Course|'free'|'ground'|'radio'|'avionics'>('free')
  const leave = useRef('')
  const previous=useRef(location.hash)
  const scroll = useRef<Partial<Record<keyof typeof titles,number>>>({})
  const workshop=hash.replace(/\/practice$/,'')
  const practice=practiceRoute(hash),drill=drillRoute(hash),diagnostic=diagnosticRoute(workshop)
  const turnaround=workshop===turnaroundHash
  const similar=diagnosticIds().find(id=>hash===diagnosticHash(id)+'/similar')
  const contrast=contrastRoute(hash)
  const observation=observationRoute(hash)
  const locate=locateRoute(hash)
  const reviewId=/^#\/cockpit\/review\/([a-f0-9-]{36})(?:\/step\/\d+)?$/.exec(hash)?.[1]
  const airTask=airlinerTaskRoute(hash),coldTask=coldTaskRoute(hash),paperTask=c172ExamRoute(hash),avionicsDrill=avionicsDrillRoute(hash)
  const segment=segmentRoute(hash)
  const c172Task=segment||coldTask||paperTask||avionicsDrill||reviewId||practice||drill||diagnostic||turnaround||contrast||similar||observation
  const page=locate?'locate':airTask?(airTask.aircraft==='737'?'max':'a320'):c172Task?'cockpit':pageFor(hash)

  useLayoutEffect(()=>{
    history.scrollRestoration = 'manual'
    // 刷新或前进后，旧机型入口应指向实际恢复的题目，才能链接回原入口。
    clearPracticeOrigin(hash)
    rememberContrast(hash)
    const fromAcademy:AcademyChoice|undefined=history.state?.fromAcademy
    history.replaceState({index,academy:history.state?.academy,fromAcademy,companionQuestion:history.state?.companionQuestion},'',hash||location.href)
    function change() {
      // 取消后退或前进时回到原历史项，保留座舱和另一方向的历史。
      const next = history.state?.index ?? index+1
      if (next===index) return
      if (leave.current && !window.confirm(leave.current)) return history.go(index-next)
      if(!history.state && choice.current) history.replaceState({fromAcademy:choice.current},'')
      else if(!history.state && fromAcademy && location.hash===(fromAcademy.home?'#/':'#/courses'))
        history.replaceState({academy:fromAcademy},'')
      choice.current=undefined
      scroll.current[page] = window.scrollY
      if (location.hash!=='#/cockpit') setMode('free')
      const hash=historyHash(),lesson=segmentRoute(hash)
      setRoute({hash:lesson && !segmentStart(storage.data,lesson)?'#/courses/'+lesson:hash,index:next})
    }
    window.addEventListener('hashchange',change)
    return ()=>window.removeEventListener('hashchange',change)
  },[index,page,hash,storage.data])
  useLayoutEffect(()=>{
    // 座舱操作期间保留本页现场，离开时再读取另一标签保存的成绩。
    function refresh(event?:StorageEvent) {
      if(event?.key && !event.key.startsWith('learning-airplane-driving:c172-')) return
      changedDuringLesson.current=page==='cockpit'
      if(changedDuringLesson.current) return
      // 分项同步，保留本页未能写入的进度和成绩。仅原记录损坏时仍可接收另一页的修复。
      setStorage(current=>current.unsaved ? current : readProgress())
      setLog(current=>current.warning && current.data.total ? current : readGroundLog())
      setRadioLog(current=>current.warning && current.data.total ? current : readRadioLog())
      setAvionicsLog(current=>current.warning && current.data.total ? current : readAvionicsLog())
    }
    if(changedDuringLesson.current) refresh()
    window.addEventListener('storage',refresh)
    return ()=>window.removeEventListener('storage',refresh)
  },[page])
  const reference=hash==='#/hangar/737/reference'?'737 MAX 8':hash==='#/hangar/a320/reference'?'A320neo':''
  const compare=hash.startsWith('#/hangar/compare')
  const lookupId=/^#\/cockpit\/(?:a320|737)\/lookup\/([a-zA-Z0-9-]+)(?:\?q=[^/]+)?$/.exec(hash)?.[1]
  const lookupTerm=lookupId?new URLSearchParams(hash.split('?')[1]).get('q')??undefined:undefined
  const walk=hash.endsWith('/walk')
  const subject=lookupId||walk?undefined:airTask?(airTask.group==='review'?'exam':airTask.group):hash.split('/')[3]
  const airliner=page==='max'||page==='a320'
  const subjectTitle=airTask&&airTask.group!=='review'&&airTask.group!=='exam'?lessonNames[airTask.group]:subject==='listen'?'加听 VHF 2':subject==='source'?'核对两侧供电来源':subject==='contrast'?'启动排查':subject==='exam'?'独立重做':subject==='plan'?'航电输入':subject==='nav'?'模式确认':'断开'
  const mistakes=hash.startsWith('#/courses/mistakes')
  const personal=hash.startsWith('#/courses/companion')
  const topic=personal || mistakes || reference || compare || airliner || hash==='#/courses/history' || page==='basics' || page==='path'?hash:''
  useLayoutEffect(()=>{
    // 在异步加载毕业页之前同步机型，避免在恢复预览打开后才改写偏好。
    const graduate=graduationRoute(hash)
    if (graduate) selectAircraft(graduate)
    document.title=personal?'个人伴学清单 · 左座课堂':mistakes?'座舱操作错题本 · 左座课堂':compare?'空客与波音对照 · 左座课堂':airliner&&walk?(page==='max'?'737 MAX 8':'A320neo')+' 认识座舱 · 左座课堂':airliner&&subject?
      (page==='max'?'737 MAX 8':'A320neo')+' '+subjectTitle+' · 左座课堂':reference?reference+' 座舱面板索引 · 左座课堂':graduate?'复习与毕业考核 · 左座课堂':routePractice(hash)?'知识练习 · 左座课堂':titles[page]
    window.scrollTo(0,topic?0:scroll.current[page] ?? 0)
    if(jetReturn(previous.current)===hash) document.getElementById(previous.current)?.focus()
    previous.current=hash
  },[page,topic])

  function launch(choice:Course|'free'|'ground'|'radio'|'avionics') {
    if (choice!=='free' && choice!=='ground' && choice!=='radio' && choice!=='avionics' && courseStatus(storage.data,choice)==='locked') return
    setMode(choice)
    location.hash = '/cockpit'
  }

  function bookmark(next:string) {
    if (next===hash) return
    history.replaceState({index,fromAcademy:history.state?.fromAcademy},'',next)
    setRoute({hash:next,index})
  }

  function remember(origin:AcademyChoice) {
    // 主任务只需在浏览器后退时恢复焦点，保留座舱原来的退出入口。
    choice.current=origin.index==='primary'?undefined:origin
    history.replaceState({...history.state,academy:origin},'')
  }

  if(page==='locate') return <CockpitBoundary key={hash}>
    <Suspense fallback={<div className="placeholder" role="status">正在加载定位训练</div>}>
      <LocateTrainingDeck {...locate!}/>
    </Suspense>
  </CockpitBoundary>
  if(airliner&&(subject==='listen'||subject==='source')) return <CockpitBoundary key={hash}>
    <Suspense fallback={<div className="placeholder" role="status">正在加载控件短练</div>}>
      <CockpitDisplay aircraft={page==='max'?'737':'a320'}>{page==='max'?<SourceDeck/>:<ListenDeck initial={hash.endsWith('/volume')?'volume':'receive'}/>}</CockpitDisplay>
    </Suspense>
  </CockpitBoundary>
  if(airliner&&subject==='contrast') {
    const Contrast=page==='max'?MaxContrast:A320Contrast
    return <CockpitBoundary key={hash}>
      <Suspense fallback={<div className="placeholder" role="status">正在加载启动排查</div>}>
        <CockpitDisplay aircraft={page==='max'?'737':'a320'}><Contrast group={hash.endsWith('/practice')?undefined:hash.endsWith('/a')?'a':'b'}/></CockpitDisplay>
      </Suspense>
    </CockpitBoundary>
  }
  if (page==='max') return <CockpitBoundary key="737">
    <Suspense fallback={<div className="placeholder" role="status">正在加载 737 MAX 8 座舱</div>}>
      <CockpitDisplay aircraft="737"><AirlinerTaskContext.Provider value={airTask}><MaxDeck key={airTask||lookupId||walk?hash:undefined} startWalk={walk} subject={subject} lookupId={lookupId} lookupTerm={lookupTerm}/></AirlinerTaskContext.Provider></CockpitDisplay>
    </Suspense>
  </CockpitBoundary>
  if (page==='a320') return <CockpitBoundary key="a320">
    <Suspense fallback={<div className="placeholder" role="status">正在加载 A320neo 座舱</div>}>
      <CockpitDisplay aircraft="a320"><AirlinerTaskContext.Provider value={airTask}><A320Deck key={airTask||lookupId||walk?hash:undefined} startWalk={walk} subject={subject} lookupId={lookupId} lookupTerm={lookupTerm}/></AirlinerTaskContext.Provider></CockpitDisplay>
    </Suspense>
  </CockpitBoundary>
  if (page!=='cockpit') return <Academy remember={remember} avionicsLog={avionicsLog} log={log} radioLog={radioLog} page={page} hash={hash} {...storage} book={book} setBook={setBook} launch={launch}/>
  return <CockpitBoundary>
    <Suspense fallback={<div className="placeholder" role="status">正在加载座舱</div>}>
      <CockpitDisplay aircraft="c172" night={storage.data.night}>
        <Cockpit avionicsLog={avionicsLog} setAvionicsLog={setAvionicsLog} radioLog={radioLog} setRadioLog={setRadioLog} log={log} setLog={setLog} key={index}
          segment={segment} coldTask={coldTask && courseStatus(storage.data,coldTask)!=='locked'?coldTask:undefined} paperTask={paperTask} avionicsDrill={avionicsDrill} reviewId={reviewId} practice={practice} workshopPractice={workshop!==hash} turnaround={turnaround} diagnostic={diagnostic} similar={similar} contrast={contrast} drill={drill} bookmark={bookmark}
          observation={observation} locate={hash.startsWith('#/cockpit/locate/')?hash.split('/')[3]:undefined} storage={storage}
          setStorage={next=>setStorage({...next,unsaved:!!next.warning})} mode={mode} leave={leave}/>
      </CockpitDisplay>
    </Suspense>
  </CockpitBoundary>
}

createRoot(document.getElementById('root')!).render(<Entry/>)
