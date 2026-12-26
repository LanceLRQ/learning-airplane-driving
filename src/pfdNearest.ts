import { operateRadio, readings, type Command, type Panel } from './panelState'

// 地图上同一停机位的三个虚构机场，按距离排列。两组交替使用同一段本地天气。
export const airportPoints = [
  {id:'SIMA',x:0,y:0,frequency:122700},
  {id:'SIMB',x:-5,y:3.9,frequency:120825},
  {id:'SIMC',x:14,y:-9,frequency:124850}
].map(point=>({...point,nm:Math.hypot(point.x,point.y).toFixed(1)}))
const a=airportPoints
const b = [a[0],{...a[1],frequency:124850},{...a[2],frequency:120825}]
export type Nearest = {
  alternate:boolean
  outer:number
  inner:number
  list:{cell:number;cursor:boolean;info:boolean}|null
}
export type FmsInput = {
  type:'FMS'; screen:'display'|'mfd'; action:'direct'|'nrst'|'inner'|'outer'|'push'|'ent'|'clr'|'home'|'menu'|'apt'|'freq'|'detail'|'pointer'|'panX'|'panY'; steps:number
}
export const airports=(nearest:Nearest)=>nearest.alternate?b:a

// 偶数格为标识，奇数格为频率。确认标识只能看资料，不能给电台写值。
export function operateFms(p:Panel,{action,steps,screen}:FmsInput):Panel {
  if (p.altimeter.menu || screen!=='display' || readings(p).pfd!=='on' || p.xpdr.page!=='home') return p
  const {nearest}=p
  const {list}=nearest
  const show=(list:Nearest['list'])=>({...p,nearest:{...nearest,list}})
  if (action==='nrst') return show(list?null:{cell:0,cursor:true,info:false})
  if (!list) return p
  const {cell,cursor,info}=list
  const rows=airports(nearest)
  const last=rows.length*2-1
  if (info && (action==='clr' || action==='ent' && cursor))
    return show({cell:Math.min(cell+2,last-1),info:false,cursor:true})
  if (action==='clr') return show(null)
  if (action==='push') return show({...list,cursor:!cursor})
  if (!cursor || info) return p
  if (action==='ent') {
    if (!(cell%2)) return show({...list,info:true})
    if (p.com.selected===2 && readings(p).mfd!=='on') return p
    return operateRadio(show(null),{type:'SET',id:'COM',value:rows[Math.floor(cell/2)].frequency})
  }
  if (action!=='outer' && action!=='inner') return p
  const next=Math.min(last,Math.max(0,cell+steps))
  if (cell===next) return p
  return {...p,nearest:{...nearest,[action]:nearest[action]+steps,list:{...list,cell:next}}}
}

export function loadedAirport(p:Panel,after:Panel,input?:Command) {
  if (input?.type!=='FMS' || input.screen!=='display' || input.action!=='ent') return
  const {list}=p.nearest
  if (list?.cursor && !list.info && list.cell%2 && !after.nearest.list)
    return airports(p.nearest)[Math.floor(list.cell/2)]
}
