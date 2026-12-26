import { approachLabel } from './procedures'
import { legLabel } from './activeLeg'
import { closestLeg, guidance, planOrder } from './flightPlan'
import { readings, type Panel } from './panelState'
import { airports, type FmsInput } from './pfdNearest'
import { fieldLabels, matchLabel, turnWaypoint, waypointEntry, waypoints, type Waypoint, type WaypointEntry } from './waypoint'

export type DirectScene='direct'|'direct-alt'
export const isDirectScene=(scene:string):scene is DirectScene=>scene==='direct' || scene==='direct-alt'
type Draft=WaypointEntry & {phase:'preview'|'activate'|'cancel'}
export type DirectTo={active:Waypoint|null;display:Draft|null;mfd:Draft|null}
export const emptyDirect:DirectTo={active:null,display:null,mfd:null}
export const directLabel=(target:Waypoint|null)=>target?'D→ '+target.id+' · '+target.nm+' NM':'NO LEG'
export const directBearing=({x,y}:Waypoint)=>Math.round(Math.atan2(x,-y)*180/Math.PI+360)%360
export const cancelLabel='Cancel Direct-To NAV'
export const canDirect=(target:Waypoint)=>target.nm!=='0.0'

export function planStatus(p:Panel,screen:FmsInput['screen']) {
  const w=p.plan[screen]!
  const a=p.plan.approach
  const order=(planOrder(p.plan)||'空计划')+(a?' · APR '+approachLabel(a)+(a.active?' ACTIVE':' LOADED'):'')
  const row=p.plan.points[w.row]?.id??'追加'
  const status=w.activate?(w.activate==='menu'?'MENU · Activate Leg':w.activate==='cancel'?'Cancel':'Activate?')+' · '+legLabel(p.plan,w.row):
    w.modified?'另一屏已修改 · ENT':w.remove?'Remove '+row+'?':w.entry?directStatus({...w.entry,phase:'preview'},true):
    a && w.row>p.plan.points.length?'程序组只读':w.cursor?'插入位置 · '+row:'CRSR OFF'
  return 'FPL · '+order+' · '+status+' · GPS '+guidance(p).label
}

export function directStatus(draft:Draft,plan=false) {
  const {phase,field,target,text,slot,menu,cursor}=draft
  if (phase==='cancel') return cancelLabel
  if (menu!==null) return 'WPT · '+(plan?waypoints[menu].id:directLabel(waypoints[menu]))+(cursor?'':' · CRSR OFF')
  const name=target?[target.id,target.facility,target.city,target.nm+' NM',target.nm==='0.0'?'Present Position':'BRG '+directBearing(target)+'°'].filter(Boolean).join(' · '):''
  const edit=phase==='preview' && text?text.padEnd(slot+1,'_').replaceAll(' ','_')+' 第 '+(slot+1)+' 位':''
  return [phase==='preview'?fieldLabels[field]:'D→',edit,matchLabel(draft),name,phase==='activate'?'Activate?':'',cursor?'':'CRSR OFF'].filter(Boolean).join(' · ')
}

export function canOpenDirect(p:Panel,screen:FmsInput['screen']) {
  const m=p.mfdPage
  return !readings(p).backup && p.eis[screen]==='home' && (screen==='display'
    ? !p.altimeter.menu && p.xpdr.page==='home' && !p.nearest.list?.info
    : m.page!=='startup' && m.menu===null && m.load===null && !m.pointer)
}

// 窗口按屏独占输入。选中频率时给空白窗口，防止下一次 ENT 落到下层电台。
export function operateDirect(p:Panel,{screen,action,steps}:FmsInput):Partial<Panel> {
  const {direct,mfdPage:m,nearest}=p
  const draft=direct[screen],left=screen==='display'
  const show=(next:Draft|null)=>({direct:{...direct,[screen]:next}})
  if (!draft) {
    if (!canOpenDirect(p,screen)) return {}
    const {list}=nearest
    let target=guidance(p).target
    if (left && list) target=list.cursor && list.cell%2===0?airports(nearest)[list.cell/2]:null
    if (!left && m.page==='airports') target=m.cursor==='apt'?airports(nearest)[m.airport]:null
    const fromList=target && (left?list:m.page==='airports')
    return show({...waypointEntry(target,fromList?'list':'preset'),phase:'preview'})
  }
  if (action==='clr' && draft.menu!==null) return show({...draft,menu:null})
  if (action==='home') return left?show(null):{...show(null),mfdPage:{...m,page:'map',cursor:null,airport:0}}
  if (action==='clr' || action==='direct') return show(null)
  if (action==='menu' && direct.active && draft.menu===null)
    return show({...draft,cursor:true,phase:draft.phase==='cancel'?'preview':'cancel'})
  if (action==='push' && draft.phase==='preview') return show({...draft,cursor:!draft.cursor})
  if (!draft.cursor) return {}
  if (draft.phase==='preview' && (action==='inner' || action==='outer')) {
    const next=turnWaypoint(draft,action,steps)
    const knob=left?nearest:m
    return {...show({...next,phase:'preview'}),[left?'nearest':'mfdPage']:{...knob,[action]:knob[action]+steps}}
  }
  if (action!=='ent') return {}
  if (draft.menu!==null) {
    const target=waypoints[draft.menu]
    return show({...waypointEntry(target,'menu'),phase:canDirect(target)?'activate':'preview'})
  }
  const other=left?'mfd':'display'
  const committed={...direct,[screen]:null,[other]:direct[other]?.phase==='cancel'?null:direct[other]}
  if (draft.phase==='cancel') return {direct:{...committed,active:null},plan:{...p.plan,leg:closestLeg(p.plan.points)}}
  if (!draft.target || !canDirect(draft.target)) return {}
  if (draft.phase==='preview') return show({...draft,phase:'activate'})
  return {
    direct:{...committed,active:draft.target},
    ...(p.plan.approach?.active && {plan:{...p.plan,approach:{...p.plan.approach,active:false}}}),
    ...(left?{nearest:{...nearest,list:null}}:{mfdPage:{...m,page:'map',cursor:null,airport:0}})
  }
}
