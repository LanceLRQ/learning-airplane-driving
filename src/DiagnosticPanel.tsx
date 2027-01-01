import { c172ExamRoute, coldTaskRoute, readTaskBookmark } from './taskBookmark'
import SendGuide from './SendGuide'
import { useLayoutEffect, useReducer, useRef } from 'react'
import type { submitAttempt } from './integrationHistory'
import { ChevronDown, Keyboard, Pause, Play, RefreshCw, Square, X } from 'lucide-react'
import { GuideButton } from './StudyDialogs'
import { PanelControls, PilotControls } from './Controls'
import { pilotPowerStep } from './autopilotGround'
import { diagnosticGroups, diagnosticHash, diagnosticRoute, diagnosticVariant, integrationTitle, observationTopics, turnaroundHash, type DiagnosticId } from './courseRoutes'
import { diagnostics, diagnosticPhase, type DiagnosticRound } from './diagnostics'
import { details, explain, type Device } from './guide'
import { mapPredictions, type beginObservation } from './diagnosticPractice'
import { items } from './catalog'
import { readings } from './panel'
import { timeLabel } from './timeLabel'
import type { useAircraft } from './session'

type Props={
  questionRef:React.RefObject<HTMLSelectElement|null>
  principle?:React.ReactNode
  round:DiagnosticRound
  drill:boolean
  result?:ReturnType<typeof submitAttempt>
  submit:()=>void
  review:()=>void
  aircraft:ReturnType<typeof useAircraft>
  restart:()=>void
  start:(id:DiagnosticId)=>void
  hint:()=>void
  locate:(device:Device)=>void
  inspecting:boolean
  inspect:()=>void
  group:number
  onGroup:(index:number)=>void
  close:()=>void
}

function diagnosticTargets(id:DiagnosticId) {
  return id.startsWith('mfd')?[explain('Bat'),explain('Bus2'),details.find(d=>d.readout===604)]:
    id.startsWith('com2')?[explain('Listen2'),details.find(d=>d.mark==='COM ↔')]:
    id.startsWith('route')?[details.find(d=>d.mark==='CDI'),details.find(d=>d.name==='导航模式')]:
    [details.find(d=>d.mark==='VS'),details.find(d=>d.mark===(id==='altitude-a'?'NOSE +':'NOSE −'))]
}

export function Diagnostics({questionRef,principle,round,drill,result,submit,review,aircraft,start,restart,hint,locate,inspect,inspecting,group,onGroup,close}:Props) {
  const confirm=useRef<HTMLDialogElement>(null)
  const verdict=useRef<HTMLHeadingElement>(null)
  const saved=useRef<HTMLParagraphElement>(null)
  const {passed,retryFrom}=result?.review??{}
  useLayoutEffect(()=>{
    if(result) (result.warning?saved:verdict).current?.focus()
  },[result])
  const {p,playing,paused,recorded}=aircraft
  const {id,before,after,guided}=round
  const question=diagnostics[id]
  const phase=diagnosticPhase(round,p)
  const blocked=p.afcs && pilotPowerStep(p)
  const status={
    check:'取证 '+before.length+' / '+question.before.length,
    retry:'起点已改变。恢复起点后再取证，或重新开始。',
    missed:'错过自检或供电中断，请重新开始。',
    wait:'自检中，等右屏出现有效读数。',
    correct:'已取证，请核对并纠正。',
    read:'复读 '+after.length+' / '+question.after.length,
    done:drill?'补练完成':guided?'带练完成':'独立通过'
  }
  const disabled=playing || paused
  const independent=!guided && !drill
  const emphasizeRetry=passed && !independent
  const switches=id.startsWith('com2') || id.startsWith('mfd')
  const targets=diagnosticTargets(id)
  return <aside className="study ground-exam" aria-label="按现象排查">
    <div className="caption row">
      <h1>{result?'C172 · '+integrationTitle(id):'哪里卡住了'}</h1>
      <button className="tool" aria-label="暂停练习" title="暂停练习" onClick={aircraft.pause} disabled={disabled}><Pause/></button>
      <button className="tool" aria-label="收起侧栏" title="收起侧栏" onClick={close}><X/></button>
    </div>
    <div className="settings" key={id}>
      {principle}
      {!result && <div className="row ground-select">
        <label>短题
          <select ref={questionRef} aria-label="排查题目" value={id} onChange={e=>start(e.currentTarget.value as DiagnosticId)}>
            {diagnosticGroups.map(({title,ids})=>ids.map((key,i)=>
              <option key={key} value={key}>{title} · {i?'B':'A'}</option>))}
          </select>
        </label>
      </div>}
      <p className="quiet">{drill?'单题补练':guided?'带练':'独立练习'}{retryFrom && ' · 原题 '+diagnosticVariant(retryFrom)} · {p.afcs?'固定巡航':'固定停机位'} · 游戏待核</p>
      <p>{question.task}</p>
      {!result && <p className="quiet">先点读现场，再纠正并复读。{switches?'读开关先选「指认开关」，再点实物。':''}键盘用准星和 Enter。</p>}
      <div className="ground" aria-live="polite">
        {playing?<h3>回放中</h3>:<>
          <h3 ref={verdict} tabIndex={result?-1:undefined} className={phase==='done'?'ok':''}>{result && !passed?'未通过':status[phase]}</h3>
          {before.length>0 && <div className="sample">初查 · {before.map(e=>e.label+' '+e.value).join(' / ')}</div>}
          {after.length>0 && <div className="sample">{round.captured?'截获前复读':'复读'} · {after.map(e=>e.label+' '+e.value).join(' / ')}</div>}
          {(blocked || round.message) && <p role="status">{blocked?.help ?? round.message}</p>}
        </>}
      </div>
      {result ? <>
        <p ref={saved} tabIndex={-1} role="status" className={result.warning?'warn':'ok'}>{result.warning || '已记入综合练习记录'}</p>
        <button className={passed?'text':'primary'} disabled={disabled} onClick={review}>回看现场</button>
        <SendGuide primary={passed && independent} aircraft="c172" chapter={'workshop/'+id}/>
        <a className="practice-link" href="#/courses/history">综合练习记录</a>
      </>:<>
      {!guided && <p className="quiet">打开提示后本轮转为带练，保留现场，不计独立成绩。</p>}
      <div className="segments">
        {switches && <button aria-pressed={inspecting} disabled={disabled} onClick={inspect}>{inspecting?'取消指认':'指认开关'}</button>}
        <GuideButton guided={!!guided} open={!!round.hint} disabled={disabled} toggle={hint}/>
      </div>
      {round.hint && !playing && <div className="coach-hint">
        <p>{question.help}</p>
        <a className="practice-link" href={'/companion/#workshop/'+id} target="_blank" rel="noopener">综合伴学</a>
        <div className="segments">
          {targets.map(d=>d && <button key={d.mark} aria-label={'定位 '+d.mark} onClick={()=>locate(d)}>{d.readout?'VOLTS':d.mark}</button>)}
        </div>
      </div>}
      {p.afcs && <PilotControls p={p} send={aircraft.send} disabled={disabled || inspecting} start={aircraft.start}/>}
      <details className="check-list">
        <summary><Keyboard/>操纵面板<ChevronDown/></summary>
        <PanelControls p={p} send={aircraft.send} group={group} onGroup={onGroup} disabled={disabled || inspecting} exam blind/>
      </details>
      </>}
      <a className="practice-link" href="#/courses/integrated">返回综合练习</a>
    </div>
    <div className={emphasizeRetry?'study-actions':'metrics row'}>
      <button className="text" onClick={aircraft.replay} disabled={!recorded || paused}>
        {playing?<Square/>:<Play/>}{playing?'停止回放':'操作回放'}
      </button>
      <button className={emphasizeRetry?'primary':'text'} onClick={restart}><RefreshCw/>{result?'原题重考':'重新开始'}</button>
    </div>
    {!result && <div className="study-actions">
      <span>交卷后记入本机记录</span>
      <button className="primary" disabled={disabled || !!blocked} onClick={()=>confirm.current?.showModal()}>交卷</button>
    </div>}
    <dialog className="decision" ref={confirm} aria-label="提交排查练习">
      <h2>现在交卷？</h2>
      <p>按交卷时的机况和读数记录结果，之后可回看和补练。</p>
      <div className="row">
        <button className="text" onClick={()=>confirm.current?.close()}>继续练习</button>
        <button className="primary" disabled={disabled || !!blocked} onClick={()=>{confirm.current?.close();submit()}}>确认交卷</button>
      </div>
    </dialog>
  </aside>
}


type ObservationProps=Pick<Props,'aircraft'|'group'|'onGroup'|'inspect'|'inspecting'|'close'|'locate'|'principle'> & {
  origin?:string
  run:ReturnType<typeof beginObservation>
  restart:(change?:boolean,start?:boolean)=>void
  update:()=>void
  index?:number
  seek:(index?:number)=>void
}

export function Observation({origin,run,aircraft,group,onGroup,inspect,inspecting,close,locate,principle,restart,update,index,seek}:ObservationProps) {
  const {id,topic,waiting,result,initial,final,checked,hint,guided,prediction}=run
  // 普通点读的 update 会结束开关指认，预测只刷新本栏。
  const [,refresh]=useReducer(n=>n+1,0)
  const mfd=topic==='mfd'
  const {p,paused}=aircraft
  const title=observationTopics[topic]
  const academy=history.state?.fromAcademy
  const controls=mfd?['Alt','Bat','Bus1','Bus2'] as const:['Mic1','Listen1','Mic2','Listen2'] as const
  const fields=mfd?[[0,'屏面中央'],[170,'RPM'],[604,'VOLTS'],[680,'AMPS']] as const:
    [[1,'COM1 现用'],[12,'COM1 收发'],[2,'COM1 待用'],[3,'COM2 现用'],[13,'COM2 收发'],[4,'COM2 待用']] as const
  const frames=result?run.frames:[]
  return <aside className="study ground-exam" aria-label="不看组别练">
    <div className="caption row">
      <h1>{title}</h1>
      {!result && !waiting && <button className="tool" aria-label="暂停练习" onClick={aircraft.pause} disabled={paused}><Pause/></button>}
      <button className="tool" aria-label="收起侧栏" onClick={close}><X/></button>
    </div>
    <div className="settings" key={id+String(!!result)}>
      {result && <div role="status">
        <h2 className={result.issue?'warn':'ok'}>{result.issue?'还需重练':guided?'求助后完成':'自己完成'}</h2>
        {result.issue && <p>{result.issue}</p>}
        <p>{result.summary}</p>
        {result.correction && <p>{result.correction}</p>}
      </div>}
      <span className="eyebrow">{guided?'已求助':'不看组别练'} · 本轮不计成绩</span>
      {!result && <>
        <p>{mfd?'恢复双屏可用，在右屏读回母线电压。':'让 COM2 收到 120.825，保留 COM1 两栏频率和 MIC 1。两台机内音量都要高于零。'}</p>
        <p className="quiet">{mfd?'初查点读当时的右屏画面和供电开关。':'初查点读目标频率和监听灯。'}结束初查后按需调整，再复读{mfd?'右屏 VOLTS':'现用频率和监听状态'}。</p>
        <p className="quiet">读开关先选「指认开关」。键盘可用准星和 Enter 或展开「键盘点读」。</p>
      </>}
      {waiting?<button className="primary" onClick={()=>restart(false,true)}>开始观察</button>:<>
        <div className="ground" aria-live="polite">
          {prediction && <div className="sample">本轮预测 · {prediction==='还缺证据'?prediction:'右屏'+prediction+'自己显示地图'}</div>}
          {initial.size>0 && <div className="sample">初查 · {[...initial.values()].join(' / ')}</div>}
          {result?.switches && <div className="sample">实际操作 · {result.switches}</div>}
          {final.size>0 && <div className="sample">复读 · {[...final.values()].join(' / ')}</div>}
          {!result && run.message && <p>{run.message}</p>}
          {run.canPredict() && <>
            <p id="map-question">保持刚才的开关，右屏会自己显示地图吗？</p>
            <div className="segments" role="group" aria-labelledby="map-question">
              {mapPredictions.map(choice=><button key={choice} disabled={paused} onClick={()=>{run.predict(choice);refresh()}}>{choice}</button>)}
              <button disabled={paused} onClick={()=>{run.predict();refresh()}}>略过</button>
            </div>
          </>}
          {result?.basis && <p>{result.basis}</p>}
          {mfd && result && !result.issue && <p>最后都有地图，刚才凭什么决定等不等？</p>}
        </div>
        {result?<>
          {frames.length>0 && <>
            <div className="row ground-select">
              <label>回看现场
                <select aria-label="回看现场" value={index??-1} onChange={e=>seek(Number(e.currentTarget.value))}>
                  <option value="-1">本轮结尾</option>
                  {frames.map((f,i)=><option key={i} value={i}>{timeLabel(f.at)} · {f.title} · {f.detail}</option>)}
                </select>
              </label>
            </div>
            {index!==undefined && <>
              <p>{frames[index].title} · {frames[index].detail}</p>
              <button className="text" onClick={()=>seek()}>返回本轮结果</button>
            </>}
          </>}
          <a className="practice-link" href={diagnosticHash(id)+'/practice'}>回到原题带练</a>
          <a className="practice-link" href={diagnosticHash(id)} onClick={event=>{
            const prior=readTaskBookmark('c172')?.href
            if (prior && (diagnosticRoute(prior) || c172ExamRoute(prior) || coldTaskRoute(prior)==='exam' || prior===turnaroundHash) &&
                !window.confirm('从本题开头独立排查？这会切换续学任务，未交卷的操作不会保留。')) event.preventDefault()
          }}>离开本轮，进入原题独立排查</a>
        </>:<>
          <div className="segments">
            <button aria-pressed={inspecting} onClick={inspect}>{inspecting?'取消指认':'指认开关'}</button>
            <GuideButton guided={guided} open={hint} disabled={paused} toggle={()=>{run.guide();update()}}/>
          </div>
          {hint && !run.missed && <>
            <div className="coach-hint">
              <p>{diagnostics[id].help}</p>
              <div className="segments">
                {diagnosticTargets(id).map(d=>d && <button key={d.mark} aria-label={'定位 '+d.mark} onClick={()=>locate(d)}>{d.readout?'VOLTS':d.mark}</button>)}
              </div>
            </div>
            {principle}
          </>}
          <details className="check-list">
            <summary><Keyboard/>键盘点读<ChevronDown/></summary>
            <div className="choices avionics-choices">
              {fields.map(([row,label])=><button key={row} onClick={()=>{
                run.point(!row && readings(p).mfd==='boot'?37:row,mfd?'mfd':'display')
                update()
              }}>点读 {label}</button>)}
              {controls.map(key=><button key={key} onClick={()=>{run.point(key);update()}}>点读 {items[key].mark}</button>)}
            </div>
          </details>
          <details className="check-list">
            <summary><Keyboard/>操纵面板<ChevronDown/></summary>
            <PanelControls p={p} send={aircraft.send} group={group} onGroup={onGroup} disabled={paused || inspecting} exam blind/>
          </details>
        </>}
      </>}
      <a className="practice-link" href={origin??(academy?(academy.home?'#/':'#/courses'):'#/courses/integrated/'+topic)}>
        {origin?'回到错题本':academy?'回到'+academy.path:'返回「'+title+'」'}
      </a>
    </div>
    {!waiting && <div className="metrics row">
      <button className="text" onClick={()=>restart()}><RefreshCw/>本段再来</button>
      <button className="text" onClick={()=>restart(true)}>换个起点</button>
    </div>}
    {!waiting && !result && <div className="study-actions">
      <button className="text" onClick={()=>{run.toggleInitial();update()}}>{checked?'回到初查':'结束初查'}</button>
      <button className="primary" disabled={paused} onClick={()=>{run.check();update()}}>核对本段</button>
    </div>}
  </aside>
}
