import { guidance } from './flightPlan'
import type { Panel } from './panelState'
import type { FmsInput } from './pfdNearest'
import { airportPoints, point, waypoints, type Waypoint } from './waypoint'

export type ProcScene='proc'|'proc-alt'
export const isProcScene=(scene:string):scene is ProcScene=>scene==='proc' || scene==='proc-alt'
export type Approach={airport:Waypoint;name:string;transition:Waypoint;final:Waypoint;active:boolean;lpv?:true}
export const practiceApproach:Approach={airport:airportPoints[2],name:'LPV 12',active:false,lpv:true,
  transition:point('TULIP',-7,4.5),final:point('FAF12',7,-4.5)}
type Phase='menu'|'airport'|'approach'|'transition'|'minimums'|'load'|'activate'|'modified'
export type ProcedureWindow={phase:Phase;menu:number;airport:number;approach:number;transition:number}
export const emptyProc:Record<FmsInput['screen'],ProcedureWindow|null>={display:null,mfd:null}
export const procedureMenu=['Activate Approach','Select Approach','Select Arrival','Select Departure']
const procedureNames=['DEMO A','DEMO B']
const procedureAirports=[airportPoints[1],airportPoints[2]]
const transitions=[['KEMUR','ABC'],['ACD','DELVA']].map(ids=>ids.map(id=>waypoints.find(w=>w.id===id)!))
// 课堂末段点只供程序显示，不加入普通航点输入库。
const finals=[[point('BAY1',-11,5),point('BAY2',-13,1)],[point('HIL1',17,-1),point('HIL2',8,-12)]]
export function previewApproach(w:ProcedureWindow):Approach {
  return {airport:procedureAirports[w.airport],name:procedureNames[w.approach],transition:transitions[w.airport][w.transition],
    final:finals[w.airport][w.approach],active:w.phase==='activate'}
}
export const approachLabel=(a:Approach)=>a.airport.id+' '+a.name+' · '+a.transition.id+' → '+a.final.id
export const procChoice=(w:ProcedureWindow)=>w.phase==='load' || w.phase==='activate'
export function procStatus(p:Panel,screen:FmsInput['screen']) {
  const w=p.proc[screen]!,a=p.plan.approach
  const fields={airport:'Airport',approach:'Approach',transition:'Transition',minimums:'Minimums OFF',load:'Load?',activate:'Activate?'}
  const field=w.phase==='menu'?procedureMenu[w.menu]+(w.menu>1?' · 仅辨认':'')+(a?' · '+approachLabel(a):''):
    w.phase==='modified'?'另一屏已修改 · ENT':(a?.active && w.phase==='load'?'Load? 不可用 · 需选 Activate?':fields[w.phase])+
      ' · PREVIEW '+approachLabel(previewApproach(w))
  return 'PROC · '+field+' · GPS '+guidance(p).label
}

export function operateProcedure(p:Panel,{screen,action,steps}:FmsInput):Partial<Panel> {
  const {plan,proc}=p,w=proc[screen],loaded=plan.approach
  const show=(next:ProcedureWindow|null)=>({proc:{...proc,[screen]:next}})
  if (!w) return show({phase:'menu',menu:loaded?0:1,airport:plan.points.at(-1)?.id==='SIMB'?0:1,approach:0,transition:0})
  if (action==='proc' || action==='clr') return show(null)
  if (action==='home' && screen==='mfd') return {...show(null),mfdPage:{...p.mfdPage,page:'map',cursor:null,airport:0}}
  const {phase,menu}=w
  if (phase==='modified') return action==='ent'?show(null):{}
  if (action==='outer' || action==='inner') {
    const knob=screen==='display'?'nearest':'mfdPage'
    const next={...w}
    if (phase==='menu') next.menu=Math.max(loaded?0:1,Math.min(3,menu+steps))
    else if (phase==='airport' || phase==='approach' || phase==='transition') next[phase]=Math.max(0,Math.min(1,w[phase]+steps))
    else if (action==='outer' && procChoice(w)) next.phase=steps>0?'activate':'load'
    else return {}
    return {...show(next),[knob]:{...p[knob],[action]:p[knob][action]+steps}}
  }
  if (action!=='ent') return {}
  if (phase==='menu' && menu>1) return {}
  if (phase==='menu' && menu===1) return show({...w,phase:'airport'})
  if (phase==='airport' || phase==='approach' || phase==='transition' || phase==='minimums')
    return show({...w,phase:({airport:'approach',approach:'transition',transition:'minimums',minimums:'load'} as const)[phase]})
  const approach=phase==='menu'?{...loaded!,active:true}:previewApproach(w)
  // 已在引导时不能仅靠 Load 替换首点，必须显式选择 Activate。
  if (!approach.active && loaded?.active) return {}
  const row=plan.points.length
  return {...show(null),plan:{...plan,approach,[screen]:{cursor:screen==='display',row}},
    ...(approach.active && {direct:{...p.direct,active:null}})}
}
