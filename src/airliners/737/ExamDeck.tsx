import SendGuide from '../../SendGuide'
import { currentReading } from './reading'
import { graduationHash, readGraduation, recordGraduation } from '../../graduation'
import { airlinerReviewHash, examHash, firstReviewStep, saveTaskBookmark } from '../../taskBookmark'
import { ExamEvidence, issueStatus } from '../ExamEvidence'
import { useAirlinerTask } from '../useLessonBookmark'
import { useEffect, useMemo, useRef, useState, type ComponentProps } from 'react'
import { ArrowLeft, ChevronRight, RotateCcw } from 'lucide-react'
import Cockpit, { type View } from '../Cockpit'
import { Model } from './Model'
import { dragSwitch, groundHold, headingDial } from './direct'
import Lookup from './Lookup'
import { useGroundPrinciple } from './useGroundPrinciple'
import { useAvionicsPrinciple } from './useAvionicsPrinciple'
import { aimAt, locatePart, ndMiss, pickPart } from './cockpit'
import type { Pulse } from './motion'
import { systemIndications, systemPower, type Step } from './systems'
import { engineAction, engineMotion } from './enginePanel'
import { sides, type EngineAction } from './engines'
import { engineReading } from './engineLesson'
import { engineViews, engineTargets, groundEffect, feedback as groundFeedback } from './SystemsDeck'
import { cduDisplay, avionicsReading, type AvionicsAction } from './avionics'
import { avionicsAction, avionicsKey, avionicsLocation, avionicsMotion, avionicsView, avionicsViews, radioReception } from './avionicsPanel'
import { type default as AvionicsDeck, avionicsEffect, feedback as avionicsFeedback, targets as avionicsTargets, useRadioSample } from './AvionicsDeck'
import { modeReading, type ModeAction, type ModeStep } from './modes'
import { modeAction, modeLocation, modeMotion, modeView, modeViews } from './modePanel'
import { feedback as modeFeedback, modeEffect, targets as modeTargets, useAlert } from './ModesDeck'
import { examCases, replayExam, retryActions, type ExamAction, type ExamId } from './exam'
import { clearExams, examPrefix, kinds, loadExams, saveExam, type ExamEntry, type ExamRecord } from './examLog'
import '../a320/exam.css'

const cases=examCases()
const layouts={
  ground:{views:engineViews,targets:engineTargets,directions:{back:'上拨 / 左转',forward:'下拨 / 右转'},view:aimAt,locate:locatePart},
  avionics:{views:avionicsViews,targets:avionicsTargets,directions:{back:'左转',forward:'右转',read:'点读'},view:avionicsView,locate:avionicsLocation},
  modes:{views:modeViews,targets:modeTargets,directions:{back:'左转 / DN',forward:'右转 / UP',read:'点读'},view:modeView,locate:modeLocation}
}
type Frame=ReturnType<typeof replayExam>['frames'][number]
type Card={id:string;label?:string;view?:View;side?:string}

function describe({action,state,label}:Frame) {
  if('answer'in action) return label
  const {id,step}=action
  if('eng'in state) return groundFeedback({state,id:id as EngineAction,step:step as Step})
  if('page'in state) return avionicsFeedback({state,id:id as AvionicsAction,step})
  return modeFeedback({state,id:id as ModeAction,step})
}

function instruments(state:Frame['state']) {
  if('eng'in state) {
    const i=systemIndications(state)
    return [i.source??'无交流供电',engineReading(state,'nd')??(state.selfTest?'自检中':'无有效读数'),engineReading(state,'right-nd'),engineReading(state,'duct-press')].filter(Boolean).join(' · ')
  }
  if('page'in state) return [avionicsReading(state,'cdu'),avionicsReading(state,'nd'),
    avionicsReading(state,'rtp-active'),avionicsReading(state,'audio-1'),avionicsReading(state,'xpdr'),avionicsReading(state,'xpdr-mode')].filter(Boolean).join(' · ')||'无有效读数'
  return modeReading(state,'pfd')??'无有效读数'
}

export default function ExamDeck({night,header,play,back,radio}:ComponentProps<typeof AvionicsDeck>) {
  const task=useAirlinerTask()
  const [log,update]=useState(()=>loadExams())
  const [original]=useState(()=>task?.recordKey?log.records.find(item=>item.key===task.recordKey&&item.id===task.question):undefined)
  const [id,setId]=useState<ExamId>((task?.question??'ground-A') as ExamId)
  const [retryFrom,setRetryFrom]=useState((original?.retryFrom??task?.retryFrom) as ExamId|undefined)
  const [kind,setKind]=useState<ExamEntry['kind']>(original?.kind??(retryFrom?'retry':'solo'))
  const [actions,record]=useState<ExamAction[]>(original?.actions??[])
  const [legacy,setLegacy]=useState(original?.legacy??false)
  const result=useMemo(()=>replayExam(id,actions,legacy),[id,actions,legacy])
  const {frames}=result
  const layout=layouts[result.type]
  const [cursor,seek]=useState<number|undefined>(()=>original?firstReviewStep(frames,location.hash,original.key):undefined)
  const similar=cases.find(item=>item.id!==id&&item.id.startsWith(result.type))!
  const review=cursor!==undefined
  const r=review?result:{...result,...result.current}
  // 0 是交卷现场，与最后一次操作可能有不同的补练目标。
  const submitted=cursor===0
  const passedSolo=submitted && kind==='solo' && r.passed
  const selected=submitted?undefined:frames[(cursor??frames.length)-1]
  const [proof,showProof]=useState(false)
  const source=proof?selected?.source:undefined
  const moment=source?.step??cursor??frames.length
  const retryStep=submitted?frames.length:moment
  const currentFrames=useMemo(()=>legacy&&id.startsWith('ground')?replayExam(id,actions).frames:undefined,[legacy,id,actions])
  const restartRetry=currentFrames?.some((frame,i)=>i<retryStep&&frame.accepted!==frames[i].accepted)
  const state=source?.state??selected?.state??r.state
  const [aim,setAim]=useState<View>()
  function focus(view?:View) {setAim(view&&{...view})}
  const [pulse,animate]=useState<Pulse>()
  const [direction,turn]=useState<ModeStep>()
  const [message,say]=useState('')
  const [help,hint]=useState(0)
  const [lookup,inspect]=useState(false)
  const [card,choose]=useState<Card>()
  const [paused,pause]=useState(false)
  const [warning,warn]=useState('')
  const [readingKey,setReadingKey]=useState(task?.recordKey)
  const rail=useRef<HTMLDivElement>(null)
  const dialog=useRef<HTMLDialogElement>(null)
  const clear=useRef<HTMLDialogElement>(null)
  const requested=useRef<'lookup'|'tablet'|'hint'>('lookup')
  const saved=log.records.filter(item=>item.id===id)
  const frozen=paused||review||lookup
  const engines='eng'in state?state:undefined
  const trace=useGroundPrinciple({
    state:review?engines:undefined,frame:moment,lookup,card:card?.id,exitCard:()=>inspect(false),focus
  })
  const avionics='page'in state?state:undefined
  const modes='autopilot'in state?state:undefined
  const systems='systems'in state?state.systems:state
  const power=useMemo(()=>systemPower(systems),[systems])
  const motion=useMemo(()=>'eng'in state?engineMotion(state):'page'in state?avionicsMotion(state):modeMotion(state),[state])
  const signal=avionics&&!frozen?radioReception(avionics):undefined
  useRadioSample(radio,signal,frozen)
  useAlert(radio,!!modes?.apAlert&&!frozen)
  const pendingFrame=modes||systems.selfTest||systems.apu==='starting'||systems.apu==='cooling'||
    engines&&sides.some(side=>['motoring','igniting','stopping'].includes(engines[side].phase))
  const live=selected?.accepted===true?r.passed?'各段读回已记录，可以交卷。':'本段已核对。':
    selected?.accepted===false?'尚未吻合，请重新核对操作和读数。':selected?describe(selected)+(r.passed?' · 可以交卷。':''):''
  const evidence=review&&selected?selected:r
  const avionicsTrace=useAvionicsPrinciple({
    state:review?avionics??modes:undefined,start:evidence.guide,frame:moment,lookup,card:card?.id,exitCard:()=>inspect(false),focus
  })
  const principle=engines?trace.panel:avionicsTrace.panel
  const before=review&&selected&&'id'in selected.action?(cursor===1?r.initialState:frames[cursor-2].state):state
  const screen=source?.screen??evidence.screen
  const part=subject(source?.target??evidence.target,screen,before)

  useEffect(()=>{
    if(original&&cursor!==undefined) {
      saveTaskBookmark('737',airlinerReviewHash('737',id,original.key),'复盘 · '+cases.find(item=>item.id===id)!.title)
      jump(cursor)
    }
    const read=(e:StorageEvent)=>{if(!e.key||e.key.startsWith(examPrefix)) update(loadExams())}
    window.addEventListener('storage',read)
    return ()=>window.removeEventListener('storage',read)
  },[])

  function subject(name:string,screen:string,context=state):Card {
    const target=name==='advance'?screen:name==='gpu'?'ground-available':name
    const {id,node,side,label,item}=pickPart(target)
    const key=engines&&node==='nd'?'engine':engines&&node==='right-nd'?(engines.sys?'hyd-display':engines.eng?'engine':'mfd'):
      modes&&node==='pfd'?'fma':node==='lsk-6l'&&'page'in context&&cduDisplay(context).erase?'erase':id
    return {id:key,label,view:item?layout.view(node):undefined,side:[side,label!==item?.label?label:''].filter(Boolean).join(' · ')}
  }
  useEffect(()=>{
    if(!review&&!readingKey) saveTaskBookmark('737',examHash('737',id,retryFrom),
      (retryFrom?'相近条件补练 · ':'从原题开始 · ')+cases.find(item=>item.id===id)!.title)
  },[id,review,readingKey,retryFrom])

  function reset(next:ExamId,mode:ExamEntry['kind']='solo',list:ExamAction[]=[],archive?:ExamRecord) {
    trace.close()
    avionicsTrace.close()
    setLegacy(archive?.legacy??false)
    setReadingKey(undefined)
    if(mode!=='retry'||archive) setRetryFrom(archive?.retryFrom)
    setId(next)
    setKind(mode)
    record(list)
    showProof(false)
    if(archive) {
      const paper=replayExam(next,list,archive.legacy)
      jump(firstReviewStep(paper.frames),paper)
    } else {
      seek(undefined)
      focus(layout.views.回正)
    }
    pause(false)
    animate(undefined)
    hint(0)
    turn(undefined)
    say('')
    rail.current?.scrollTo(0,0)
  }
  function submit() {
    recordGraduation('737',id,kind,result.passed,result.passed?'':result.pending?.hint??result.question)
    const error=saveExam({id,kind,actions,retryFrom})
    warn(error)
    if(!error) update(loadExams())
    showProof(false)
    jump(firstReviewStep(frames))
    animate(undefined)
    rail.current?.scrollTo(0,0)
  }
  function open() {
    if(requested.current==='hint') return hint(1)
    if(requested.current==='tablet') {
      window.open('/companion/#737/guide/'+r.guide,'_blank','noopener')
      return
    }
    choose(undefined)
    inspect(true)
  }
  function request(what:typeof requested.current) {
    requested.current=what
    if(!review&&kind==='solo') dialog.current?.showModal()
    else open()
  }
  function mark(action:ExamAction) {
    say('')
    hint(0)
    if('answer'in action) turn(undefined)
    record(list=>[...list,action])
  }
  function touch(id:string,step?:ModeStep) {
    if(frozen||dialog.current?.open||clear.current?.open) return
    if(engines && step!=='read') groundEffect(play,animate,id as EngineAction,engines,step)
    if(avionics) avionicsEffect(play,animate,id as AvionicsAction,step)
    if(modes) modeEffect(play,animate,id as ModeAction,step)
    mark({id,step})
  }
  function hit(name:string,uv?:{x:number}) {
    if(lookup) return choose(subject(name,name))
    if(frozen) return
    const id=engines?engineAction(name):avionics?avionicsAction(name):modeAction(name)
    if(!id) {
      const {node,label}=pickPart(name)
      const dial=modes&&node.endsWith('Window')&&modeAction(node.slice(0,-6))
      if(dial) return touch(dial,'read')
      return say((label||'此处')+' · 仅辨认')
    }
    const miss=!engines&&ndMiss(id,uv?.x)
    if(miss) return say(miss)
    const dial=engines||['audio-1','xpdr-mode','xpdr-select','rtp-coarse','rtp-fine','grd-pwr',
      'heading','course','right-course','altitude','speed','vs'].includes(id)
    touch(id,direction==='read'?'read':name==='grd-on'?'forward':dial?direction:undefined)
  }
  function jump(step:number,paper=result) {
    showProof(false)
    seek(step)
    const {target,screen}=step===0?paper:paper.frames[step-1]
    focus(subject(target,screen).view)
  }
  if(readingKey&&!log.records.some(item=>item.key===readingKey&&item.id===id)) return <main className="placeholder" role="alert">
    <h2>这份考卷无法读取</h2><p>{log.warning||'考卷已清理或不属于当前题组。'}</p>
    <button className="primary" onClick={()=>reset(id)}>从原题开始</button>
    <a href="#/courses/history">返回学习记录</a>
  </main>
  return <div className={'app air-deck max-deck'+(night?' night':'')} onKeyDown={e=>{
    if(lookup&&e.key==='Escape') return inspect(false)
    if(!avionics||frozen||!(e.target instanceof HTMLCanvasElement)||e.ctrlKey||e.altKey||e.metaKey||e.nativeEvent.isComposing) return
    const {atc}=r
    const key=avionicsKey(e,atc)
    if(key) {
      e.preventDefault()
      if(!e.repeat||e.key==='Backspace') hit(key)
    } else if(atc&&/^[89]$/.test(e.key)) say('ATC 数字键只有 0 至 7。')
  }}>
    {header(lookup,lookup?()=>inspect(false):()=>request('lookup'))}
    <main>
      <Cockpit label="737 MAX 8 三维座舱" views={layout.views} targets={layout.targets} aim={aim} hit={hit} lookup={lookup} night={night}
        hold={frozen||modes||direction==='read'?undefined:name=>groundHold(name,animate,hit,direction,play)}
        drag={frozen||modes||direction==='read'?undefined:name=>dragSwitch(name,systems,touch,engines?touch:undefined)}
        dial={frozen||!modes||direction==='read'?undefined:name=>headingDial(name,touch)}>
        <Model step={frozen?undefined:actions.length}
          key={r.type} state={power} systems={systems} avionics={avionics} modes={modes&&frozen?{...modes,paused:true}:modes}
          night={night} motion={motion} pulse={frozen?undefined:pulse}/>
      </Cockpit>
      <aside><div className="air-rail air-exam" ref={rail}>
        {lookup?<><div className="row"><button onClick={()=>inspect(false)}><ArrowLeft/>{review?'回到复盘':'回到练习'}</button><span>只读 · 已暂停</span></div>
          {card?.side&&<p>{card.side}</p>}
          <Lookup principle={principle} id={card?.id} cockpit={{view:card?.view,focus,covered:card?.id==='bat'&&!power.guardOpen,
            status:currentReading(card?.id,power,systems,modes)}}
            choose={(id,term)=>choose(id?{id,view:layout.locate(id,term)}:undefined)}/>
        </>:<>
          <div className="row"><button onClick={back}><ArrowLeft/>地面供电</button>
            {!review&&<button aria-label="重置本题" onClick={()=>reset(id,kind)}><RotateCcw/>重置</button>}</div>
          <div className="row"><h1>{review?'交卷复盘':kind==='solo'?'独立重做':kinds[kind]}</h1>
            {!review&&<button onClick={()=>pause(!paused)}>{paused?'继续练习':'暂停'}</button>}</div>
          <select aria-label="考核情景" value={id} onChange={e=>reset(e.target.value as ExamId)}>
            {cases.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}
          </select>
          {(warning||log.warning)&&<p role="alert">{warning||log.warning}</p>}
          {review?<div className="exam-report">
            {readGraduation('737').started && <a className="text" href={graduationHash('737')}>返回毕业报告</a>}
            <p role="status" className={r.passed?'air-met':'air-result'}>{kinds[kind]}{r.passed?'通过':'未通过'} · {frames.length} 步</p>
            {passedSolo && <SendGuide primary aircraft="737" chapter={replayExam(id,[],legacy).guide}/>}
            {legacy&&<p>旧规则复盘按当时的读回判定。{restartRetry?'所选时刻的分段成绩与现行规则不同，补练从本题起点重新取证。':'从此步补练按现行规则重新核对。'}</p>}
            {!r.passed&&<div className="air-cue">
              <h2>交卷时 · {r.title}</h2>
              {!submitted&&r.pending&&r.pending.hint!==selected?.issue?.hint&&<p>{r.pending.hint}</p>}
              {!submitted&&<button onClick={()=>jump(0)}>查看交卷现场</button>}
            </div>}
            {selected&&<>
              <h2>{source?'当时取证 · '+source.label:'当时操作 · '+describe(selected)}</h2>
              {selected.source&&<button onClick={()=>{
                showProof(!proof)
                const {target,screen}=source?selected:selected.source!
                focus(subject(target,screen).view)
              }}>{source?'返回作答时刻':'查看'+selected.source.label}</button>}
              {source&&<p>{source.question}</p>}
              {!source&&selected.fixedAt&&<button className="exam-event" onClick={()=>jump(selected.fixedAt!)}>查看修正时刻<ChevronRight/></button>}
            </>}
            <ExamEvidence frame={source?undefined:selected} submission={submitted?r:undefined}
              control={part.label} reading={currentReading(part.id,power,systems,modes)} instruments={instruments(state)}/>
            <div className="row">
              <button className={!r.passed?'primary':undefined} onClick={()=>{reset(id,'retry',restartRetry?[]:retryActions(frames,retryStep));if(!restartRetry) focus(part.view)}}>{restartRetry?'从本题起点补练':'从此步补练'}</button>
              <button title={similar.title+' · 补练不计独立'} onClick={()=>{reset(similar.id,'retry');setRetryFrom(retryFrom?undefined:id)}}>练相近条件 · {similar.id.at(-1)}</button>
              <button className={r.passed && kind!=='solo'?'primary':undefined} onClick={()=>reset(retryFrom??id)}>从原起点重考{retryFrom&&' · '+retryFrom.at(-1)}</button>
            </div>
            {frames.length>0&&<>
              <select aria-label="操作时刻" value={source?.step===0?-1:moment} onChange={e=>jump(Number(e.target.value))}>
                {source?.step===0&&<option disabled value={-1}>初始状态</option>}
                <option value={0}>交卷现场</option>
                {frames.map((frame,i)=><option key={i} value={i+1}>{i+1}　{frame.label}</option>)}
              </select>
              <div className="row"><button disabled={!submitted&&moment<=1} onClick={()=>jump(submitted?frames.length:moment-1)}>上一步</button>
                <span>{submitted?'交卷现场':!moment?'初始状态':'第 '+moment+' 步'+(source?' · 取证':selected?.source?' · 作答':'')}</span>
                <button disabled={submitted} onClick={()=>jump(moment===frames.length?0:moment+1)}>下一步</button></div>
            </>}
            {!passedSolo && <SendGuide aircraft="737" chapter={evidence.guide} control={part.id}/>}
            {principle}
            <div className="row">
              {part.view&&<button onClick={()=>focus(part.view)}>{submitted&&r.pending?'定位待改处':'定位实物'}</button>}
              <button onClick={()=>focus(layout.view(screen))}>对应屏幕</button>
              <button onClick={()=>{choose(part);inspect(true)}}>查阅该处</button>
              <a href={'/companion/#737/guide/'+evidence.guide} target="_blank" rel="noreferrer">本段伴学</a>
            </div>
            {frames.map((frame,j)=>frame.issue&&<button className="exam-event" key={j} onClick={()=>jump(j+1)}>
              {issueStatus(frame)} · {frame.title} / {j+1}<ChevronRight/></button>)}
          </div>:paused?<p role="status">已暂停，保留现场和读数。</p>:<>
            <div className="row"><h2>{r.title}</h2><small>{kind==='solo'?'无提示 · 独立':kinds[kind]+' · 不计独立'}</small></div>
            <p>{r.task}</p>
            {kind!=='solo'&&!r.passed&&<div className="air-cue">
              <p>{!r.pending?'请按仪表和灯窗读回。':help===0?r.principle:help===1?r.pending.region:r.pending.hint}</p>
              {r.pending&&(help<2?<button onClick={()=>hint(help+1)}>{help?'操作提示':'区域提示'}<ChevronRight/></button>:
                <button onClick={()=>focus(subject(r.target,r.screen).view)}>定位实物</button>)}
            </div>}
            <div className="air-motion" role="group" aria-label="实物点击方式">
              <button aria-pressed={!direction} onClick={()=>turn(undefined)}>自动</button>
              {Object.entries(layout.directions).map(([step,name])=><button key={step} aria-pressed={direction===step}
                onClick={()=>turn(direction===step?undefined:step as ModeStep)}>{name}</button>)}
            </div>
            <div className="row air-ground">
              {!modes&&<button onClick={()=>touch('gpu')}>{systems.externalAvailable?'撤去 GPU':'请求 GPU'}</button>}
              <button disabled={!pendingFrame} onClick={()=>touch('advance')}>推进模拟</button>
              <button disabled={!frames.length} onClick={()=>{say('');animate(undefined);record(actions.slice(0,-1))}}>撤销上步</button>
            </div>
            <p role="status" className="air-result">{message||live}</p>
            {signal&&<small>{signal.caption} · 音量 {signal.volume}/4</small>}
            <div className="air-question"><h2>{r.question}</h2>
              {r.choices.map((choice,answer)=><button key={choice} onClick={()=>mark({answer})}>{choice}<ChevronRight/></button>)}
            </div>
            <button className="primary" onClick={submit}>交卷复盘</button>
            <div className="row"><small>已记录 {frames.length} 步</small>
              {kind==='solo'&&<button onClick={()=>request('hint')}>查看提示</button>}
              <button onClick={()=>request('tablet')}>平板伴学</button>
              {kind!=='solo'&&<button onClick={()=>reset(retryFrom??id)}>从原起点重考{retryFrom&&' · '+retryFrom.at(-1)}</button>}
            </div>
          </>}
          <details><summary>考卷记录 · {saved.length}</summary>
            {!review&&actions.length>0?<p>交卷后可以打开往期记录。</p>:saved.map(item=><button key={item.key} onClick={()=>{
              reset(id,item.kind,item.actions,item)
              setReadingKey(item.key)
              saveTaskBookmark('737',airlinerReviewHash('737',id,item.key),'复盘 · '+cases.find(c=>c.id===id)!.title)
            }}>
              {kinds[item.kind]}{item.passed?'通过':'未通过'} · {new Date(item.date).toLocaleString()}<ChevronRight/></button>)}
            <button onClick={()=>clear.current?.showModal()}>清理 737 MAX 8 考卷</button>
          </details>
          <details><summary>操作与课堂范围</summary>
            <p>操作开关，点读显示和灯窗，再回答本段问题。最后交卷复盘。方向键转头，方括号瞄准，Enter 操作，滚轮或双指滚动变焦。</p>
            {!modes&&<p>上下拖动 BAT 护盖或拨杆。按住 GRD PWR 的 ON 或 OFF，松开回中。</p>}
            {avionics&&<p>点机长 CDU 后输入字符，Shift 加 1–6 选左行，退格清除。点应答机码窗后输入 0 至 7。拨杆和旋钮用「点读」核对位置。</p>}
            {modes&&<p>按住 HEADING 内钮上下拖动或滚动，一格 1°。本题逐幅推进。用「点读」查闪灯，切回「自动」再按灯确认。</p>}
            <p>固定样本与虚构数据。只核实网页课堂，游戏差异待核。记录保存在当前浏览器。</p>
          </details>
        </>}
      </div></aside>
    </main>
    <dialog ref={dialog} aria-label="转为带练">
      <h2>转为带练？</h2><p>保留操作、暂存输入和读数。本轮不计独立成绩。</p>
      <div className="row"><button onClick={()=>dialog.current?.close()}>继续独立</button>
        <button className="primary" onClick={()=>{dialog.current?.close();setKind('guided');open()}}>转为带练</button></div>
    </dialog>
    <dialog ref={clear} aria-label="清理考卷">
      <h2>清理全部 737 MAX 8 考卷？</h2><p>删除本浏览器中六个情景的独立、带练和补练考卷。保留旧课和游戏自查。</p>
      <div className="row"><button onClick={()=>clear.current?.close()}>取消</button>
        <button onClick={()=>{clear.current?.close();warn(clearExams());update(loadExams())}}>确认清理</button></div>
    </dialog>
  </div>
}
