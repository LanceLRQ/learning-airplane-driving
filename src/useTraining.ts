import { assessSegment, newSegment, observeSegment, pickSegment, recordRecognition, type Segment } from './segmentPractice'
import { recordGraduation } from './graduation'
import { saveColdNote } from './coldNote'
import { clearTaskBookmark, c172ExamRoute, coldTaskRoute, examHash, saveTaskBookmark } from './taskBookmark'
import { lessonTitles } from './courses'
import { defaults, readCoach, writeCoach, type CoachSettings } from './coach'
import { useState } from 'react'
import { useCockpitDisplay } from './CockpitDisplay'
import { assess,capture,emptyChecks,invalidate,observe,
  type Answers,type Checks,type Screen,type Topic,type Verdict } from './assessment'
import { assessGround, examPanel, examTransition, takeReading, type ExamRound } from './groundExam'
import { assessRadio, radioPanel, radioTransition, readRadio, targets, type RadioRound, type RadioPaper } from './radioExam'
import { assessAvionics, avionicsPanel, avionicsTransition, cards, readAvionics, targets as avionicsTargets, type AvionicsRound, type AvionicsPaper } from './avionicsExam'
import { exams, radioExams, avionicsExams, updateAvionicsLog, type AvionicsLog, updateGroundLog, updateRadioLog, type RadioLog, type Paper, type GroundLog } from './groundProgress'
import { items } from './catalog'
import { goalFor,matches,recognitionGoals,type Lesson } from './lessons'
import { segmentStart,type SegmentLesson,addAttempt,clearProgress,damagedOnSave,emptyProgress,finishLesson,progressChanged,readProgress,writeProgress,type Progress } from './progress'
import { appendMoment,startReview,type Moment } from './timeline'
import type { Device } from './guide'
import { readings,type Panel,type Start } from './panel'
import type { useAircraft } from './session'

export type Run = {
  id:number
  lesson:Lesson|'exam'
  checks:Checks
  marks:string[]
  identified?:Device[]
  answers:Answers
  moments:Moment[]
  result?:Verdict
  startup?:ReturnType<typeof startReview>
  duration:number
  exercise?:{p?:Panel;checks:Checks}
  segment?:Segment
}
type Mode = Run['lesson']|'free'|'inspect'
type Action = Mode|'help'|'ground'|'radio'|'avionics'|'retry'|'submit'|'clear'
type Storage = ReturnType<typeof readProgress>
export type ProgressState = {
  storage:Storage;setStorage:(next:Storage)=>void
  avionicsLog:AvionicsLog;setAvionicsLog:(next:AvionicsLog)=>void
  radioLog:RadioLog;setRadioLog:(next:RadioLog)=>void
  log:GroundLog;setLog:(next:GroundLog)=>void
}

export function useTraining(aircraft:ReturnType<typeof useAircraft>,reset:(start:Start,p?:Panel,inspect?:boolean)=>void,
  {storage,setStorage,log,setLog,radioLog,setRadioLog,avionicsLog,setAvionicsLog}:ProgressState,switchWarning:string) {
  const {p,session} = aircraft
  const {data,warning} = storage
  const {clear:clearDisplay} = useCockpitDisplay()
  const [avionics,setAvionics]=useState<AvionicsRound>()
  const [radio,setRadio]=useState<RadioRound>()
  const [round,setRound]=useState<ExamRound>()
  const [run,setRun] = useState<Run>()
  const [decision,setDecision] = useState<{action:Action;onCancel?:()=>void} |
    {action:'retest'|'reviewPractice';onConfirm:()=>void;onCancel?:never}>()
  const pending = decision?.action
  const [question,setQuestion] = useState<Topic>()
  const [preference,setCoach]=useState(readCoach)
  const coach=preference ?? defaults
  const [coachWarning,setCoachWarning]=useState('')
  const [picked,setPicked] = useState('')
  const [frame,setFrame] = useState<Moment>()
  const exam = run?.lesson==='exam' && !run.result
  const goal = run && !run.segment && run.lesson!=='exam' && !run.result
    ? goalFor(run.lesson,p,run.checks,run.marks,run.answers) : undefined
  const next=goal?.kind==='done' && run && !run.exercise && run.lesson!=='exam'
    ? finishLesson(data,run.lesson,{p,checks:run.checks}) : undefined
  // 结课时已生成下一课的稳定起点，无需先完成下一课。
  const trial=typeof run?.lesson==='number' && run.lesson<5 ? run.lesson : undefined
  const tryStart=trial && data.completed===trial-1 && next && next!==data && next.starts[next.current] ? segmentStart(next,trial) : undefined
  const fifth=run?.lesson===5 && !run.segment && run.result?.passed ? segmentStart(data,5) : undefined
  const firstGuidance=goal?.id==='1-pfd' && !run?.exercise && !data.completed && !data.total && !coach.repeated.includes(1)
    ? preference ? 'current' : 'choose' : undefined
  const recognition=run?.segment?.lesson===1 && !run.result ? run.segment : undefined
  const nextDevice=recognition && recognitionGoals[recognition.identified?.length ?? 0]
  const recognitionTask=recognition && {nextDevice,title:nextDevice?'点选'+nextDevice.target.name:recognition.home?'已回正，可以核对':'回正视角'}
  const topic = run?.segment && !run.result && !recognition
    ? run.segment.lesson===5 ? question ?? 'engine' : 'engine'
    : exam ? question : goal?.topic
  const answer = topic && run?.answers[topic]

  function updateCoach(change?:Partial<CoachSettings>) {
    const next=change?{...coach,...change}:undefined
    setCoach(next)
    if (!coachWarning || !change) setCoachWarning(writeCoach(next,preference))
  }

  function save(next:Progress,kind:'lesson'|'exam'|'preference'='preference',source=storage) {
    const message=source.warning || writeProgress(next,source.data)
    // 进度冲突时不切课，本页仍可静音、切换昼夜和查看临时成绩。
    const blocked=kind==='lesson' && (message===progressChanged || message===damagedOnSave)
    setStorage({data:blocked?source.data:next,warning:message})
    return blocked?'blocked':message?'temporary':'saved'
  }

  function startAvionics(paper:AvionicsPaper,drill?:AvionicsRound['drill']) {
    saveTaskBookmark('c172',drill?'#/cockpit/drill/'+paper+'/'+drill:examHash('c172',paper),(drill?'补练 · ':'从原题开始 · ')+avionicsExams[paper])
    setDecision(undefined)
    setRun(undefined)
    setRound(undefined)
    setRadio(undefined)
    setQuestion(undefined)
    setFrame(undefined)
    reset(cards[paper].scene,avionicsPanel(paper,drill))
    setAvionics({paper,drill,moments:[]})
    session.listen((at,a,b,input)=>setAvionics(r=>r && avionicsTransition(r,a,b,at,input)))
  }
  function finishAvionics() {
    if (!avionics || avionics.result || avionics.drill || session.frozen() || aircraft.paused || p.afcs && !readings(p).pilotReady) return
    session.freeze()
    const result=assessAvionics(avionics,p,session.elapsed())
    setAvionics({...avionics,result})
    setAvionicsLog(updateAvionicsLog(avionicsLog,{paper:avionics.paper,date:Date.now(),duration:result.duration,
      passed:!result.issues.length,mistakes:result.issues.map(f=>avionicsTargets[f.target])}))
    const first=result.issues[0]
    recordGraduation('c172',avionics.paper,'independent',!first,first&&avionicsTargets[first.target])
    clearTaskBookmark('c172',href=>href===examHash('c172',avionics.paper))
  }
  function takeAvionics(screen:Screen,row:number) {
    const at=session.elapsed()
    setAvionics(r=>r && readAvionics(r,p,screen,row,at))
  }
  function clearAvionics() {
    if (!window.confirm('清除本机航电考核记录？其他成绩、课程和偏好会保留。')) return
    const cleared=updateAvionicsLog(avionicsLog)
    setAvionicsLog(cleared)
    if(!cleared.warning) clearTaskBookmark('c172',href=>Object.hasOwn(avionicsExams,c172ExamRoute(href)?.paper??href.split('/')[3]))
  }

  function startRadio(paper:RadioPaper,drill?:RadioRound['drill']) {
    saveTaskBookmark('c172',drill?'#/cockpit/drill/'+paper+'/'+drill:examHash('c172',paper),(drill?'补练 · ':'从原题开始 · ')+radioExams[paper])
    setAvionics(undefined)
    setDecision(undefined)
    setRun(undefined)
    setRound(undefined)
    setQuestion(undefined)
    setFrame(undefined)
    reset('powered',radioPanel(paper,drill))
    setRadio({paper,drill})
    session.listen((at,a,b,input)=>setRadio(r=>r && radioTransition(r,a,b,at,input)))
  }
  function finishRadio() {
    if (!radio || radio.result || radio.drill || session.frozen() || aircraft.paused) return
    session.freeze()
    const result=assessRadio(radio,p,session.elapsed())
    setRadio({...radio,result})
    setRadioLog(updateRadioLog(radioLog,{paper:radio.paper,date:Date.now(),duration:result.duration,
      passed:!result.issues.length,mistakes:result.issues.map(f=>targets[f.target])}))
    clearTaskBookmark('c172',href=>href===examHash('c172',radio.paper))
  }
  function takeRadio(screen:Screen,row:number) {
    const at=session.elapsed()
    setRadio(r=>r && readRadio(r,p,screen,row,at))
  }
  function clearRadio() {
    if (!window.confirm('清除本机无线电考核记录？其他成绩、课程和偏好会保留。')) return
    const cleared=updateRadioLog(radioLog)
    setRadioLog(cleared)
    if(!cleared.warning) clearTaskBookmark('c172',href=>Object.hasOwn(radioExams,c172ExamRoute(href)?.paper??href.split('/')[3]))
  }

  function startGround(paper:Paper,drill?:ExamRound['drill']) {
    saveTaskBookmark('c172',drill?'#/cockpit/drill/'+paper+'/'+drill:examHash('c172',paper),(drill?'补练 · ':'从原题开始 · ')+exams[paper])
    setAvionics(undefined)
    setRadio(undefined)
    setDecision(undefined)
    setRun(undefined)
    setQuestion(undefined)
    setFrame(undefined)
    reset('cold',examPanel(paper,drill))
    setRound({paper,drill,inputs:{},answer:{picks:[]}})
    session.listen((at,before,after,input)=>setRound(r=>r &&
      examTransition(r,before,after,at,input?.type==='SET'?input.id:undefined)))
  }
  function finishGround() {
    if (!round || round.result || round.drill || session.frozen() || aircraft.paused) return
    session.freeze()
    const result=assessGround(round,p,session.elapsed())
    setRound({...round,result})
    setLog(updateGroundLog(log,{paper:round.paper,date:Date.now(),duration:result.duration,
      passed:!result.issues.length,mistakes:result.issues.map(f=>f.kind+' · '+(f.target==='reading'?'判读':items[f.target].mark))}))
    const first=result.issues[0]
    recordGraduation('c172',round.paper,'independent',!first,first&&first.kind+' · '+(first.target==='reading'?'判读':items[first.target].mark))
    clearTaskBookmark('c172',href=>href===examHash('c172',round.paper))
  }
  function readGround(screen:Screen,row:number) {
    const at=session.elapsed()
    setRound(r=>r && !r.result ? takeReading(r,p,screen,row,at) : r)
  }
  function chooseGround(choice?:string) {
    const chosenAt=session.elapsed()
    setRound(r=>r && {...r,chosenAt,answer:choice?{...r.answer,choice}:{picks:[]}})
  }
  function clearGround() {
    if (!window.confirm('清除本机地面考核记录？冷舱课程、独立考核与偏好会保留。')) return
    const cleared=updateGroundLog(log)
    setLog(cleared)
    if(!cleared.warning) clearTaskBookmark('c172',href=>Object.hasOwn(exams,c172ExamRoute(href)?.paper??href.split('/')[3]))
  }

  function start(action:Mode,exercise?:Run['exercise'],segment?:Segment) {
    let bookmark=!segment && !(run?.segment?.fromLesson && action===data.current)
    if (bookmark && typeof action==='number' && !exercise) {
      const status=action!==data.current ? save({...data,current:action},'lesson') : warning?'temporary':'saved'
      if (status==='blocked') return
      bookmark=status==='saved' && pending!=='retry'
    }
    setAvionics(undefined)
    setRadio(undefined)
    setRound(undefined)
    setFrame(undefined)
    setQuestion(undefined)
    setPicked('')
    if (action==='free' || action==='inspect') {
      setRun(undefined)
      return reset('powered',undefined,action==='inspect')
    }
    const label=action==='exam'?'冷舱独立考核':lessonTitles[action]
    if (bookmark) saveTaskBookmark('c172',exercise?'#/cockpit/drill/cold/'+action:'#/cockpit/c172/cold/'+action,(exercise?'补练 · ':'')+label)
    const point = action==='exam' ? undefined : exercise ?? data.starts[action]
    reset('cold',point?.p)
    setRun({id:(run?.id ?? 0)+1,lesson:action,exercise,segment,marks:[],checks:point?.checks ?? emptyChecks,answers:{},moments:[],duration:0})
    // 观察每次真实转移，包括 React 合并到同一次渲染中的断电、复电和瞬时输入。
    session.listen((at,before,after,input)=>setRun(r=>{
      if (!r || r.result) return r
      const checks = observe(r.checks,before,after)
      const answers = invalidate(r.answers,before,after)
      const moments = appendMoment(r.moments,at,before,after,input)
      const segment = r.segment && observeSegment(r.segment,before,after,input)
      if (r.checks===checks && r.answers===answers && r.moments===moments && r.segment===segment) return r
      return {...r,checks,answers,moments,segment}
    }))
  }

  function startSegment(lesson:SegmentLesson) {
    const point=segmentStart(data,lesson)
    if (point) start(lesson,point,newSegment(lesson))
    else location.hash='/courses/'+lesson
  }

  function checkSegment() {
    if (!run?.segment || run.result || session.frozen() || aircraft.paused) return
    const current=session.state()
    const result=assessSegment(run.segment,current,run.checks,run.answers)
    const startup=run.segment.lesson===4 ? startReview(run.moments,current) : undefined
    session.freeze()
    setRun({...run,result,startup,duration:session.elapsed()})
  }

  function repeatLesson(lesson:Lesson) {
    start(lesson,data.starts[lesson] ?? {checks:emptyChecks})
  }

  function practice(lesson:Lesson) {
    if (!run?.result || aircraft.playing) return
    // 只错在判读时，重用本人交卷时的机况。单课补练不能越级写入完整课程的记录。
    const onlyReading = run.result.findings.every(f=>f.ok || f.topic)
    if (onlyReading && lesson===5) start(lesson,{p,checks:run.checks})
    else repeatLesson(lesson)
  }

  function finish(mode?:'practice') {
    if (!run || run.exercise || run.result || session.frozen() || aircraft.paused) return
    const duration = session.elapsed()
    const result = assess(p,run.checks,run.answers)
    if (run.lesson==='exam') {
      // 交卷只追加本次结果。存储不可用时继续沿用本页的记录。
      const latest = warning ? storage : readProgress()
      const next=addAttempt(latest.warning ? data : latest.data,{date:Date.now(),duration,passed:result.passed,
        mistakes:result.findings.filter(f=>!f.ok).map(f=>f.title)})
      if (save(next,'exam',latest)==='saved') saveColdNote(next,run,p)
      recordGraduation('c172','cold','independent',result.passed,result.findings.find(f=>!f.ok)?.title)
      clearTaskBookmark('c172',href=>href==='#/cockpit/c172/cold/exam')
    } else {
      if (!next || next===data || mode==='practice' && !tryStart) return
      const status=save(next,'lesson')
      if (status==='blocked') return
      if (run.lesson<=data.completed && !coach.repeated.includes(run.lesson))
        updateCoach({repeated:[...coach.repeated,run.lesson]})
      const nextTask=run.lesson===5?'exam':next.current
      if (status==='saved') saveTaskBookmark('c172','#/cockpit/c172/cold/'+nextTask,nextTask==='exam'?'冷舱独立考核':lessonTitles[nextTask],
        nextTask==='exam'?'lesson':undefined)
      if (mode==='practice' && trial) return start(trial,tryStart,newSegment(trial,true))
      if (run.lesson<5) {
        setPicked('')
        setRun({...run,lesson:(run.lesson+1) as Lesson,marks:[]})
        return
      }
    }
    // 核对时固定本次结论，回看历史帧和播放操作时不重新判读。
    const startup=startReview(run.moments,p)
    if (!result.passed && startup) {
      if (!run.checks.startReady && startup.missing) setFrame(startup.missing)
      else if (startup.pair?.stopped && p.engine==='stopped') setFrame(startup.pair.release)
    }
    session.freeze()
    setQuestion(undefined)
    setRun({...run,result,startup,duration})
  }

  function request(action:Action,onCancel?:()=>void) {
    const active=run ?? round ?? radio ?? avionics
    if (run?.segment || switchWarning || action==='help' || action==='avionics' || action==='radio' || action==='ground' || action==='clear' || action==='submit' || action==='retry' ||
        action==='exam' && !run?.result || !active?.result && (active || aircraft.recorded)) {
      if (run?.segment) session.send({type:'RELEASE',cause:'interruption'})
      else session.release()
      setDecision({action,onCancel})
    } else start(action)
  }
  function replaceReview(action:'retest'|'reviewPractice',onConfirm:()=>void) {
    if (switchWarning) setDecision({action,onConfirm})
    else onConfirm()
  }
  function confirm() {
    setDecision(undefined)
    if (pending==='retest' || pending==='reviewPractice') return decision?.onConfirm()
    if (pending==='avionics' || pending==='radio' || pending==='ground') return
    if (pending==='help') {
      setRun(r=>r?.segment && !r.result?{...r,segment:{...r.segment,helped:true}}:r)
    } else if (pending==='submit') avionics ? finishAvionics() : radio ? finishRadio() : round ? finishGround() : finish()
    else if (pending==='clear') {
      const message = clearProgress()
      setStorage(message ? {data,warning:message} : {data:emptyProgress(),warning:''})
      if (!message) {
        clearTaskBookmark('c172',href=>!!coldTaskRoute(href)||href.startsWith('#/cockpit/drill/cold/'))
        clearDisplay()
        updateCoach()
        if (run || round || radio || avionics) start('free')
      }
    } else if (pending==='retry') {
      if (avionics) startAvionics(avionics.paper,avionics.drill)
      else if (radio) startRadio(radio.paper,radio.drill)
      else if (round) startGround(round.paper,round.drill)
      else if (run?.segment) start(run.lesson,run.exercise,newSegment(run.segment.lesson,run.segment.fromLesson))
      else if (run) start(run.lesson,run.exercise)
    } else if (pending) start(pending)
  }
  function cancel() {
    setDecision(undefined)
    decision?.onCancel?.()
  }

  function mark() {
    if (run && recognition?.identified?.length===recognitionGoals.length) {
      setRun({...run,segment:{...recognition,home:true}})
      return
    }
    if (!run || !goal) return
    setPicked('')
    const identified = goal.kind==='find' && goal.target ? [...(run.identified ?? []),goal.target] : run.identified
    setRun({...run,identified,marks:[...run.marks,goal.id]})
  }
  function find(device?:Device) {
    if (run && recognition) {
      if (device) setRun({...run,segment:recordRecognition(recognition,device)})
      return
    }
    if (!goal || goal.kind!=='find') return
    if (device && matches(goal,device)) mark()
    else if (goal.id==='1-pfd' && device?.mark==='MFD · EIS') setPicked('刚才点到的是右侧多功能显示器。看左座正前方。')
    else setPicked(device ? '这里是'+device.name+'，再找找。' : '这里没有可辨认的设备。')
  }
  function undoRecognition() {
    if (run && recognition) setRun({...run,segment:{...recognition,identified:recognition.identified?.slice(0,-1),home:false}})
  }
  function read(screen:Screen,row:number) {
    if (!run || !topic) return
    const picks = answer && !answer.stale && topic==='power' && answer.picks.length<2 ? answer.picks : []
    const pick = capture(p,screen,row,session.elapsed())
    if (run.segment) setRun({...run,...pickSegment(run.segment,run.answers,topic,p,pick)})
    else setRun({...run,answers:{...run.answers,[topic]:{picks:[...picks,pick]}}})
  }
  function chooseColumn(column:NonNullable<Segment['column']>) {
    if (run?.segment && !run.result) setRun({...run,segment:{...run.segment,column}})
  }
  function choose(choice:string) {
    if (!run || !topic || !answer || answer.stale) return
    setRun({...run,answers:{...run.answers,[topic]:{...answer,choice}}})
  }
  function discard() {
    if (run && topic) setRun({...run,answers:{...run.answers,[topic]:undefined}})
  }
  return {coach,updateCoach,coachWarning,firstGuidance,avionics,avionicsLog,startAvionics,takeAvionics,clearAvionics,
    radio,setRadio,radioLog,startRadio,takeRadio,clearRadio,round,log,startGround,readGround,chooseGround,clearGround,run,data,warning,save,exam,goal,topic,answer,read,choose,discard,setQuestion,frame,setFrame,
    startSegment,checkSegment,chooseColumn,recognitionTask,undoRecognition,mark,find,picked,finish,canTry:!!tryStart,resume:()=>start(data.current),
    tryFifth:fifth && (()=>start(5,fifth,newSegment(5,true))),pending,switchWarning,request,practice,repeatLesson,replaceReview,confirm,cancel}
}
export type Study = ReturnType<typeof useTraining>
