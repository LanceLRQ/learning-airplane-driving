import type { Screen } from './assessment'
import { mfdKeys } from './mfdPages'
import { softkeys } from './transponder'
import { readings, type Panel } from './panelState'

export type EisScene='eis'|'eis-alt'
export const isEisScene=(input:string):input is EisScene=>input==='eis' || input==='eis-alt'
type Page='home'|'engine'|'system'
export const defaultEis:{sample:EisScene|null;display:Page;mfd:Page}={sample:null,display:'home',mfd:'home'}
export const sampleThrottle=.18
export function fixedEisRun(p:Panel) {
  const c=p.controls
  return p.engine==='running' && c.Key===3 && !!c.FuelShutoff && c.Mixture===1 && c.Throttle===sampleThrottle
}

// 仅在指定稳定工况下提供温度。油量、累计器与工时取同一时刻的静态快照。
export function eisSample(p:Panel,steady:boolean) {
  const {sample}=p.eis
  const warm=sample && steady && fixedEisRun(p)
  const used=6
  const initial=sample==='eis'?40:46
  return {
    oilTemp:warm?170:null,egt:warm?1250:null,
    left:sample?18:null,right:sample?16:null,hours:sample?123.4:null,
    used:sample?used:null,remaining:sample?initial-used:null
  }
}

export const engineKeys=['Engine','','System','','','','','','','','Back',''] as const
const backupKeys=['Engine',...softkeys.home.slice(1)]
export function screenKeys(p:Panel,screen:Screen,r=readings(p)):readonly string[] {
  if (screen==='mfd' && p.plan.mfd && !r.backup) return mfdKeys.fpl
  if (p.proc[screen] || p.plan[screen] || p.direct[screen]) return []
  if (p.eis[screen]!=='home') return engineKeys
  if (screen==='mfd' && !r.backup) return mfdKeys[p.mfdPage.page]
  const menu=screen==='display'?p.altimeter.menu ?? p.xpdr.page:'home'
  return r.backup && menu==='home'?backupKeys:softkeys[menu]
}

export function eisAvailable(p:Panel,screen:Screen,r=readings(p)) {
  const m=p.mfdPage
  return !p.proc[screen] && !p.plan[screen] && !p.direct[screen] && r.eis[screen] && (screen==='display'
    ? !p.altimeter.menu && p.xpdr.page==='home' && !p.nearest.list
    : r.backup || m.page!=='startup' && m.menu===null && m.load===null)
}

export function pressEis(p:Panel,screen:Screen,key:number) {
  if (!eisAvailable(p,screen)) return {}
  const current=p.eis[screen]
  const page=key===1?'engine':current==='home'?current:key===3?'system':key===11?'home':current
  return page===current?{}:{eis:{...p.eis,[screen]:page}}
}

// row 沿用冷舱课的读点编号。System 移动了部分读点，左右油箱占同一行的两半。
type Window={row:number;y:number;h:number;x?:number}
const common:Window[]=[
  {row:170,y:161,h:83},{row:498,y:498,h:17,x:48},{row:499,y:498,h:17,x:144},
  {row:604,y:604,h:37},{row:680,y:680,h:37}
]
const normal=[...common,{row:281,y:281,h:37},{row:366,y:366,h:37},
  {row:418,y:418,h:12},{row:442,y:442,h:11},{row:532,y:532,h:13}]
const system=[...common,{row:366,y:267,h:16},{row:418,y:300,h:16},
  {row:281,y:362,h:16},{row:396,y:396,h:16},{row:430,y:430,h:16}]
export const eisWindows=(page:Page):Window[]=>page==='system'?system:normal
