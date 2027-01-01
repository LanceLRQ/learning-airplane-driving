import { panelExercises } from './panelExercises'
import { ContrastMenu, ContrastLink } from './ContrastLink'
import BackupLauncher from './BackupLauncher'
import { graduationHash } from './graduation'
import { bookmarkEvent, readTaskBookmark, type TaskBookmark } from './taskBookmark'
import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import {
  ArrowRight, BookOpen, Box, ChevronRight, CircleCheck, CircleHelp, Gauge, History, LockKeyhole,
  Maximize2, Plane, Play, RotateCcw, Scan, Search, TabletSmartphone, Trophy, X
} from 'lucide-react'
import { courseInfo, courseStatus, lessons, lessonTitles, recommended, type Course } from './courses'
import { measure, type StudyBook } from './studyBook'
import { observationHash, observationTopics, type ObservationTopic, turnaroundHash, diagnosticGroups, diagnosticHash, courseSection, practiceGroups, practiceHash, sections } from './courseRoutes'
import { ColdPractice, GroundHistory, PaperPractice } from './GroundHistory'
import type { AvionicsLog, GroundLog, RadioLog } from './groundProgress'
import { segmentStart, type Progress } from './progress'
import { kinds } from './airliners/examLog'
import { aircraftNames, airlinerCourses, c172History, currentTask, loadHomeExams, readAircraft, selectAircraft, type Aircraft, type HomeHistory } from './homeStudy'
import type { Mistake } from './mistakeBook'
import { rememberPracticeOrigin } from './practiceOrigin'
import { timeLabel } from './timeLabel'
import { topics } from './companion/topics'
import './academy.css'
import './basics.css'

export type AcademyChoice={aircraft:Aircraft;path:string;index:number|'primary';home:boolean}

type Props = {
  remember:(choice:AcademyChoice)=>void
  page:'home'|'courses'|'hangar'|'basics'|'path'
  book:StudyBook
  setBook:(book:StudyBook)=>void
  hash:string
  data:Progress
  log:GroundLog
  avionicsLog:AvionicsLog
  radioLog:RadioLog
  warning:string
  launch:(mode:Course|'free'|'ground'|'radio'|'avionics')=>void
}

const CompanionList=lazy(()=>import('./CompanionList'))
const MistakeBookPage=lazy(()=>import('./MistakeBookPage'))
const IntegrationHistory=lazy(()=>import('./IntegrationHistoryPanel'))
const courseList = [...lessons,'exam'] as const
const covers:Record<Course,string> = {
  1:'home',2:'switches',3:'power',4:'engine',5:'pfd',exam:'night-close'
}
const title = (course:Course)=>course==='exam' ? '独立考核' : lessonTitles[course]
const cover = (course:Course)=>'/academy/'+covers[course]+'.webp'

function CourseProgress({completed}:{completed:number}) {
  return <span className="ac-progress">
    <span aria-hidden="true">{lessons.map(n=><i key={n} className={completed>=n ? 'is-complete' : ''}/>)}</span>
    已完成 {completed} / {lessons.length} 课
  </span>
}

function Launch({data,course,launch,secondary}:{data:Progress;course:Course;launch:Props['launch'];secondary:boolean}) {
  const repeat = courseStatus(data,course)==='done'
  const label = course==='exam' ? (data.total ? '再次考核' : '独立考核')
    : repeat ? '重练本课' : data.completed ? '继续学习' : '开始学习'
  return <button className={secondary?'ac-outline':'ac-action'} onClick={()=>launch(course)}>
    {repeat ? <RotateCcw/> : <Play fill="currentColor"/>}{label}
  </button>
}

function StudyLanding(props:Props) {
  const {data,launch,log,radioLog,avionicsLog,page}=props
  const [origin]=useState<AcademyChoice|undefined>(()=>window.history.state?.academy)
  const [aircraft,setAircraft]=useState(()=>origin?.aircraft??readAircraft())
  const [path,setPath]=useState(origin?.path??'新手学院')
  const choices=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    if(origin && origin.index!=='primary') {
      const links=choices.current?.querySelectorAll<HTMLElement>('a,button')
      links?.[origin.index]?.focus()
    }
  },[origin])
  function changePath(name:string) {
    if(window.history.state?.academy) window.history.replaceState({...window.history.state,academy:undefined},'')
    setPath(name)
  }
  function rememberChoice(event:React.MouseEvent) {
    if(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    if(event.currentTarget!==choices.current) {
      if(href && review?.card && href===review.link?.href) rememberPracticeOrigin(href,review.card,'')
      props.remember({aircraft,path,index:'primary',home:page==='home'})
      return
    }
    const {target}=event
    const links=choices.current?.querySelectorAll('a,button')
    if(!links || !(target instanceof Element)) return
    const index=Array.from(links).findIndex(item=>item.contains(target))
    if(index>=0) props.remember({aircraft,path,index,home:page==='home'})
  }
  const [examState,setExamState]=useState<{aircraft:Aircraft;history:HomeHistory;mistakes?:Mistake[];mark?:TaskBookmark}>()
  const cold=aircraft==='c172'
  useEffect(()=>{
    let revision=0
    function read() {
      const id=++revision
      setExamState(undefined)
      let warning=''
      const mark=readTaskBookmark(aircraft,()=>{warning='上次任务记录损坏，已保留原记录。'})
      Promise.all([loadHomeExams(aircraft,mark),import('./mistakeBook').then(m=>m.readMistakeBook(aircraft))]).then(([history,book])=>{
        if(id!==revision) return
        if(warning) history.warning=[warning,history.warning].filter(Boolean).join(' ')
        setExamState({aircraft,history,mark,mistakes:book.items})
      }).catch(()=>{
        if(id===revision) setExamState({aircraft,mark,history:{warning:'未能加载考卷记录。'}})
      })
    }
    read()
    window.addEventListener('storage',read)
    window.addEventListener(bookmarkEvent,read)
    return ()=>{
      revision++
      window.removeEventListener('storage',read)
      window.removeEventListener(bookmarkEvent,read)
    }
  },[aircraft])

  const state=examState?.aircraft===aircraft?examState:undefined
  const stored=state?.history??{}
  const history=cold?c172History([...data.attempts.map(item=>({...item,paper:'cold' as const})),
    ...log.data.attempts,...radioLog.data.attempts,...avionicsLog.data.attempts],stored):stored
  const {recent}=history
  const courses=cold?[]:airlinerCourses(aircraft)
  const nextCourse=courses.find(course=>!course.done)
  const {title:mainTitle,description,review,href,lesson,label}=currentTask(aircraft,data,history,state?.mark,state?.mistakes,courses)
  const activeLesson=lesson??recommended(data)
  const modelName=aircraftNames[aircraft]
  const base='#/cockpit/'+aircraft
  const picker=<fieldset className="ac-aircraft-switch" aria-label="学习机型">
    {(['c172','a320','737'] as const).map(id=><label key={id}>
      <input type="radio" name="home-aircraft" checked={aircraft===id}
        onChange={()=>{selectAircraft(id);setAircraft(id);changePath('新手学院')}}/>
      {aircraftNames[id]}
    </label>)}
  </fieldset>
  const restorePrimary=useRef(origin?.index==='primary')
  function focusPrimary(element:HTMLElement|null) {
    if(!element) return
    if(restorePrimary.current && document.activeElement===document.body) element.focus()
    restorePrimary.current=false
    // 课程页在窄窗与桌面之间切换时，主动作会移入或移出课卡。
    return ()=>{restorePrimary.current=document.activeElement===element}
  }
  const action={className:'ac-action',ref:focusPrimary,onClickCapture:rememberChoice}
  const primary=!state?<span>正在读取本机记录…</span>:lesson
    ?<button {...action} onClick={()=>launch(lesson)}><Play fill="currentColor"/>{label}</button>
    :<a {...action} href={href}><ArrowRight/>{label}</a>
  const practice=review?.practice
  const feedback=state && <>{(recent || review) && <div className="ac-home-history">
    <strong>{recent?'最近考核':'定位训练'}</strong>
    <div>{recent && <>{recent.title} · {recent.kind?kinds[recent.kind]:''}{recent.passed?'通过':'未通过'}{!recent.kind && ' · 仅有摘要'}</>}
      {review && <small>待复习 · {review.paper!==recent?.paper?review.title+' · ':''}{review.mistakes[0]}</small>}
    </div>
    {recent?.kind && recent.link && recent.link.href!==href && <a className="practice-link" href={recent.link.href}>{recent.link.label}</a>}
    {recent?.passed && recent.retryHref!==href && lesson!=='exam' && <a className="practice-link" href={recent.retryHref}>再考一次</a>}
  </div>}
  {practice && practice.href!==href &&
    <a className="practice-link ac-followup" href={practice.href}>{practice.label}<ChevronRight/></a>}
  {history.warning && <p className="ac-note">{history.warning}</p>}
  {cold && [log,radioLog,avionicsLog].map(({warning},i)=>warning&&<p className="ac-note" key={i}>{warning}</p>)}</>
  const pathways=<div className="ac-pathways" role="group" aria-label="学习方式">
    {['新手学院','自由探索','专项训练'].map(name=><button key={name} aria-pressed={path===name}
      onClick={()=>changePath(name)}>{name}</button>)}
  </div>
  const navigation={ref:choices,onClickCapture:rememberChoice}
  const options=path==='新手学院'?null:<div {...(page==='home'?navigation:{})} className={path==='自由探索'?'ac-options':'ac-specialties'}>
    {path==='自由探索'?<>
      {cold?<><button onClick={()=>launch('free')}><Gauge/>通电座舱</button>
        <a href="#/hangar/c172/3d"><Box/>整机结构</a>
        <a href="/companion/#atlas"><Search/>按铭牌查控件图鉴</a></>:
        <><a href={base+'/walk'}><Gauge/>认识座舱</a><a href={'#/hangar/'+aircraft+'/reference'}><BookOpen/>按位置查看面板</a>
          <a href="#/hangar/compare"><Box/>两机对照</a></>}
      <a href={'#/locate-training/'+aircraft}><Scan/>控件定位</a>
      <a href="#/basics"><BookOpen/>航空基础课</a>
    </>:<>
      <section><h2>上电与启动</h2>
        {cold?<><a href="#/courses/ground">地面供电与启动</a><a href={turnaroundHash}>从冷舱到关车</a></>:<>
          <a href={base+'/learn/power/available'}>{courses[0].title}</a>
          {aircraft==='737'?<a href={base+'/learn/engines/ready'}>分侧启动</a>:
            <a href={base+'/learn/engines/cold'}>双发启动与关车</a>}
        </>}
      </section>
      <section><h2>调台和输入</h2>
        {cold?<><a href="#/courses/radio">无线电换频与监听</a><a href="#/courses/avionics">航电与航点输入</a></>:<>
          <a href={base+'/learn/avionics/radio-A'}>电台换频</a><a href={courses[1].href}>{courses[1].title}</a>
        </>}
      </section>
      <section><h2>判读模式</h2>
        {cold?<><a href="#/courses/autopilot">自动驾驶</a>
          <a href={practiceHash('track')}>导航与进近</a></>:courses.slice(2).map(c=><a key={c.href} href={c.href}>{c.title}</a>)}
      </section>
      <section><h2>哪里卡住了</h2>
        {cold?<><a href={observationHash('com2')}>第二台收不到声音 · COM2</a>
          <a href="#/courses/integrated">按现象排查</a></>:<ContrastLink topic={aircraft}/>}
        <a href={'#/locate-training/'+aircraft}>控件定位</a>
      </section>
    </>}
  </div>
  const jetTiles=courses.map((course,i)=>
        <a className={'ac-tile'+(course===nextCourse?' is-next':'')} key={course.href} href={course.href}>
          <div className="ac-crop"><img src={course.photo} alt=""/><span>0{i+1}</span></div>
          <div className="ac-name">{course.title}{course.done?<CircleCheck aria-label="已核对"/>:<ChevronRight/>}</div>
        </a>)
  if(page==='courses') {
    const task=<section aria-label="当前任务" className="ac-current">
      <div className="row">{state && <div><strong>{modelName} · {mainTitle}</strong><p>{description}</p></div>}{primary}</div>
      {feedback}
    </section>
    if(cold) return <CourseCenter {...props} picker={picker} task={task} taskIsLesson={!!lesson} activeLesson={activeLesson} pathways={pathways} options={options} navigation={navigation}/>
    return <div className="ac-wrap ac-courses ac-jet-center">
      <div className="ac-heading"><h1>课程中心</h1>{picker}</div>
      {task}
      {pathways}
      <div {...(options?navigation:{})}>
        {options??<div className="ac-tiles ac-jet-tiles">{jetTiles}</div>}
        <div className="ac-options">
          <a href={base+'/exam'}><Trophy/>独立重做</a>
          {path!=='自由探索' && <a href={'#/hangar/'+aircraft+'/reference'}><BookOpen/>面板索引</a>}
          <a href={graduationHash(aircraft)}>复习与毕业考核</a>
          <a href={'#/courses/mistakes/'+aircraft}>座舱操作错题本</a>
          <a href={'/companion/#'+aircraft}><TabletSmartphone/>游戏伴学</a>
        </div>
      </div>
    </div>
  }
  return <>
    <div className="ac-stage ac-home" data-aircraft={aircraft}>
      <img className="ac-photo" src={'/academy/'+(cold?'skyhawk':aircraft)+'.webp'} alt="" fetchPriority="high"/>
      <div className="ac-wrap">
        {picker}
        <div className="ac-kicker">{cold?'Cessna 172 Skyhawk · G1000':aircraft==='a320'?'Airbus A320neo':'Boeing 737 MAX 8'}</div>
        {state && <><h1>{mainTitle}</h1><p>{description}</p></>}
        <div className={'ac-actions'+(href?' ac-has-review':'')}>
          {primary}
          {cold?<button className="ac-outline" onClick={()=>launch('free')}><Scan/>自由练习</button>:
            path!=='自由探索' && <a className="ac-outline" href={'#/hangar/'+aircraft+'/reference'}><BookOpen/>面板索引</a>}
          <a className="ac-outline" href={cold?'/companion/':'/companion/#'+aircraft}><TabletSmartphone/>游戏伴学</a>
        </div>
      </div>
    </div>
    <div className="ac-wrap ac-path">
      {pathways}
      {options??<>
      <div className="ac-heading">
        <h2>{cold?<a className="path-entry" href="#/path" aria-label="查看完整学习路线">入门课进度<ChevronRight/></a>:modelName+' 入门课'}</h2>
        {cold?<CourseProgress completed={data.completed}/>:<span className="ac-progress">已核对 {courses.filter(course=>course.done).length} / {courses.length} 个情景</span>}
        {cold?<><button className="ac-ground" onClick={()=>launch('ground')}><Trophy/>地面考核</button>
          <a className="ac-more" href="#/courses">全部课程<ArrowRight/></a></>:
          <a className="ac-more" href={base+'/exam'}>独立重做<ArrowRight/></a>}
      </div>
      <div className={'ac-tiles'+(cold?'':' ac-jet-tiles')}>
        {cold?courseList.map(id=>{
          const status = courseStatus(data,id)
          return <a key={id} href={'#/courses/'+id} className={'ac-tile'+(id===activeLesson?' is-next':'')}>
            <div className="ac-crop">
              <img src={cover(id)} alt=""/>
              <span>{id==='exam' ? <Trophy/> : '0'+id}</span>
            </div>
            <div className="ac-name">{title(id)}
              {status==='done' ? <CircleCheck aria-label="已完成"/> :
                status==='locked' ? <LockKeyhole aria-label="尚未解锁"/> : <ChevronRight/>}
            </div>
          </a>
        }):jetTiles}
      </div>
      </>}
      {feedback}
      <div className="ac-revision">
        <a className="ac-more" href={'#/courses/mistakes/'+aircraft}><BookOpen/>座舱操作错题本<ChevronRight/></a>
        <a className="ac-more" href={'#/courses/companion/'+aircraft}><TabletSmartphone/>个人伴学清单<ChevronRight/></a>
        <a className="ac-more" href={graduationHash(aircraft)}>复习与毕业考核<ChevronRight/></a>
      </div>
      {cold && <div className="ac-related">
        <a className="ac-airliner" href="#/cockpit/a320">A320neo 座舱<ChevronRight/></a>
        <a className="ac-airliner" href="#/cockpit/737">737 MAX 8 座舱<ChevronRight/></a>
      </div>}
    </div>
  </>
}

const practiceCovers={
  ground:['/academy/switches.webp','固定停机位'],
  radio:['/companion/display-detail.webp','双屏就绪'],
  avionics:['/companion/running.webp','G1000 双屏'],
  autopilot:['/academy/pfd.webp','固定巡航与进近'],
  integrated:['/academy/night-close.webp','短题与独立考核']
}

function CourseCenter({hash,data,launch,log,radioLog,avionicsLog,picker,task,taskIsLesson,activeLesson,pathways,options,navigation}:Props & {
  navigation?:React.ComponentPropsWithRef<'div'>
  picker?:ReactNode;task?:ReactNode;taskIsLesson?:boolean;activeLesson?:Course;pathways?:ReactNode;options?:ReactNode
}) {
  const [desktop]=useState(()=>matchMedia('(min-width:980px)'))
  const [wide,setWide]=useState(desktop.matches)
  useEffect(()=>{
    const change=()=>setWide(desktop.matches)
    desktop.addEventListener('change',change)
    return ()=>desktop.removeEventListener('change',change)
  },[desktop])
  const embedTask=taskIsLesson && wide && !options
  const section=courseSection(hash) ?? 'cold'
  const integrated=section==='integrated'
  useEffect(()=>{
    if (integrated) document.getElementById(hash)?.focus()
  },[hash,integrated])
  const turnaround=<a className="ac-more" href={turnaroundHash}><Play/>从冷舱自己做一遍<ChevronRight/></a>
  const feature=section!=='cold' && <div className="ac-feature" data-section={section}>
    <img src={practiceCovers[section][0]} alt=""/>
    <div className="ac-kicker">{practiceCovers[section][1]}</div>
    <h2>{sections[section]}{!integrated && '带练'}</h2>
  </div>
  const assessments=[
    {id:'ground',label:'地面考核',log,summary:'双屏、备用供电、关车与发电'},
    {id:'radio',label:'无线电考核',log:radioLog,summary:'通信、导航与应答机'},
    {id:'avionics',label:'航电考核',log:avionicsLog,summary:'双屏、导航与自动驾驶'}
  ] as const
  const examButtons=assessments.map(({id,label,summary})=>
    <button key={id} className="ac-ground" title={summary} onClick={()=>launch(id)}><Trophy/>{label}<ChevronRight/></button>)
  const exams=<div className="ac-exams">
    {assessments.map(({id,log,summary},i)=><div key={id}>
      {examButtons[i]}
      {integrated && <>
        <p>{summary}</p>
        {log.data.attempts[0] && <PaperPractice {...log.data.attempts[0]}/>}
      </>}
    </div>)}
  </div>
  const current = courseList.find(id=>hash==='#/courses/'+id) ?? activeLesson ?? recommended(data)
  const locked = courseStatus(data,current)==='locked'
  const detail = courseInfo[current]
  const photo = useRef<HTMLDialogElement>(null)
  return <div className="ac-wrap ac-courses">
    <div className="ac-heading">
      <h1>课程中心</h1>{picker}
      {section==='cold'?<CourseProgress completed={data.completed}/>:<span className="ac-aircraft">C172 · G1000</span>}
      {!integrated && !options && examButtons}
      <a className="basics-access" href="#/basics"><BookOpen/>航空基础课</a>
      <a className="basics-access" href="/companion/"><TabletSmartphone/>游戏伴学</a>
      <a className="basics-access" href="/companion/#flight"><Plane/>飞行任务</a>
      <a className="ac-more" href="#/hangar/c172"><Plane/>Cessna 172 · G1000<ChevronRight/></a>
    </div>
    {!embedTask && task}
    {pathways}
    {options ? <div {...navigation}>
      <div className="ac-options ac-assessments" role="group" aria-label="独立考核">
        <button onClick={()=>launch('exam')}><Trophy/>冷舱独立考核</button>
        {examButtons}
      </div>
      {options}
    </div> : <>
    <div className="ac-course-nav">
      <nav className="ac-sections" aria-label="座舱课程">
        {Object.entries(sections).map(([id,name])=><a key={id} href={'#/courses/'+id}
          aria-current={section===id?'page':undefined}>{name}</a>)}
      </nav>
      <nav className="ac-sections" aria-label="控件定位训练"><strong>控件定位训练</strong>
        <a href="#/locate-training/c172">C172 G1000</a><a href="#/locate-training/a320">A320neo</a><a href="#/locate-training/737">737 MAX 8</a>
      </nav>
    </div>
    <div className="ac-directory">
    {integrated ? <div className="ac-combined">
      {feature}
      {turnaround}
      <a className="ac-more" href="/companion/#workshop"><TabletSmartphone/>综合伴学<ChevronRight/></a>
      <section className="ac-contrast" aria-label="控件短练">
        <h2>控件短练</h2>
        <div>
          {(['c172','a320','737'] as const).map(id=><a className="practice-link" key={id} href={panelExercises[id].href}>
            <span>{aircraftNames[id]}</span>{panelExercises[id].title}<ChevronRight/>
          </a>)}
        </div>
      </section>
      <h2>哪里卡住了</h2>
      <ContrastMenu/>
      <section className="ac-contrast" aria-label="不看组别练">
        <div>{(Object.keys(observationTopics) as ObservationTopic[]).map(topic=>
          <a key={topic} className="practice-link" id={'#/courses/integrated/'+topic} href={observationHash(topic)}>
            <span>不看组别练</span>{observationTopics[topic]}<ChevronRight/>
          </a>)}</div>
      </section>
      <h2>独立排查</h2>
      <div className="ac-practice-list">
        {diagnosticGroups.map(({title,ids})=><div key={title}>
          <strong>{title}</strong>
          {ids.map((id,i)=><a key={id} href={diagnosticHash(id)} aria-label={title+' · '+(i?'B':'A')+' 组'}>
            <b>{i?'B':'A'}</b>排查
          </a>)}
        </div>)}
      </div>
      <a className="ac-more" href="#/courses/exam"><Trophy/>冷舱启动<ChevronRight/></a>
      {exams}
    </div> : section!=='cold' ? <div role="region" className="ac-practice" aria-label={sections[section]+'带练'}>
      {feature}
      <div className={'ac-practice-list'+(section==='autopilot'?' ac-modes':'')}>
        {practiceGroups[section].map(({scene,title,alternate,choices})=><div key={scene}>
          {alternate ? <>
            <strong>{title}</strong>
            <a aria-label={title+' · A 组'} aria-description={choices[0]} href={practiceHash(scene)}><b>A</b>{choices[0]}</a>
            <a aria-label={title+' · B 组'} aria-description={choices[1]} href={practiceHash(alternate)}><b>B</b>{choices[1]}</a>
          </> : <a href={practiceHash(scene)}>{title}<ChevronRight/></a>}
        </div>)}
      </div>
    </div> :
    <div className="ac-syllabus">
      <div className="ac-lessons" role="navigation" aria-label="小课和考核">
        {courseList.map(id=>{
          const status = courseStatus(data,id)
          return <a key={id} href={'#/courses/'+id} aria-current={current===id ? 'true' : undefined}>
            <img src={cover(id)} alt=""/>
            <div>
              <span>{id==='exam' ? '无提示' : '第 0'+id+' 课'}{id===Number(current)+1 && ' · 下一课'}</span>
              <strong>{title(id)}</strong>
            </div>
            {status==='locked' ? <LockKeyhole aria-label="尚未解锁"/> :
              status==='done' ? <CircleCheck aria-label="已完成"/> : <ChevronRight/>}
          </a>
        })}
      </div>
      <article key={current} className="ac-detail" aria-label="课程预览">
        <button className="ac-preview" onClick={()=>photo.current?.showModal()} aria-label="放大座舱画面">
          <img src={cover(current)} alt={title(current)+'的座舱预览'}/>
          <Maximize2/>
        </button>
        <div className="ac-info">
          <div className="ac-kicker">{current==='exam' ? '无提示 · 从冷舱开始' : '第 0'+current+' 课 · 跟随教练'}</div>
          {embedTask?task:<><h2>{title(current)}</h2>
          <p>{detail.summary}</p></>}
          <ul aria-label="学习目标">{detail.goals.map(item=><li key={item}>{item}</li>)}</ul>
          <div className="ac-course-action">
            {locked ? <><span><LockKeyhole/>完成第 0{Number(current)-1} 课后解锁</span>
              <a href={'#/courses/'+(data.completed+1)} className="ac-more">查看可学课程<ArrowRight/></a></>
              : !taskIsLesson && <Launch data={data} course={current} launch={launch} secondary={!!task}/>}
            {(current===3 || current===4 || current===5) && data.completed>=current && (segmentStart(data,current)
              ? <a className="ac-more" href={'#/cockpit/segment/'+current}>只看任务，再练一段<ArrowRight/></a>
              : <a className="ac-more" href={'#/cockpit/c172/cold/'+(current-1)}>缺少可用起点，回上一课准备<ArrowRight/></a>)}
          </div>
        </div>
        <dialog ref={photo} className="ac-full-photo" aria-label="座舱画面">
          <img src={cover(current)} alt={title(current)+'的座舱画面'}/>
          <button onClick={()=>photo.current?.close()} aria-label="关闭画面"><X/></button>
        </dialog>
      </article>
    </div>}
    <div role="complementary" className="ac-resources" aria-label="考核与伴学">
      {!integrated && <div className="ac-exam-shortcuts"><h2>独立练习</h2>{exams}</div>}
      {!integrated && turnaround}
      {!integrated && <a className="ac-more" href="#/courses/integrated"><CircleHelp/>哪里卡住了<ChevronRight/></a>}
      <a className="ac-more" href="#/courses/history"><History/>综合练习记录<ChevronRight/></a>
      <a className="ac-more" href="/companion/#coverage"><Search/>控件与游戏对照<ChevronRight/></a>
      <h2>实用专题</h2>
      <nav className="ac-topics" aria-label="实用专题">
        {topics.map(topic=><a key={topic.hash} href={'/companion/'+topic.hash} aria-label={topic.title} title={topic.summary}>
          <topic.icon/>{topic.title}<ChevronRight/>
        </a>)}
      </nav>
      <h2>客机座舱</h2>
      <a className="ac-more" href="#/cockpit/a320"><Gauge/>A320neo 上电<ChevronRight/></a>
      <a className="ac-more" href="#/cockpit/a320/exam"><Trophy/>A320neo 独立重做<ChevronRight/></a>
      <a className="ac-more" href="#/cockpit/737"><Gauge/>737 MAX 8 地面供电<ChevronRight/></a>
      <a className="ac-more" href="#/cockpit/737/exam"><Trophy/>737 MAX 8 独立重做<ChevronRight/></a>
      <a className="ac-more" href="#/hangar/compare"><BookOpen/>空客与波音对照<ChevronRight/></a>
    </div>
    </div>
    </>}
  </div>
}

const fleet = [
  {id:'c172',name:'Cessna 172',model:'Skyhawk · G1000',type:'单发活塞教练机',length:'8.3',span:'11.0',height:'2.7'},
  {id:'737',name:'Boeing 737',model:'MAX 8',type:'双发喷气客机',length:'39.5',span:'35.9',height:'12.3'},
  {id:'a320',name:'Airbus A320neo',model:'',type:'双发喷气客机',length:'37.57',span:'35.80',height:'11.76'}
]

const Compare=lazy(()=>import('./airliners/Compare'))
const MaxReference=lazy(()=>import('./airliners/737/Reference'))
const A320Reference=lazy(()=>import('./airliners/a320/Reference'))
const Showroom=lazy(()=>import('./Showroom'))

const Basics=lazy(()=>import('./AcademyLessons'))
const LearningPath=lazy(()=>import('./LearningPath'))

class AcademyBoundary extends Component<{children:ReactNode;section?:string;hangar?:string}> {
  state={ failed:false }
  static getDerivedStateFromError() { return {failed:true} }
  render() {
    if (!this.state.failed) return this.props.children
    return <div className="placeholder" role="alert">
      <h2>{this.props.section ?? '整机'}加载失败</h2>
      <p>{this.props.section?'请检查网络后重新加载。':'请检查网络和浏览器的图形加速设置。'}</p>
      <div className="inline">{this.props.section && !this.props.hangar?<a href="#/courses">返回课程中心</a>:<a href={this.props.hangar ?? '#/hangar/c172'}>返回机库</a>}
        <button className="primary" onClick={()=>location.reload()}>重新加载</button></div>
    </div>
  }
}

function Hangar({hash,launch}:Props) {
  if(hash.startsWith('#/hangar/compare')) return <AcademyBoundary key="compare" section="空客与波音对照">
    <Suspense fallback={<div className="placeholder" role="status">正在打开对照</div>}>
      <Compare topic={hash.split('/')[3]}/>
    </Suspense>
  </AcademyBoundary>
  if (hash==='#/hangar/737/reference') return <AcademyBoundary key={hash} section="面板索引" hangar="#/hangar/737">
    <Suspense fallback={<div className="placeholder" role="status">正在打开面板索引</div>}>
      <MaxReference/>
    </Suspense>
  </AcademyBoundary>
  if (hash==='#/hangar/a320/reference') return <AcademyBoundary key={hash} section="面板索引" hangar="#/hangar/a320">
    <Suspense fallback={<div className="placeholder" role="status">正在打开面板索引</div>}>
      <A320Reference/>
    </Suspense>
  </AcademyBoundary>
  if (hash==='#/hangar/c172/3d') return <AcademyBoundary>
    <Suspense fallback={<div className="placeholder" role="status">正在打开三维看机</div>}>
      <Showroom enter={()=>launch('free')}/>
    </Suspense>
  </AcademyBoundary>
  const selected = fleet.find(plane=>hash==='#/hangar/'+plane.id) ?? fleet[0]
  const available = selected.id==='c172'
  return <>
    <div className="ac-stage ac-hangar">
      <img key={selected.id} className="ac-photo" src={'/academy/'+selected.id+'.webp'} alt={selected.name+' 外观示意'}/>
      {available && <a href="#/hangar/c172/3d" className="ac-inspect"><Box/>三维看机</a>}
      <div className="ac-wrap">
        <div className="ac-kicker">{selected.type}</div>
        <h1>{selected.name}{selected.model && <small> {selected.model}</small>}</h1>
        <dl className="ac-specs">
          <div><dt>全长</dt><dd>{selected.length} <span>m</span></dd></div>
          <div><dt>翼展</dt><dd>{selected.span} <span>m</span></dd></div>
          <div><dt>机高</dt><dd>{selected.height} <span>m</span></dd></div>
        </dl>
        {available ? <div className="ac-actions">
          <button className="ac-action" onClick={()=>launch('free')}><Gauge/>进入座舱</button>
          <a href="#/courses/cold" className="ac-outline"><BookOpen/>查看课程</a>
        </div> : selected.id==='a320' ? <div className="ac-actions">
          <a className="ac-action" href="#/cockpit/a320"><Gauge/>顶板上电</a>
          <a className="ac-outline" href="#/hangar/a320/reference"><BookOpen/>座舱面板索引</a>
        </div> : <div className="ac-actions">
          <a className="ac-action" href="#/cockpit/737"><Gauge/>地面供电</a>
          <a className="ac-outline" href="#/hangar/737/reference"><BookOpen/>座舱面板索引</a>
        </div>}
      </div>
    </div>
    <div className="ac-wrap ac-fleet">
      <div className="ac-heading"><h2>飞机机库</h2><span>3 架可进入座舱</span>
        {!available&&<a className="ac-more" href="#/hangar/compare">空客与波音对照<ChevronRight/></a>}</div>
      <div className="ac-planes">
        {fleet.map(plane=><a key={plane.id} href={'#/hangar/'+plane.id} aria-current={selected.id===plane.id ? 'true' : undefined}>
          <img src={'/academy/'+plane.id+'.webp'} alt=""/>
          <div>
            <strong>{plane.name}{plane.id==='737' && ' MAX 8'}</strong>
            {plane.id==='c172' ? <span><CircleCheck/>可进入座舱</span> : plane.id==='a320' ? <span><BookOpen/>顶板上电与面板资料</span> : <span><BookOpen/>地面供电与面板资料</span>}
          </div>
          <ChevronRight/>
        </a>)}
      </div>
    </div>
  </>
}

function PopUp({name,icon,children}:{name:string;icon:ReactNode;children:ReactNode}) {
  const ref = useRef<HTMLDialogElement>(null)
  return <>
    <button aria-label={name} title={name} onClick={()=>ref.current?.showModal()}>
      {icon}{name==='学习记录' && name}
    </button>
    <dialog className="ac-popup" ref={ref} aria-label={name}
      onClick={e=>{if (e.target instanceof Element && e.target.closest('a')) ref.current?.close()}}>
      <div className="ac-heading">
        <h2>{name}</h2><button aria-label="关闭" onClick={()=>ref.current?.close()}><X/></button>
      </div>
      {children}
    </dialog>
  </>
}

function Logbook({data,warning,book,log,radioLog,avionicsLog}:Props) {
  const stats=measure(book)
  return <>
    <p>Cessna 172 Skyhawk · G1000</p>
    <dl className="ac-specs">
      <div><dt>小课完成</dt><dd>{data.completed} / {lessons.length}</dd></div>
      <div><dt>独立考核</dt><dd>{data.total} <span>次</span></dd></div>
      <div><dt>考核通过</dt><dd>{data.passed} <span>次</span></dd></div>
    </dl>
    <div className="ac-book-summary">
      <h3>航空基础</h3>
      <p>最近答对 {stats.correct} / {stats.total} 题 · 待复习 {stats.wrong} 题</p>
      <a className="ac-more" href="#/path">查看学习路线和答题记录<ArrowRight/></a>
    </div>
    <a className="ac-more" href="#/courses/mistakes"><BookOpen/>座舱操作错题本<ChevronRight/></a>
    <BackupLauncher/>
    <h3>最近考核</h3>
    {data.attempts.length===0 && <p>还没有交卷记录。交卷后可在这里回看最近十次的结果和错项。</p>}
    {data.attempts.map((item,i)=><div key={i} className="ac-test">
      <strong>{item.passed?'通过':'未通过'}</strong>
      <time>{new Date(item.date).toLocaleString('zh-CN',{year:'numeric',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})}</time>
      <span>用时 {timeLabel(item.duration)}</span>
      {item.mistakes.length>0 && <p>待复习 · {item.mistakes.join('、')}</p>}
      <ColdPractice mistakes={item.mistakes}/>
    </div>)}
    <GroundHistory log={log}/>
    <GroundHistory log={radioLog} name="无线电"/>
    <GroundHistory log={avionicsLog} name="航电"/>
    <h3>客机考卷记录</h3>
    <p>进入对应机型，选原题，再展开「考卷记录」回看。平板「确认本段」只保存游戏自查。</p>
    <div className="row">
      <a className="ac-more" href="#/cockpit/a320/exam">A320neo 考卷<ArrowRight/></a>
      <a className="ac-more" href="#/cockpit/737/exam">737 MAX 8 考卷<ArrowRight/></a>
    </div>
    <p className="ac-note">{warning || '学习记录仅保存在当前浏览器。'}</p>
  </>
}

export default function Academy(props:Props) {
  const {page,warning,book} = props
  const notice = warning===book.warning ? warning : [warning,book.warning].filter(Boolean).join(' ')
  return <div className="academy">
    <div className="ac-bar" role="banner">
      <div className="ac-wrap">
        <a className="ac-brand" href="#/"><img src="/wing.svg" alt=""/>左座课堂</a>
        <nav aria-label="主导航">
          <a href="#/" aria-current={page==='home' ? 'page' : undefined}>学习首页</a>
          <a href="#/courses" aria-current={page==='courses' ? 'page' : undefined}>课程中心</a>
          <a href="#/basics" aria-current={page==='basics' ? 'page' : undefined}>航空基础</a>
          <a href="#/path" aria-current={page==='path' ? 'page' : undefined}>学习路线</a>
          <a href="#/hangar" aria-current={page==='hangar' ? 'page' : undefined}>飞机机库</a>
        </nav>
        <div className="ac-tools" key={page}>
          <PopUp name="学习记录" icon={<History/>}><Logbook {...props} warning={notice}/></PopUp>
          <PopUp name="入门指南" icon={<CircleHelp/>}>
            <h3>第一次坐进驾驶舱</h3>
            <p>点「开始第一课」，跟随教练从断电的左座开始。找不到目标时，点「需要帮助」逐步查看提示。</p>
            <h3>先学原理</h3>
            <p>从「学习路线」选择基础课，每节都有随堂练习。在路线页可以复练错题，也可以直接进入座舱。</p>
            <h3>在座舱里看和操作</h3>
            <p>按住鼠标右键拖动来转头，用滚轮靠近仪表，按 Home 回正。左键点开关，上下拖动旋钮和手柄。</p>
            <h3>保存进度</h3>
            <p>每课结束时保存，回来后从下一课的起点继续。独立考核从全新冷舱开始，交卷后才记成绩。</p>
            <p className="ac-note">建议使用支持 WebGL 2 的桌面浏览器。仅供 MSFS 2024 模拟学习，不能用于真实飞行。</p>
          </PopUp>
        </div>
      </div>
    </div>
    {notice && <div className="ac-warning" role="status">{notice}</div>}
    <main className="ac-content">
      {page==='home' || props.hash==='#/courses' ? <StudyLanding {...props}/> : props.hash.startsWith('#/courses/companion') ?
        <AcademyBoundary key={props.hash} section="个人伴学清单">
          <Suspense fallback={<div className="placeholder" role="status">正在打开清单</div>}>
            <CompanionList aircraft={(props.hash.split('/')[3] as Aircraft|undefined)??readAircraft()}/>
          </Suspense>
        </AcademyBoundary> : props.hash.startsWith('#/courses/mistakes') ?
        <AcademyBoundary key={props.hash} section="座舱操作错题本">
          <Suspense fallback={<div className="placeholder" role="status">正在读取错题</div>}>
            <MistakeBookPage data={props.data} aircraft={(props.hash.split('/')[3] as Aircraft|undefined)??readAircraft()}/>
          </Suspense>
        </AcademyBoundary> : props.hash==='#/courses/history' ?
        <AcademyBoundary key={props.hash} section="综合练习记录">
          <Suspense fallback={<div className="placeholder" role="status">正在读取记录</div>}>
            <IntegrationHistory/>
          </Suspense>
        </AcademyBoundary> : page==='courses' ? <CourseCenter {...props}/> : page==='basics' ?
        <AcademyBoundary key={page} section="航空基础">
          <Suspense fallback={<div className="placeholder" role="status">正在打开航空基础</div>}>
            <Basics hash={props.hash} book={props.book}/>
          </Suspense>
        </AcademyBoundary> : page==='path' ?
        <AcademyBoundary key={page} section="学习路线">
          <Suspense fallback={<div className="placeholder" role="status">正在打开学习路线</div>}>
            <LearningPath key={props.hash} {...props}/>
          </Suspense>
        </AcademyBoundary> : <Hangar {...props}/>}
    </main>
  </div>
}
