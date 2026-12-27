import type { Approach } from './procedures'
import { operateLeg } from './activeLeg'
import type { Panel } from './panelState'
import type { FmsInput } from './pfdNearest'
import { turnWaypoint, waypointEntry, waypoints, type Waypoint, type WaypointEntry } from './waypoint'

export type PlanScene='fpl'|'fpl-alt'
export const isPlanScene=(scene:string):scene is PlanScene=>scene==='fpl' || scene==='fpl-alt'
export type PlanWindow={activate?:'menu'|'confirm'|'cancel';cursor:boolean;row:number;entry?:WaypointEntry;remove?:boolean;modified?:boolean}
export type FlightPlan={approach?:Approach;points:Waypoint[];leg:number|null;display:PlanWindow|null;mfd:PlanWindow|null}
export const emptyPlan:FlightPlan={points:[],leg:null,display:null,mfd:null}
export const planOrder=(plan:FlightPlan)=>plan.points.map(w=>w.id).join(' → ')
export const planRowLabel=({points}:FlightPlan,index:number)=>index>points.length?
  ['APR 1','APR 2','APR END'][index-points.length-1]:'FPL '+(index+1)
export function planRows({points,approach}:FlightPlan) {
  // 空行始终留给普通航点追加，排在只读程序组之前。
  return approach?[...points,undefined,approach.transition,approach.final,approach.airport]:[...points,undefined]
}
export const visiblePlanList=(w:PlanWindow|null)=>w && !w.entry && !w.remove && !w.modified && !w.activate?w:null
export const firstPlanRow=(w:PlanWindow)=>Math.max(0,w.row-5)
export const planY=(i:number)=>240+i*54

// 停机位是原点。只比较有限线段，重合点不构成航段，等距时取在前的一段。
export function closestLeg(points:Waypoint[]) {
  let leg:number|null=null,best=Infinity
  for (let i=1;i<points.length;i++) {
    const {x,y}=points[i-1]
    const dx=points[i].x-x,dy=points[i].y-y
    if (!dx && !dy) continue
    const t=Math.max(0,Math.min(1,-(x*dx+y*dy)/(dx*dx+dy*dy)))
    const distance=Math.hypot(x+t*dx,y+t*dy)
    if (distance<best-1e-10) {leg=i;best=distance}
  }
  return leg
}

export function guidance({direct,plan,afcs}:Pick<Panel,'direct'|'plan'|'afcs'>) {
  const approach=plan.approach?.active && !direct.active?plan.approach:null
  const faf=!!(approach?.lpv && afcs?.track && afcs.track.path!=='before')
  const leg=direct.active || approach?null:plan.leg
  const from=faf?approach.transition:leg===null?null:plan.points[leg-1]
  const target=faf?approach.final:leg===null?direct.active??approach?.transition??null:plan.points[leg]
  const label=target?(from?from.id+' → ':approach?'APR ':'D→ ')+target.id:'NO LEG'
  const course=target?Math.round(Math.atan2(target.x-(from?.x??0),(from?.y??0)-target.y)*180/Math.PI+360)%360:null
  return {leg,from,target,label,course,faf,status:target?label+' · '+target.nm+' NM':label}
}

export function operatePlan(p:Panel,input:FmsInput):Partial<Panel> {
  const {screen,action,steps}=input
  const {plan}=p,w=plan[screen],left=screen==='display'
  const show=(next:PlanWindow|null)=>({plan:{...plan,[screen]:next}})
  if (!w) return show({cursor:left,row:0})
  if (action==='home' && !left) return {...show(null),mfdPage:{...p.mfdPage,page:'map',cursor:null,airport:0}}
  if (action==='fpl') return show(null)
  const {cursor,row,entry,remove,modified}=w
  if (modified) return action==='ent' || action==='clr'?show({cursor,row}):{}
  if (w.activate || action==='menu' || action==='actLeg') return operateLeg(p,input,w)
  if (action==='clr') {
    if (entry || remove) return show({cursor,row})
    if (cursor && row<plan.points.length) return show({cursor,row,remove:true})
    return {}
  }
  if (!remove && action==='push') return show({...w,cursor:!cursor,entry:entry && {...entry,cursor:!cursor}})
  if (!cursor) return {}
  if (!remove && (action==='inner' || action==='outer')) {
    const knob=left?p.nearest:p.mfdPage
    let next:PlanWindow
    if (!entry && action==='outer') next={cursor,row:Math.max(0,Math.min(row+steps,planRows(plan).length-1))}
    else {
      if (row>plan.points.length) return {}
      // 顺时针第一格只打开空白输入框，逆时针直接展开课堂候选。
      const draft=entry??waypointEntry(null,'input')
      next={cursor,row,entry:turnWaypoint(draft,action,!entry && steps>0?steps-1:steps)}
    }
    return {...show(next),[left?'nearest':'mfdPage']:{...knob,[action]:knob[action]+steps}}
  }
  if (action!=='ent') return {}
  const target=entry && (entry.menu===null?entry.target:waypoints[entry.menu])
  if (!remove && !target) return {}
  const points=plan.points.slice()
  if (target) points.splice(row,0,target)
  else points.splice(row,1)
  const other=left?'mfd':'display',previous=plan[other]
  // 另一屏的输入和删除确认基于旧列表。仅浏览时随原行移动，编辑中则要求重新核对。
  const shifted=previous && previous.row+(previous.row>=row && target?1:previous.row>row && remove?-1:0)
  return {plan:{...plan,points,leg:closestLeg(points),
    [screen]:{cursor,row:target?row+1:row},
    [other]:previous && {cursor:previous.cursor,row:shifted,modified:!!(previous.modified || previous.entry || previous.remove || previous.activate)}
  }}
}
