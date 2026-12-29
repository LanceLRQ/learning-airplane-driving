import { guidance } from './flightPlan'
import { ranges, readings, type Command, type Panel } from './panelState'
import { airports, type FmsInput } from './pfdNearest'

export type MfdPage={
  page:'startup'|'map'|'airports'|'intersections'
  startup:boolean
  directFrequency?:boolean
  menuOnlyLeg?:boolean
  outer:number
  inner:number
  airport:number
  cursor:'apt'|'freq'|null
  menu:number|null
  load:number|null
  pointer:{x:number;y:number}|null
  detail:number
}
export const destinations=['COM1 Active','COM1 Standby','COM2 Active','COM2 Standby']
export const detailLabel=(d:number)=>d?'Detail-'+d:'Detail All'
export const mfdPageKeysAvailable=(m:MfdPage)=>
  (m.page==='map' || m.page==='airports') && m.menu===null && m.load===null && !m.pointer
export const mfdMenu=(m:MfdPage)=>m.page==='map'?['Declutter    '+detailLabel(m.detail)]:['Select Airport Window','Select Frequency Window']
// 实体软键与画面按同一顺序排列。灰色铭牌保留位置，没有课堂动作。
export const mfdKeys={
  fpl:['','','','','','','','','','ACT Leg','Charts',''],
  map:['Engine','','Map Opt','','','','','','','Detail','Charts',''],
  airports:['Engine','','Map Opt','','APT','','FREQ','','','','',''],
  intersections:['Engine','','Map Opt','','','','','','','','',''],
  startup:[]
} as const

export function mfdStatus(m:MfdPage) {
  if (m.page==='startup') return 'STARTUP'
  if (m.load!==null) return 'Load Frequency · '+destinations[m.load]
  if (m.menu!==null) return 'MENU · '+mfdMenu(m)[m.menu]
  if (m.page==='intersections') return 'NRST · Intersections'
  if (m.page==='airports') return 'NRST · Airports'+(m.cursor?' · '+m.cursor.toUpperCase():'')
  if (m.pointer) return 'MAP · PAN '+Math.hypot(m.pointer.x,m.pointer.y).toFixed(1)+' NM'
  return 'MAP · '+detailLabel(m.detail)
}

function frequencyTarget(p:Panel) {
  const m=p.mfdPage
  if (m.page!=='airports' || m.cursor!=='freq' || m.menu!==null) return null
  return m.load ?? (m.directFrequency?p.com.selected*2-1:null)
}

export function mfdLoad(before:Panel,after:Panel,input?:Command) {
  if (input?.type!=='FMS' || input.screen!=='mfd' || input.action!=='ent' || before.mfdPage===after.mfdPage ||
      after.mfdPage.load!==null || before.plan.mfd || before.direct.mfd || before.proc.mfd) return
  const load=frequencyTarget(before)
  if (load!==null) return {...airports(before.nearest)[before.mfdPage.airport],radio:load<2?1:2,standby:load%2===1}
}

// 光标关闭时只在课堂收录的 MAP 和 NRST 之间换组。弹窗独占右侧旋钮与确认键。
export function operateMfd(p:Panel,{action,steps}:FmsInput):Panel {
  const m=p.mfdPage
  if (readings(p).backup) return p
  const turn=action==='inner' || action==='outer'
  const update=(change:Partial<MfdPage>)=>({...p,mfdPage:{...m,...change,...(turn?{[action]:m[action]+steps}:{})}})
  const next=(i:number,last:number)=>Math.max(0,Math.min(last,i+steps))
  const clear={menu:null,load:null,cursor:null,pointer:null}
  if (m.page==='startup') return action==='ent'?update({page:'map'}):p
  if (action==='home') return update({...clear,page:'map',airport:0})
  const declutter=()=>update({detail:m.detail?m.detail-1:3,menu:null})
  if (mfdPageKeysAvailable(m)) {
    if (m.page==='map' && action==='detail') return declutter()
    if (m.page==='airports' && (action==='apt' || action==='freq')) return update({cursor:action})
  }
  // A 组需要确认四格中的目的格。B 组的 ENT 直接写入当前选中台的待用栏。
  const load=action==='ent'?frequencyTarget(p):m.load
  if (load!==null) {
    if (turn) return update({load:next(load,3)})
    if (action==='clr') return update({load:null})
    if (action==='push') return update(clear)
    if (action!=='ent') return p
    const result=update({load:null})
    const {frequency}=airports(p.nearest)[m.airport]
    if (load===1) return {...result,controls:{...p.controls,COM:frequency}}
    const key=load===0?'active1':load===2?'active2':'standby2'
    return {...result,com:{...p.com,[key]:frequency}}
  }
  if (m.menu!==null) {
    if (turn) return update({menu:next(m.menu,mfdMenu(m).length-1)})
    if (action==='clr' || action==='menu' || action==='push') return update({menu:null})
    if (action!=='ent') return p
    return m.page==='map'?declutter():update({menu:null,cursor:m.menu?'freq':'apt'})
  }
  if (m.page==='map') {
    if (action==='pointer') return update({pointer:m.pointer?null:{x:0,y:0}})
    if (m.pointer) {
      if (action==='clr') return update({pointer:null})
      if (action!=='panX' && action!=='panY') return p
      const axis=action==='panX'?'x':'y'
      const offset=m.pointer[axis]+steps*ranges[p.controls.Range]/5
      return update({pointer:{...m.pointer,[axis]:Math.max(-60,Math.min(60,offset))}})
    }
  }
  if (action==='menu' && m.page!=='intersections') return update({menu:0})
  if (m.page==='airports') {
    if (action==='push') return update({cursor:m.cursor?null:'apt'})
    if (action==='clr' && m.cursor) return update({cursor:null})
    if (m.cursor==='freq' && action==='ent') return update({load:1})
    if (m.cursor && action==='outer') return update({cursor:steps>0?'freq':'apt'})
    if (m.cursor==='freq' && action==='inner') return p
    if (m.cursor==='apt' && (action==='inner' || action==='ent'))
      return update({airport:next(m.airport,airports(p.nearest).length-1)})
  }
  if (action==='outer') return update({...clear,page:steps>0?'airports':'map'})
  if (action==='inner' && m.page!=='map') return update({...clear,page:steps>0?'intersections':'airports'})
  return p
}

// 右屏地图、读回命中和位置标记共用投影。平移时中心是指针，飞机仍停在原点。
export function mapPoint(m:MfdPage,range:number,x:number,y:number,full=m.page==='map') {
  const scale=(full?242:166)/range
  return {x:(full?608:415)+(x-(m.pointer?.x??0))*scale,y:415+(y-(m.pointer?.y??0))*scale}
}

export function visibleRoute(p:Panel) {
  const {mfdPage:m}=p
  const {leg,from,target:active}=guidance(p)
  if (!active || leg!==null || p.proc.mfd || p.plan.mfd || p.direct.mfd || readings(p).backup || m.page!=='map' || m.pointer || m.menu!==null) return
  const range=ranges[p.controls.Range]
  const start=mapPoint(m,range,from?.x??0,from?.y??0),end=mapPoint(m,range,active.x,active.y)
  if (Math.abs(end.x-608)>380 || Math.abs(end.y-415)>268 || Math.hypot(end.x-608,end.y-415)<64) return
  return {start,dx:end.x-start.x,dy:end.y-start.y}
}
