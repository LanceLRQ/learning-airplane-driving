import { getPracticeOrigin } from './practiceOrigin'
import { useC172Principle } from './C172Principle'
import type { Screen } from './assessment'
import { graduationHash, readGraduation } from './graduation'
import { isPilotScene } from './autopilot'
import { isProcScene } from './procedures'
import { isLegScene } from './activeLeg'
import { isPlanScene } from './flightPlan'
import { isWaypointScene } from './waypoint'
import { Component, createRef, useCallback, useMemo, useRef, useState, useEffect, useLayoutEffect, type ReactNode, type RefObject } from 'react'
import { CockpitCanvas } from './CockpitCanvas'
import { useAircraft } from './session'
import { Broadcast } from './Broadcast'
import { useSound } from './sound'
import { AgXToneMapping, PCFShadowMap } from 'three'
import {
  ArrowLeft, ArrowUp, MousePointerClick, Hand, Pointer, Undo2, BookOpen, ChevronDown, CircleHelp, Expand, Eye, EyeOff, Minus, PanelRightOpen, Pause, Plus,
  RotateCcw, ScanSearch, Shrink, Volume2, VolumeX, X
} from 'lucide-react'
import { cue, knowledge } from './coach'
import { groups, items } from './catalog'
import { radioFeedback, controlValue, explain, findDevices, resolveDevice, type Device } from './guide'
import { capability, deviceId } from './devices'
import { isEisScene } from './eis'
import { isDirectScene } from './directTo'
import { isCdiScene } from './cdi'
import { isAltimeterScene } from './altimeter'
import { controls, tuneKnobs, type RadioKnobs } from './parts'
import { diagnosticPanel, readings, isMfdScene, isAvionicsScene, isRadioScene, isEngineScene, type RadioInput, type Command, type Control, type Panel, type Start } from './panel'
import { Cabin } from './Cabin'
import { DisplaySettings, renderScale, useCockpitDisplay } from './CockpitDisplay'
import { Lighting } from './Lighting'
import { Turnaround } from './TurnaroundPanel'
import { beginTurnaround, type Snapshot } from './turnaround'
import { beginContrast, contrastPanel } from './c172Contrast'
import { C172ContrastPanel } from './C172ContrastPanel'
import { beginObservation, type ObservationId } from './diagnosticPractice'
import { Diagnostics, Observation } from './DiagnosticPanel'
import { beginDiagnostic, drillTurn, readReview, submitAttempt, type Review } from './integrationHistory'
import { linkedReviewStep } from './taskBookmark'
import { IntegrationReview } from './IntegrationHistoryPanel'
import { examHash, saveTaskBookmark, type c172ExamRoute, type avionicsDrillRoute } from './taskBookmark'
import { practiceTitle, integrationTitle, turnaroundHash, alternateDiagnostic, diagnosticHash, type DiagnosticId, type ObservationTopic, type C172Contrast, practiceHash, type drillRoute } from './courseRoutes'
import { eye, Seat, useSeat, viewNames, views, type PracticeView, type View } from './Seat'
import { MasterCard } from './MasterCard'
import { Controls } from './Controls'
import { groundRead, groundStep, groundTransition, type GroundRound } from './ground'
import { Probe, type Measurement } from './Probe'
import { useTraining, type ProgressState } from './useTraining'
import type { Course } from './courses'
import { AvionicsExam } from './AvionicsExamPanel'
import { RadioExam } from './RadioExamPanel'
import { GroundExam } from './GroundExamPanel'
import type { SegmentLesson } from './progress'
import { Training, coldExamTitle, segmentTasks } from './Training'
import { Confirm, Records } from './StudyDialogs'
import { timeLabel } from './timeline'
import './study.css'

class LoadBoundary extends Component<{ children: ReactNode; failed:()=>void }> {
  state = { reason: '' }
  static getDerivedStateFromError(error: Error) {
    const message = error.message
    if (message.includes('cockpit.glb')) return { reason: '无法加载座舱模型，请检查 cockpit.glb。' }
    if (message.includes('airfield.hdr')) return { reason: '无法加载环境贴图，请检查 airfield.hdr。' }
    if (/^(检查模型节点|未找到铭牌贴图)/.test(message)) return { reason: message }
    return { reason: '无法创建三维视图，请检查 WebGL 2 和浏览器硬件加速设置。' }
  }
  componentDidCatch() { this.props.failed() }
  render() {
    if (!this.state.reason) return this.props.children
    return <div className="placeholder" role="alert">
      <h2>座舱加载失败</h2>
      <p>{this.state.reason}</p>
      <button className="primary" onClick={() => location.reload()}>重试</button>
    </div>
  }
}

const mainViews = ['home','power','display','lower','console'] as const
const moreViews: View[] = [
  'ignition','breakers','engine','altimeter','mfd','center','pedals','map','copilot','air','overhead','dome','left','right','chair','rear','front'
]
const panels: Partial<Record<View,number>> = {
  home:0, power:0, display:7, lower:3, engine:1, altimeter:7, console:2, pedals:6, mfd:7, overhead:5, dome:5,
  ignition:1, air:5, center:8, map:4
}

function Locator({ seat, closeup, blind }: { seat: Pick<ReturnType<typeof useSeat>,'pose'|'view'|'reset'>; closeup?:boolean; blind?:boolean }) {
  const { pose, reset, view } = seat
  const x = 80 + (eye(pose)[0]-.173)*74, y = 60+pose.z*53
  const width = 42*Math.tan(pose.fov*Math.PI/360)
  return <button className={view==='display' || view==='mfd'?'locator screen-view':'locator'} aria-label={closeup?'视野定位图，返回原视角':'视野定位图，点击回正'} onClick={reset}>
    <svg viewBox="0 0 160 134" fill="none" stroke="#79838d" strokeWidth="1.35">
      <path d="M40 76H6V58L40 52M120 76h34V58l-34-6M41 72V35Q43 9 80 9T119 35V72Q119 121 91 125H69Q41 121 41 72Z"/>
      <path d="M43 28Q80 20 117 28M43 38H117M80 38V68M43 86H117M41 49h-7v25M119 49h7v25"/>
      <path d="M48 27h25v9H48zm39 0h25v9H87z" fill="#667787" fillOpacity=".42"/>
      {[45,82].map(a=><g key={a}>
        <rect x={a+2} y="54" width="29" height="25" rx="6" fill="#34404a"/>
        <path d={`M${a+4} 73h25`}/>
        <rect x={a+4} y="91" width="27" height="20" rx="5" fill="#34404a"/>
      </g>)}
      <g transform={`translate(${x} ${y}) rotate(${-pose.yaw*180/Math.PI})`}>
        <path d={`M0 0L${-width} -36Q0 -44 ${width} -36Z`} stroke="#ffc16b" fill="#ffc16b" fillOpacity=".28"/>
        <circle r="3.8" fill="#ffc16b" stroke="#261504"/>
      </g>
    </svg>
    <span>{blind ? '回正' : view === 'free' ? '自由视角' : viewNames[view]}</span>
  </button>
}

type Props = ProgressState & {segment?:SegmentLesson;coldTask?:Course;paperTask?:ReturnType<typeof c172ExamRoute>;avionicsDrill?:ReturnType<typeof avionicsDrillRoute>;mode:Course|'free'|'ground'|'radio'|'avionics';leave:RefObject<string>;locate?:string
  observation?:ObservationTopic;reviewId?:string;practice?:GroundRound['scene'];workshopPractice?:boolean;turnaround?:boolean;diagnostic?:DiagnosticId;similar?:DiagnosticId;contrast?:C172Contrast;drill?:ReturnType<typeof drillRoute>;bookmark:(hash:string)=>void}

export default function Cockpit(props:Props) {
  const {quality,interrupted,watchViewport}=useCockpitDisplay()
  const viewport=useRef<HTMLElement>(null)
  const bindViewport=useCallback((node:HTMLElement|null)=>{
    viewport.current=node
    return watchViewport(node)
  },[watchViewport])
  const live = useAircraft(interrupted)
  const { p,session,paused,playing } = live
  const [knobs,setKnobs]=useState<RadioKnobs>({})
  const [turn,setTurn]=useState<ReturnType<typeof beginTurnaround>>()
  const [short,setShort]=useState<ReturnType<typeof beginDiagnostic>>()
  const diagnostic=short?.round
  const [contrast,setContrast]=useState<ReturnType<typeof beginContrast>>()
  const [peek,setPeek]=useState(false)
  const [observation,setObservation]=useState<ReturnType<typeof beginObservation>>()
  const [sample,setSample]=useState<number>()
  const exercise=diagnostic || turn || contrast || observation
  const [submitted,setSubmitted]=useState<ReturnType<typeof submitAttempt>>()
  const [historyView,setHistoryView]=useState<{review?:Review;index:number}>()
  const switchWarning = submitted?.warning ? '本轮记录未保存，离开后将无法再查看本轮复盘。'
    : historyView || submitted ? ''
    : turn && live.recorded ? '离开后将丢失本轮未保存的现场。'
    : contrast && !contrast.step().done && (live.recorded || contrast.samples().length) ? '离开后将丢失本轮对照读数和回放。'
    : observation && !observation.result ? '离开后将结束本轮排查，不记成绩。'
    : diagnostic && (live.recorded || diagnostic.before.length) ? '离开后将丢失本轮排查读数和回放。' : ''
  const study = useTraining(live,reset,props,switchWarning)
  const {run,round,radio,avionics,goal,data,frame,request} = study
  const moment=historyView?.review?.frames[historyView.index]
  const [,redraw]=useState(0)
  const exam = study.exam || !!avionics && !avionics.result || !!radio && !radio.result || !!round && !round.result
  const active = run || round || radio || avionics
  const night = data.night
  const review = !!active?.result || !!submitted || !!historyView || !!observation?.result
  const segment=run?.segment
  const hideHelp = !!segment || exam || observation && !observation.hint || !review && (diagnostic && !diagnostic.guided || turn && !turn.flow.guided)
  const state = sample!==undefined && observation ? observation.frames[sample].snapshot : peek && contrast ? contrast.origin : moment?.p ?? frame?.snapshot ?? p
  const {audio,nav1,nav2}=readings(state)
  const [ground,setGround] = useState<GroundRound>()
  const [radioQuiet,setRadioQuiet] = useState(false)
  const [baroQuiet,setBaroQuiet] = useState(true)
  const baroCheck=ground?.scene==='baro-check'
  const [records,setRecords] = useState(false)
  const [marker,setMarker] = useState<string>()
  const {mode:guidance}=study.coach
  const [stepHint,setStepHint]=useState<number>()
  const level=stepHint ?? (guidance==='全程指引'?3:guidance==='提示区域'?2:0)
  const [knobTip,setKnobTip]=useState(false)
  useLayoutEffect(()=>setStepHint(undefined),[goal?.id,run?.id])
  const center = useRef<(()=>void) | null>(null)
  const find = goal?.kind==='find' || !!study.recognitionTask
  const assess = !!study.topic || !!avionics && !review || !!radio && !review || !!round && !review && (!round.drill || round.drill==='reading')
  const home = ()=>{
    if (goal?.kind!=='home') setManual(true)
    seat.reset()
    if (goal?.kind==='home' || study.recognitionTask) study.mark()
  }
  const [yoke,setYoke] = useState(true)
  const [sidebar,setSidebar] = useState(true)
  const [immersive,setImmersive] = useState(false)
  const [immersivePanel,setImmersivePanel] = useState(false)
  const [autoHide,setAutoHide] = useState(false)
  const [manual,setManual] = useState(false)
  const [closeup,setCloseup] = useState<Device>()
  const panelOpen = immersive ? immersivePanel : sidebar
  const expand = useRef<HTMLButtonElement>(null)
  const ask = useRef<HTMLButtonElement>(null)
  const zoom = useRef<HTMLButtonElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const questionRef = useRef<HTMLSelectElement>(null)
  const pause = useRef<HTMLButtonElement>(null)
  const returnTo = useRef<RefObject<HTMLElement|null>>(null)
  useLayoutEffect(()=>{
    if (paused) return
    returnTo.current?.current?.focus({preventScroll:true})
    returnTo.current=null
  },[immersive,panelOpen,closeup,paused,short])
  function showPanel(open:boolean) {
    if (!open) setManual(true)
    if (immersive) setImmersivePanel(open)
    else setSidebar(open)
  }
  useLayoutEffect(()=>{
    if (panelOpen || !run?.startup) return
    if (frame) study.setFrame(undefined)
    if (playing) live.replay()
  },[panelOpen,run?.startup,frame,playing])
  function toggleTraining() {
    returnTo.current=panelOpen?ask:titleRef
    showPanel(!panelOpen)
  }
  function exitImmersive() {
    returnTo.current=expand
    setImmersivePanel(false)
    setImmersive(false)
  }
  function returnFromCloseup() {
    returnTo.current=zoom
    setCloseup(undefined)
  }
  const [scene,setScene] = useState<'loading'|'ready'|'lost'|'failed'>('loading')
  const ready = scene==='ready' && !interrupted
  const sound = useSound(p,!ready || paused || peek || review && !playing,data.sound)
  const {strike}=sound
  const send=useCallback((event:Command)=>{
    const before=session.state()
    session.send(event)
    const after=session.state()
    strike(before,after,event)
    if(before.com!==after.com || before.nav!==after.nav)
      setKnobs(current=>tuneKnobs(current,event,before,after))
  },[session,strike])
  const aircraft={...live,send}
  const holdView=paused && ready && !!p.afcs
  const [opened,setOpened] = useState(false)
  const leave = props.leave
  const notice = segment || observation ? '' : switchWarning ? switchWarning+'确定离开座舱？'
    : historyView || submitted || contrast ? '' : review ? '离开后将无法再查看本轮复盘，已保存的成绩和进度会保留。确定离开座舱？'
    : avionics?.drill ? '离开将结束本轮补练，航电考核成绩会保留。确定离开座舱？'
    : radio?.drill ? '离开将结束本轮补练，无线电考核成绩会保留。确定离开座舱？'
    : round?.drill ? '离开将结束本轮补练，地面考核成绩会保留。确定离开座舱？'
    : exam ? '本轮考核尚未提交，离开后将放弃本轮，不记成绩。确定离开座舱？'
    : run ? '本课尚未保存的操作将丢失，已保存的进度会保留。确定离开座舱？'
    : aircraft.recorded ? '离开后将丢失本轮自由练习的操作和回放。确定离开座舱？' : ''
  useLayoutEffect(()=>{
    leave.current = notice
    return ()=>{leave.current=''}
  },[leave,notice])
  useLayoutEffect(()=>{
    if (!ready || paused || opened) return
    setOpened(true)
    const {mode,practice,drill}=props
    if (props.segment) study.startSegment(props.segment)
    else if (props.reviewId) {
      const attempt=readReview(props.reviewId)
      if(attempt) saveTaskBookmark('c172','#/cockpit/review/'+props.reviewId,'复盘 · '+integrationTitle(attempt.id))
      showHistory(attempt)
    }
    else if (props.observation) startObservation(`${props.observation}-${crypto.getRandomValues(new Uint8Array(1))[0]&1?'b':'a'}`)
    else if (props.turnaround) startTurn()
    else if (props.contrast) startContrast(props.contrast)
    else if (props.similar) startDiagnostic(alternateDiagnostic(props.similar),[],props.similar)
    else if (props.diagnostic) startDiagnostic(props.diagnostic)
    else if (practice) reset(practice)
    else if (drill?.kind==='cold') study.repeatLesson(drill.target)
    else if (drill?.kind==='ground') study.startGround(drill.paper,drill.target)
    else if (drill?.kind==='radio') study.startRadio(drill.paper,drill.target)
    else if (props.avionicsDrill) study.startAvionics(props.avionicsDrill.paper,props.avionicsDrill.target)
    else if (props.paperTask?.group==='ground') study.startGround(props.paperTask.paper)
    else if (props.paperTask?.group==='radio') study.startRadio(props.paperTask.paper)
    else if (props.paperTask?.group==='avionics') study.startAvionics(props.paperTask.paper)
    else if (props.coldTask) request(props.coldTask,()=>history.back())
    else if (mode!=='free') request(mode,()=>history.back())
  },[ready,paused,opened])
  const examRound=round ?? radio ?? avionics
  const directTask=!!(props.segment || props.observation || props.coldTask || props.reviewId || props.turnaround || props.practice || props.drill || props.avionicsDrill || props.paperTask || props.diagnostic || props.similar || props.contrast)
  // 原地换组只替换书签，不重建三维座舱。离开带练后不再保留过期起点。
  useLayoutEffect(()=>{
    if (!opened || study.pending) return
    if (segment?.fromLesson) return props.bookmark('#/cockpit/segment/'+segment.lesson)
    if (!directTask || observation || contrast || historyView || run?.exercise) return
    if (examRound) {
      const {paper,drill}=examRound
      return props.bookmark(drill?'#/cockpit/drill/'+paper+'/'+drill:examHash('c172',paper))
    }
    if (run && (run.lesson==='exam'||props.coldTask||props.segment)) return props.bookmark('#/cockpit/c172/cold/'+run.lesson)
    if (turn) return props.bookmark(turnaroundHash+(props.workshopPractice && turn.flow.guided?'/practice':''))
    if (short?.retryFrom) return props.bookmark(diagnosticHash(short.retryFrom)+'/similar')
    if (diagnostic) return props.bookmark(diagnosticHash(diagnostic.id)+(props.workshopPractice && short.drill?'/practice':''))
    props.bookmark(ground?practiceHash(ground.scene):'#/cockpit')
  },[opened,directTask,ground?.scene,examRound?.paper,examRound?.drill,run?.lesson,!!run?.exercise,diagnostic?.id,short?.retryFrom,short?.drill,!!contrast,turn?.flow.guided,!!historyView,!!observation])
  const [measuring,setMeasuring] = useState(false)
  const [report,setReport] = useState<Measurement | string | null>(null)
  const [group,setGroup] = useState(0)
  const [selected,setDevice] = useState<Device>()
  const [inspecting,setInspecting] = useState(false)
  const [cardView,setCardView] = useState<{origin:PracticeView;previous?:PracticeView;meter?:Device}>()
  const showMarker = !!goal && level>=3
  const following = showMarker && guidance==='全程指引'
  const hint = ground && !playing ? groundStep(ground,p) : undefined
  const navFind=ground?.navFind
  const drill=round?.drill && round.drill!=='reading' ? explain(round.drill) : undefined
  const practiceTarget=drill ?? hint?.target
  const showHint = practiceTarget && marker && marker===(round?.drill ?? hint?.title)
  const target = showMarker ? goal.target : showHint ? practiceTarget : cardView?.meter ?? selected
  const action = showMarker && level===4 ? cue(goal,p) : undefined
  const device = !closeup && target && !(playing && target.readout) ? resolveDevice(target,p) : undefined
  // DOM 先于三维帧切到下一步，旧帧不能把新目标标在上一个控件上。
  const pin = useMemo(()=>createRef<HTMLDivElement>(),[goal?.id,device?.mark])
  const knob=useRef<HTMLSpanElement>(null)
  const [hover,setHover] = useState<Control>()
  const [acted,setActed] = useState<Control|RadioInput>()
  const help = useRef<HTMLDialogElement>(null)
  const more = useRef<HTMLDivElement>(null)
  const seat = useSeat(paused && !holdView || !!closeup,()=>{
    input.cancel()
    if(knob.current) knob.current.hidden=true
  },home)
  // 近看只替换当前画面的眼点，原来的转头角度和前倾量留在 seat。
  const sight = closeup?.view ? {pose:views[closeup.view],view:closeup.view} : seat
  useLayoutEffect(()=>{
    if (seat.view==='free') setManual(true)
  },[seat.view])
  useLayoutEffect(()=>{
    if(knob.current) knob.current.hidden=true
  },[seat.pose])
  const camera=useRef<PracticeView>({view:'home',yoke:true})
  useLayoutEffect(()=>{
    camera.current={view:seat.view,yoke,pose:seat.view==='free' || seat.pose!==views[seat.view]?seat.pose:undefined}
  },[seat.view,seat.pose,yoke])
  const beforeFrame=useRef<Pick<typeof seat,'pose'|'view'>>(undefined)
  useLayoutEffect(()=>{
    if (!frame?.snapshot.afcs) {
      if (beforeFrame.current && avionics?.result) {
        const {view,pose}=beforeFrame.current
        seat.setPose(view==='free'?pose:views[view],view)
      }
      beforeFrame.current=undefined
      return
    }
    beforeFrame.current ??= {pose:seat.pose,view:seat.view}
    const event=avionics?.moments.find(m=>m===frame)
    const input=event?.input
    // 右框也能改变左屏模式和预选。仅右屏读数和页面操作需要看右屏。
    const right=event?.pick?.screen==='mfd' || (input?.type==='FMS' || input?.type==='EIS') && input.screen==='mfd'
    seat.focus(right?'mfd':'display')
  },[frame])
  const loaded = useCallback((available:boolean) => {
    setScene(available ? 'ready' : 'lost')
  },[])
  const done = useCallback((r: Measurement | string) => {
    setReport(r)
    setMeasuring(false)
  }, [])

  const operate = useCallback((event:Command) => {
    setKnobTip(false)
    send(event)
    if (event.type==='DISC' || event.type==='AFCS' || event.type==='EIS' || event.type==='XPDR' || event.type==='FMS' || event.type==='PFD' || event.type==='CRS' || event.type==='HDG') {
      setDevice(undefined)
      setHover(undefined)
      setActed(undefined)
      setGroup(event.type==='DISC' || event.type==='AFCS' || isProcScene(aircraft.start) || isLegScene(aircraft.start) || isPlanScene(aircraft.start) || isDirectScene(aircraft.start) || isWaypointScene(aircraft.start) || event.type==='EIS' || event.type==='PFD' || event.type==='CRS' || event.type==='HDG' || event.type==='FMS' && event.screen==='mfd'?7:8)
    }
    if (event.type === 'SET' || event.type==='COM' || event.type==='NAV') {
      const id=event.type==='SET'?event.id:event.type
      setActed(event.type==='SET'?id:event)
      setDevice(d=>d?.controls?.includes(id) ? d : undefined)
      setGroup(groups.findIndex(g=>g.ids.includes(id)))
    }
  },[send,aircraft.start])
  const input = useMemo(() => controls(operate), [operate])
  function inspect(enabled:boolean) {
    if (enabled) principle.close()
    input.cancel()
    setSidebar(true)
    setMarker(undefined)
    setInspecting(enabled)
    setActed(undefined)
    setHover(undefined)
  }
  function closeCard(keepSelection=false) {
    if (cardView) {
      restoreView(cardView.origin)
      setCardView(undefined)
      if(!keepSelection || selected?.node==='Alt' || selected?.node==='Bat') setDevice(undefined)
    }
    setInspecting(false)
  }
  function select(device?:Device,hit=false) {
    if(hit && !device) return
    setMarker(undefined)
    setDevice(device)
    setHover(undefined)
    if (!device && cardView) return closeCard()
    const readonly=inspecting || !!props.locate || device?.node==='Alt' || device?.node==='Bat'
    if (!active && !exercise && device && (readonly || !ground)) {
      if(readonly) inspect(true)
      const showYoke=!readonly && device.node?.includes('Yoke')
      if(showYoke) setYoke(true)
      const origin=cardView?.origin ?? (showYoke?{...camera.current,yoke:true}:camera.current)
      setCardView({origin,previous:hit ? cardView?.previous : seat.view==='home' ? undefined : camera.current})
      if (!hit) seat.reset()
      return
    }
    if (cardView) closeCard()
    if (hit) return
    if (device?.node?.includes('Yoke')) setYoke(true)
    if (device?.view) seat.focus(resolveDevice(device,p).view!)
  }
  const [locator,sourcePaper]=props.locate?.split('?paper=')??[]
  // 打开原理会收起定位卡，仍按来源卷解读，换控件或进入练习后退出。
  const fromPaper=!ground && !active && !exercise && (!selected || encodeURIComponent(selected.name)===locator) &&
    (sourcePaper==='comA'||sourcePaper==='comB'||sourcePaper==='altB')?sourcePaper:undefined
  useLayoutEffect(()=>{
    if (!locator || props.mode!=='free') return
    const target=findDevices('').find(d=>d.view && (encodeURIComponent(d.name)===locator || deviceId(d)===locator))
    if (target) select(target)
  },[props.locate])
  const focus = (view:View,fromCoach=false) => {
    if (!fromCoach) setManual(true)
    if (!inspecting) {setDevice(undefined);setCardView(undefined)}
    setHover(undefined)
    seat.focus(view)
    if (panels[view] !== undefined) setGroup(panels[view])
    more.current?.hidePopover()
  }
  function startTurn(saved?:Snapshot) {
    reset('cold')
    const lesson=beginTurnaround(aircraft.session,saved,()=>redraw(n=>n+1),()=>camera.current)
    if(!saved && props.workshopPractice && !submitted) lesson.act({type:'guide'})
    else if(!saved) saveTaskBookmark('c172',turnaroundHash,'地面综合练习')
    setTurn(lesson)
  }
  function startContrast(route:C172Contrast) {
    const {start,state}=contrastPanel(route)
    reset(start,state,false,true)
    setContrast(beginContrast(session,route))
    seat.focus(route.key==='mfd' || route.key==='charge'?'mfd':'display')
  }
  function startObservation(id:ObservationId,startNow=false) {
    const mfd=id.startsWith('mfd')
    const waiting=mfd && !startNow
    if (waiting) {
      reset('cold')
      session.freeze()
    } else {
      const {start,state}=diagnosticPanel(id)
      reset(start,state,false,true)
    }
    setObservation(beginObservation(session,id,waiting))
    seat.focus(mfd?'mfd':'display')
    setGroup(mfd?0:8)
  }
  function startDiagnostic(id:DiagnosticId,events?:Review['events'],retryFrom?:DiagnosticId) {
    const {start,state}=diagnosticPanel(id)
    reset(start,state,false,true)
    if(props.workshopPractice && !submitted) events??=[]
    if(!events) {
      if(submitted || historyView) returnTo.current=questionRef
      saveTaskBookmark('c172',diagnosticHash(id),integrationTitle(id))
    }
    const lesson=beginDiagnostic(aircraft.session,id,()=>redraw(n=>n+1),()=>camera.current)
    if (events) lesson.practice(events,retryFrom)
    setShort(lesson)
    seat.focus(id.startsWith('mfd')?'mfd':'display')
    setGroup(id.startsWith('mfd')?0:id.startsWith('com2')?8:7)
  }
  function submit() {
    setDevice(undefined)
    setInspecting(false)
    aircraft.session.release()
    if (turn) {
      turn.act({type:'submit'})
      setSubmitted(submitAttempt('turnaround',turn.snapshot().events))
    } else if (short) {
      short.act({type:'submit'})
      aircraft.session.freeze()
      setSubmitted(submitAttempt(short.round.id,short.events,short.retryFrom))
    }
  }
  function restoreView(view?:PracticeView) {
    if (!view) return
    setYoke(view.yoke)
    seat.setPose(view.pose ?? views[view.view as View],view.view)
  }
  function showHistory(review=submitted?.review,index=review&&props.reviewId?(linkedReviewStep(location.hash,review.frames.length-1)??review.first):review?.first??0) {
    aircraft.session.freeze()
    setHistoryView({review,index})
    const view=review?.frames[index]?.camera
    if (view) restoreView(view)
    else seat.reset()
  }
  function repeat(practice:boolean) {
    const review=historyView!.review!
    const index=historyView!.index
    if (!practice && review.retryFrom) return startDiagnostic(review.retryFrom)
    if (review.id==='turnaround') startTurn(practice?drillTurn(review,index):undefined)
    else startDiagnostic(review.id,practice?moment?.restart?[]:review.events.slice(0,index+1):undefined,review.retryFrom)
    if (practice && !moment?.restart) restoreView(moment?.camera)
  }
  function reset(start:Start,checkpoint?:Panel,readOnly=false,standalone=false) {
    principle.close()
    input.cancel()
    aircraft.reset(start,checkpoint)
    setKnobs({})
    setKnobTip(false)
    setTurn(undefined)
    setHistoryView(undefined)
    setSubmitted(undefined)
    setShort(undefined)
    setObservation(undefined)
    setSample(undefined)
    setContrast(undefined)
    setPeek(false)
    if (standalone || start==='powered' || start==='cold' || checkpoint && (isAvionicsScene(start) || isPilotScene(start))) setGround(undefined)
    else {
      if (start==='baro-check') setBaroQuiet(true)
      else saveTaskBookmark('c172',practiceHash(start),practiceTitle(start))
      setGround({scene:start,picks:[],navFind:start==='nav'?0:undefined})
      aircraft.session.listen((_,before,after,input)=>{
        if (input) setMarker(undefined)
        setGround(round=>round && groundTransition(round,before,after,input))
      })
    }
    setMarker(undefined)
    setSidebar(true)
    setImmersive(false)
    setImmersivePanel(false)
    setManual(false)
    setCloseup(undefined)
    setCardView(undefined)
    setInspecting(readOnly)
    setYoke(true)
    setDevice(undefined)
    const radioStart=isPilotScene(start) || isAvionicsScene(start) || isRadioScene(start) || start==='powered' && !!checkpoint
    setGroup(isPilotScene(start) || isProcScene(start) || isLegScene(start) || isPlanScene(start) || isDirectScene(start) || isWaypointScene(start) || isEisScene(start) || isMfdScene(start) || isAltimeterScene(start) || isCdiScene(start)?7:radioStart?8:start==='lights'?3:start==='configuration' || isEngineScene(start)?1:0)
    setActed(undefined)
    setHover(undefined)
    seat.focus(isMfdScene(start) || start==='proc' || start==='fpl-alt' || start==='direct-alt' || start==='waypoint-alt'?'mfd':start==='monitor' || start==='transmit'?'center':radioStart?'display':start==='configuration'?'engine':start==='lights'?'power':start==='mfd-boot'?'mfd':start==='standby'?'display':'home')
  }
  function locate(move:boolean,next:number) {
    setStepHint(next)
    if (!move || !goal?.target) return
    const {view} = resolveDevice(goal.target,p)
    if (view) focus(view,true)
  }
  function locatePractice() {
    if (round?.drill==='reading') return focus(round.paper==='stop' || round.paper==='reserve'?'display':'mfd')
    const id=round?.drill ?? hint?.title
    if (!practiceTarget?.view || !id) return
    inspect(false)
    setDevice(undefined)
    setMarker(id)
    const control=practiceTarget.controls?.[0]
    if ((drill || ground?.scene==='configuration' || ground && (isRadioScene(ground.scene) || isAvionicsScene(ground.scene))) && control) setGroup(groups.findIndex(g=>g.ids.includes(control)))
    if (!control && ground && isAvionicsScene(ground.scene) && practiceTarget.view==='display') setGroup(isProcScene(ground.scene) || isLegScene(ground.scene) || isPlanScene(ground.scene) || isDirectScene(ground.scene) || isWaypointScene(ground.scene) || isEisScene(ground.scene) || isAltimeterScene(ground.scene) || isCdiScene(ground.scene)?7:8)
    if (ground && (isProcScene(ground.scene) || isLegScene(ground.scene) || isPlanScene(ground.scene) || isDirectScene(ground.scene) || isWaypointScene(ground.scene) || isEisScene(ground.scene) || isMfdScene(ground.scene)) && practiceTarget.view==='mfd') setGroup(7)
    if (practiceTarget.node==='Yoke') setYoke(true)
    seat.focus(practiceTarget.view)
  }
  const holding=p.controls.Key===4 || p.controls.Standby===-1
  const lessonView = following && sidebar && !immersive && !manual && !paused && !study.pending && !records ? device?.view : undefined
  // 持续拖动、按住点火或测试开关时保留当前视角，待松手后再跟到下一步。
  useLayoutEffect(()=>{
    if (!lessonView || holding) return
    const move=()=>seat.focus(lessonView)
    if (!input.dragging()) { move(); return }
    window.addEventListener('pointerup',move,{once:true})
    return ()=>window.removeEventListener('pointerup',move)
  },[lessonView,goal?.id,input,holding])
  useEffect(()=>{
    if (!marker) return
    const timer = window.setTimeout(()=>setMarker(undefined),6500)
    return ()=>window.clearTimeout(timer)
  },[marker])
  useLayoutEffect(()=>{
    if (study.pending || records || review) input.cancel()
  },[study.pending,records,review,input])
  useLayoutEffect(()=>{
    if (goal?.kind==='done') aircraft.session.release()
  },[goal?.kind,aircraft.session])
  useEffect(()=>{
    if (!acted) return
    const timer = setTimeout(()=>setActed(undefined),2400)
    return ()=>clearTimeout(timer)
  },[acted,p.controls])
  useEffect(()=>{
    function escape(e:KeyboardEvent) {
      if (e.key !== 'Escape' || paused || holding || input.dragging() || document.querySelector('dialog[open], :popover-open')) return
      if (closeup) return returnFromCloseup()
      if (immersivePanel || !review && document.activeElement?.closest('.cold-training')) return toggleTraining()
      if (immersive) return exitImmersive()
      closeCard()
    }
    window.addEventListener('keydown',escape)
    return ()=>window.removeEventListener('keydown',escape)
  },[cardView,closeup,immersive,immersivePanel,panelOpen,review,paused,holding,input])
  const teachKnob=!baroCheck && !observation && !closeup && !peek && !hideHelp && !review && !immersive && !inspecting && !radioQuiet && !study.coach.skip && !measuring && !playing
  const current = !historyView && !exercise && !isCdiScene(aircraft.start) && !p.altimeter.sample && !exam && !review && !find && !assess && (acted ?? hover)
  const label = current && (typeof current==='object' ? radioFeedback(current,p) :
    items[current].name+' · '+items[current].mark+'  '+controlValue(current,p))
  const extra = moreViews.find(id=>id === seat.view)

  const principle=useC172Principle({
    p:state,start:aircraft.start,device:selected ?? goal?.target,frame,
    communication:radio?.paper==='comA'||radio?.paper==='comB'?radio.paper:fromPaper==='altB'?undefined:fromPaper,
    enabled:!baroCheck && sidebar && !closeup && !peek && !hideHelp && !immersive && !measuring && !find && navFind===undefined &&
      (review || !diagnostic || !!diagnostic.hint) &&
      !(ground && radioQuiet && (isPilotScene(ground.scene) || isRadioScene(ground.scene) || isAvionicsScene(ground.scene))),
    replay:playing,review,exitCard:()=>{closeCard();setDevice(undefined)},focus,
    reset:active || historyView || exercise || playing ? undefined : reset
  })
  const readScreen:((screen:Screen,row:number)=>void)|undefined=turn?(screen,row)=>{
    setSidebar(true)
    setDevice(undefined)
    turn.act({type:'read',screen,row})
  }:contrast?(screen,row)=>{
    setSidebar(true)
    setDevice(undefined)
    contrast.point(row,screen)
    redraw(n=>n+1)
  }:observation?(screen,row)=>{
    setSidebar(true)
    setDevice(undefined)
    observation.point(row,screen)
    redraw(n=>n+1)
  }:diagnostic?(screen,row)=>{
    setSidebar(true)
    setDevice(undefined)
    short.act({type:'read',row,screen})
  }:assess ? avionics ? study.takeAvionics : radio ? study.takeRadio : round ? study.readGround : study.read : ground ? (screen,row)=>{
    setMarker(undefined)
    setDevice(undefined)
    setSidebar(true)
    setGround(groundRead(ground,p,screen,row,aircraft.session.elapsed()))
  } : undefined

  const reviewedPaper=review && (run?.lesson==='exam'?'cold':examRound?.paper ?? historyView?.review?.id ?? submitted?.review.id)
  const graduationReturn=useMemo(()=>{
    if (!reviewedPaper) return false
    const report=readGraduation('c172')
    return !!report.started && report.sections.some(section=>section.paper===reviewedPaper)
  },[reviewedPaper])
  const warning=study.warning || goal && study.coachWarning
  const pauseLabel=exam?'暂停考核':'暂停练习'
  const pauseButton=run && !review && <button ref={pause} className="tool" title={pauseLabel} aria-label={pauseLabel}
    disabled={!ready} onClick={()=>{returnTo.current=pause;aircraft.pause()}}><Pause/></button>
  const origin=getPracticeOrigin(location.hash)
  const academy=history.state?.fromAcademy
  const back = origin ? <button className="brand" onClick={()=>{location.hash=origin}}>
    <ArrowLeft/>返回原错项
  </button> : academy ? <button className="brand" onClick={()=>history.back()}>
    <ArrowLeft/>返回{academy.path}
  </button> : observation ? <button className="brand" onClick={()=>{location.hash='/courses/integrated/'+observation.topic}}>
    <ArrowLeft/>返回排查目录
  </button> : <button className="brand" aria-label="返回学习首页" title="返回学习首页" onClick={()=>{
    if (notice && !window.confirm(notice)) return
    leave.current = ''
    location.hash = '/'
  }}>
    <ArrowLeft/><img src="/wing.svg" alt=""/>左座课堂
    <span className="model">Cessna 172 · G1000</span>
  </button>
  return <div className={'app'+(night?' night':'')+(immersive?' immersive':'')}>
    <header inert={paused || !!closeup}>
      {paused ? <div/> : back}
      <nav aria-label="学习模式">
        {segment ? <>
          <button aria-pressed={panelOpen} onClick={()=>{if (!panelOpen) toggleTraining()}}>{review?'本轮复盘':'本段任务'}</button>
          {review && !origin && <button onClick={()=>{location.hash='/courses/'+segment.lesson}}>返回第 {segment.lesson} 课</button>}
          <button onClick={()=>request('exam')}>独立考核</button>
        </> : <>
        {graduationReturn && <button onClick={()=>{location.hash=graduationHash('c172')}}>返回毕业报告</button>}
        <button aria-pressed={!active && !historyView && !exercise} disabled={!ready} onClick={()=>{
          if (active || historyView || exercise) return request('inspect')
          inspect(true)
        }}>认识座舱</button>
        <button aria-pressed={!!goal} disabled={!ready || measuring} onClick={()=>{
          if (goal) return setSidebar(true)
          request(data.current)
        }}>跟随教练</button>
        <button aria-pressed={!!run && (exam || review)} disabled={!ready || measuring} onClick={()=>{
          if (run && (exam || review)) return setSidebar(true)
          request('exam')
        }}>{run && review ? '本轮复盘' : '独立考核'}</button>
        <button aria-pressed={!!round} disabled={!ready || measuring} onClick={()=>{
          if (round) return setSidebar(true)
          request('ground')
        }}>地面考核</button>
        <button aria-pressed={!!radio} disabled={!ready || measuring} onClick={()=>{
          if (radio) return setSidebar(true)
          request('radio')
        }}>无线电考核</button>
        <button aria-pressed={!!avionics} disabled={!ready || measuring} onClick={()=>{
          if (avionics) return setSidebar(true)
          request('avionics')
        }}>航电考核</button>
        <button disabled={exam || measuring || props.mode!=='free' && scene==='loading'} onClick={()=>setRecords(true)}><BookOpen/>学习记录</button>
        </>}
      </nav>
      <div className="tools">
        <DisplaySettings saveNight={night=>study.save({...data,night})}/>
        <button className="tool" title={!sound.available ? '浏览器不支持声音' : sound.enabled ? '静音' : '开启声音'}
          disabled={!sound.available} aria-label="声音" aria-pressed={sound.enabled} onClick={()=>{
              study.save({...data,sound:!sound.enabled})
            }}>
          {sound.enabled ? <Volume2/> : <VolumeX/>}
        </button>
        {!hideHelp && <button className="tool" title="操作说明" aria-label="操作说明" onClick={()=>help.current?.showModal()}><CircleHelp/></button>}
        <button ref={expand} className="tool" title="沉浸视图" aria-label="沉浸视图" onClick={()=>{closeCard();setManual(true);setImmersive(true)}}><Expand/></button>
      </div>
    </header>
    <main inert={paused && !holdView} className={study.pending==='avionics' || study.pending==='exam' || study.pending==='radio' || study.pending==='ground'?'awaiting-exam':undefined}>
      <div className="viewport">
        <section ref={bindViewport} aria-label="左座视区" {...(closeup ? {tabIndex:0} : seat.bind)}
          onPointerUpCapture={e=>{
            // 等实物松手后再扩展画布，转头和操作视角工具时保留侧栏。
            if (goal && autoHide && panelOpen && !closeup && e.button===0 && !seat.look.current &&
              e.target instanceof HTMLCanvasElement && (find || assess || input.dragging())) showPanel(false)
          }}
          onKeyDown={e=>{
            if (closeup || e.target!==e.currentTarget) return
            if (e.key==='Enter' && !e.repeat && (assess || find || inspecting || ground || exercise || principle.read)) {
              center.current?.()
              if (goal && autoHide) showPanel(false)
            }
          }}>
          <LoadBoundary failed={()=>setScene('failed')}>
              <CockpitCanvas night={night} shadows="percentage" dpr={renderScale[quality].dpr} frameloop={measuring ? 'always' : 'demand'}
                gl={{ antialias:true, powerPreference:'high-performance' }}
                camera={{position:[0,0,0],near:.007,far:30,fov:58}}
                onCreated={({gl})=>{
                  gl.toneMapping = AgXToneMapping
                  gl.toneMappingExposure = 1.12
                  gl.shadowMap.type = PCFShadowMap
                  gl.shadowMap.autoUpdate = false
                }}
                fallback={<div className="placeholder">此浏览器需要启用 WebGL 2。</div>}>
                <Lighting night={night} p={state}/>
                <Seat pose={sight.pose}/>
                <Cabin p={state} knobs={knobs} recorded={aircraft.recorded} night={night} input={input} ready={loaded} yoke={yoke} look={seat.look}
                  device={device} guiding={!!goal || !!showHint || !!diagnostic?.hint || !!observation?.hint} center={center} readStandby={!!turn}
                  read={principle.read ? (screen,row)=>{
                    principle.read?.(screen,row)
                    readScreen?.(screen,row)
                  } : readScreen}
                  inspect={(diagnostic || contrast || observation) && inspecting?device=>{
                    setDevice(undefined)
                    const controls=device?.controls
                    const id=controls?.length===1?controls[0]:undefined
                    setInspecting(false)
                    setSidebar(true)
                    if(observation) {observation.point(id);redraw(n=>n+1)}
                    else if(contrast) contrast.point(id)
                    else short?.act({type:'identify',target:id==='Bat' || id==='Bus2' || id==='Listen2'?id:null})
                  }:find ? study.find : inspecting ? d=>select(d,true) : ground && navFind!==undefined ? d=>{
                    setMarker(undefined)
                    const correct=d && d.name===hint?.target?.name
                    setGround(correct?{...ground,navFind:navFind===0?1:navFind===1?2:undefined,message:undefined}:
                      {...ground,message:(d?'这是'+d.name+'。':'')+'再看一下铭牌和位置。'})
                  }:undefined}
                  recognize={active || exercise ? undefined : d=>{setMarker(undefined);setDevice(d);setActed(undefined);setHover(undefined);setSidebar(true)}}
                  firstKnob={teachKnob && !study.coach.knob ? ()=>{
                    study.updateCoach({knob:true})
                    setKnobTip(true)
                  } : undefined}
                  pin={pin} knob={knob} hover={setHover} locked={!!closeup || !!observation?.waiting || peek || playing || paused || review || goal?.kind==='home' || goal?.kind==='done'}/>
                {measuring && <Probe done={done}/>}
              </CockpitCanvas>
          </LoadBoundary>
          <span ref={knob} className="knob-layer" hidden aria-hidden="true"/>
          {teachKnob && knobTip && <div className="knob-tip inline">
            按住左键上下拖动，就能转动旋钮。
            <button className="tool" aria-label="跳过旋钮介绍" onClick={()=>setKnobTip(false)}><X/></button>
          </div>}
          {device && <div key={(goal?.id ?? '')+device.mark} ref={pin} className={goal || showHint || diagnostic?.hint || observation?.hint?'pin teaching':'pin'} aria-hidden="true" hidden>
            <span>{action?.label ?? (goal || showHint || diagnostic?.hint || observation?.hint?device.mark:device.no)}</span>
            {action && <i className={'gesture '+action.gesture}>
              {action.gesture==='check'?<Eye/>:action.gesture==='back'?<Undo2/>:action.gesture==='release'?<Hand/>:
                action.gesture==='hold'?<Pointer/>:action.gesture==='tap'?<MousePointerClick/>:<ArrowUp/>}
            </i>}
          </div>}
          {!closeup && !historyView && (exercise || assess || find || inspecting || navFind!==undefined || ground && isAvionicsScene(ground.scene) || hint?.screen) && <div className="reticle" aria-hidden="true"/>}
          {ready && sight.view !== 'home' && <Locator blind={!!study.recognitionTask} closeup={!!closeup} seat={{...sight,reset:closeup?returnFromCloseup:home}}/>}
          {run && (segment || exam || review) && !panelOpen && <div className="lesson-strip" role="group" aria-label={review?'只读复盘':segment?'本段任务':'考核任务'}>
            <div>
              <strong aria-live="polite">{review?'本轮复盘':segment?study.recognitionTask?.title ?? segmentTasks[segment.lesson].title:coldExamTitle}</strong>
              {segment && !review && <small>{segment.helped?'已求助 · ':''}本轮自检，不计成绩</small>}
              {warning && <small role="status">{warning}</small>}
            </div>
            <button ref={ask} className="text" onClick={toggleTraining}>{review?'查看复盘':study.recognitionTask?'辨认与求助':segment?'判读与求助':'作答与交卷'}</button>
            {segment && !review && <button className="text" disabled={!ready || paused} onClick={()=>{study.checkSegment();toggleTraining()}}>核对本段</button>}
            {pauseButton}
          </div>}
          {goal && (closeup || goal.target?.view || !panelOpen) && <div role="group" aria-label={panelOpen?'只读近看':'本步目标'} className="lesson-strip">
            {!panelOpen && <div aria-live="polite">
              <strong>{goal.title}</strong>
              {study.picked && <small>{study.picked}</small>}
              {warning && <small role="status">{warning}</small>}
            </div>}
            {closeup && <span>只读 · {closeup.mark} · {knowledge(closeup,p).value}</span>}
            {(closeup || goal.target?.view) && <button className="text" ref={zoom} disabled={holding} onClick={()=>{
              if (closeup) return returnFromCloseup()
              setManual(true)
              setCloseup(resolveDevice(goal.target!,p))
            }}>{closeup?<><Undo2/>返回原视角</>:<><ScanSearch/>只读放大</>}</button>}
            {!panelOpen && !closeup && <>
              {goal.kind==='home' && <button className="text" onClick={home}>回到驾驶位</button>}
              {goal.kind==='confirm' && <button className="text" onClick={study.mark}>已核对</button>}
              <button className="text" ref={ask} onClick={toggleTraining}>
                <CircleHelp/>{goal.kind==='done'?'查看小结':goal.kind==='answer'?'作答与求助':'求助'}
              </button>
              {pauseButton}
            </>}
          </div>}
          {immersive && <button className="exit tool" autoFocus hidden={!!closeup} onClick={exitImmersive} aria-label="退出沉浸视图"><Shrink/></button>}
          {!closeup && label && (acted || !immersive) && <output className="notice">{label}</output>}
          {immersive && !active && !playing && device && !acted && capability(device,p.afcs)==='仅辨认' &&
            <output className="notice">{device.mark} · {device.name} · 仅辨认　{device.note}</output>}
          {frame && <button className="replay" onClick={()=>study.setFrame(undefined)}>
            只读 · {timeLabel(frame.at)} · {segment?'返回核对时刻':avionics || run?.lesson==='exam' ? '返回交卷时刻' : '返回结课时刻'}</button>}
          {holdView && <button className="replay" autoFocus aria-label="继续练习" onClick={aircraft.resume}>
            暂停于 {timeLabel(aircraft.session.elapsed())} · 继续练习</button>}
          {playing && <button className="replay" onClick={aircraft.replay}>正在回放 · 只读 · 停止</button>}
        </section>
        <footer inert={!!closeup}>
          <div role="group" className="views" aria-label="预设视角">
            {mainViews.map(id=><button key={id} aria-pressed={seat.view === id} onClick={()=>id==='home' ? home() : focus(id)}>
              {id === 'display' ? 'G1000' : viewNames[id]}
            </button>)}
            <button aria-label="更多视角" popoverTarget="views" aria-pressed={!!extra}>
              {extra ? viewNames[extra] : '更多视角'}<ChevronDown/>
            </button>
            <div popover="auto" id="views" ref={more}>
              {moreViews.map(id=><button key={id} aria-pressed={seat.view === id} onClick={()=>focus(id)}>
                {viewNames[id]}
              </button>)}
            </div>
          </div>
          <div className="tools">
            {!active && !historyView && !exercise && <button className="text identify" aria-pressed={inspecting} disabled={!ready || playing}
              onClick={()=>cardView && inspecting ? closeCard(true) : inspect(!inspecting)}><ScanSearch/>{inspecting ? '返回操作' : '辨认控件'}</button>}
            <div className="zoom">
              <button className="tool" title="后退" aria-label="后退" onClick={()=>seat.lean(-.22)}><Minus/></button>
              <button className="text" onClick={()=>seat.lean(.22)}>前倾<Plus/></button>
            </div>
            <button className="text" onClick={()=>focus('pedals')}>下探</button>
            <button className="text" onClick={()=>setYoke(!yoke)}>
              {yoke ? <EyeOff/> : <Eye/>}{yoke ? '隐藏驾驶盘' : '显示驾驶盘'}
            </button>
            <button className="text" onClick={home}><RotateCcw/>回正</button>
            {!sidebar && <button className="text" onClick={run?toggleTraining:()=>setSidebar(true)}><PanelRightOpen/>展开侧栏</button>}
          </div>
        </footer>
      </div>
      {run && (segment || goal || sidebar || immersivePanel) && <Training origin={origin} principle={principle.panel} key={run.id} study={study} aircraft={aircraft} ready={ready}
        hidden={!panelOpen} locked={!!closeup} titleRef={titleRef} pause={panelOpen && pauseButton}
        panelMode={goal && <select aria-label="侧栏显示" value={autoHide?'实操时收起':'固定侧栏'}
          onChange={e=>{
            const hide=e.target.value==='实操时收起'
            if (hide) setManual(true)
            setAutoHide(hide)
          }}>
          <option>固定侧栏</option><option>实操时收起</option>
        </select>}
        group={group} onGroup={setGroup} close={toggleTraining} home={home}
        records={()=>setRecords(true)} locate={locate}
        guidance={guidance} level={level} onGuidance={(mode,returnToSeat)=>{
          setManual(false)
          study.updateCoach({mode})
          setStepHint(undefined)
          if (returnToSeat) viewport.current?.focus({preventScroll:true})
        }}
        quiet={!ready || paused || records || !!study.pending || !panelOpen || !!closeup}/>}
      {sidebar && round && <GroundExam principle={principle.panel} study={study} round={round} aircraft={aircraft} ready={ready} locate={locatePractice}
        group={group} onGroup={setGroup} close={()=>setSidebar(false)}/>}
      <div className="radio-dock" inert={holdView}>
        {sidebar && avionics && <AvionicsExam principle={principle.panel} study={study} round={avionics} aircraft={aircraft} ready={ready}
          group={group} onGroup={setGroup} close={()=>setSidebar(false)}/>}
        {sidebar && radio && <RadioExam principle={principle.panel} study={study} round={radio} aircraft={aircraft} ready={ready}
          group={group} onGroup={setGroup} close={()=>setSidebar(false)}/>}
        {sidebar && historyView && <IntegrationReview principle={principle.panel} {...historyView}
          move={i=>showHistory(historyView.review,i)} practice={()=>study.replaceReview('reviewPractice',()=>repeat(true))}
          retry={()=>study.replaceReview('retest',()=>repeat(false))}/>}
        {sidebar && contrast && <C172ContrastPanel run={contrast} aircraft={aircraft} principle={principle.panel}
          group={group} onGroup={setGroup} locate={select} restart={()=>startContrast(contrast.route)}
          peek={peek} toggle={()=>{setPeek(!peek);setDevice(undefined);setInspecting(false)}}
          inspecting={inspecting} inspect={()=>inspect(!inspecting)}
          close={()=>{setDevice(undefined);setInspecting(false);setSidebar(false)}}/>}
        {sidebar && observation && <Observation origin={origin} run={observation} aircraft={aircraft} principle={principle.panel}
          group={group} onGroup={setGroup} inspecting={inspecting} inspect={()=>inspect(!inspecting)} locate={select}
          restart={(change,start)=>startObservation(change?alternateDiagnostic(observation.id) as ObservationId:observation.id,start)}
          index={sample} seek={i=>setSample(i===-1?undefined:i)}
          update={()=>{setDevice(undefined);setInspecting(false);redraw(n=>n+1)}}
          close={()=>{setDevice(undefined);setInspecting(false);setSidebar(false)}}/>}
        {sidebar && !historyView && diagnostic && <Diagnostics questionRef={questionRef} principle={principle.panel} drill={short.drill} submit={submit}
          result={submitted} review={()=>showHistory()} aircraft={aircraft} round={diagnostic} start={startDiagnostic}
          restart={()=>submitted?study.replaceReview('retest',()=>startDiagnostic(short.retryFrom??diagnostic.id)):
            startDiagnostic(diagnostic.id,short.retryFrom?[]:undefined,short.retryFrom)}
          locate={select} hint={()=>{setDevice(undefined);short.act({type:'guide'})}}
          inspecting={inspecting} inspect={()=>inspect(!inspecting)} group={group} onGroup={setGroup}
          close={()=>{setDevice(undefined);setInspecting(false);setSidebar(false)}}/>}
        {sidebar && !historyView && turn && <Turnaround principle={principle} run={turn} submit={submit} review={()=>showHistory()}
          recordWarning={submitted?.warning} replaceReview={study.replaceReview} aircraft={aircraft} start={startTurn} group={group} onGroup={setGroup}
          locate={select} close={()=>{setDevice(undefined);setSidebar(false)}}/>}
        {sidebar && !active && !historyView && !exercise && <Controls fromPaper={fromPaper} principle={principle.panel} aircraft={aircraft} group={group} onGroup={setGroup} focus={view=>{
            if(selected?.node?.includes('Yoke')) setYoke(true)
            if(cardView) setCardView({...cardView,previous:camera.current})
            seat.focus(view)
          }}
          reset={reset} select={select} device={selected && device} inspecting={inspecting}
          previousView={cardView?.previous && (()=>{restoreView(cardView.previous);setCardView({origin:cardView.origin})})}
          masterCard={cardView && selected && (selected.node==='Alt' || selected.node==='Bat') ? <MasterCard principle={principle.panel} key={selected.node} device={selected} p={p}
            close={()=>closeCard()} neighbor={d=>select(d,true)} meter={cardView.meter}
            back={cardView.previous && (()=>{restoreView(cardView.previous);setCardView({origin:cardView.origin})})}
            show={meter=>{
              setCardView({...cardView,previous:cardView.meter && meter ? cardView.previous : camera.current,meter})
              seat.focus(meter ? resolveDevice(meter,p).view! : 'power')
            }}/>:undefined}
          ground={ground} hint={hint} locate={locatePractice}
          quiet={baroCheck?baroQuiet:radioQuiet} onQuiet={baroCheck?setBaroQuiet:setRadioQuiet}
          onClose={()=>{setMarker(undefined);setDevice(undefined);closeCard();setSidebar(false)}} ready={ready}
          measuring={measuring} measure={()=>{setReport(null);setMeasuring(!measuring)}} report={report}/>}
        <div className="broadcasts">
          <Broadcast session={(radio?.paper ?? aircraft.start)+playing} volume={paused || review?0:audio.volume}
            source={audio.source} enabled={sound.enabled}/>
          {[nav1,nav2].map((nav,i)=><Broadcast key={i} session={(radio?.paper ?? aircraft.start)+playing}
            volume={paused || review?0:nav.volume} station={nav.station} source={i+1} enabled={sound.enabled}/>)}
        </div>
      </div>
    </main>
    {records && <Records study={study} ready={ready} close={()=>setRecords(false)}/>}
    {study.pending && <Confirm study={study} ready={ready && !paused} unsavedReview={!!submitted?.warning}/>}
    {paused && !interrupted && !holdView && <div className="pause">
      {back}
      <button className="primary" autoFocus onClick={aircraft.resume}>继续练习</button>
    </div>}
    {!hideHelp && <dialog ref={help} aria-label="操作说明">
      <div className="row"><h2>座舱操作</h2><button className="tool" aria-label="关闭" onClick={()=>help.current?.close()}><X/></button></div>
      <dl className="readings">
        <dt>转头</dt><dd>右键拖动或空格加拖动</dd>
        <dt>靠近和回正</dt><dd>滚轮或双指滚动、Home</dd>
        <dt>键盘视角</dt><dd>方向键转头，Shift 微调，＋、－前后移动</dd>
        <dt>键盘选表</dt><dd>聚焦座舱，准星对准仪表后按 Enter</dd>
        <dt>钥匙和襟翼</dt><dd>单击进档，Shift 加单击退档</dd>
        <dt>起动</dt><dd>在 BOTH 按住，松开回位</dd>
        <dt>备用电池</dt><dd>单击切换，Shift 加按住测试</dd>
        <dt>旋钮与推拉杆</dt><dd>上下拖动，选油器左右拖动</dd>
        <dt>COM 通信</dt><dd>点小旋钮选台，外圈调整数、内圈调小数。本网页用 25 kHz。游戏先看 Channel Spacing（25 或 8.33 kHz）。核对待用，短按 ↔ 换频</dd>
        <dt>NAV 导航</dt><dd>左待用，右现用。选音频板 NAV 1 或 NAV 2，再按左上角 VOL 监听识别音</dd>
        <dt>发动机与油量</dt><dd>在发动机栏读转速、流量和分箱指示。按 Engine、System 核对累计量，Back 返回</dd>
        <dt>右屏与地图</dt><dd>退出光标，FMS 外圈到 NRST，内圈找 Nearest Airports。选目标台，在 FREQ 按 ENT 读待用。若出现 Load Frequency，选目标格再确认。长按 CLR 回地图。拖 RANGE 缩放，按下后拖动平移，再按回中</dd>
        <dt>列表直飞</dt><dd>选中 NRST 机场标识，按 D→。第一次 ENT 停在 Activate?，再按一次激活。CLR 关窗。D→、MENU、ENT 取消已激活的直飞</dd>
        <dt>输入航点</dt><dd>按 D→，FMS 外圈选栏，内圈上拖选字，外圈移位。点中心开关光标，按 ENT 核对，再按 ENT 激活</dd>
        <dt>程序辨认</dt><dd>按 PROC，转 FMS 选 Select Approach，ENT 逐项确认。Load? 装入，外圈选 Activate? 可同时激活</dd>
        <dt>恢复航段</dt><dd>按 D→、MENU、ENT 取消直飞。FPL 高亮航段终点，若 ACT Leg 可用则按下，也可按 MENU 选 Activate Leg。核对两端，ENT 激活或 CLR 放弃</dd>
        <dt>飞行计划</dt><dd>按 FPL，右屏再按 FMS 中心。外圈选行，内圈下拖选候选，ENT 插在该行前。选航点按 CLR 后，ENT 删除或 CLR 放弃</dd>
        <dt>左屏查频</dt><dd>按 NRST，上下拖 FMS 选频率，点中心切换光标。ENT 装入待用，CLR 返回</dd>
        <dt>XPDR 应答机</dt><dd>按主屏下沿第 8 键，再按 Code。输入第四位先读有效码，仍在编辑则等登记。若已到模式页直接选模式</dd>
        <dt>监听与发话</dt><dd>MIC 选发话台，COM 加听。按住驾驶盘 PTT 或聚焦右栏 PTT 按住空格，松开结束。</dd>
        <dt>驾驶盘与脚蹬</dt><dd>拖动驾驶盘，按住脚蹬或脚刹</dd>
        <dt>操作分区</dt><dd>点击右栏分区名切换，点定位查看</dd>
      </dl>
      <p>重开练习或切换起始状态会清除本轮记录。回放只重现座舱操作，期间可自由转头。</p>
      <p>仅供模拟学习。启动和仪表读数为地面演示，航图为虚构场景。请勿用于真实飞行。</p>
    </dialog>}
  </div>
}
