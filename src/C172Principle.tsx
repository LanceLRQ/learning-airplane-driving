import { useLayoutEffect } from 'react'
import type { Screen } from './assessment'
import { isEngineScene, readings, type Panel, type Start } from './panelState'
import type { View } from './seatViews'
import { PowerDiagram } from './PowerDiagram'
import type { Device } from './devices'
import type { Moment } from './timeline'
import { enginePath, enginePoint } from './enginePrinciple'
import { powerPath, powerPoint } from './powerPrinciple'
import { Principle, usePrinciple } from './Principle'

const powerStarts:[Start,string][]=[
  ['standby','仅备用供电'],['powered','主电池供电'],['fuel-cut','稳定发电'],
  ['mfd-off','BUS 2 断开'],['mfd-boot','右屏自检'],['cold','冷舱']
]

const engineStarts:[Start,string][]=[
  ['dry-start','未预注'],['primed-start','已预注'],['fuel-cut','运转中断油']
]
type Topic='power'|'engine'
type Props={
  start:Start;device?:Device;frame?:Moment
  p:Panel; enabled:boolean; replay:boolean; review:boolean
  exitCard:()=>void; focus:(view:View)=>void; reset?:(start:Start)=>void
}

export function useC172Principle({p,start,device,frame,enabled,replay,review,exitCard,focus,reset}:Props) {
  const guide=usePrinciple<Topic>()
  useLayoutEffect(()=>{
    if (!enabled) guide.close()
    else if (guide.topic) guide.open(guide.topic)
  },[enabled,replay,review])
  const engine=guide.topic==='engine'
  const path=enabled && guide.topic && (engine?enginePath(p):powerPath(p))
  const starts=reset && (engine?engineStarts:powerStarts).map(([start,label])=>({label,select:()=>{
    reset(start)
    guide.open(engine?'engine':'power')
  }}))
  const source=guide.sample?.source
  const visible=!source || (['display','mfd'] as const).some(s=>readings(p).eis[s] && source===s+p.eis[s])
  function open() {
    const fuel=device ? [170,281,366].includes(device.readout ?? 0) ||
      device.controls?.some(id=>['FuelSelector','FuelShutoff','FuelPump','Mixture','Throttle','Key'].includes(id)) :
      isEngineScene(start) || frame?.missing || frame?.lesson===4
    exitCard()
    guide.open(fuel?'engine':'power')
  }
  const panel=enabled && (path ?
    <Principle guide={guide} path={path} visible={visible} focus={focus} starts={starts}>
      <div className="segments" role="group" aria-label="原理主题">
        <button aria-pressed={!engine} onClick={()=>guide.open('power')}>供电</button>
        <button aria-pressed={engine} onClick={()=>guide.open('engine')}>供油与点火</button>
      </div>
      {engine ? <>
        {frame?.missing && <p className="warn">点火前{frame.missing.join('，')}。</p>}
        <details><summary>三项仪表分别看什么</summary>
          <p>FFLOW 看燃油流量，预注也有流量。RPM 看发动机是否转动，松开 START 后再判断能否自持。OIL PRES 看滑油压力，需单独核对绿色区。</p>
        </details>
      </> : <details><summary>展开供电线路</summary><PowerDiagram panel={p}/></details>}
    </Principle> :
    <button className="principle-entry" onClick={open}>看工作原理</button>)
  function read(screen:Screen,row:number) {
    if (!path || replay || review) return
    const id=engine?enginePoint(p,screen,row):powerPoint(p,screen,row)
    if (id) guide.read(path,id,row>=170 ? screen+p.eis[screen] : undefined)
  }
  return {panel,read:path?read:undefined,close:guide.close}
}
