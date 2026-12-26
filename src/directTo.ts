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

export function directStatus(draft:Draft) {
  const {phase,field,target,text,slot,menu,cursor}=draft
  if (phase==='cancel') return cancelLabel
  if (menu!==null) return 'WPT · '+directLabel(waypoints[menu])+(cursor?'':' · CRSR OFF')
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
    let target=direct.active
    if (left && list) target=list.cursor && list.cell%2===0?airports(nearest)[list.cell/2]:null
    if (!left && m.page==='airports') target=m.cursor==='apt'?airports(nearest)[m.airport]:null
    const fromList=target && (left?list:m.page==='airports')
    return show({...waypointEntry(target,fromList?'list':'preset'),phase:'preview'})
  }
  if (action==='clr' && draft.menu!==null) return show({...draft,menu:null})
  if (action==='clr' || action==='direct' || action==='home') return show(null)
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
    return show({...waypointEntry(target,'menu'),phase:target.nm==='0.0'?'preview':'activate'})
  }
  const other=left?'mfd':'display'
  const committed={...direct,[screen]:null,[other]:direct[other]?.phase==='cancel'?null:direct[other]}
  if (draft.phase==='cancel') return {direct:{...committed,active:null}}
  if (!draft.target || draft.target.nm==='0.0') return {}
  if (draft.phase==='preview') return show({...draft,phase:'activate'})
  return {
    direct:{...committed,active:draft.target},
    ...(left?{nearest:{...nearest,list:null}}:{mfdPage:{...m,page:'map',cursor:null,airport:0}})
  }
}
