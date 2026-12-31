import { useLayoutEffect } from 'react'
import type { Screen } from './assessment'
import { isEngineScene, isRadioScene, readings, type Panel, type Start } from './panelState'
import type { View } from './seatViews'
import { PowerDiagram } from './PowerDiagram'
import type { Device } from './devices'
import type { Moment } from './timeline'
import { comChannel, comPath, comPoint, trackPath, trackPoint } from './avionicsPrinciple'
import { enginePath, enginePoint } from './enginePrinciple'
import { powerPath, powerPoint } from './powerPrinciple'
import { Principle, usePrinciple } from './Principle'

const topics={
  power:{label:'供电',path:powerPath,point:powerPoint,starts:[
    ['standby','仅备用供电'],['powered','主电池供电'],['fuel-cut','稳定发电'],
    ['mfd-off','BUS 2 断开'],['mfd-boot','右屏自检'],['cold','冷舱']
  ]},
  engine:{label:'供油与点火',path:enginePath,point:enginePoint,starts:[
    ['dry-start','未预注'],['primed-start','已预注'],['fuel-cut','运转中断油']
  ]},
  com:{label:'COM2',path:comPath,point:comPoint,starts:[['com2','COM2 调谐'],['monitor','COM2 加听']]},
  track:{label:'GPS 跟随',path:trackPath,point:trackPoint,starts:[['track','GPS 跟随'],['track-alt','进近对照']]}
} as const
type Topic=keyof typeof topics
type Props={
  start:Start;communication?:'comA'|'comB';device?:Device;frame?:Moment
  p:Panel; enabled:boolean; replay:boolean; review:boolean
  exitCard:()=>void; focus:(view:View)=>void; reset?:(start:Start)=>void
}

export function useC172Principle({p,start,communication,device,frame,enabled,replay,review,exitCard,focus,reset}:Props) {
  const guide=usePrinciple<Topic>()
  useLayoutEffect(()=>{
    if (!enabled) guide.close()
    else if (guide.topic) guide.open(guide.topic)
  },[enabled,replay,review])
  const topic=guide.topic
  const scene=communication??start
  const path=enabled && topic && (topic==='com'?comPath(p,scene):topics[topic].path(p))
  const starts=reset && topic ? topics[topic].starts.map(([start,label])=>({label,select:()=>{
    reset(start)
    guide.open(topic)
  }})) : undefined
  const source=guide.sample?.source
  const visible=!source || (['display','mfd'] as const).some(screen=>{
    const r=readings(p)
    return source===screen ? (screen==='display'?r.pfd:r.mfd)==='on' :
      r.eis[screen] && source===screen+p.eis[screen]
  })
  function open() {
    const engine=device ? [170,281,366].includes(device.readout ?? 0) ||
      device.controls?.some(id=>['FuelSelector','FuelShutoff','FuelPump','Mixture','Throttle','Key'].includes(id)) :
      isEngineScene(start) || frame?.missing || frame?.lesson===4
    exitCard()
    if (communication) return guide.open('com')
    if (engine) return guide.open('engine')
    if (device) {
      if (device.controls?.some(id=>['COM','COMVolume','Listen2','Mic2','PttL','PttR'].includes(id)) || device.mark.includes('COM')) return guide.open('com')
      if (['CDI','HDG','NAV','AP','AP DISC','FD'].includes(device.mark)) return guide.open('track')
      if (device.controls?.some(id=>['Bat','Alt','Standby','Bus1','Bus2'].includes(id))) return guide.open('power')
    }
    guide.open(p.afcs?.track?'track':isRadioScene(start)?'com':'power')
  }
  const panel=enabled && (path && topic ?
    <Principle guide={guide} path={path} visible={visible} focus={focus} starts={starts}>
      <div className="segments principle-topics" role="group" aria-label="原理主题">
        {(Object.keys(topics) as Topic[]).map(id=>
          <button key={id} aria-pressed={topic===id} onClick={()=>guide.open(id)}>{id==='com'?'COM'+comChannel(scene):topics[id].label}</button>)}
      </div>
      {topic==='power' && <details><summary>展开供电线路</summary><PowerDiagram panel={p}/></details>}
      {topic==='engine' && <>
        {frame?.missing && <p className="warn">点火前{frame.missing.join('，')}。</p>}
        <details><summary>三项仪表分别看什么</summary>
          <p>FFLOW 看燃油流量，预注也有流量。RPM 看发动机是否转动，松开 START 后再判断能否自持。OIL PRES 看滑油压力，需单独核对绿色区。</p>
        </details>
      </>}
    </Principle> :
    <button className="principle-entry" onClick={open}>看工作原理</button>)
  function read(screen:Screen,row:number) {
    if (!path || !topic || replay || review) return
    const id=topic==='com'?comPoint(p,screen,row,scene):topics[topic].point(p,screen,row)
    if (id) guide.read(path,id,topic==='com' || topic==='track' ? screen :
      row>=170 ? screen+p.eis[screen] : undefined)
  }
  return {panel,read:path?read:undefined,close:guide.close}
}
