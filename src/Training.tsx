import { assessSegment, segmentEvidence } from './segmentPractice'
import { eisWindows } from './eis'
import { coldChapter } from './courses'
import { afterC172Pass } from './courseRoutes'
import SendGuide from './SendGuide'
import { ContrastLink } from './ContrastLink'
import { useLayoutEffect, useRef, useState } from 'react'
import {
  ArrowRight, BookOpen, ChevronDown, CircleCheck, CircleHelp, CircleMinus, Crosshair,
  History, Keyboard, ListChecks, MousePointerClick, Play, RotateCcw, Send, Square, X
} from 'lucide-react'
import { PanelControls } from './Controls'
import { KnowledgeCard, Narration } from './Briefing'
import { cue, modes, recommendGuidance, type Guidance } from './coach'
import { capture, questions, topics, type Pick as Reading, type Topic } from './assessment'
import { goalFor, lessonTitles, recognitionGoals, type Goal, type Lesson } from './lessons'
import { startReading, timeLabel, type Moment } from './timeline'
import type { useAircraft } from './session'
import type { Study } from './useTraining'

type Props = {
  origin?:string
  principle?:React.ReactNode
  panelMode?:React.ReactNode
  titleRef:React.RefObject<HTMLHeadingElement|null>
  pause:React.ReactNode
  hidden:boolean
  locked:boolean
  study:Study
  aircraft:ReturnType<typeof useAircraft>
  ready:boolean
  group:number
  onGroup:(id:number)=>void
  close:()=>void
  records:()=>void
  home:()=>void
  locate:(move:boolean,level:number)=>void
  level:number
  guidance:Guidance
  onGuidance:(value:Guidance,returnToSeat?:boolean)=>void
  quiet:boolean
}

export function SimilarPractice({paper}:{paper:Parameters<typeof afterC172Pass>[0]}) {
  const link=afterC172Pass(paper)
  return <a className="primary inline" href={link.href}>{link.label}<ArrowRight/></a>
}

export function Sample({pick}:{pick:Reading}) {
  return <div className="sample">
    <div className="row"><span>{pick.screen==='display' ? 'PFD' : 'MFD'}{pick.row ? ' · '+pick.label : ''}</span>
      <time>{timeLabel(pick.at)}</time></div>
    <strong>{pick.value}</strong>
  </div>
}

function Evidence({study,topic}:{study:Study;topic:Topic}) {
  const {answer,choose,discard} = study
  const q = questions[topic]
  const cold=study.run?.segment?.lesson===2
  const need = topic==='power' ? 2 : 1
  const count = answer?.picks.length ?? 0
  return <div className="evidence">
    {(study.exam || study.run?.segment) && <h3>{cold?'仅凭主屏，能读出哪种发动机状态？':q.prompt}</h3>}
    <div className="row sample-title">
      <span className="inline"><MousePointerClick/>{cold?'点选屏面':need===1 ? '点选一处仪表' : '点选两处仪表'}</span>
      {!!count && <button className="text" onClick={discard}><RotateCcw/>重选</button>}
    </div>
    <div aria-live="polite">
      {answer?.stale ? <p className="warn">机况已变化，请重新选取证据。</p> : <>
        {answer?.picks.map((pick,i)=><Sample pick={pick} key={i}/>)}
        {count<need && <div className="empty-sample">
          {count ? '再点一处仪表' : cold?'在座舱中点选一块显示屏':'在座舱显示屏上选取读数'}
        </div>}
      </>}
    </div>
    <div className="choices" role="group" aria-label={q.title+'判读'}>
      {q.options.map(choice=><button key={choice} disabled={count!==need || answer?.stale}
        aria-pressed={choice===answer?.choice && !answer?.stale} onClick={()=>choose(choice)}>
        <i/>{choice}
      </button>)}
    </div>
  </div>
}

function Coach({goal,study,locate,home,level,aircraft,quiet,guidance,onGuidance}:PickProps & {goal:Goal}) {
  const [briefing,setBriefing]=useState(false)
  const demo=cue(goal,aircraft.p)
  const hint=level===4 ? demo?.label : goal.hints[level-1]
  const text=goal.title+'。'+goal.why+(hint ?? '')
  return <div className="coach">
    <div className="goal" aria-live="polite">
      <p>{goal.why}</p>
      {goal.feedback && <p className="coach-feedback">{goal.feedback}</p>}
      {study.picked && <p className="warn">{study.picked}</p>}
    </div>
    {study.firstGuidance && <div className="cue-tools">
      {guidance!=='全程指引' && <button className="text help-link" onClick={()=>onGuidance('全程指引',true)}>
        <Crosshair/>带我找
      </button>}
      {(study.firstGuidance==='choose' || guidance==='全程指引') && <button className="text help-link" onClick={()=>onGuidance('按需求助',true)}>
        <MousePointerClick/>我自己找
      </button>}
    </div>}
    {goal.kind==='answer' && goal.topic && <Evidence study={study} topic={goal.topic}/>}
    {goal.kind==='home' && <button className="primary" onClick={home}><RotateCcw/>回到驾驶位</button>}
    {goal.kind==='confirm' && <button className="primary" onClick={study.mark}>已核对<ArrowRight/></button>}
    {goal.kind!=='done' && <>
      {level>0 && <div className="coach-hint" role="status">
        <div className="row">
          <span className="eyebrow">{['原理','区域','位置','示范'][level-1]} · {level} / {demo?4:3}</span>
          <button className="text" onClick={()=>locate(false,level-1)}><CircleMinus/>减少提示</button>
        </div>
        <p>{hint}</p>
        {level===3 && goal.target && <div className="cue-tools">
          <button className="text" onClick={()=>locate(true,3)}><Crosshair/>靠近查看</button>
          {demo && <button className="text" onClick={()=>locate(true,4)}><MousePointerClick/>看示范</button>}
        </div>}
      </div>}
      {level<3 && <button className="text help-link" onClick={()=>locate(false,level+1)}>
        <CircleHelp/>{level===0 ? '需要帮助' : level===1 ? '提示所在区域' : goal.target ? '标出具体位置' : '查看操作'}
      </button>}
    </>}
    <div className="alternative">
      <button className="text" aria-expanded={briefing} onClick={()=>setBriefing(!briefing)}>
        <BookOpen/>引导与讲解<ChevronDown/>
      </button>
      {briefing && <>
        {goal.kind!=='done' && <div role="group" aria-label="引导方式" className="guidance">
          {modes.map(mode=><button key={mode}
            aria-pressed={guidance===mode} onClick={()=>onGuidance(mode)}>{mode}</button>)}
        </div>}
        <Narration key={goal.id+guidance} text={text} blocked={quiet}/>
        {goal.kind!=='done' && <KnowledgeCard device={goal.target} panel={aircraft.p}/>}
      </>}
    </div>
  </div>
}
type PickProps = Pick<Props,'study'|'locate'|'home'|'level'|'aircraft'|'quiet'|'guidance'|'onGuidance'>

function Orientation({study}:{study:Study}) {
  const found = study.run?.identified
  const first=!study.coach.skip && !study.data.completed && !study.run?.exercise
  const step=study.goal?.id
  return <>
    {first && (step==='1-pfd' || step==='1-selector') && <div className="gestures">
      <span>{step==='1-pfd'?'左键单击点选，右键拖动转头。':'俯身时右键向下拖，用滚轮靠近。也可点「中央台」。'}</span>
      <button className="text" onClick={()=>study.updateCoach({skip:true})}>跳过介绍</button>
    </div>}
    {found && <div className="identified" aria-live="polite">
      <div className="row">已辨认<span>{found.length} / 5</span></div>
      {found.map(d=><div key={d.mark} className="inline">
        <CircleCheck/>{d.name}<small>{d.mark}</small>
      </div>)}
    </div>}
  </>
}

function Subjects({study}:{study:Study}) {
  return <div className="segments subjects" role="group" aria-label="判读项目">
    {topics.map(key=><button key={key} aria-pressed={key===study.topic}
      onClick={()=>study.setQuestion(key)}>{questions[key].title}</button>)}
  </div>
}

export const coldExamTitle='冷舱启动与判读'

function Exam({study}:{study:Study}) {
  return <>
    <div className="goal">
      <h2>{coldExamTitle}</h2>
      <p>完成启动后，依次选择下方三项。在显示屏上点选读数，再作出判断。交卷前可更改。</p>
    </div>
    <Subjects study={study}/>
    {study.topic && <Evidence topic={study.topic} study={study}/>}
  </>
}

export function Timeline({study,aircraft,ready,events,all,setAll}:PickReview & {
  events:Moment[];all?:boolean;setAll?:(all:boolean)=>void
}) {
  const {frame,setFrame}=study
  const selected = useRef<HTMLButtonElement>(null)
  useLayoutEffect(()=>{
    selected.current?.scrollIntoView({block:'nearest'})
  },[frame,all])
  return <>
    <div className="row review-tools">
      <button className="text" disabled={!ready || !aircraft.recorded} onClick={()=>{
        setFrame(undefined)
        aircraft.replay()
      }}>{aircraft.playing ? <Square/> : <Play/>}{aircraft.playing ? '停止回放' : '操作回放'}</button>
      {setAll && <button className="text" aria-pressed={all} onClick={()=>{
        if (frame && !frame.important) setFrame(undefined)
        setAll(!all)
      }}>
        {all ? '只看关键时刻' : '全部操作'}</button>}
    </div>
    {!events.length && <p className="quiet">{setAll && study.run?.moments.length ? '切换到全部操作查看本轮记录。' : '本轮没有座舱操作。'}</p>}
    <ol className="moments">
      {events.map((m,i)=><li key={i}>
        <button ref={frame===m ? selected : undefined} disabled={aircraft.playing}
          aria-pressed={frame===m} onClick={()=>setFrame(frame===m ? undefined : m)}>
          <time>{timeLabel(m.at)}</time>
          <span><strong>{m.title}</strong><small>{m.detail}</small></span>
        </button>
      </li>)}
    </ol>
  </>
}

function StartFrames({study,aircraft,ready}:PickReview) {
  const {frame,setFrame,run}=study
  if (!run?.startup?.frames.length) return null
  const {pair,frames}=run.startup
  return <details name="cold-replay" className="check-list start-frames" onToggle={e=>{
    if (e.currentTarget.open) e.currentTarget.scrollIntoView({block:'nearest'})
    else setFrame(undefined)
  }}>
    <summary>回看本次启动<ChevronDown/></summary>
    <div role="group" className={pair && 'release-pair'} aria-label={pair?'松匙前后':'本次关键时刻'}>
      {frames.map((m,i)=>{
        const selected=frame===m
        const label=m.beforeRelease?'松开 START':m.snapshot.engine==='coasting'?'转速回落':
          m.snapshot.engine==='stopped'?'发动机停转':'转速稳定'
        return <button key={i} disabled={!ready || aircraft.playing} aria-pressed={selected}
          onClick={()=>setFrame(selected?undefined:m)}>
          <time>{timeLabel(m.at)}</time>
          <span>{label}
            {pair?.release===m && <small>松匙前 · {pair.before}</small>}
            {pair?.result===m && <small>松匙后 · {pair.after}</small>}
            {pair?.release!==m && pair?.result!==m && <small>{startReading(m.snapshot)}</small>}
          </span>
        </button>
      })}
      {pair && !pair.result && <p className="quiet">{pair.after}</p>}
    </div>
  </details>
}

function Review({study,aircraft,ready}:PickReview) {
  const {run,frame,setFrame,practice} = study
  const [timeline,setTimeline] = useState(aircraft.playing)
  const [all,setAll] = useState(frame?.important===false)
  if (!run?.result) return null
  const {passed,findings} = run.result
  const checks = findings.filter(f=>!f.topic)
  const missed = findings.filter(f=>!f.ok)
  const targets = [...new Set(missed.map(f=>f.lesson))]
  const chapters=new Set(missed.map(f=>coldChapter(f.lesson,f.title)))
  if(!chapters.size || chapters.has('3') || chapters.has('4')) {
    chapters.add('3')
    chapters.add('4')
  }
  const [first,...rest]=[...chapters].sort()
  const missedStart = run.checks.startReady ? undefined : run.startup?.missing
  const events = all ? run.moments : run.moments.filter(m=>m.important)
  const reading=(f:typeof findings[number])=>{
    const answer=run.answers[f.topic!]
    return <div key={f.topic} className="finding">
      <h3>{f.title}<span className={f.ok?'ok':'warn'}>{f.ok ? '判断正确' : '待复习 · 第 '+f.lesson+' 课'}</span></h3>
      {answer?.picks.map((pick,i)=><Sample key={i} pick={pick}/>)}
      <p>你的判断 · {answer?.choice ?? '未作答'}</p>
      {!f.ok && <p>{f.detail}</p>}
      <p>{f.explanation}</p>
    </div>
  }
  return <>
    <div className="summary">
      <span className={passed ? 'ok' : 'warn'}>{passed ? <CircleCheck/> : <CircleMinus/>}
        {passed ? run.lesson==='exam' ? '通过' : '带练完成' : '未通过'}</span>
      <time>{timeLabel(run.duration)}</time>
    </div>
    {passed && run.lesson==='exam' && <SendGuide primary aircraft="c172" chapter="1" next={[first,...rest]}/>}
    <div className="segments report-tabs">
      <button aria-pressed={!timeline} onClick={()=>{
        if (aircraft.playing) aircraft.replay()
        setFrame(undefined)
        setTimeline(false)
      }}><ListChecks/>检查结果</button>
      <button aria-pressed={timeline} onClick={()=>setTimeline(true)}><History/>时间线</button>
    </div>
    {timeline ?
      <Timeline study={study} aircraft={aircraft} ready={ready} events={events} all={all} setAll={setAll}/>
    : <>
      {run.startup && <h3 className="start-summary">{run.startup.summary}</h3>}
      <StartFrames study={study} aircraft={aircraft} ready={ready}/>
      {missed.length>0 && <div className="next-action">
        {missedStart ? <>
          <p>点火前，{missedStart.missing!.join('，')}。</p>
          <button className="primary" onClick={()=>{
            setFrame(missedStart)
            setTimeline(true)
          }}><History/>回看点火 · {timeLabel(missedStart.at)}</button>
        </> : missed[0].topic ? reading(missed[0]) : <><h3>{missed[0].title}</h3><p>{missed[0].detail}</p></>}
        {targets.map((target,i)=><button key={target} className={!i && !missedStart?'primary':'text'} disabled={aircraft.playing || !ready}
          onClick={()=>practice(target)}>重练第 {target} 课 · {lessonTitles[target]}<ArrowRight/></button>)}
      </div>}
      {(!passed || run.lesson!=='exam') && <SendGuide aircraft="c172" chapter={first} next={rest}/>}
      {findings.filter(f=>f.topic && f!==missed[0]).map(reading)}
      <details className="check-list" open={!checks.every(c=>c.ok)}>
        <summary>启动检查 · {checks.filter(c=>c.ok).length} / {checks.length}<ChevronDown/></summary>
        {checks.map(c=><div className="check" key={c.title}>
          {c.ok ? <CircleCheck className="ok"/> : <CircleMinus className="warn"/>}
          <span><strong>{c.title}{!c.ok && ' · 第 '+c.lesson+' 课'}</strong><small>{c.detail}</small></span>
        </div>)}
      </details>
      <p className="quiet">仅反映本网页模拟结果。回到游戏后请以对应版本的机内检查单为准。</p>
    </>}
  </>
}
type PickReview = {study:Study;aircraft:Props['aircraft'];ready:boolean}

export const segmentTasks={
  1:{title:'辨认五处实物，再回正',task:'按名称点选实物，或用方向键对准后按 Enter。只记录选择，核对时再看结果。'},
  2:{title:'完成冷舱准备，核对主屏',task:'检查停车刹车、油路、手柄和开关。保持冷舱，点读主屏，再判断能否读出转速。'},
  3:{title:'比较备用和主供电，确认发动机状态',task:'从断电起点完成通电检查。点读仅备用供电时的电池电流，再点读主电接通后主屏上的转速。两路航电留在关闭位。'},
  4:{title:'完成冷机启动，松手后保持运转',task:'从主屏已通电开始。点读预注时的燃油流量和启动后的转速，再判断发动机状态。'},
  5:{title:'完成启动后检查，核对双屏和供电',task:'从稳定运转开始。确认航电接通，分别选取转速、滑油压力、电压与电流读数，判断发动机、润滑和供电状态。'}
}

function SegmentTask({study,aircraft,ready}:PickReview) {
  const run=study.run!, segment=run.segment!
  const {p}=aircraft
  const [meters,setMeters]=useState(false)
  const [hideHint,setHideHint]=useState(false)
  const guiding=segment.helped && !hideHint
  const help=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{
    if (guiding && segment.lesson<=2) help.current?.scrollIntoView({block:'nearest'})
  },[guiding,segment.lesson])
  const samples=segmentEvidence(segment)
  const task=segmentTasks[segment.lesson]
  if (run.result) {
    const {passed,findings}=run.result
    const missed=findings.find(f=>!f.ok)
    const last=run.startup?.pair
    const rpm=run.answers.engine?.picks[0]
    const evidence=segment.fromLesson && passed && segment.flow && last && rpm && <div className="start-evidence" role="group" aria-label="本轮启动证据">
      <span>预注 FFLOW<strong>{segment.flow.value}</strong><time>{timeLabel(segment.flow.at)}</time></span>
      <span>主动松匙<strong>START → BOTH</strong><time>{timeLabel(last.release.at)}</time></span>
      <span>稳定转速<strong>{rpm.value}</strong><time>{timeLabel(rpm.at)}</time></span>
    </div>
    return <>
      <div className="summary" role="status">
        <span className={passed?'ok':'warn'}>{passed?segment.helped?'求助后完成':'自己完成':'还需重练'}</span>
        <small>{segment.helped?'第 '+segment.lesson+' 课已求助 · ':''}本轮自检，不计成绩</small>
      </div>
      {(missed || run.startup) && <div className="next-action">
        {run.startup ? <h3 className="start-summary">{run.startup.summary}</h3> : <h3>{missed?.title}</h3>}
        {missed && <p>{missed.detail}</p>}
      </div>}
      <StartFrames study={study} aircraft={aircraft} ready={ready}/>
      {evidence || samples.map((sample,i)=><Sample key={i} pick={sample}/>)}
      {segment.lesson===3 && <p>你选择的放电列 · {segment.column??'未选择'}</p>}
      {findings.map(f=>{
        const answer=f.topic && run.answers[f.topic]
        return <div className="finding" key={f.title}>
          <h3>{f.title}<span className={f.ok?'ok':'warn'}>{f.ok?'相符':'待复习'}</span></h3>
          {!evidence && answer?.picks.map((pick,i)=><Sample key={i} pick={pick}/>)}
          {f.topic && <p>你的判断 · {answer?.choice??'未作答'}</p>}
          {f!==missed && <p>{f.detail}</p>}
          {f.explanation && <p>{f.explanation}</p>}
        </div>
      })}
      {segment.lesson!==1 && <details key="timeline" name="cold-replay" className="check-list" onToggle={e=>{
        if (e.currentTarget.open) return
        study.setFrame(undefined)
        if (aircraft.playing) aircraft.replay()
      }}>
        <summary>本轮操作时间线<ChevronDown/></summary>
        <Timeline study={study} aircraft={aircraft} ready={ready} events={run.moments}/>
      </details>}
      <div className="study-links">
        <a className="practice-link" href={'#/cockpit/drill/cold/'+segment.lesson}>从本课起点带练</a>
        {!(segment.fromLesson && segment.lesson===5) && <button className="text" onClick={()=>study.request('exam')}>从冷舱开始独立考核<ArrowRight/></button>}
      </div>
    </>
  }
  // 冷舱独练不逐项点确认。求助时只看仍需操作的控件和最后的判读。
  const marks=segment.lesson===2 ? ['2-both','2-valve','2-cutoff','2-buses'] :
    segment.flow?['4-flow']:segment.standby?['3-standby-amps']:[]
  const hint=guiding && segment.lesson!==5 && segment.lesson!==1 && goalFor(segment.lesson,p,run.checks,marks,run.answers)
  const count=segment.identified?.length ?? 0
  const afterStart=guiding && segment.lesson===5 && assessSegment(segment,p,run.checks,run.answers).findings.find(f=>!f.ok)
  return <>
    <div className="goal">
      <span className="eyebrow">第 0{segment.lesson} 课 · {segment.helped?'已求助':'本轮不计成绩'}</span>
      <h2 aria-live="polite">{study.recognitionTask?.title ?? task.title}</h2>
      {!(guiding && segment.lesson===1) && <p>{task.task}</p>}
    </div>
    {segment.lesson===1 && <div className="course-count">
      <div aria-hidden="true">{recognitionGoals.map(({id},i)=><i key={id} className={i<count?'filled':''}/>)}</div>
      <small>已选 {count} / {recognitionGoals.length}</small>
      <button className="text" disabled={!count} onClick={study.undoRecognition}><RotateCcw/>撤销上一处</button>
    </div>}
    {segment.helped && <button className="text help-link" aria-expanded={guiding} onClick={()=>setHideHint(!hideHint)}>
      <CircleHelp/>{guiding?'关闭提示':'显示提示'}</button>}
    {guiding && segment.lesson===1 ? <div ref={help} className="coach-hint" aria-live="polite">
      {study.recognitionTask?.nextDevice ? <>
        <strong>{study.recognitionTask.nextDevice.hints[1]}</strong>
        <details><summary>具体位置</summary>{study.recognitionTask.nextDevice.hints[2]}</details>
      </>:<p>{segment.home?'五处已选，视角已回正。':'点「回正」，或在左座视区按 Home。'}</p>}
    </div>:guiding && segment.lesson===5 ? <div className="coach-hint" aria-live="polite">
      {afterStart?<><strong>{afterStart.title}</strong><p>{afterStart.detail}</p>
        <details><summary>位置与操作</summary>主屏下方的白色双联开关控制两路航电。双屏就绪后看右屏左边的发动机栏。每次改动供电后重新读表。{afterStart.explanation}</details>
      </>:<p>已取得三组读数和判断，可核对本段。</p>}
    </div>:hint ? <div ref={help} className="coach-hint" aria-live="polite">
      {segment.lesson===3 && segment.standby && <p>仅备用供电时，右列 S 的负值表示放电。TEST 灯只反映测试位置。</p>}
      {hint.id==='2-dark'?<>
        <strong>点读左座正前方的 PFD</strong>
        <p>没有数字和显示 0 RPM，能得出同一个结论吗？</p>
        <details><summary>怎样判断</summary>断电时选「读数不可用」。通电后等自检结束，才能看 RPM 是否为零。</details>
      </>:hint.id==='3-avionics'?<p>核对两路航电仍关闭，点读主屏上的 RPM 并判断发动机状态。</p>:
      segment.ignition?.release==='interruption'?<p>中断时钥匙自动回位，无法补记主动松匙。请停稳后重新预注并点火，或选「本段再来」。</p>:
      hint.kind==='done'?<p>点读当前 RPM，选出与读数相符的判断。</p>:<>
        <strong>{hint.title}</strong><p>{hint.why}</p>
        <details><summary>位置与操作</summary>{hint.hints[1]}{hint.hints[2]}</details>
      </>}
    </div>:!segment.helped && <button className="text help-link" onClick={()=>study.request('help')}><CircleHelp/>需要帮助</button>}
    {samples.length>0 && <Sample pick={samples.at(-1)!}/>}
    {segment.lesson===3 && <>
      <h3>仅备用供电时，哪列显示放电？</h3>
      <div className="segments subjects" role="group" aria-label="放电列">
        {(['M','S','不可用'] as const).map(column=><button key={column}
          aria-pressed={segment.column===column} onClick={()=>study.chooseColumn(column)}>{column}</button>)}
      </div>
    </>}
    {segment.lesson===5 && <Subjects study={study}/>}
    {study.topic && <Evidence study={study} topic={study.topic}/>}
    {segment.lesson!==1 && <details className="check-list" onToggle={e=>setMeters(e.currentTarget.open)}>
      <summary>键盘点读与操作说明<ChevronDown/></summary>
      <p>方向键转头，Home 回正。准星对准仪表后按 Enter，或在这里选取屏幕上的读数。操纵面板中用方向键调整滑杆，按住空格操作瞬时开关。</p>
      {meters && (['display','mfd'] as const).map(screen=>{
        if (segment.lesson===2) return <button key={screen} className="text" onClick={()=>study.read(screen,0)}>
          点读 {screen==='display'?'PFD':'MFD'}
        </button>
        const rows=eisWindows(p.eis[screen]).map(w=>capture(p,screen,w.row,0)).filter(pick=>pick.row)
        return <div key={screen} className="segment-meters">
          <h3>{screen==='display'?'PFD':'MFD'}</h3>
          {rows.length?rows.map(pick=><button className="text" key={pick.row}
            onClick={()=>study.read(screen,pick.row)}>{pick.label} · {pick.value}</button>):<p>当前无可读发动机栏</p>}
        </div>
      })}
    </details>}
  </>
}

export function Training({origin,principle,panelMode,titleRef,pause,hidden,locked,study,aircraft,ready,group,onGroup,close,home,records,locate,guidance,level,onGuidance,quiet}:Props) {
  const {run,goal,exam,warning,request} = study
  const [controls,setControls] = useState(false)
  const scroll = useRef<HTMLDivElement>(null)
  const lesson = run?.lesson
  useLayoutEffect(()=>{
    setControls(false)
    if (scroll.current) scroll.current.scrollTop=0
  },[lesson,run?.result])
  useLayoutEffect(()=>{
    if (scroll.current && (!controls || goal?.kind==='answer')) scroll.current.scrollTop=0
  },[goal?.id,goal?.kind,controls])
  useLayoutEffect(()=>{
    if (!hidden && scroll.current) scroll.current.scrollTop=0
  },[hidden])
  const showPanel = !run?.result && !study.recognitionTask && (run?.segment || exam || goal?.kind==='operate' || goal?.kind==='confirm')
  const title = run?.result ? '本轮复盘' : run?.segment ? '只看任务' : exam ? '独立考核' : run?.exercise ? '针对练习' : '跟随教练'
  if (!run || !lesson) return null
  const solo=run.result?.passed && !run.segment?.helped
  const retry=run.segment && <button className={run.result && !solo?'primary':'text'} disabled={!ready || aircraft.playing}
    onClick={()=>request('retry')}><RotateCcw/>本段再来</button>
  const resume=run.segment?.fromLesson && <button className={solo?'primary':'text'} disabled={!ready || aircraft.playing}
    onClick={lesson===5?()=>request('exam'):study.resume}>{lesson===5?'从冷舱开始独立考核':'继续第 '+study.data.current+' 课'}<ArrowRight/></button>
  return <aside className="study cold-training" aria-label={title} hidden={hidden} inert={locked}>
    <div className="caption row">
      <h1 tabIndex={-1} ref={titleRef}>{title}</h1>
      {panelMode}
      {goal?.kind!=='done' && pause}
      {(run.result || goal?.kind==='done') && !run.segment && <button className="text" onClick={records}><BookOpen/>课程目录</button>}
      <button className="tool" aria-label="收起侧栏" onClick={close}><X/></button>
    </div>
    {goal && lesson!=='exam' && <div className="goal">
      <div className="course-count">
        <span className="eyebrow">第 0{lesson} 课 · {lessonTitles[lesson]}</span>
        {goal.kind!=='done' && <small>{run.exercise?'单课补练':study.firstGuidance?'当前'+guidance:
          '建议'+recommendGuidance(lesson,study.data,study.coach.repeated)}</small>}
      </div>
      {(warning || study.coachWarning) && <p className="warn" role="status">{warning || study.coachWarning}</p>}
      <h2 aria-live="polite">{goal.title}</h2>
    </div>}
    <div className="settings" ref={scroll}>
      {!goal && principle}
      {!goal && warning && <p role="status" className="warn">{warning}</p>}
      {run.segment ? <SegmentTask study={study} aircraft={aircraft} ready={ready}/> : run.result ? <Review study={study} ready={ready} aircraft={aircraft}/> :
        lesson==='exam' ? <Exam study={study}/> : goal && <>
          <Coach goal={goal} level={level} study={study} guidance={guidance} onGuidance={onGuidance}
            aircraft={aircraft} quiet={quiet} locate={locate} home={home}/>
          {principle}
          {goal.kind==='done' && <SendGuide aircraft="c172" chapter={{1:'1',2:'1',3:'2',4:'3',5:'4'}[lesson]}
            next={lesson===4?'4':lesson===5?'5':undefined}/>}
          {goal.kind==='done' && lesson>=3 && <div className="study-links">
            {lesson===3 && <ContrastLink topic="mfd"/>}
            {lesson===4 && <><ContrastLink topic="start"/><ContrastLink topic="rpm"/></>}
            {lesson===5 && <ContrastLink topic="charge"/>}
          </div>}
          {lesson===1 && <Orientation study={study}/>}
        </>}
      {showPanel && <div className="alternative">
        <button className="text" aria-expanded={controls} onClick={()=>setControls(!controls)}>
          <Keyboard/>操纵面板<ChevronDown/>
        </button>
        {controls && <PanelControls exam={!!run.segment} blind={!!run.segment} p={aircraft.p} send={aircraft.send} group={group}
          onGroup={onGroup} disabled={!ready || aircraft.paused}/>}
      </div>}
      {run.segment && !run.result && <details className="check-list">
        <summary>本段选项<ChevronDown/></summary>
        {retry}
        {resume || !origin && <button className="text" onClick={()=>{location.hash='/courses/'+lesson}}>返回第 {lesson} 课</button>}
      </details>}
    </div>
    <div className="study-actions">
      {run.segment ? <>
        {run.result && retry}
        {run.result ? resume || <button className={solo?'primary':'text'} onClick={()=>{location.hash=origin??'/courses/'+lesson}}>{origin?'回到错题本':'回到课卡'}</button>
          : <button className="primary" disabled={!ready || aircraft.paused} onClick={study.checkSegment}>核对本段</button>}
      </> : run.result ? <>
        {study.tryFifth && <button className="text" disabled={!ready || aircraft.playing} onClick={study.tryFifth}>自己试一次</button>}
        <button className={lesson==='exam' || !run.result.passed?'text':'primary'} disabled={!ready} onClick={()=>request('exam')}>
          {lesson==='exam' ? '重新考核' : '开始独立考核'}<ArrowRight/></button>
      </> :
      exam ? <>
        <button className="text" onClick={()=>request('free')}>退出考核</button>
        <button className="primary" disabled={!ready || aircraft.paused} onClick={()=>request('submit')}>
          <Send/>提交考核</button>
      </> :
      goal?.kind==='done' && run.exercise ? <button className="primary" disabled={!ready}
        onClick={()=>request('exam')}>独立重考<ArrowRight/></button> :
      goal?.kind==='done' ? <>
        {study.canTry && <button className="text" disabled={!ready} onClick={()=>study.finish('practice')}>保存并自己试一次</button>}
        <button className="primary" disabled={!ready} onClick={()=>study.finish()}>{lesson===5 ? '保存并复盘' : '保存并继续'}<ArrowRight/></button>
      </> : <>
        <button className="text" onClick={()=>request('retry')}><RotateCcw/>重练本课</button>
        <button className="text" onClick={records}><BookOpen/>课程目录</button>
      </>}
    </div>
  </aside>
}
