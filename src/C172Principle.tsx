import { useLayoutEffect } from 'react'
import type { Screen } from './assessment'
import { readings, type Panel, type Start } from './panelState'
import type { View } from './seatViews'
import { PowerDiagram } from './PowerDiagram'
import { powerPath, powerPoint } from './powerPrinciple'
import { Principle, usePrinciple } from './Principle'

const powerStarts:[Start,string][]=[
  ['standby','仅备用供电'],['powered','主电池供电'],['fuel-cut','稳定发电'],
  ['mfd-off','BUS 2 断开'],['mfd-boot','右屏自检'],['cold','冷舱']
]

type Props={
  p:Panel; enabled:boolean; replay:boolean; review:boolean
  exitCard:()=>void; focus:(view:View)=>void; reset?:(start:Start)=>void
}

export function useC172Principle({p,enabled,replay,review,exitCard,focus,reset}:Props) {
  const guide=usePrinciple<'power'>()
  useLayoutEffect(()=>{
    if (!enabled) guide.close()
    else if (guide.topic) guide.open(guide.topic)
  },[enabled,replay,review])
  const path=enabled && guide.topic && powerPath(p)
  const starts=reset && powerStarts.map(([start,label])=>({label,select:()=>{
    reset(start)
    guide.open('power')
  }}))
  const source=guide.sample?.source
  const visible=source!=='display' && source!=='mfd' || readings(p).eis[source]
  const panel=enabled && (path ?
    <Principle guide={guide} path={path} visible={visible} focus={focus} starts={starts}>
      <details><summary>展开供电线路</summary><PowerDiagram panel={p}/></details>
    </Principle> :
    <button className="principle-entry" onClick={()=>{exitCard();guide.open('power')}}>看工作原理</button>)
  function read(screen:Screen,row:number) {
    if (!path || replay || review) return
    const id=powerPoint(p,screen,row)
    if (id) guide.read(path,id,row===170 || row===604 || row===680 ? screen : undefined)
  }
  return {panel,read:path?read:undefined,close:guide.close}
}
