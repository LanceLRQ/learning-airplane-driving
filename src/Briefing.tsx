import { useEffect, useLayoutEffect, useState } from 'react'
import { BookOpen, ChevronDown, Fuel, Square, Volume2, Zap } from 'lucide-react'
import { createNarrator, type NarrationState } from './narration'
import { fuelPath, knowledge } from './coach'
import type { Device } from './guide'
import { mixtureOpen, type Panel } from './panel'
import { PowerDiagram } from './PowerDiagram'
import './briefing.css'

export function Narration({text,blocked}:{text:string;blocked:boolean}) {
  const [state,update]=useState<NarrationState>('idle')
  const [reader]=useState(()=>createNarrator(window,update))
  useLayoutEffect(()=>{
    if (blocked) reader.stop()
    return reader.stop
  },[reader,text,blocked])
  useEffect(()=>{
    const stop=()=>reader.stop()
    window.addEventListener('pagehide',stop)
    document.addEventListener('visibilitychange',stop)
    return ()=>{
      window.removeEventListener('pagehide',stop)
      document.removeEventListener('visibilitychange',stop)
    }
  },[reader])
  const active=state==='preparing' || state==='speaking'
  return <div className="narrator">
    <button className="text" disabled={blocked}
      onClick={()=>active?reader.stop():reader.play(text)}>
      {active?<Square/>:<Volume2/>}{active?'停止讲解':'朗读讲解'}
    </button>
    {state==='preparing' && <span role="status">准备语音…</span>}
    {state==='unavailable' && <span role="status">本机中文语音不可用，请阅读文字。</span>}
  </div>
}

export function FuelPath({panel}:{panel:Panel}) {
  const path=fuelPath(panel)
  const running=panel.engine==='running'
  const through=path.feed && (running || path.pump)
  const items=[
    [path.tank,'选油器',true],
    [path.pump?'接通':panel.controls.FuelPump?'无电':'关闭','辅助电泵',path.pump],
    [path.open?'打开':'关闭','切断阀',path.open],
    [running?'发动机运转':'未持续运转','发动机驱动泵',path.open && running],
    [path.feed?'允许供油':mixtureOpen(panel.controls)?'上游已断':'切断','混合比',through]
  ] as const
  return <>
    <div className="fuel-steps">
      {items.map(([value,name,on])=><div key={name} className={on?'flowing':''}>
        <span>{name}</span><b>{value}</b>
      </div>)}
      <div className={path.flow?'flowing':''}><span>流量 FFLOW</span>
        <b>{path.flow===null?'暂不可读':path.flow.toFixed(1)+' GPH'}</b></div>
    </div>
    <p>{path.power}。{!path.open?'切断阀关闭，油箱到发动机的通路断开。':
      !path.feed?'红杆在切断区。即使接通电泵，也看不到持续的燃油流量。':
      running?'发动机运转后，供油能继续维持。电泵的开关位置不能单独说明流量。':
      path.pump?'电泵正在供油。观察流量和转速，两者不必同时上升。':
      '油路已经打开，当前没有持续供油的动力。'}</p>
  </>
}

export function KnowledgeCard({device,panel,described=false}:{device?:Device;panel:Panel;described?:boolean}) {
  const [active,choose]=useState<'note'|'power'|'fuel'|undefined>()
  const note=device && knowledge(device,panel)
  return <div className="knowledge">
    <div className="explain-options">
      {device && (!described || note?.mistake || note?.value) && <button aria-expanded={active==='note'} onClick={()=>choose(active==='note'?undefined:'note')}>
        <BookOpen/>知识卡<ChevronDown/></button>}
      <button aria-expanded={active==='power'} onClick={()=>choose(active==='power'?undefined:'power')}><Zap/>电力</button>
      <button aria-expanded={active==='fuel'} onClick={()=>choose(active==='fuel'?undefined:'fuel')}><Fuel/>燃油</button>
    </div>
    {active && (active!=='note' || !!device) && <div className="detail-card">
      {active==='note' && device && note && <>
        <div className="row"><b>{device.mark}</b><span>{note.value}</span></div>
        {!described && <p>{device.note}</p>}
        {note.mistake && <><h3>容易混淆</h3><p>{note.mistake}</p></>}
      </>}
      {active==='power' && <>
        <h3>供电路径</h3>
        <PowerDiagram panel={panel}/>
        <p>绿色实线表示正在供电。主电池 {panel.controls.Bat?'已接通':'已断开'}，备用电池{panel.controls.Standby===1?
          panel.controls.Bat?'待命':'正在供电':panel.controls.Standby===-1?'测试中':'未待命'}。</p>
      </>}
      {active==='fuel' && <>
        <h3>供油路径</h3>
        <FuelPath panel={panel}/>
      </>}
    </div>}
  </div>
}
