import SendGuide from '../../SendGuide'
import { headingAction, useFlightPrinciple } from './FlightPrinciple'
import { useEnergyPrinciple } from './EnergyPrinciple'
import { currentReading } from './reading'
import { graduationHash, readGraduation, recordGraduation } from '../../graduation'
import { airlinerReviewHash, examHash, firstReviewStep, saveTaskBookmark } from '../../taskBookmark'
import { useCockpitDisplay } from '../../CockpitDisplay'
import { ExamEvidence, issueStatus } from '../ExamEvidence'
import { useAirlinerTask } from '../useLessonBookmark'
import { useEffect, useMemo, useRef, useState, type ComponentProps } from 'react'
import { ArrowLeft, ChevronRight, RotateCcw } from 'lucide-react'
import Cockpit, { type View } from '../Cockpit'
import Lookup from '../Lookup'
import { Model, target } from './Model'
import SystemsDeck, { engineFeedback, engineTargets, engineViews } from './SystemsDeck'
import { avionicsTargets, avionicsViews } from './AvionicsDeck'
import { flightTargets, flightViews, modeViews } from './ModesDeck'
import { actionName, locatePart, resolvePart, type Action } from './cockpit'
import { systemIndications, systemPower } from './systems'
import { canAdvance, masterLocked, engineLabels, engineReadings, type EngineAction } from './engines'
import { avionicsReadings, dialMoved, isAvionics, operateAvionics, radioDials } from './avionics'
import { feedback, keyLabels, keyToNode } from './avionicsInput'
import { isModes, modeControls, modeReadings, operateModes, type ModeControl } from './modes'
import { readLabels, type ModeRead } from './modesLesson'
import { fcuDials, modeDescription, readModeArea } from './modesInput'
import { examCases, replayExam, retryActions, type ExamAction, type ExamId } from './exam'
import { clearExams, examPrefix, kinds, loadExams, saveExam, type ExamEntry, type ExamRecord } from './examLog'
import './exam.css'

const cases=examCases()
const layouts={
  ground:{views:engineViews,targets:engineTargets},
  avionics:{views:avionicsViews,targets:avionicsTargets},
  modes:{views:flightViews,targets:flightTargets}
}
const motions=['left','right','push','pull'] as const
type Frame=ReturnType<typeof replayExam>['frames'][number]
type Card={id:string;label?:string;view?:View}

function subject(id:string,screen?:string):Card|undefined {
  if(id in readLabels) return {id:id==='fcu'?'fcu':id==='speed-band'?'pfd':'fma',view:modeViews[id]}
  if(id==='tick'||id==='play'||id==='reset') return {id:'fma',view:screen?modeViews[screen]:flightViews.FMA}
  if(id==='gpu') return {id,view:engineViews.机载平板}
  if(id==='advance') return resolvePart(screen??'sd')
  return resolvePart(id)
}

function describe(frame:Frame,previous?:Frame,legacy=false) {
  const {action,state:s,label}=frame
  if('answer' in action) return label
  const {id}=action
  if(isModes(s)) return modeDescription({state:s,event:id==='tick'?{type:'tick'}:
    id in readLabels?{type:'read',id:id as ModeRead}:{type:'control',id:id as ModeControl,action:action.action}})
  if(isAvionics(s)) return feedback(id,s,previous && isAvionics(previous.state)?previous.state:undefined,legacy)
  return engineFeedback(id as EngineAction,s,previous?.state)
}

function instruments(s:Frame['state']) {
  if(isModes(s)) {
    const r=modeReadings(s)!
    return [r.thrust||'—',r.vertical+' '+r.verticalArmed,r.lateral+(r.lateralArmed?' · NAV 预位':''),r.ap||'—',r.fd,
      r.athr==='active'?'A/THR 白':r.athr==='armed'?'A/THR 蓝':'—'].join(' / ')
  }
  const i=systemIndications(s)
  if(!i.readable) return i.sd??'无可读显示'
  if(isAvionics(s)) {
    const r=avionicsReadings(s)!
    return [r.page,r.scratchpad||s.flight,'ND '+r.to,r.active&&r.active+' / '+r.standby,r.code+' '+s.mode].filter(Boolean).join(' · ')
  }
  const e=engineReadings(s)!
  return (i.sd==='ELEC'?i.source+' · ':'')+'SD '+i.sd+' · FF '+e.left.ff+' / '+e.right.ff+' KG/H'
}

export default function ExamDeck({night,header,play,back}:ComponentProps<typeof SystemsDeck>) {
  const task=useAirlinerTask()
  const [log,update]=useState(()=>loadExams())
  const [original]=useState(()=>task?.recordKey?log.records.find(item=>item.key===task.recordKey&&item.id===task.question):undefined)
  const [id,setId]=useState<ExamId>((task?.question??'ground-A') as ExamId)
  const [retryFrom,setRetryFrom]=useState((original?.retryFrom??task?.retryFrom) as ExamId|undefined)
  const [kind,setKind]=useState<ExamEntry['kind']>(original?.kind??(retryFrom?'retry':'solo'))
  const [actions,record]=useState<ExamAction[]>(original?.actions??[])
  const [legacy,setLegacy]=useState(original?.legacy??false)
  const r=useMemo(()=>replayExam(id,actions,legacy),[id,actions,legacy])
  const {frames}=r
  const [cursor,seek]=useState<number|undefined>(()=>original?firstReviewStep(frames,location.hash,original.key):undefined)
  const similar=cases.find(item=>item.id!==id&&item.id.startsWith(r.type))!
  const review=cursor!==undefined
  // 0 表示交卷现场，1 起才是操作时刻。两者即使共享飞机状态，待改项也可能与尾帧不同。
  const submitted=cursor===0
  const passedSolo=submitted && kind==='solo' && r.passed
  const selected=submitted?undefined:frames[(cursor??frames.length)-1]
  const state=selected?.state??r.state
  const power=useMemo(()=>systemPower(state),[state])
  const [aim,focus]=useState<View>()
  const [press,animate]=useState<{id:string;action?:Action}>()
  const [motion,turn]=useState<Action>('right')
  const [message,say]=useState('')
  const [help,hint]=useState(0)
  const [lookup,inspect]=useState(false)
  const [card,choose]=useState<Card>()
  const [running,run]=useState(false)
  const {interrupted}=useCockpitDisplay()
  const [paused,pause]=useState(false)
  const [warning,warn]=useState('')
  const [readingKey,setReadingKey]=useState(task?.recordKey)
  const entry=useRef('')
  const rail=useRef<HTMLDivElement>(null)
  const dialog=useRef<HTMLDialogElement>(null)
  const clear=useRef<HTMLDialogElement>(null)
  const requested=useRef<'lookup'|'tablet'|'hint'>('lookup')
  const saved=log.records.filter(item=>item.id===id)
  const evidence=selected??r
  const part=subject(evidence.target,evidence.screen)
  const screen=evidence.screen && subject(evidence.screen)
  const frozen=paused||review||lookup||interrupted
  const mode=r.type==='modes'
  const radio=r.type==='avionics'
  const energy=useEnergyPrinciple({
    state,enabled:review && r.type==='ground',replay:cursor,focus,exitCard:()=>inspect(false),suggested:'power'
  })
  const flight=useFlightPrinciple({
    state,enabled:review && (mode||radio),replay:cursor,focus,exitCard:()=>inspect(false),views:mode?modeViews:undefined,
    suggested:mode?'track':id==='avionics-B'?'route':'radio',motion:mode && review?headingAction(frames,cursor||frames.length):undefined
  })
  const trace=mode||radio?flight:energy
  const live=selected?.accepted===true?r.passed?'读回已记录，可以交卷。':'本段已核对。':
    selected?.accepted===false?'尚未吻合，请重新核对。':selected?describe(selected,frames.at(-2),legacy):''
  useEffect(()=>{
    if(original&&cursor!==undefined) {
      saveTaskBookmark('a320',airlinerReviewHash('a320',id,original.key),'复盘 · '+cases.find(item=>item.id===id)!.title)
      jump(cursor)
    }
    const read=(e:StorageEvent)=>{if(!e.key||e.key.startsWith(examPrefix)) update(loadExams())}
    window.addEventListener('storage',read)
    return ()=>window.removeEventListener('storage',read)
  },[])

  useEffect(()=>{
    if(!running||frozen||!isModes(state)) return
    const stop=()=>run(false)
    window.addEventListener('blur',stop)
    const timer=window.setTimeout(()=>{
      const next=operateModes(state,'tick')
      if(next===state) {
        say('画面已停，当前条件下没有下一帧。')
        return stop()
      }
      record(list=>[...list,{id:'tick'}])
      if(next.navActive!==state.navActive||next.vertical!==state.vertical) {
        say('画面已停，可点读或继续播放。')
        stop()
      }
    },280)
    return ()=>{clearTimeout(timer);window.removeEventListener('blur',stop)}
  },[running,state,frozen])

  useEffect(()=>{
    if(!review&&!readingKey) saveTaskBookmark('a320',examHash('a320',id,retryFrom),
      (retryFrom?'相近条件补练 · ':'从原题开始 · ')+cases.find(item=>item.id===id)!.title)
  },[id,review,readingKey,retryFrom])

  function reset(next:ExamId,mode:ExamEntry['kind']='solo',list:ExamAction[]=[],archive?:ExamRecord) {
    energy.close()
    flight.close()
    setLegacy(archive?.legacy??false)
    setReadingKey(undefined)
    if(mode!=='retry'||archive) setRetryFrom(archive?.retryFrom)
    setId(next)
    setKind(mode)
    record(list)
    if(archive) {
      const paper=replayExam(next,list,archive.legacy)
      jump(firstReviewStep(paper.frames),paper)
    } else {
      seek(undefined)
      focus({...layouts[r.type].views.回正})
    }
    run(false)
    pause(false)
    animate(undefined)
    hint(0)
    turn('right')
    say('')
    entry.current=''
    rail.current?.scrollTo(0,0)
  }
  function submit() {
    recordGraduation('a320',id,kind,r.passed,r.passed?'':r.pending?.hint??r.question)
    const error=saveExam({id,kind,actions,retryFrom})
    warn(error)
    if(!error) update(loadExams())
    run(false)
    jump(firstReviewStep(frames))
    animate(undefined)
    rail.current?.scrollTo(0,0)
  }
  function open() {
    if(requested.current==='hint') return hint(1)
    if(requested.current==='tablet') {
      const step=r.guide
      window.open('/companion/#a320/guide/'+step,'_blank','noopener')
      return
    }
    choose(undefined)
    inspect(true)
  }
  function request(what:typeof requested.current) {
    run(false)
    requested.current=what
    if(!review && kind==='solo') dialog.current?.showModal()
    else open()
  }
  function mark(action:ExamAction) {
    run(false)
    say('')
    hint(0)
    animate(undefined)
    record(list=>[...list,action])
  }
  function touch(node:string) {
    const rotary=radioDials.includes(node)
    const read=radio?['efb','mcdu','nd','pfd','rmp','rmp-stby','xpdr']:['ewd','sd','efb','thrust-1','thrust-2','rud-trim-read']
    entry.current=node.startsWith('mcdu')?'mcdu':node.startsWith('xpdr')?'xpdr':''
    mark({id:node,action:rotary?motion:undefined})
    if(node==='gpu'||node==='advance'||read.includes(node)||masterLocked(state,node)) return
    if(rotary && isAvionics(state) && !dialMoved(state,operateAvionics(state,node,motion==='left'?-1:1))) return
    play(node)
    if(!rotary && !/^(rmp-on|eng-|adirs-|trim-|park-brk|speed-brake|flaps|beacon|nav-logo|seat-belts|dome)/.test(node)) animate({id:node})
  }
  function hit(name:string,uv?:{x:number;y:number},input=motion) {
    const part=resolvePart(name)
    const area=mode && readModeArea(name,uv)
    if(lookup) return choose(area?subject(area):part)
    if(review) return trace.read(area || (target(name,false)??name),uv)
    if(frozen||dialog.current?.open||clear.current?.open) return
    if(area) return mark({id:area})
    if(part?.lamp) return say(part.lamp)
    const node=part?.node
    const valid=node && !name.endsWith('Label') && (mode?node in modeControls:radio?
      node in keyLabels && !name.endsWith('Light') && !(name.endsWith('Legend') && ['bat-1','bat-2','ext-pwr'].includes(node)):
      node in engineLabels && (!name.endsWith('Legend')||node.startsWith('ecam-')||['eng-1','eng-2','park-brk'].includes(node)))
    if(!valid) return say(part?part.label+' · 仅辨认':'此处没有可操作的设备。')
    if(!isModes(state)) return touch(node)
    if(node==='alt-step' && (input==='push'||input==='pull')) return say('100 / 1000 · 选择环只能左右转动。')
    const action=['hdg','speed','vs','alt','alt-step'].includes(node)?input:
      node.startsWith('thrust-')?state.lever==='CL'?'advance':'retard':'press'
    mark({id:node,action})
    play(node)
    if(action==='press'||action==='push'||action==='pull') animate({id:node,action})
  }
  function jump(step:number,paper=r) {
    seek(step)
    const {target,screen}=step===0?paper:paper.frames[step-1]
    const point=subject(target,screen)
    if(point?.view) focus({...point.view})
  }
  if(readingKey&&!log.records.some(item=>item.key===readingKey&&item.id===id)) return <main className="placeholder" role="alert">
    <h2>这份考卷无法读取</h2><p>{log.warning||'考卷已清理或不属于当前题组。'}</p>
    <button className="primary" onClick={()=>reset(id)}>从原题开始</button>
    <a href="#/courses/history">返回学习记录</a>
  </main>
  return <div className={'app air-deck'+(night?' night':'')}
    onPointerDown={()=>entry.current=''} onBlurCapture={()=>entry.current=''}
    onKeyDown={e=>{
      if(lookup && e.key==='Escape') return inspect(false)
      if(!(e.target instanceof HTMLCanvasElement)||frozen||e.nativeEvent.isComposing) return
      if(e.defaultPrevented||e.key==='Escape') {
        if(e.key!=='Enter') entry.current=''
        return
      }
      if(mode && /^[1-4]$/.test(e.key) && !e.ctrlKey && !e.altKey && !e.metaKey) turn(motions[Number(e.key)-1])
      const node=radio && keyToNode(entry.current,e)
      if(node) {
        e.preventDefault()
        if(!e.repeat) touch(node)
      }
    }}>
    {header(lookup,lookup?()=>inspect(false):()=>request('lookup'))}
    <main>
      <Cockpit label="A320neo 三维座舱" {...layouts[r.type]} aim={aim} hit={hit} lookup={lookup} night={night}
        dial={frozen||!isModes(state)?undefined:fcuDials((node,action)=>hit(node,undefined,action),state.step)}>
        <Model step={frozen?undefined:actions.length}
          key={r.type} state={power} systems={state} night={night} press={press}/>
      </Cockpit>
      <aside><div className="air-rail air-exam" ref={rail}>
        {lookup?<><div className="row"><button onClick={()=>inspect(false)}><ArrowLeft/>{review?'回到复盘':'回到练习'}</button><span>只读 · 已暂停</span></div>
          <Lookup principle={trace.card(card?.id)} picked={card?.id} cockpit={{view:card?.view,focus,status:currentReading(card?.id,power,state)}}
            choose={(id,term)=>choose(id?{id,view:locatePart(id,term)?.view}:undefined)}/>
        </>:<>
          <div className="row"><button onClick={back}><ArrowLeft/>上电对照</button>
            {!review && <button aria-label="重置本题" onClick={()=>reset(id,kind)}><RotateCcw/>重置</button>}</div>
          <div className="row"><h1>{review?'交卷复盘':kind==='solo'?'独立重做':kinds[kind]}</h1>
            {!review && <button onClick={()=>{run(false);pause(!paused)}}>{paused?'继续练习':'暂停'}</button>}</div>
          <select aria-label="考核情景" value={id} onChange={e=>flight.confirmChange() && reset(e.target.value as ExamId)}>
            {cases.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}
          </select>
          {(warning||log.warning) && <p role="alert">{warning||log.warning}</p>}
          {review?<div className="exam-report">
            {readGraduation('a320').started && <a className="text" href={graduationHash('a320')}>返回毕业报告</a>}
            <p role="status" className={r.passed?'air-met':'air-result'}>{kinds[kind]}{r.passed?'通过':'未通过'} · {frames.length} 步</p>
            {passedSolo && <SendGuide primary aircraft="a320" chapter={replayExam(id,[],legacy).guide}/>}
            {legacy && <p>历史规则复盘。{radio?'这份旧航电题从原题起点按现行规则补练。':'补练按现行规则核对。'}</p>}
            {!r.passed && <div className="air-cue">
              <h2>交卷时 · {r.title}</h2>
              {!submitted&&r.pending&&r.pending.hint!==selected?.issue?.hint&&<p>{r.pending.hint}</p>}
              {!submitted && <button onClick={()=>jump(0)}>查看交卷现场</button>}
            </div>}
            {selected && <>
              <h2>当时操作 · {describe(selected,frames[cursor-2],legacy)}</h2>
              {selected.fixedAt && <button className="exam-event" onClick={()=>jump(selected.fixedAt!)}>查看修正时刻<ChevronRight/></button>}
            </>}
            <ExamEvidence frame={selected} submission={submitted?r:undefined}
              control={part?.label} reading={currentReading(part?.id,power,state)} instruments={instruments(state)}/>
            <div className="row">
              <button className={!r.passed?'primary':undefined} onClick={()=>{reset(id,'retry',legacy && radio?[]:retryActions(frames,submitted?frames.length:cursor));if(part?.view && !(legacy && radio)) focus({...part.view})}}>{legacy && radio?'从本题开始补练':'从此步补练'}</button>
              <button title={similar.title+' · 补练不计独立'} onClick={()=>{reset(similar.id,'retry');setRetryFrom(retryFrom?undefined:id)}}>练相近条件 · {similar.id.at(-1)}</button>
              <button className={r.passed && kind!=='solo'?'primary':undefined} onClick={()=>reset(retryFrom??id)}>从原起点重考{retryFrom&&' · '+retryFrom.at(-1)}</button>
            </div>
            {frames.length>0 && <>
              <select aria-label="操作时刻" value={cursor} onChange={e=>jump(Number(e.target.value))}>
                <option value={0}>交卷现场</option>
                {frames.map((frame,i)=><option key={i} value={i+1}>{i+1}　{frame.label}</option>)}
              </select>
              <div className="row"><button disabled={cursor===1} onClick={()=>jump(submitted?frames.length:cursor-1)}>上一步</button>
                <span>{submitted?'交卷现场':'第 '+cursor+' 步'}</span>
                <button disabled={submitted} onClick={()=>jump(cursor===frames.length?0:cursor+1)}>下一步</button></div>
            </>}
            {!passedSolo && <SendGuide aircraft="a320" chapter={evidence.guide} control={part?.id}/>}
            {trace.panel}
            <div className="row">
              {part?.view && <button onClick={()=>focus({...part.view!})}>{submitted && r.pending?'定位待改处':'定位实物'}</button>}
              {screen && <button onClick={()=>focus({...screen.view!})}>对应屏幕</button>}
              {part && <button onClick={()=>{choose(part);inspect(true)}}>查阅该处</button>}
            </div>
            {frames.map((frame,j)=>frame.issue && <button className="exam-event" key={j} onClick={()=>jump(j+1)}>
              {issueStatus(frame)} · {frame.title} / {j+1}<ChevronRight/></button>)}
          </div>:paused?<p role="status">已暂停，保留现场和读数。</p>:<>
            <div className="row"><h2>{r.title}</h2><small>{kind==='solo'?'无提示 · 独立':kinds[kind]+' · 不计独立'}</small></div>
            <p>{r.task}</p>
            {kind!=='solo' && !r.passed && <div className="air-cue">
              <p>{!r.pending?'请按仪表和灯窗读回。':help===0?r.principle:help===1?r.pending.region:r.pending.hint}</p>
              {r.pending && (help<2?<button onClick={()=>hint(help+1)}>{help?'操作提示':'区域提示'}<ChevronRight/></button>:
                <button onClick={()=>{const v=subject(r.pending!.target,r.screen)?.view;if(v) focus({...v})}}>定位实物</button>)}
            </div>}
            {(mode||radio) && <div className="air-motion">
              {motions.slice(0,mode?4:2).map(action=><button key={action} aria-pressed={motion===action}
                onClick={()=>turn(action)}>{actionName[action]}</button>)}
            </div>}
            <div className="row air-ground">
              {mode?<button onClick={()=>{run(!running);say(running?'画面已停。':'仪表播放中')}}>{running?'停住仪表':'播放仪表'}</button>:<>
                <button onClick={()=>touch('gpu')}>{state.externalAvailable?'撤去 GPU':'请求 GPU'}</button>
                <button disabled={isAvionics(state)?!state.selfTest:!canAdvance(state)} onClick={()=>touch('advance')}>推进模拟</button>
              </>}
              <button disabled={!frames.length} onClick={()=>{run(false);say('');animate(undefined);record(actions.slice(0,-1))}}>撤销上步</button>
            </div>
            <p role="status" className="air-result">{message||live}</p>
            <div className="air-question"><h2>{r.question}</h2>
              {r.choices.map((choice,answer)=><button key={choice} onClick={()=>mark({answer})}>{choice}<ChevronRight/></button>)}
            </div>
            <button className="primary" onClick={submit}>交卷复盘</button>
            <div className="row"><small>已记录 {frames.length} 步</small>
              {kind==='solo' && <button onClick={()=>request('hint')}>查看提示</button>}
              <button onClick={()=>request('tablet')}>平板伴学</button>
              {kind==='retry' && <button onClick={()=>reset(retryFrom??id)}>从原起点重考{retryFrom&&' · '+retryFrom.at(-1)}</button>}</div>
          </>}
          <details><summary>考卷记录 · {saved.length}</summary>
            {!review && actions.length>0?<p>交卷后可以打开往期记录。</p>:saved.map(item=><button key={item.key} onClick={()=>{
              reset(id,item.kind,item.actions,item)
              setReadingKey(item.key)
              saveTaskBookmark('a320',airlinerReviewHash('a320',id,item.key),'复盘 · '+cases.find(c=>c.id===id)!.title)
            }}>
              {kinds[item.kind]}{item.passed?'通过':'未通过'} · {new Date(item.date).toLocaleString()}<ChevronRight/></button>)}
            <button onClick={()=>{run(false);clear.current?.showModal()}}>清理 A320neo 考卷</button>
          </details>
          <details><summary>操作与课堂范围</summary>
            <p>点画布上的开关和屏幕，选读回后切段。未做完也可交卷。方向键转头，方括号瞄准，Enter 操作，滚轮或双指滚动变焦。</p>
            {radio && <p>点左 MCDU 后打字。Shift 或 Alt 加 1–6 选左右行，退格清除。点 ATC 码窗后用退格清旧码，输入 0 至 7，最后单独核对模式。先选转向，再点旋钮。</p>}
            {mode && <p>按住 HDG、ALT 或步进环，上下拖动或用滚轮精调，向上增大。指向 HDG 或 ALT 可点推入或拉出。画布聚焦时用 1–4 选择左转、右转、推入或拉出，再点旋钮。播放到模式切换时画面停住。</p>}
            <p>固定样本与虚构数据。读回只核实本题，未连接游戏，版本和交互差异待核。记录仅保存在本浏览器。</p>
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
      <h2>清理全部 A320neo 考卷？</h2><p>删除本浏览器中六个情景的独立、带练和补练考卷。保留旧课和游戏自查。</p>
      <div className="row"><button onClick={()=>clear.current?.close()}>取消</button>
        <button onClick={()=>{clear.current?.close();warn(clearExams());update(loadExams())}}>确认清理</button></div>
    </dialog>
  </div>
}
