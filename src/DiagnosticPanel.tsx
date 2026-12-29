import SendGuide from './SendGuide'
import { useRef } from 'react'
import { ChevronDown, Keyboard, Pause, Play, RefreshCw, Square, X } from 'lucide-react'
import { GuideButton } from './StudyDialogs'
import { PanelControls, PilotControls } from './Controls'
import { pilotPowerStep } from './autopilotGround'
import { diagnosticGroups, type DiagnosticId } from './courseRoutes'
import { diagnostics, diagnosticPhase, type DiagnosticRound } from './diagnostics'
import { details, explain, type Device } from './guide'
import type { useAircraft } from './session'

type Props={
  principle?:React.ReactNode
  round:DiagnosticRound
  drill:boolean
  result?:{passed:boolean;warning:string}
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

export function Diagnostics({principle,round,drill,result,submit,review,aircraft,start,restart,hint,locate,inspect,inspecting,group,onGroup,close}:Props) {
  const confirm=useRef<HTMLDialogElement>(null)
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
  const switches=id.startsWith('com2') || id.startsWith('mfd')
  const targets=id.startsWith('mfd')?[explain('Bat'),explain('Bus2'),details.find(d=>d.readout===604)]:
    id.startsWith('com2')?[explain('Listen2'),details.find(d=>d.mark==='COM ↔')]:
    id.startsWith('route')?[details.find(d=>d.mark==='CDI'),details.find(d=>d.name==='导航模式')]:
    [details.find(d=>d.mark==='VS'),details.find(d=>d.mark===(id==='altitude-a'?'NOSE +':'NOSE −'))]
  return <aside className="study ground-exam" aria-label="按现象排查">
    <div className="caption row">
      <h1>哪里卡住了</h1>
      <button className="tool" aria-label="暂停练习" title="暂停练习" onClick={aircraft.pause} disabled={disabled}><Pause/></button>
      <button className="tool" aria-label="收起侧栏" title="收起侧栏" onClick={close}><X/></button>
    </div>
    <div className="settings" key={id}>
      {principle}
      {!result && <div className="row ground-select">
        <label>短题
          <select aria-label="排查题目" value={id} onChange={e=>start(e.currentTarget.value as DiagnosticId)}>
            {diagnosticGroups.map(({title,ids})=>ids.map((key,i)=>
              <option key={key} value={key}>{title} · {i?'B':'A'}</option>))}
          </select>
        </label>
      </div>}
      <p className="quiet">{drill?'单题补练':guided?'带练':'独立练习'} · {p.afcs?'固定巡航':'固定停机位'} · 游戏待核</p>
      <p>{question.task}</p>
      <p className="quiet">先点读现场，再纠正并复读。{switches?'读开关先选「指认开关」，再点实物。':''}键盘用准星和 Enter。</p>
      <div className="ground" aria-live="polite">
        {playing?<h3>回放中</h3>:<>
          <h3 className={phase==='done'?'ok':''}>{result && !result.passed?'未通过':status[phase]}</h3>
          {before.length>0 && <div className="sample">初查 · {before.map(e=>e.label+' '+e.value).join(' / ')}</div>}
          {after.length>0 && <div className="sample">{round.captured?'截获前复读':'复读'} · {after.map(e=>e.label+' '+e.value).join(' / ')}</div>}
          {(blocked || round.message) && <p role="status">{blocked?.help ?? round.message}</p>}
        </>}
      </div>
      {result ? <>
        <p role="status" className={result.warning?'warn':'ok'}>{result.warning || '已记入综合练习记录'}</p>
        <SendGuide aircraft="c172" chapter={'workshop/'+id}/>
        <button className="primary" disabled={disabled} onClick={review}>回看现场</button>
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
    <div className="metrics row">
      <button className="text" onClick={aircraft.replay} disabled={!recorded || paused}>
        {playing?<Square/>:<Play/>}{playing?'停止回放':'操作回放'}
      </button>
      <button className="text" onClick={restart}><RefreshCw/>{result?'原题重考':'重新开始'}</button>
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
