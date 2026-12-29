import type { FlightPlan, PlanWindow } from './flightPlan'
import type { Panel } from './panelState'
import type { FmsInput } from './pfdNearest'
import { waypoints } from './waypoint'

export type LegScene='leg'|'leg-alt'
export const isLegScene=(scene:string):scene is LegScene=>scene==='leg' || scene==='leg-alt'
export const legRoute=['SIMC','ABC','MABIX'].map(id=>waypoints.find(w=>w.id===id)!)

export function canActivate(plan:FlightPlan,w:PlanWindow) {
  if (!w.cursor || w.entry || w.remove || w.modified || w.activate) return false
  const from=plan.points[w.row-1],to=plan.points[w.row]
  return !!from && !!to && (from.x!==to.x || from.y!==to.y)
}

export const legLabel=(plan:FlightPlan,row:number)=>plan.points[row-1].id+' → '+plan.points[row].id

// MENU 先选功能，右屏 ACT Leg 直接进入确认。已有弹窗时 CLR 只放弃，不触发列表删除。
export function operateLeg(p:Panel,{screen,action,steps}:FmsInput,w:PlanWindow):Partial<Panel> {
  const {plan,direct}=p
  const {row,cursor,activate}=w
  const show=(activate?:PlanWindow['activate'])=>({plan:{...plan,[screen]:{row,cursor,activate}}})
  if (!activate) {
    if (!canActivate(plan,w)) return {}
    if (action==='menu') return show('menu')
    return screen==='mfd' && !p.mfdPage.menuOnlyLeg?show('confirm'):{}
  }
  if (action==='clr' || activate==='menu' && action==='menu') return show()
  if (activate!=='menu' && (action==='outer' || action==='inner')) {
    const knob=screen==='display'?'nearest':'mfdPage'
    return {...show(steps>0?'cancel':'confirm'),[knob]:{...p[knob],[action]:p[knob][action]+steps}}
  }
  if (action!=='ent') return {}
  if (activate==='menu') return show('confirm')
  if (activate==='cancel') return show()
  const other=screen==='mfd'?'display':'mfd'
  return {plan:{...show().plan,leg:row,...(plan.approach?.active && {approach:{...plan.approach,active:false}})},
    ...(direct.active && {direct:{...direct,active:null,[other]:direct[other]?.phase==='cancel'?null:direct[other]}})}
}
