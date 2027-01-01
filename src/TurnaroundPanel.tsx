import SendGuide from './SendGuide'
import { useRef, useState } from 'react'
import { ChevronDown, Keyboard, Pause, Play, Square, X } from 'lucide-react'
import { GuideButton } from './StudyDialogs'
import { PanelControls } from './Controls'
import { details, explain, type Device } from './guide'
import type { Control } from './panel'
import type { useAircraft } from './session'
import type { Study } from './useTraining'
import { groundFlow, loadTurnaround, saveTurnaround, type beginTurnaround, type Snapshot } from './turnaround'

const hints:{text:string;targets:(Control|number)[]}[]=[
  {text:'锁定 PARK BRAKE。白柄 BOTH，小红钮推入。大红柄拉到底，钥匙、两路航电、主备电源与电泵均关。',targets:['ParkBrake','FuelSelector','FuelShutoff']},
  {text:'STBY BATT 先 TEST 再 ARM。接通 BAT、ALT 和 BCN。油门略开，开电泵并推富，观察 FFLOW 后拉回切断、关泵。按住 START，转速跃升就松手，立即推富。若未维持，停稳后重新预注。',targets:['Standby','FuelPump','Key','Mixture']},
  {text:'松开钥匙后，等 RPM 稳住。读 OIL PRES 绿区、VOLTS 与 AMPS 的主电池正电流。开两路 AVIONICS，等右屏完成自检。发动机栏会随供电移到右屏。',targets:[170,366,604,680]},
  {text:'先看下排左栏。若还不是 120.825，青框在上排才按 COM 小旋钮切行。用外、内圈调下排待用至 120.825，再按 ↔。COM 2 灯灭才点亮。分别核对 BARO 和备用表，只把不符的调到 29.96 inHg。顶栏若还不是 D→ SIMB，从 NRST 选 SIMB，按 D→，用 ENT 确认目标和 Activate?。',targets:['COM','Listen2','Baro','StandbyBaro']},
  {text:'右上角下排左侧为现用，旁边是 RX。另看音频板 COM 2 灯和音量。主屏高度带下方读气压，再看备用表和顶栏品红目标。关掉遮住读数的窗口。',targets:['Listen2','Baro','StandbyBaro']},
  {text:'锁定驻车，油门收至慢车。关灯、加温、电泵和两路航电。大红柄 MIXTURE 拉到底，等左屏 RPM 为零再点读。钥匙 OFF，关 ALT、BAT、STBY BATT，白柄停放选 LEFT 或 RIGHT。',targets:['Throttle','Mixture',170,'FuelSelector']}
]

type Props={
  principle:{panel:React.ReactNode;close:()=>void}
  submit:()=>void
  review:()=>void
  recordWarning?:string
  replaceReview:Study['replaceReview']
  run:ReturnType<typeof beginTurnaround>
  aircraft:ReturnType<typeof useAircraft>
  start:(saved?:Snapshot)=>void
  group:number
  onGroup:(index:number)=>void
  locate:(device?:Device)=>void
  close:()=>void
}

export function Turnaround({principle,run,submit,review,recordWarning,replaceReview,aircraft,start,group,onGroup,locate,close}:Props) {
  const [storage,setStorage]=useState(loadTurnaround)
  const [notice,setNotice]=useState('')
  const [help,setHelp]=useState(false)
  const confirm=useRef<HTMLDialogElement>(null)
  const panel=useRef<HTMLDivElement>(null)
  const {p,playing,paused,recorded}=aircraft
  const disabled=playing || paused
  const {stage,archive,picks,result,guided,drill,message}=run.flow
  const passed=result && !result.issues.length
  const step=groundFlow[stage],hint=hints[stage]
  const {warning,saved}=storage
  const mode=drill?'单段补练':guided?'带练':'独立练习'
  function open(snapshot?:Snapshot) {
    setHelp(false)
    setNotice('')
    start(snapshot)
    panel.current?.scrollTo(0,0)
  }
  // 只追加带练记录，不把本页当前机况写回保存点。
  function tagGuided(base:typeof storage) {
    const {saved}=base
    if (!saved || saved.flow.guided) return base
    const tagged:Snapshot={...saved,flow:{...saved.flow,guided:true},
      events:[...saved.events,{at:saved.at,input:{type:'guide'}}]}
    return {...saveTurnaround(base,tagged),saved:tagged}
  }
  function markGuided() {
    if (!saved || saved.flow.guided || guided) return
    const continues=(snapshot:Snapshot)=>JSON.stringify(snapshot.events.slice(0,saved.events.length))===JSON.stringify(saved.events)
    if (!continues(run.snapshot())) return
    const latest=loadTurnaround()
    if (latest.raw===storage.raw || !latest.saved) return setStorage(tagGuided(latest))
    // 空记录不能辨认同一轮。另一页从同一保存点继续时保留其进度，恢复前禁止旧现场覆盖。
    const next=saved.events.length && continues(latest.saved)?tagGuided(latest):latest
    setStorage({...next,warning:next.warning || '其他页面已更新现场，请先恢复。'})
  }
  function restore() {
    const latest=loadTurnaround()
    const next=guided?tagGuided(latest):latest
    setStorage(next)
    if (next.saved) open(next.saved)
    else setNotice('本机保存的现场已移除。')
  }
  function save() {
    const next=saveTurnaround(storage,run.snapshot())
    setStorage(next)
    setNotice(next.warning?'':'已保存第 '+(stage+1)+' 段现场')
    panel.current?.scrollTo(0,0)
  }
  return <aside className="study ground-exam" aria-label="整套地面练习">
    <div className="caption row">
      <h1>从冷舱自己做一遍</h1>
      {!result && <button className="tool" aria-label="暂停练习" disabled={disabled} onClick={aircraft.pause}><Pause/></button>}
      <button className="tool" aria-label="收起侧栏" onClick={close}><X/></button>
    </div>
    <div className="settings" ref={panel}>
      {(help || result) && principle.panel}
      <div className="course-count">
        <span className="eyebrow">{mode} · {stage+1} / {groundFlow.length}</span>
        <div>{groundFlow.map((s,i)=><i key={s.id} className={i<=stage?'filled':''}/>)}</div>
      </div>
      <h2 aria-live="polite">{playing?'回放中':result?'地面复盘':step.title}</h2>
      <p className="quiet">固定停机位 · 仅评网页模拟 · 游戏待核</p>
      {(warning || notice) && <p role="status" className={warning?'warn':'ok'}>{warning || notice}</p>}
      {result ? <>
        <div className="summary"><span className={result.issues.length?'warn':'ok'}>
          {result.issues.length?'未通过':drill?'补练完成':guided?'带练完成':'独立通过'}
        </span></div>
        <p role="status" className={recordWarning?'warn':'ok'}>{recordWarning || '已记入综合练习记录'}</p>
        {passed?<button className="text" disabled={disabled} onClick={review}>回看现场</button>:
          <p className="warn">{result.issues[0]}</p>}
        <a className="practice-link" href="#/courses/history">综合练习记录</a>
        {groundFlow.slice(drill?stage:0,stage+1).map((s,i)=>{
          const n=drill?stage:i
          return <div className="finding" key={s.id}>
            <h3>{n+1} · {s.title}</h3>
            {n===stage && result.issues.slice(1).map(issue=><p key={issue}>{issue}</p>)}
            {(archive[n]??picks).map(pick=><div className="sample" key={pick.row}>{pick.label} · {pick.value}</div>)}
            <SendGuide aircraft="c172" chapter={'workshop/turnaround/'+s.id}
              next={s.id==='start'?'workshop/turnaround/running':undefined}/>
            <button className="text" disabled={disabled} onClick={()=>replaceReview('reviewPractice',()=>open(run.segment(n)))}>补练{s.title}</button>
          </div>
        })}
      </> : <>
        <p>{step.task}</p>
        {stage===4 && <p className="quiet">{groundFlow[3].task}</p>}
        <div className="ground" aria-live="polite">
          {!playing && picks.map(pick=><div className="sample" key={pick.row}>{pick.label} · {pick.value}</div>)}
          {!playing && message && <span role="status">{message}</span>}
          {!playing && !message && !picks.length && '在座舱操作。读回时点仪表，或用方向键瞄准后按 Enter。'}
        </div>
        {!guided && <p className="quiet">打开提示后本轮转为带练，保留现场，不计独立成绩。</p>}
        <div className="segments">
          <GuideButton guided={guided} open={help} disabled={disabled} toggle={()=>{
            if (!guided) {markGuided();run.act({type:'guide'})}
            if (help) principle.close()
            setHelp(!help)
            locate()
          }}/>
          <button disabled={disabled || !!warning} onClick={save}>保存现场</button>
          {saved && <button disabled={disabled} onClick={restore}>恢复现场</button>}
        </div>
        {saved && <p className="quiet">本机现场 · {groundFlow[saved.flow.stage].title} · {saved.flow.drill?'补练':saved.flow.guided?'带练':'独立'}</p>}
        {help && !playing && <div className="coach-hint">
          <p>{drill && '从当前机况接着做，已完成的操作不用重复。'}{hint.text}</p>
          <a className="practice-link" href={'/companion/#workshop/turnaround/'+step.id} target="_blank" rel="noopener">综合伴学</a>
          <div className="segments turnaround-targets">{hint.targets.map(target=>{
            const d=typeof target==='number'?details.find(d=>d.readout===target):explain(target)
            return d && <button key={target} onClick={()=>locate(d)}>{d.mark.split(' · ').at(-1)}</button>
          })}</div>
        </div>}
        <details className="check-list">
          <summary><Keyboard/>操纵面板<ChevronDown/></summary>
          <PanelControls p={p} send={aircraft.send} group={group} onGroup={onGroup} disabled={disabled} exam blind/>
        </details>
      </>}
      <div className="metrics row">
        <button className="text" disabled={!recorded || paused} onClick={aircraft.replay}>
          {playing?<Square/>:<Play/>}{playing?'停止回放':'操作回放'}
        </button>
        <a className="practice-link" href="#/courses/integrated">返回综合练习</a>
      </div>
    </div>
    <div className="study-actions">
      {result?<>
        <button className={passed && (guided || drill)?'primary':'text'} disabled={disabled} onClick={()=>replaceReview('retest',()=>open())}>整套重做</button>
        {!passed?<button className="primary" disabled={disabled} onClick={review}>回看现场</button>:
          !guided && !drill && <SendGuide primary aircraft="c172" chapter="workshop/turnaround/cold"/>}
      </>:<>
        <button className={drill || stage===5?'primary':'text'} disabled={disabled} onClick={()=>confirm.current?.showModal()}>交卷</button>
        {!drill && stage<5 && <button className="primary" disabled={disabled} onClick={()=>{
          run.act({type:'next'})
          panel.current?.scrollTo(0,0)
          locate()
          setNotice('')
        }}>确认本段</button>}
      </>}
    </div>
    <dialog className="decision" ref={confirm} aria-label="提交地面练习">
      <h2>现在交卷？</h2>
      <p>{!drill && stage<5?'尚未练完六段。':''}交卷后可查看遗漏并单独补练。</p>
      <div className="row">
        <button className="text" onClick={()=>confirm.current?.close()}>继续练习</button>
        <button className="primary" disabled={disabled} onClick={()=>{
          confirm.current?.close()
          locate()
          submit()
          if (run.flow.result?.issues.length) markGuided()
          panel.current?.scrollTo(0,0)
        }}>确认交卷</button>
      </div>
    </dialog>
  </aside>
}
