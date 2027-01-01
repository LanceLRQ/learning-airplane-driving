import SourceNotes from './SourceNotes'
import SendGuide from './SendGuide'
import { LocateLinks } from './LocateLinks'
import { FavoriteButton } from './FavoriteControls'
import { viewNames } from './seatViews'
import { isDisconnectScene, isTrackScene, isClimbScene, isHoldScene, isPilotScene } from './autopilot'
import { isProcScene, procStatus } from './procedures'
import { canActivate, isLegScene } from './activeLeg'
import { isPlanScene } from './flightPlan'
import { isWaypointScene } from './waypoint'
import { ChevronDown, Crosshair, Pause, Play, RefreshCw, Square, Timer, X } from 'lucide-react'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { eisAvailable, engineKeys, isEisScene } from './eis'
import { canOpenDirect, planStatus, directStatus, isDirectScene } from './directTo'
import { isCdiScene, sources } from './cdi'
import { isAltimeterScene } from './altimeter'
import { FlightControls } from './FlightControls'
import { mfdPageKeysAvailable, mfdStatus } from './mfdPages'
import { pfdKey, softkeys } from './transponder'
import { KnowledgeCard } from './Briefing'
import { DeviceIndex } from './DeviceIndex'
import { groundScenes, type GroundRound, type GroundStep } from './ground'
import { communicationChapters, devicePractice, practiceHash, practiceTitle } from './courseRoutes'
import { LightWatch } from './LightWatch'
import { ConfigurationWatch, SurfaceWatch } from './ConfigurationWatch'
import { GroundPractice, PracticeGuide } from './GroundPractice'
import { capability, deviceId, findDevices, pilotKeys, type Device } from './devices'
import { controlValue, navStatus } from './guide'
import { audioKeys, comVolume, comPair, navVolume, navPair, isMfdScene, isAvionicsScene, isRadioScene, readings, type Command, type FmsInput, type Control, type Panel, type Start, type Ground } from './panel'
import { audioButtons, groups, items, format, momentary } from './catalog'
import { Result, type Measurement } from './Probe'
import type { View } from './Seat'
import type { useAircraft } from './session'

type Props = {
  fromPaper?:keyof typeof communicationChapters|'altB'
  principle?:React.ReactNode
  aircraft: ReturnType<typeof useAircraft>
  device?:Device
  masterCard?:ReactNode
  previousView?:()=>void
  ground?:GroundRound
  hint?:GroundStep
  quiet:boolean
  onQuiet:(quiet:boolean)=>void
  locate:()=>void
  inspecting:boolean
  select:(device?:Device)=>void
  group: number
  onGroup: (index:number) => void
  focus: (view:View) => void
  reset: (input:Start,checkpoint?:Panel) => void
  onClose: () => void
  measuring: boolean
  measure: () => void
  report: Measurement | string | null
  ready: boolean
}

function Status({p}: {p: Panel}) {
  const r = readings(p)
  const engine = {
    stopped:'发动机静止',cranking:'起动机带转',firing:'点火中',running:'发动机运转',coasting:'减速停转'
  }[p.engine]
  return <div className="telemetry">
    <div className="row">
      <span className={'status'+(r.essentialVolts ? ' live':'')}>
        {r.charging ? '发电机供电' : p.controls.Bat ? '电池供电' : r.essentialVolts ? '备用电源' : '已断电'}
      </span>
      <span className="unit">{r.steady ? '稳定运转' : engine}</span>
    </div>
    <dl className="gauges">
      <div><dt>转速 <small>RPM</small></dt><dd data-reading="rpm">{r.rpm === null ? '—' : Math.round(r.rpm/10)*10}</dd></div>
      <div><dt>油压 <small>PSI</small></dt><dd data-reading="oil">{r.oil ?? '—'}</dd></div>
      <div><dt>主母线 <small>V</small></dt><dd data-reading="volts">{r.rpm === null ? '—' : r.mainVolts?.toFixed(1) ?? '—'}</dd></div>
    </dl>
  </div>
}

type Operate = { p:Panel; send:(command:Command)=>void }

function Master({p,send}:Operate) {
  const c = p.controls
  return <div className="diagram">
    <div className="plate-label">MASTER</div>
    <div className="switches">
      <span>发电机</span>
      <div className="bezel">
        {(['Alt','Bat'] as const).map(id =>
          <button key={id} className="rocker" aria-pressed={!!c[id]}
            onClick={() => send({type:'SET',id,value:1-c[id]})}>{items[id].mark}</button>)}
      </div>
      <span>主电池</span>
    </div>
    <div className="switch-state">
      <span>{format('Alt',c.Alt)}</span><span>{format('Bat',c.Bat)}</span>
    </div>
  </div>
}

function Swap({radio,swap}:{radio:'COM'|'NAV';swap:()=>void}) {
  const started=useRef<number|undefined>(undefined)
  return <button onPointerDown={e=>{if (e.button===0) started.current=performance.now()}}
    onPointerCancel={()=>{started.current=undefined}} onBlur={()=>{started.current=undefined}}
    onKeyDown={e=>{if (e.repeat && (e.key==='Enter' || e.key===' ')) e.preventDefault()}}
    onClick={e=>{
      if (!e.detail || started.current!==undefined && performance.now()-started.current<1000) swap()
      started.current=undefined
    }}>{radio} ↔</button>
}

export function ControlRow({p,id,send,focus,exam,blind}: Operate & {id:Control;focus?:(view:View)=>void;exam?:boolean;blind?:boolean}) {
  if (id==='Course' || id==='Heading' || id==='Baro' || id==='Altitude' || id==='StandbyBaro') return <FlightControls p={p} send={send} id={id} hide={blind || exam && id==='Course'}/>
  const { name,mark,scale,options,view,min=0 } = items[id]
  const value = id==='COM'?comPair(p)[1]:id==='COMVolume'?comVolume(p):
    id==='NAV'?navPair(p)[1]:id==='NAVVolume'?navVolume(p):p.controls[id]
  const set = (value:number) => send({type:'SET',id,value})
  const release = () => send({type:'RELEASE'})
  const interrupt = () => send({type:'RELEASE',cause:'interruption'})
  const caption = <span className="control-label">{name}<small>{mark}</small></span>
  const locate = view && focus && <button className="jump" aria-label={'定位'+name}
    title={'定位'+name} onClick={()=>focus(view)}><Crosshair/></button>
  const hold = momentary(id)
  if (scale) {
    const [low,high,step] = scale
    const hidden=blind && (id==='COM' || id==='NAV')
    const display=controlValue(id,p)
    const tune=(action:'push'|'swap'|'outer'|'inner',steps=1)=>send({type:id==='NAV'?'NAV':'COM',screen:'display',action,steps})
    return <div className="adjust">
      <div className="row"><div className="inline">
        <label htmlFor={id}>{caption}</label>{locate}
      </div>{!hidden && <output>{display}</output>}</div>
      {!hidden && <input type="range" id={id} aria-label={name} min={low} max={high} step={step}
        value={value} aria-valuetext={display} onChange={e => set(e.currentTarget.valueAsNumber)}
        style={{backgroundSize: (value-low)/(high-low)*100+'% 100%'}}
        onPointerUp={hold ? release : undefined} onPointerCancel={hold ? interrupt : undefined}
        onKeyUp={hold ? e=>{
          if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','PageUp','PageDown'].includes(e.key)) release()
        } : undefined} onBlur={hold ? interrupt : undefined}/>}
      {(id==='COM' || id==='NAV') && <div className="com-input">
        <div className="segments">
          <button onClick={()=>tune('push')}>{id} PUSH 1–2</button>
          <Swap radio={id} swap={()=>tune('swap')}/>
        </div>
        <div className="segments">
          <button aria-label={id+' 外圈减'} onClick={()=>tune('outer',-1)}>外圈 −</button>
          <button aria-label={id+' 外圈加'} onClick={()=>tune('outer')}>外圈 +</button>
          <button aria-label={id+' 内圈减'} onClick={()=>tune('inner',-1)}>内圈 −</button>
          <button aria-label={id+' 内圈加'} onClick={()=>tune('inner')}>内圈 +</button>
        </div>
      </div>}
      {id==='NAV' && !exam && <div className="feedback" role="status">{navStatus(p)}</div>}
      {id==='NAVVolume' && <div className="segments radio-keys">
        <button aria-pressed={p.nav.selected===1?p.nav.id1:p.nav.id2}
          onClick={()=>send({type:'NAV',action:'id',steps:1,screen:'display'})}>NAV VOL/ID</button>
      </div>}
    </div>
  }
  if (options) return <div className="detents">
    <div className="row"><div className="inline">{caption}{locate}</div>
      {id === 'Standby' && <span className={'lamp'+(value === -1 ? ' lit':'')}>TEST</span>}
      {id === 'Flaps' && <output>{p.flapAngle}°</output>}
    </div>
    <div className="segments" role="group" aria-label={name}>
      {options.map((option,i) => {
        const position = i+min
        const pressed = value === position
        if (option !== 'START' && option !== 'TEST')
          return <button key={option} aria-pressed={pressed} onClick={()=>set(position)}>{option}</button>
        return <button key={option} aria-pressed={pressed} title={focus ? '按住 '+option+'，松开回位' : undefined}
          onPointerDown={e=>{
            if (e.button !== 0) return
            e.currentTarget.setPointerCapture(e.pointerId)
            set(position)
          }}
          onKeyDown={e=>{
            if (e.key === ' ' || e.key === 'Enter') {
              e.preventDefault()
              if (!e.repeat) set(position)
            }
          }}
          onKeyUp={e=>{ if (e.key === ' ' || e.key === 'Enter') release() }}
          onPointerUp={release} onLostPointerCapture={interrupt} onPointerCancel={interrupt} onBlur={interrupt}>
          {option}
        </button>
      })}
    </div>
  </div>
  return <div className="row toggle">
    <div className="inline"><label htmlFor={id}>{caption}</label>{locate}</div>
    <button id={id} aria-pressed={!!value} aria-label={name+' '+mark} onClick={()=>set(1-value)}>
      <span className="lever" aria-hidden="true"/>
    </button>
  </div>
}

function AudioKeys({p,send,ids}:Operate & {ids:Control[]}) {
  const {power}=readings(p)
  const c=p.controls
  const buttons=audioButtons.filter(([id])=>ids.includes(id))
  const com=buttons.filter(([id])=>!id.startsWith('Nav'))
  const nav=buttons.filter(([id])=>id.startsWith('Nav'))
  const seats=(['PttL','PttR'] as const).filter(id=>ids.includes(id))
  return <>
    {[com,nav].map((keys,i)=>keys.length>0 && <div key={i} className="segments radio-keys" role="group"
      aria-label={i?'监听导航台':'选发话台和监听'}>
      {keys.map(([id])=><button key={id} aria-pressed={power.audio && !!c[id]}
        onClick={()=>send({type:'SET',id,value:1-c[id]})}>{items[id].mark}</button>)}
    </div>)}
    {!!seats.length && <div className="segments radio-keys" role="group" aria-label="按住发话">
      {seats.map(id=>{
        const set=(value:number)=>send({type:'SET',id,value})
        const cancel=()=>send({type:'RELEASE',id})
        return <button key={id} aria-pressed={!!c[id]} onPointerDown={e=>{
          if (e.button!==0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          set(1)
        }} onPointerUp={()=>set(0)} onPointerCancel={cancel} onLostPointerCapture={cancel} onBlur={cancel}
          onKeyDown={e=>{
            if (e.key===' ' || e.key==='Enter') {
              e.preventDefault()
              if (!e.repeat) set(1)
            }
          }} onKeyUp={e=>{if (e.key===' ' || e.key==='Enter') set(0)}}>
          {id==='PttL'?'左座':'右座'} PTT
        </button>
      })}
    </div>}
  </>
}

function EngineKeys({p,send,screen}:Operate & {screen:'display'|'mfd'}) {
  if (!eisAvailable(p,screen)) return null
  const menu=p.eis[screen]
  return <div className="segments radio-keys">
    {engineKeys.map((name,i)=>name && (!i || menu!=='home') && <button key={i}
      aria-pressed={i===10?undefined:menu===name.toLowerCase()} onClick={()=>send({type:'EIS',screen,key:i+1})}>
      {screen==='mfd'?'右屏 ':'左屏 '}{name}
    </button>)}
  </div>
}

function navigationOutput(p:Panel,screen:FmsInput['screen'],blind?:boolean) {
  if (p.proc[screen]) return blind?'PROC':procStatus(p,screen)
  if (p.plan[screen]) return blind?'FPL':planStatus(p,screen)
  const draft=p.direct[screen]
  if (draft) return blind?'D→':directStatus(draft)
}

function Softkeys({p,send,blind}:Operate & {blind?:boolean}) {
  const x=p.xpdr,{pfd,xpdr:ready}=readings(p)
  const page=p.altimeter.menu ?? x.page
  const proc=p.proc.display,plan=p.plan.display,draft=p.direct.display
  const fms=(action:FmsInput['action'],steps=1)=>send({type:'FMS',screen:'display',action,steps})
  return <div className="xpdr" role="group" aria-label="左屏操纵">
    <small>PFD · </small><output>{navigationOutput(p,'display',blind) ?? (ready?'XPDR '+x.code+' '+x.mode+(x.ident?' · IDENT':'')+(x.page==='code'?' · Code '+x.draft.padEnd(4,'_'):''):'XPDR —')}</output>
    {!proc && !plan && !draft && <div className="segments radio-keys" role="group" aria-label="主屏软键" onKeyDown={e=>{
      if (x.page!=='code' || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
      const key=e.key==='Backspace'?10:/^[0-7]$/.test(e.key)?Number(e.key)+1:0
      if (key) {
        e.preventDefault()
        send(pfdKey(x.page,key))
      }
    }}>
      {softkeys[page].map((name,i)=>{
        if (name==='CDI' || name==='PFD Opt' || p.altimeter.menu && name && name!=='Alerts')
          return <button key={i} disabled={pfd!=='on'} aria-pressed={name==='IN' || name==='HPA'?p.altimeter.unit===name:undefined}
            onClick={()=>send(pfdKey(page,i+1))}>{name}</button>
        if (name==='NRST') return <button key={i} disabled={pfd!=='on'} aria-pressed={!!p.nearest.list}
          onClick={()=>send(pfdKey(x.page,i+1))}>NRST</button>
        if (!name || x.page==='home' && i!==7 && i!==8 || name==='Alerts' || name==='VFR') return null
        return <button key={i} disabled={!ready || name==='Ident' && (x.mode==='STBY' || x.page==='code') || name==='BKSP' && !x.draft} aria-pressed={['STBY','ON','ALT'].includes(name)?name===x.mode:undefined}
          onClick={()=>send(pfdKey(x.page,i+1))}>{name}</button>
      })}
    </div>}
    <div className="segments">
      <button disabled={!!proc || !!plan || !canOpenDirect(p,'display')} aria-pressed={!!draft} onClick={()=>fms('direct')}>D→</button>
      <button disabled={!!proc || !!draft || !canOpenDirect(p,'display')} aria-pressed={!!plan} onClick={()=>fms('fpl')}>FPL</button>
      <button disabled={!!draft || !!plan || !canOpenDirect(p,'display')} aria-pressed={!!proc} onClick={()=>fms('proc')}>PROC</button>
      {(draft || plan) && <button disabled={plan?!canActivate(p.plan,plan):!p.direct.active} onClick={()=>fms('menu')}>MENU</button>}
    </div>
    {(proc || plan || p.nearest.list || draft) && <div role="group" aria-label="左屏 FMS">
      <div className="segments">
        <button onClick={()=>fms('clr')}>CLR</button>
        <button onClick={()=>fms('ent')}>ENT</button>
        <button className="cursor-key" disabled={!!proc} aria-pressed={plan?.cursor??draft?.cursor??p.nearest.list?.cursor} onClick={()=>fms('push')}>FMS PUSH CRSR</button>
      </div>
      <div className="segments">
        <button aria-label="FMS 外圈减" onClick={()=>fms('outer',-1)}>外圈 −</button>
        <button aria-label="FMS 外圈加" onClick={()=>fms('outer')}>外圈 +</button>
        <button aria-label="FMS 内圈减" onClick={()=>fms('inner',-1)}>内圈 −</button>
        <button aria-label="FMS 内圈加" onClick={()=>fms('inner')}>内圈 +</button>
      </div>
    </div>}
  </div>
}

function RightKeys({p,send,blind}:Operate & {blind?:boolean}) {
  const {backup,mfd}=readings(p)
  const m=p.mfdPage
  const proc=p.proc.mfd,plan=p.plan.mfd,draft=p.direct.mfd
  const map=!draft && m.page==='map' && m.menu===null
  const enabled=!draft && mfdPageKeysAvailable(m)
  const f=(action:FmsInput['action'],steps=1)=>send({type:'FMS',screen:'mfd',action,steps})
  return <fieldset className="xpdr" disabled={backup} role="group" aria-label="右屏操纵">
    <small>MFD · </small><output>{backup?(mfd==='off'?'无电':mfd==='boot'?'自检':'DISPLAY BACKUP'):navigationOutput(p,'mfd',blind) ?? mfdStatus(m)}</output>
    <div className="segments">
      <button aria-label="右屏 D→" disabled={!!proc || !!plan || !canOpenDirect(p,'mfd')} aria-pressed={!!draft} onClick={()=>f('direct')}>D→</button>
      <button disabled={!!proc || (plan?!canActivate(p.plan,plan):!!draft && !p.direct.active)} onClick={()=>f('menu')}>MENU</button>
      <button onClick={()=>f('ent')}>ENT</button>
      <button onClick={()=>f('clr')}>CLR</button>
    </div>
    <div className="segments mfd-fms">
      <button className="cursor-key" disabled={!!proc} aria-pressed={plan?.cursor??draft?.cursor??!!m.cursor} onClick={()=>f('push')}>FMS PUSH CRSR</button>
      <button aria-label="右屏 FPL" disabled={!!proc || !!draft || !canOpenDirect(p,'mfd')} aria-pressed={!!plan} onClick={()=>f('fpl')}>FPL</button>
      <button aria-label="右屏 PROC" disabled={!!draft || !!plan || !canOpenDirect(p,'mfd')} aria-pressed={!!proc} onClick={()=>f('proc')}>PROC</button>
      {plan && <button disabled={p.mfdPage.menuOnlyLeg || !canActivate(p.plan,plan)} onClick={()=>f('actLeg')}>ACT Leg</button>}
      {!proc && !plan && !draft && (m.page==='airports'?<>
        <button disabled={!enabled} aria-pressed={enabled && m.cursor==='apt'} onClick={()=>f('apt')}>APT</button>
        <button disabled={!enabled} aria-pressed={enabled && m.cursor==='freq'} onClick={()=>f('freq')}>FREQ</button>
      </>:<button disabled={!enabled} onClick={()=>f('detail')}>Detail</button>)}
    </div>
    <div className="segments">
      <button aria-label="右屏 FMS 外圈减" onClick={()=>f('outer',-1)}>外圈 −</button>
      <button aria-label="右屏 FMS 外圈加" onClick={()=>f('outer')}>外圈 +</button>
      <button aria-label="右屏 FMS 内圈减" onClick={()=>f('inner',-1)}>内圈 −</button>
      <button aria-label="右屏 FMS 内圈加" onClick={()=>f('inner')}>内圈 +</button>
    </div>
    {(proc || plan || draft) && <button className="text" aria-label="右屏长按 CLR" onClick={()=>f('home')}>长按 CLR</button>}
    {!proc && !plan && !draft && <>
    <div className="segments">
      <button onClick={()=>f('home')}>长按 CLR</button>
      <button disabled={!map} aria-pressed={!!m.pointer} aria-label="RANGE PUSH PAN" onClick={()=>f('pointer')}>PAN</button>
      <button disabled={!map} aria-label="RANGE 减" onClick={()=>send({type:'SET',id:'Range',value:p.controls.Range-1})}>量程 −</button>
      <button disabled={!map} aria-label="RANGE 加" onClick={()=>send({type:'SET',id:'Range',value:p.controls.Range+1})}>量程 +</button>
    </div>
    {m.pointer && <div className="segments">
      <button onClick={()=>f('panX',-1)}>向西平移</button>
      <button onClick={()=>f('panY',-1)}>向北平移</button>
      <button onClick={()=>f('panY')}>向南平移</button>
      <button onClick={()=>f('panX')}>向东平移</button>
    </div>}
    </>}
  </fieldset>
}

export function PanelControls({p,send,group,onGroup,device,focus,disabled,startPair,exam,blind}:Operate &
  Pick<Props,'group'|'onGroup'|'device'> & {focus?:Props['focus']; disabled:boolean; startPair?:boolean;exam?:boolean;blind?:boolean}) {
  const active = groups[group]
  const ids = device ? device.controls ?? [] : active.ids
  const rightKeys=device?device.no==='10' && !device.readout && device.view==='mfd':ids.includes('Range')
  const leftKeys=device?['SOFTKEY','Engine','System','Back','FMS','ENT','CLR','PROC','FPL','D→ · DIRECT-TO','MENU','NRST','PFD','PFD Opt','BARO','CDI'].includes(device.mark) && device.view==='display':ids.includes('COM') || ids.includes('Baro')
  return <>
    {!device && <div className="group-head row">
      <div className="selector">
        <h2>{active.name}</h2><ChevronDown/>
        <select aria-label="控件分区" value={group} onChange={e=>onGroup(Number(e.currentTarget.value))}>
          {groups.map((g,i)=><option value={i} key={g.name}>{g.name}</option>)}
        </select>
      </div>
      {focus && <button className="text" title="在舱内查看此区域" onClick={()=>focus(active.view)}><Crosshair/>定位</button>}
    </div>}
    <fieldset disabled={disabled}>
      {(ids.includes('Bat') || ids.includes('Alt')) && <Master p={p} send={send}/>}
      {leftKeys && <EngineKeys p={p} send={send} screen="display"/>}
      {rightKeys && <EngineKeys p={p} send={send} screen="mfd"/>}
      {rightKeys && p.eis.mfd==='home' && !p.altimeter.sample && <RightKeys p={p} send={send} blind={blind}/>}
      {leftKeys && p.eis.display==='home' && <Softkeys p={p} send={send} blind={blind}/>}
      <AudioKeys p={p} send={send} ids={ids}/>
      {ids.map(id=>!(id in audioKeys) && id !== 'Bat' && id !== 'Alt' && !(startPair && (id==='Key' || id==='Mixture')) &&
        <ControlRow blind={blind} exam={exam} key={id} p={p} send={send} id={id} focus={focus}/>)}
      {rightKeys && p.eis.mfd==='home' && p.altimeter.sample && <RightKeys p={p} send={send} blind={blind}/>}
    </fieldset>
  </>
}

export function PilotControls({p,send,disabled,start}:Operate & {disabled:boolean;start:Start}) {
  const track=p.afcs?.track,climb=isClimbScene(start),alternate=start.endsWith('-alt')
  const keys=pilotKeys(p.afcs)
  const {pilotReady,mfd}=readings(p)
  return <>
    <fieldset className={track?'track-keys':climb?'climb-keys':undefined} disabled={disabled || !pilotReady} aria-label="自动驾驶屏框">
      {(['display','mfd'] as const).map(screen=>{
        const side=screen==='display'?'左框':'右框'
        const off=screen==='mfd' && mfd!=='on'
        return <div className="segments" key={screen}>
          {(track || climb) && <span>{side}</span>}
          {keys.map(key=>
            <button key={key} disabled={off} aria-label={side+' '+key}
              onClick={()=>send({type:'AFCS',screen,key})}>{track || climb?key:side+' '+key}</button>)}
        </div>
      })}
    </fieldset>
    <div className="segments">
      <button disabled={disabled || !pilotReady} onClick={()=>send({type:'DISC'})}>AP DISC</button>
    </div>
    {start==='disconnect-alt' && <fieldset disabled={disabled || !pilotReady} className="track-conditions">
      <legend>课堂条件 · 默认指引</legend>
      <div className="segments">
        <button aria-pressed={!p.afcs?.guidanceAvailable} onClick={()=>send({type:'GUIDANCE',available:false})}>指引失效</button>
        <button aria-pressed={p.afcs?.guidanceAvailable} onClick={()=>send({type:'GUIDANCE',available:true})}>恢复指引</button>
      </div>
    </fieldset>}
    {track && <fieldset disabled={disabled || !pilotReady} className="track-conditions">
      <legend>课堂条件</legend>
      <div className="segments">
        {([1.5,.5,2,null] as const).map(dots=><button key={String(dots)} aria-pressed={track.dots===dots}
          onClick={()=>send({type:'TRACK',dots})}>{dots===null?'丢失 GPS':dots===2?'满偏':dots+' 格'}</button>)}
      </div>
      {alternate && <div className="segments">
        {([['before','首点'],['above','路径在上'],['invalid','无垂直信号'],['susp','SUSP'],['on','到达路径']] as const).map(([path,title])=>
          <button key={path} disabled={!p.plan.approach?.active || !p.plan.approach.lpv} aria-pressed={track.path===path}
            onClick={()=>send({type:'TRACK',path})}>{title}</button>)}
      </div>}
    </fieldset>}
  </>
}

export function Controls({fromPaper,principle, aircraft,ground,hint,quiet,onQuiet,locate,device,masterCard,previousView,inspecting,select,group,onGroup,focus,reset,onClose,measuring,measure,report,ready }: Props) {
  const { p,start,playing,recorded,replay,send } = aircraft
  const baroCheck=start==='baro-check'
  const related=device && devicePractice(device.name,start)
  const id=device && deviceId(device)
  const lookup=['nearest','nearest-alt','map','map-alt'].includes(start)
  const tune=id==='COM' || id==='05:COM ↔'
  const radioB=id==='Mic2' || id==='Listen1'
  const radioCard=tune || radioB || related?.href===practiceHash('monitor')
  // 列表装载不能改用手调或直飞。改用 COM2 发话也不同于 B 卷保留 MIC 2、加听 COM1。
  const otherTask=baroCheck || fromPaper==='altB' || start==='altimeter-alt' && related?.href===practiceHash('altimeter') ||
    lookup && id && ['05:NRST','05:FMS','05:ENT','10:FMS','10:ENT'].includes(id) ||
    (lookup || start==='map-start' || start==='transmit' || start==='com2-alt') && radioCard ||
    start==='monitor' && (radioB || tune) || start==='com2' && radioB
  const showPractice=related && !related.current && !fromPaper && !otherTask && !(start==='com2' && tune)
  const neighbors=id && [
    ['19','21','22','26'],['33','rpm','oil-pressure'],['02','03','Bus1','Bus2'],['FuelPump','19','fuel-flow'],
    ['volts','amps','Bat','Alt'],['Heading','Altitude','Course'],['Baro','09','09:IN HG'],['25','A4:TRIM']
  ].find(group=>group.includes(id))
  const pilot=isPilotScene(start)
  const track=p.afcs?.track
  const pilotTopic=isDisconnectScene(start)?'disconnect':isTrackScene(start)?'track':isClimbScene(start)?'climb':isHoldScene(start)?'hold':'pilot'
  const [pilotMenu,setPilotMenu]=useState(false)
  const radio=isRadioScene(start)
  const avionics=isAvionicsScene(start)
  const right=isMfdScene(start)
  const altitude=isAltimeterScene(start)
  const cdi=isCdiScene(start)
  const eis=isEisScene(start)
  const direct=isDirectScene(start)
  const waypoint=isWaypointScene(start)
  const plan=isPlanScene(start)
  const leg=isLegScene(start)
  const proc=isProcScene(start)
  const avionicsTopic=proc?'proc':leg?'leg':plan?'fpl':waypoint?'waypoint':direct?'direct':eis?'eis':cdi?'cdi':altitude?'altimeter':right?'map':'nearest'
  const nav=start==='nav'
  const xpdr=start.startsWith('xpdr')
  const audio=start==='monitor' || start==='transmit'
  const alternate=start.endsWith('-alt')
  const first=start.startsWith('com1')
  const [watch,setWatch]=useState(false)
  const [observe,setObserve]=useState(false)
  const metrics = useRef<HTMLDialogElement>(null)
  const disabled=!ready || playing || aircraft.paused || inspecting
  const configuration=ground?.scene==='configuration'
  const startPair=!device && (start==='dry-start' || start==='primed-start')
  const active = groups[group]
  const ids = device ? device.controls ?? [] : active.ids
  const master = ids.includes('Bat') || ids.includes('Alt')
  const lightGroup=ids.some(id=>['Beacon','Landing','Taxi','NavLight','Strobe','Pitot','YokeMapKnob','DomeSwitch'].includes(id))
  const settings = useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{
    setPilotMenu(false)
    if (settings.current) settings.current.scrollTop = 0
  },[device,group,start])
  const baroComplete=baroCheck && hint?.complete
  useLayoutEffect(()=>{
    if (baroComplete && settings.current) settings.current.scrollTop=0
  },[baroComplete])
  return <aside aria-label="座舱控制">
    <div className="caption row">
      <h1>{inspecting ? '控件辨认 · 只读' : '座舱练习'}</h1>
      <DeviceIndex select={select} selected={!!device} afcs={p.afcs}/>
      <button className="tool" aria-label="收起侧栏" title="收起侧栏" onClick={onClose}><X/></button>
    </div>
    <div className="settings" ref={settings}>
      {masterCard ?? <>
      {!device && !lightGroup && principle}
      <div className="row start">
        <div className="segments" role="group" aria-label="起始状态">
          {(['powered','cold'] as const).map(id=>
            <button key={id} aria-pressed={start === id} onClick={()=>{ if (start !== id) reset(id) }}>
              {id === 'cold' ? '冷舱练习' : '通电观察'}
            </button>)}
          <button className="radio-entry" aria-pressed={radio} disabled={!ready || measuring}
            onClick={()=>{if (!radio) reset('com1')}}>无线电带练</button>
          <button className="radio-entry" aria-pressed={avionics && !baroCheck} disabled={!ready || measuring}
            onClick={()=>{if (!avionics || baroCheck) reset('nearest')}}>航电带练</button>
          <button className="radio-entry" aria-expanded={pilot || pilotMenu} aria-pressed={pilot} disabled={!ready || measuring}
            onClick={()=>{if (!pilot) setPilotMenu(!pilotMenu)}}>自动驾驶带练</button>
        </div>
        <button className="tool" aria-label="重新开始" title="重新开始" onClick={()=>reset(start)}><RefreshCw/></button>
      </div>
      <div className="row ground-select">
        {baroCheck ? <>
          <h2>{practiceTitle(start)}</h2>
          <button className="text" onClick={()=>{select();onQuiet(!quiet)}}>{quiet?'显示提示':'关闭提示'}</button>
        </> : <label>地面练习
          <select aria-label="地面练习" value={pilot?'':ground?.scene ?? ''} disabled={!ready || measuring}
            onChange={e=>reset(e.currentTarget.value as Ground)}>
            <option value="" disabled>选择情景</option>
            {Object.entries(groundScenes).map(([id,name])=><option value={id} key={id}>{name}</option>)}
          </select>
        </label>}
        <button className="tool" aria-label="暂停练习" title="暂停练习" disabled={!ready || playing || measuring || aircraft.paused}
          onClick={aircraft.pause}><Pause/></button>
      </div>
      {(pilot || pilotMenu) && <div className="segments pilot-lessons" role="group" aria-label="固定仪表样例">
        <button aria-pressed={pilot && pilotTopic==='pilot'} disabled={measuring} onClick={()=>reset(pilot && pilotTopic==='pilot'?start:'pilot')}>指引与接通</button>
        <button aria-pressed={pilotTopic==='hold'} disabled={measuring} onClick={()=>reset(pilotTopic==='hold'?start:'hold')}>航向与高度保持</button>
        <button aria-pressed={pilotTopic==='climb'} disabled={measuring} onClick={()=>reset(pilotTopic==='climb'?start:'climb')}>爬降与截获</button>
        <button aria-pressed={!!track} disabled={measuring} onClick={()=>reset(track?start:'track')}>导航与进近</button>
        <button aria-pressed={pilotTopic==='disconnect'} disabled={measuring} onClick={()=>reset(pilotTopic==='disconnect'?start:'disconnect')}>断开与恢复</button>
      </div>}
      {pilot && <div className="row">
        <button className="text" onClick={()=>reset(alternate?pilotTopic:`${pilotTopic}-alt`)}>换组初值</button>
        <button className="text" onClick={()=>{select();onQuiet(!quiet)}}>{quiet?'显示提示':'关闭提示'}</button>
      </div>}
      {avionics && !baroCheck && <div role="group" aria-label="航电带练">
        <div className="segments flight-lessons">
          <button aria-pressed={avionicsTopic==='nearest'} onClick={()=>reset(avionicsTopic==='nearest'?start:'nearest')}>左屏查频</button>
          <button aria-pressed={start==='map' || start==='map-alt'} onClick={()=>reset(start==='map-alt'?start:'map')}>右屏与地图</button>
          <button aria-pressed={start==='map-start'} onClick={()=>reset('map-start')}>右屏启动</button>
          <button aria-pressed={altitude} onClick={()=>reset(altitude?start:'altimeter')}>气压与高度</button>
          <button aria-pressed={cdi} onClick={()=>reset(cdi?start:'cdi')}>导航源</button>
          <button aria-pressed={eis} onClick={()=>reset(eis?start:'eis')}>发动机与油量</button>
          <button aria-pressed={direct} onClick={()=>reset(direct?start:'direct')}>列表直飞</button>
          <button aria-pressed={waypoint} onClick={()=>reset(waypoint?start:'waypoint')}>输入航点</button>
          <button aria-pressed={plan} onClick={()=>reset(plan?start:'fpl')}>飞行计划</button>
          <button aria-pressed={leg} onClick={()=>reset(leg?start:'leg')}>恢复航段</button>
          <button aria-pressed={proc} onClick={()=>reset(proc?start:'proc')}>程序辨认</button>
        </div>
        <div className="row">
          {start!=='map-start' && <button className="text" onClick={()=>reset(alternate?avionicsTopic:`${avionicsTopic}-alt`)}>换组初值</button>}
          <button className="text" onClick={()=>{select();onQuiet(!quiet)}}>{quiet?'显示提示':'关闭提示'}</button>
        </div>
      </div>}
      {radio && <>
        <div className="segments radio-lessons" role="group" aria-label="无线电带练">
          <button aria-pressed={first} onClick={()=>reset(alternate?'com1-alt':'com1')}>COM1 单台</button>
          <button aria-pressed={!first && !audio && !nav && !xpdr} onClick={()=>reset(alternate?'com2-alt':'com2')}>COM2 双台</button>
          <button aria-pressed={audio} onClick={()=>reset('monitor')}>监听与发话</button>
          <button aria-pressed={nav} onClick={()=>reset('nav')}>NAV 识别</button>
          <button aria-pressed={xpdr} onClick={()=>reset('xpdr')}>XPDR 应答机</button>
        </div>
        <div className="row">
          {xpdr?<button className="text" onClick={()=>reset(alternate?'xpdr':'xpdr-alt')}>{alternate?'练习延时登记':'练习第四位立即登记'}</button>:nav?<span>导航源 · {readings(p).pfd==='on'?sources[p.navSource]:'—'}</span>:audio?<button className="text" onClick={()=>reset('transmit',p)}>改用 COM2</button>:
            <button className="text" onClick={()=>reset(first?alternate?'com1':'com1-alt':alternate?'com2':'com2-alt')}>换组初值</button>}
          <button className="text" onClick={()=>{select();onQuiet(!quiet)}}>{quiet?'显示提示':'关闭提示'}</button>
        </div>
      </>}
      {ground ? <GroundPractice round={ground} p={p} step={hint} locate={locate} quiet={quiet}>
        {!device && (baroCheck || hint?.complete) && <PracticeGuide scene={ground.scene}/>}
        {pilot && <PilotControls p={p} send={send} disabled={disabled} start={start}/>}
        {radio && !nav && !xpdr && !audio && !first && hint?.complete &&
          <button className="primary" onClick={()=>reset('monitor',p)}>接着练监听</button>}
        {configuration && <ConfigurationWatch p={p} phase={playing?undefined:ground.phase} measuring={measuring}/>}
        {startPair && <fieldset disabled={disabled}>
          <ControlRow id="Key" p={p} send={send} focus={focus}/>
          <ControlRow id="Mixture" p={p} send={send}/>
        </fieldset>}
      </GroundPractice> : <Status p={p}/>}
      {!pilot && !avionics && !radio && !configuration && ground?.scene!=='lights' && <>
        {!lightGroup && <button className="observe" aria-expanded={watch} onClick={()=>setWatch(!watch)}>
          观察机外灯光<ChevronDown/>
        </button>}
        {(watch || lightGroup) && <LightWatch p={p}/>}
      </>}
      {!pilot && !avionics && !radio && !configuration && <button className="observe" aria-expanded={observe} onClick={()=>setObserve(!observe)}>
        观察外部舵面<ChevronDown/>
      </button>}
      {!pilot && !avionics && !radio && !configuration && observe && !measuring && <SurfaceWatch p={p} free/>}
      {!device && lightGroup && principle}
      {device && <div className="selected">
        <div className="row">
          <span className="inline"><span className="number">{device.no}</span><h2>{device.name}</h2></span>
          <button className="tool" onClick={()=>select()} aria-label="关闭定位" title="关闭定位"><X/></button>
        </div>
        <div className="row">
          <button className="text" onClick={()=>focus(device.view!)}><Crosshair/>{pilot && device.mark==='AP DISC'?'定位 ':''}{device.mark}</button>
          <small className="support">{capability(device,p.afcs)}</small>
        </div>
        <div className="row">
          {device.view && <button className="text" aria-label="靠近" onClick={()=>focus(device.view!)}>靠近 · {viewNames[device.view]}</button>}
          <FavoriteButton aircraft="c172" id={deviceId(device)}/>
        </div>
        {principle}
        <LocateLinks aircraft="c172" id={deviceId(device)} showShortPractice={!ground && !fromPaper}/>
        <SendGuide aircraft="c172" shortPractice={baroCheck} control={otherTask || first && tune?undefined:id}
          chapter={fromPaper && fromPaper!=='altB'?communicationChapters[fromPaper].chapter:start==='map-start' && id==='10:ENT'?'workshop/mfd-b':undefined}/>
        {previousView && <button className="text" onClick={previousView}>上一个视角</button>}
        <p className="feedback">{device.note}</p>
        {neighbors && <div className="device-related">
          {findDevices('').filter(d=>deviceId(d)!==id && neighbors.includes(deviceId(d))).map(d=>
            <button className="text" key={deviceId(d)} onClick={()=>select(d)}>对照 {d.mark}</button>)}
        </div>}
        {device.scope && <p className="scope">{device.scope}</p>}
        {showPractice && <a className="practice-link" href={related.href}>{related.label}</a>}
        <KnowledgeCard described key={device.no+device.mark} device={device} panel={p}/>
        <SourceNotes aircraft="c172" topic={deviceId(device)}/>
        <small className="scope">{device.no.startsWith('A')?'课堂补充项，原机位置待核。':'C172S NAV III · 修订 2 · 图 7-2 设备组 '+device.no} · 游戏待核</small>
      </div>}
      {inspecting && !device && <p className="feedback">在座舱里点选控件查看说明。按 Esc 返回操作。</p>}
      <PanelControls p={p} send={send} exam={cdi} group={group} onGroup={onGroup} device={device}
        focus={focus} disabled={disabled || ground?.navFind!==undefined} startPair={startPair}/>
      {!ground && !device && !inspecting && master && <p className="feedback">{p.controls.Standby === -1 ? '测试灯亮起，松开后开关回到 OFF。' :
        !p.controls.Bat ? '主电池已断开。观察 STBY BATT 在 OFF 和 ARM 时主屏的变化。' :
        !p.controls.Alt ? 'BAT 接通后主屏有电。观察两路航电开关对副屏和电流的影响。' :
        readings(p).charging ? '发电机正在供电。留意主母线电压和电池电流。' :
        'ALT 已接通。发电机是否在供电，还要结合转速和电气读数判断。'}</p>}
      {!ground && !device && ids.includes('Key') && <p className="feedback">按住 START 带转，松手回到 BOTH。留意转速和油压的变化。</p>}
      {!device && ids.includes('Dim') && <p className="feedback">航电背光调到最低时使用自动亮度。地图灯跟随 NAV 供电。</p>}
      </>}
    </div>
    <div className="metrics row">
      <button className="text" onClick={replay} disabled={!recorded || aircraft.paused || !!masterCard && !playing}>
        {playing ? <Square/> : <Play/>}{playing ? '停止回放' : '操作回放'}
      </button>
      <button className="text" onClick={() => metrics.current?.showModal()}>
        <Timer/>{measuring ? '正在测量帧率' : '性能测量'}
      </button>
    </div>
    <dialog ref={metrics} aria-label="性能测量">
      <div className="row"><h2>性能测量</h2>
        <button className="tool" aria-label="关闭" onClick={() => metrics.current?.close()}><X/></button>
      </div>
      <p>保持窗口大小、光照和画质不变，在前台记录 60 秒。依次正视、转头、俯身操作，每段约 20 秒。</p>
      {report && (typeof report === 'string' ? <p>{report}</p> : <Result value={report}/>)}
      <button className="primary" disabled={!ready} onClick={() => { measure(); metrics.current?.close() }}>
        {measuring ? '取消本轮测量' : '开始测量 60 秒'}
      </button>
    </dialog>
  </aside>
}
