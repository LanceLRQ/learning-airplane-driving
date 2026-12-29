import SendGuide from './SendGuide'
import { symptoms } from './ContrastLink'
import { ChevronDown, Keyboard, Pause, Play, RefreshCw, Square, X } from 'lucide-react'
import type { beginContrast } from './c172Contrast'
import { ControlRow, PanelControls } from './Controls'
import type { Device } from './devices'
import type { useAircraft } from './session'

type Props={
  run:ReturnType<typeof beginContrast>
  aircraft:ReturnType<typeof useAircraft>
  principle?:React.ReactNode
  group:number
  onGroup:(index:number)=>void
  locate:(device:Device)=>void
  restart:()=>void
  peek:boolean
  toggle:()=>void
  inspecting:boolean
  inspect:()=>void
  close:()=>void
}

export function C172ContrastPanel({run,aircraft,principle,group,onGroup,locate,restart,peek,toggle,inspecting,inspect,close}:Props) {
  const {key,side}=run.route
  const {p,send,paused,playing}=aircraft
  const {title,help,target,identify,done}=run.step()
  const engine=key==='start' || key==='rpm'
  const disabled=playing || paused || inspecting
  return <aside className="study ground-exam" aria-label="按现象对照">
    <div className="caption row">
      <h1>哪里卡住了</h1>
      <button className="tool" aria-label="暂停练习" title="暂停练习" onClick={aircraft.pause} disabled={paused || playing}><Pause/></button>
      <button className="tool" aria-label="收起侧栏" title="收起侧栏" onClick={close}><X/></button>
    </div>
    <div className="settings">
      <span className="eyebrow">对照补练 · {side.toUpperCase()} 组 · 课堂示例，不计成绩</span>
      <h2>{symptoms[key]}</h2>
      <div className="ground" aria-live="polite">
        {playing?<h3>操作回放中</h3>:<>
          <h3 className={done?'ok':''}>{peek?'本轮起点 · 只读':title}</h3>
          {!peek && <p>{help}</p>}
          {run.message && <p role="status">{run.message}</p>}
          {!done && <div className="segments">
            {(identify || inspecting) && <button aria-pressed={inspecting} onClick={inspect}>{inspecting?'取消指认':'指认实物'}</button>}
            {target && <button onClick={()=>locate(target)}>找位置</button>}
          </div>}
          {run.samples().map(line=><div key={line} className="sample">{line}</div>)}
          {done && <SendGuide aircraft="c172" chapter={engine?'3':key==='charge'?'5':'workshop/mfd-'+side} next={engine?'4':undefined}/>}
          {done && <button className="text" onClick={toggle}>{peek?'返回本轮结果':'回看本轮起点'}</button>}
        </>}
      </div>
      {!done && engine && <fieldset disabled={disabled}>
        <ControlRow id="Key" p={p} send={send}/>
        <ControlRow id="Mixture" p={p} send={send}/>
      </fieldset>}
      {!done && <details className="check-list">
        <summary><Keyboard/>操纵面板<ChevronDown/></summary>
        <PanelControls p={p} send={send} group={group} onGroup={onGroup} disabled={disabled} startPair={engine}/>
      </details>}
      {principle}
      <a className="practice-link" href="#/courses/integrated">返回综合练习</a>
    </div>
    <div className="metrics row">
      <button className="text" onClick={aircraft.replay} disabled={!aircraft.recorded || paused || peek}>
        {playing?<Square/>:<Play/>}{playing?'停止回放':'操作回放'}
      </button>
      <button className="text" onClick={restart}><RefreshCw/>重新开始</button>
      <a className="practice-link" href={'#/cockpit/contrast/'+key+'/'+(side==='a'?'b':'a')}>换组对照</a>
    </div>
  </aside>
}
