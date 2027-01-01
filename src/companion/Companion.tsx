import { QuickRead, StepOverview, useReadingMode } from './ReadingMode'
import { useLayoutEffect, useRef, useState } from 'react'
import {
  ArrowRight, Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, CircleHelp,
  Eye, Image as ImageIcon, Info, List, ListOrdered, Maximize2, Monitor, Moon, Plane, RotateCcw, Search, Sun, X
} from 'lucide-react'
import NextPractice from '../NextPractice'
import SourceNotes from '../SourceNotes'
import { segments, type Instruction, type Issue, type Spot } from './course'
import { changeSession, pendingIndex, type Action, type Session } from './session'
import { updateSession } from './currentSession'
import GameCheck from './GameCheck'
import SaveQuestion from './SaveQuestion'
import Figure, { Inspection } from './Figure'
import { spotName } from './figures'
import { c172Photo } from './c172Photos'
import Tools from './Tools'
import Handbook from './Handbook'
import { issueTopic } from './topics'
import { consumeSegmentLink } from './sharing'

type Sheet = 'menu'|'problems'|'restart'|'about'|{image:Spot}|{step:Instruction}|{issue:Issue}
const markNames={todo:'未核对',done:'已核对',later:'待回看'}

function Evidence({step}:{step:Instruction}) {
  return <dl className="evidence">
    <dt>位置</dt><dd>{step.position}</dd>
    <dt>原理</dt><dd>{step.why}</dd>
    <dt>反馈</dt><dd>{step.feedback}</dd>
  </dl>
}

function Emphasis({text}:{text:string}) {
  return text.split(/(OIL PRES|LOW VOLTS|[A-Z]{2,})/g).map((part,i)=>
    i%2 ? <strong key={i}>{part}</strong> : part)
}

function OverviewPhoto({spot,index,choices,initial}:{spot:Spot;index:number;choices:Instruction[];initial?:Instruction}) {
  const {steps}=segments[index]
  const [step,select]=useState(initial)
  if (!step) return <Inspection spot={spot}/>
  return <>
    {choices.length>1 && <select className="photo-step" aria-label="查找步骤" value={step.title}
      onChange={event=>select(choices[event.target.selectedIndex])}>
      {choices.map(s=><option key={s.title} value={s.title}>第 {steps.indexOf(s)+1} 步 · {s.title}</option>)}
    </select>}
    <Inspection spot={step.spot} photos={step.photos} guide={c172Photo(String(index+1),steps.indexOf(step),step.spot)}/>
  </>
}

export default function Companion({initial,linked}:{initial:{session:Session; warning:string};linked:ReturnType<typeof consumeSegmentLink>}) {
  const [session,setSession]=useState(initial.session)
  const [warning,setWarning]=useState(initial.warning)
  const [resumed,setResumed]=useState(!linked && initial.session.index>0 && initial.session.screen!=='summary')
  const {mode,picker,notice}=useReadingMode()
  const [{step:selected,expanded},setDetails]=useState({step:linked?.step,expanded:!!linked?.step})
  const [followStep,setFollowStep]=useState(true)
  const row=useRef<HTMLLIElement>(null)
  const [sheet,show]=useState<Sheet>()
  const [problemStep,setProblemStep]=useState<number>()
  const dialog=useRef<HTMLDialogElement>(null)
  const toggle=useRef<HTMLButtonElement>(null)
  const steps=useRef<HTMLHeadingElement>(null)
  const {screen,index,marks,night,view}=session
  const summary=screen==='summary', reviewing=screen==='review'
  const segment=segments[index]
  const target=selected?segment.steps[selected-1]:undefined
  const spot=followStep && target?target.spot:segment.views[view]
  const choices=segment.steps.filter(s=>s.spot===spot ||
    (s.spot==='pair' && (spot==='mix'||spot==='key') && s.photos?.[spot]))
  const current=target?.spot===spot?target:choices.find(s=>!s.photos)??choices[0]
  const count=marks.filter(m=>m.state==='done').length
  const next=pendingIndex(session)
  const narration=summary?'':segment.name+'。'+segment.steps.map((step,i)=>
    '第 '+(i+1)+' 步，'+step.title+'。'+step.action).join('')+'本段反馈。'+segment.observe

  useLayoutEffect(()=>{
    const panel=dialog.current!
    if (!sheet) {
      panel.close()
      return
    }
    if (!panel.open) panel.showModal()
    panel.scrollTop=0
    panel.querySelector('button')?.focus({preventScroll:true})
  },[sheet])

  useLayoutEffect(()=>{
    if (row.current) {
      row.current.focus({preventScroll:true})
      row.current.scrollIntoView({block:'start'})
    } else if (expanded) {
      steps.current?.focus({preventScroll:true})
      steps.current?.closest('section')?.scrollIntoView({block:'start'})
    }
    else window.scrollTo(0,0)
  },[selected,expanded,index,screen])

  useLayoutEffect(()=>{
    function followLink() {
      const target=consumeSegmentLink()
      if (!target || (target.index===index && screen==='guide' && !target.step && !selected)) return
      change({type:'jump',index:target.index},true)
      if (target.step) setDetails({step:target.step,expanded:true})
    }
    window.addEventListener('hashchange',followLink)
    return ()=>window.removeEventListener('hashchange',followLink)
  },[session,warning,selected])

  function ask(step=selected) {
    setProblemStep(step)
    show('problems')
  }

  function change(action:Action,fromLink=false) {
    const updated=changeSession(fromLink?{...session,screen:'guide'}:session,action)
    setSession(updated)
    setWarning(updateSession(updated,session,warning))
    show(undefined)
    if (['done','later','jump','summary','reset'].includes(action.type)) {
      setDetails({step:undefined,expanded:false})
      setFollowStep(true)
      setResumed(false)
    }
  }

  const list=<div className="review-list">{segments.map((part,i)=>{
    const mark=marks[i], issue=part.issues.find(q=>q.id===mark.issueId)
    return <button key={part.name} onClick={()=>change({type:'jump',index:i})}>
      <span className="number">0{i+1}</span>
      <span>{part.name}{issue && <small>{issue.symptom}</small>}</span>
      <span className={mark.state}>{markNames[mark.state]}</span><ChevronRight/>
    </button>
  })}</div>

  const issue=sheet && typeof sheet==='object' && 'issue' in sheet ? sheet.issue : undefined
  const topic=issue && issueTopic(issue.id)
  const detail=sheet && typeof sheet==='object' && 'step' in sheet ? sheet.step : undefined
  const zoom=sheet && typeof sheet==='object' && 'image' in sheet ? sheet.image : undefined
  const title=sheet==='menu'?'本轮伴学':sheet==='problems'?'你在游戏里看到了什么？':
    sheet==='restart'?'重新开始这轮伴学？':sheet==='about'?'适用范围与资料':
      zoom?spotName(zoom):detail?.title ?? issue?.symptom
  return <div className={'companion'+(night?' night':'')}>
    <header>
      <div className="wrap masthead">
        <a href="/#/" className="brand" aria-label="返回学习首页"><img src="/wing.svg" alt=""/>左座课堂</a>
        <span className="product">游戏伴学</span>
        <div className="settings">
          <span>MSFS 2024</span>
          <a href="#flight" aria-label="飞行任务"><Plane/><span>飞行任务</span></a>
          <a href="#a320" aria-label="A320neo 速查">A320<span> 速查</span></a>
          <a href="#737" aria-label="737 MAX 8 速查">737<span>速查</span></a>
          <a href="#atlas" aria-label="控件图鉴"><Search/><span>控件图鉴</span></a>
          <button aria-label="夜读" aria-pressed={night} onClick={()=>change({type:'night'})}>
            {night?<Sun/>:<Moon/>}<span>{night?'退出夜读':'夜读'}</span>
          </button>
          <Tools topic={summary?undefined:'cold'} index={selected?`${index+1}/${selected}`:index} text={narration}
            path={'C172 → 第 '+(index+1)+' 段 · '+segment.name+(selected?' → 第 '+selected+' 步':'')}/>
        </div>
      </div>
    </header>
    <main className="wrap">
      <div className="context">
        <strong>{resumed?'上次在第 '+(index+1)+' 段':'冷舱启动'}</strong><span>C172 · G1000</span>
        <a className="workshop-entry" href="#workshop">综合伴学<ChevronRight/></a>
        <button aria-label="查看全部段落" aria-haspopup="dialog" onClick={()=>show('menu')}>
          <List/><span aria-live="polite">已核对 {count} / 5</span><ChevronDown/>
        </button>
      </div>
      <nav className="track" aria-label="切换段落">
        {segments.map((part,i)=><button key={part.name}
          className={marks[i].state} aria-current={!summary&&i===index?'step':undefined}
          aria-label={'第 '+(i+1)+' 段，'+part.name+'，'+markNames[marks[i].state]}
          onClick={()=>change({type:'jump',index:i})}>
          <span>{marks[i].state==='done'?<Check/>:marks[i].state==='later'?'?':i+1}</span>{part.name}
        </button>)}
      </nav>
      {warning && <p className="warning" role="status">{warning}</p>}
      {summary ? <section className="recap">
        <div className="kicker">本轮小结 · 个人自查</div>
        <h1>已核对 {count} / 5 段</h1>
        <p>伴学未读取游戏，不计入课堂考核。</p>
        {list}
        <NextPractice session={session}/>
        <div className="actions">
          {next>=0 && <button className="plain" onClick={()=>show('restart')}><RotateCcw/>重新开始</button>}
          <button className={next>=0?'primary':'plain'} onClick={()=>next>=0?change({type:'jump',index:next}):change({type:'reset'})}>
            {next>=0?'继续核对':'再练一轮'}<ArrowRight/>
          </button>
          {count===marks.length && <a className="primary" href="#flight/taxi">继续地面滑行<ArrowRight/></a>}
        </div>
      </section> : <>
        <section className="lesson" aria-label="本段概览">
          <div className="visual">
            <button className="expand" aria-label="放大示例图" onClick={()=>show({image:spot})}>
              <Figure spot={spot} photos={current?.photos}/><span><Maximize2/></span>
            </button>
            <div className="captions">
              <div>{segment.views.map((image,i)=>
                <button key={image} aria-pressed={spot===image} onClick={()=>{setFollowStep(false);change({type:'view',index:i})}}>
                  {spotName(image)}
                </button>)}</div>
              {target && !segment.views.includes(target.spot)?
                <button aria-pressed={followStep} onClick={()=>setFollowStep(true)}>第 {selected} 步</button>:
                <span><ImageIcon/>学院示例图</span>}
            </div>
          </div>
          <div className="guide">
            <div className="reading-title"><div><div className="kicker">0{index+1} / 05　·　{index===2?'连续操作 · 先读完':'C172 G1000'}</div>
              <h1>{segment.title}</h1></div>{picker}</div>
            {notice}
            {mode==='新手'?<>
              <div className="cue"><Monitor/><div><span>在游戏里</span><p><Emphasis text={segment.action}/></p></div></div>
              <div className="cue"><Eye/><div><span>看反馈</span><p><Emphasis text={segment.observe}/></p></div></div>
            </>:<QuickRead mode={mode} segment={segment}/>}
            <div className="guide-actions">
              <button ref={toggle} className="outlined" aria-expanded={expanded} aria-controls={expanded?'steps':undefined} onClick={()=>setDetails({step:selected,expanded:!expanded})}>
                <ListOrdered/>{expanded?'收起':'展开'}详细步骤<small>{segment.steps.length}</small>
              </button>
              <button className="outlined" onClick={()=>ask()}><CircleHelp/>我卡住了</button>
            </div>
          </div>
        </section>
        {expanded && <section className="steps" id="steps" aria-labelledby="steps-title">
          <div className="step-heading">
            <h2 ref={steps} tabIndex={-1} id="steps-title">{segment.name} · {segment.steps.length} 步</h2>
            <button onClick={()=>ask()}><CircleHelp/>按现象求助</button>
            <a href="#atlas" aria-label="步骤中查控件"><Search/><span>查控件</span></a>
            <button onClick={()=>{setDetails({step:selected,expanded:false}); toggle.current?.focus({preventScroll:true})}}>回概览<ChevronUp/></button>
          </div>
          {index===2 && <p className="caution">先看完整段，再回游戏连续操作。松手后立即看转速和滑油压力，观察完再回来。</p>}
          {(index===0 || index===2) && <details className="bindings">
            <summary>键鼠怎么操作？</summary>
            <p>先用座舱自由观察转头，向下看开关或中央台。找不到绑定时，在控制设置里选鼠标，搜索自由观察（FREELOOK）和缩放（ZOOM）。</p>
            <p>锁定式和传统式的鼠标操作可能不同。先核对英文名称和当前档位，再按本局提示操作。看红杆本身离面板多远，别照搬网页的拖动方向。已到位就不用再拨。</p>
            <p>打开游戏设置 → 控制（CONTROLS），选 C172 和正在用的设备。将筛选设为全部，按名称搜刹车、起动机或混合比。英文界面可搜 brake、starter、mixture。</p>
            <p>用「按输入搜索」试按准备使用的键，查看有无重复绑定。点火前先安排好两只手，一只控制起动机，另一只准备推入红杆。无需启动发动机来试按。</p>
          </details>}
          <ol aria-label="本段操作步骤">
            {segment.steps.map((step,i)=><li key={step.title} ref={selected===i+1?row:undefined} tabIndex={-1}>
              {selected===i+1 && <StepOverview mode={mode} segment={segment}/>}
              <span className="step-number">{String(i+1).padStart(2,'0')}</span>
              <button className="thumbnail" aria-label={'放大定位图，'+step.title+'，操作与反馈'} onClick={()=>show({step})}>
                <Figure spot={step.spot} photos={step.photos}/><span><Maximize2/></span><small>操作与反馈</small>
              </button>
              <h3>{step.title}</h3>
              <p><Emphasis text={step.action}/></p>
              <Evidence step={step}/>
            </li>)}
          </ol>
        </section>}
        <footer>
          {(index>0||reviewing) && <button className="back" aria-label={reviewing?'回到小结':'上一段'}
            onClick={()=>change(reviewing?{type:'summary'}:{type:'jump',index:index-1})}>
            <ChevronLeft/><span>{reviewing?'回到小结':'上一段'}</span>
          </button>}
          <button className="disclaimer" aria-label="适用范围与资料" aria-haspopup="dialog" onClick={()=>show('about')}>
            <Info/><span>仅供模拟 · 适用范围与资料<small>手动核对，未连接游戏</small></span>
          </button>
          <div className="actions">
            <button className={marks[index].issueId?'later':'plain'} onClick={()=>change({type:'later'})}>
              {marks[index].issueId?'保留疑问':'稍后核对'}
            </button>
            <button className="primary" onClick={()=>change({type:'done'})}>
              {reviewing?'核对并返回':index===4?'核对并小结':'这段已核对'}<ArrowRight/>
            </button>
          </div>
        </footer>
        <GameCheck aircraft="c172" chapter={String(index+1)}/>
        <SourceNotes key={index} aircraft="c172" topic="cold"/>
      </>}
    </main>

    <Handbook/>
    <dialog ref={dialog} aria-labelledby="sheet-title" className={'sheet'+(zoom||detail?' wide':'')}
      onCancel={()=>show(undefined)}>
      <div className="sheet-heading">
        <h2 id="sheet-title">{title}</h2>
        <button aria-label="关闭" onClick={()=>show(undefined)}><X/></button>
      </div>
      <div className="sheet-body">
        {sheet==='about' && <div className="about">
          <p>本课只用于 MSFS 2024 默认 Cessna 172 Skyhawk (G1000)。从低海拔机场的停机位开始，使用常温、冷机、电池启动。热机、高原、故障或其他机型请不要套用。</p>
          <p>图片来自学院自建座舱，用于找位置。开关状态和数值是示例。尚未实测你的游戏版本，请按当前设备绑定操作。遇到差异，可在「我卡住了」中记录。</p>
          <p>网页不读取游戏，也不代替真实飞行的检查单。以下参考资料需要联网。</p>
          <a href="https://flightsimulator.zendesk.com/hc/en-us/articles/16459737949980-Controller-Settings-FAQ" target="_blank" rel="noreferrer">MSFS 控制设置<ChevronRight/></a>
          <a href="https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=129" target="_blank" rel="noreferrer">172S NAV III 手册 · 第 4 节<ChevronRight/></a>
          <a href="https://static.garmin.com/pumac/190-02177-03_a.pdf#page=120" target="_blank" rel="noreferrer">Garmin G1000 · 发动机仪表<ChevronRight/></a>
        </div>}
        {sheet==='menu' && <>
          <p className="muted">跳到其他段落不会自动打勾。记录只保存在当前浏览器。</p>
          {list}
          {!summary && marks[index].state!=='todo' &&
            <button className="note" onClick={()=>change({type:'undo'})}>撤销本段标记</button>}
          <div className="actions">
            <button className="outlined" onClick={()=>show('restart')}>重新开始</button>
            {summary?<button className="primary" onClick={()=>show(undefined)}>回到小结</button>:
              <button className="primary" onClick={()=>change({type:'summary'})}>查看小结</button>}
          </div>
        </>}
        {sheet==='restart' && <>
          <p>本轮伴学的核对标记和疑问会清除。网页课程与考核记录会保留。</p>
          <div className="actions">
            <button className="outlined" onClick={()=>show(undefined)}>取消</button>
            <button className="primary" onClick={()=>change({type:'reset'})}>确认重来</button>
          </div>
        </>}
        {sheet==='problems' && <>
          <p className="muted">选最接近的现象。查看提示不会完成本段。</p>
          <div className="review-list">
            {segment.issues.map(item=><button key={item.id} onClick={()=>show({issue:item})}>
              {item.symptom}<ChevronRight/>
            </button>)}
          </div>
          <SaveQuestion manual aircraft="c172" chapter={String(index+1)} step={problemStep}
            title={segment.name} steps={segment.steps.map(step=>step.title)}/>
        </>}
        {issue && <>
          <Figure spot={issue.spot}/>
          <p>{issue.explain}</p>
          <p className="next">{issue.next}</p>
          {topic && <a className="course-link" href={topic.hash}>{topic.label}<ChevronRight/></a>}
          <button className="note" onClick={()=>change({type:'remember',issueId:issue.id})}>
            {marks[index].issueId===issue.id?'疑问已记录，返回本段':marks[index].issueId?'替换本段疑问':'记到小结'}
          </button>
          <div className="actions">
            <button className="outlined" onClick={()=>show('problems')}>换个现象</button>
            <button className="primary" onClick={()=>show(undefined)}>回到本段</button>
          </div>
        </>}
        {detail && <>
          <Inspection spot={detail.spot} photos={detail.photos}
            guide={c172Photo(String(index+1),segment.steps.indexOf(detail),detail.spot)}/>
          <p><Emphasis text={detail.action}/></p><Evidence step={detail}/>
          <div className="actions">
            <button className="outlined" onClick={()=>ask(segment.steps.indexOf(detail)+1)}>我卡住了</button>
            <button className="primary" onClick={()=>show(undefined)}>回到步骤</button>
          </div>
        </>}
        {zoom && <>
          <OverviewPhoto spot={zoom} index={index} choices={choices} initial={current}/>
          <p className="muted">学院座舱定位示例。请在自己的游戏里核对开关位置和仪表读数。</p>
        </>}
      </div>
    </dialog>
  </div>
}
