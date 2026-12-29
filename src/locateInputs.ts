import { readings, setControl, type Panel } from './panel'
import type { Device } from './guide'
import { resolvePart } from './airliners/a320/cockpit'
import { modeReadings, operateModes as airbusModes, type Modes as Airbus } from './airliners/a320/modes'
import { operateEngines as airbusEngines } from './airliners/a320/engines'
import { pickPart } from './airliners/737/cockpit'
import { modeReading, operateModes as boeingModes, type Modes as Boeing } from './airliners/737/modes'
import { systemPower } from './airliners/737/systems'
import { operateEngines as boeingEngines } from './airliners/737/engines'
import { powerIndications } from './airliners/737/power'

export const locateActions={press:'点按 / 点读',left:'左转一格',right:'右转一格'}
export type LocateAction=keyof typeof locateActions
export type LocateHit={id?:string;success:boolean;feedback:string}

export function c172Hit(state:Panel,device:Device|undefined,action:LocateAction,target?:string):LocateHit & {state:Panel} {
  if((!target||target==='beacon') && device?.controls?.length===1 && device.controls[0]==='Beacon' && action==='press') {
    const next=setControl(state,{type:'SET',id:'Beacon',value:1-state.controls.Beacon})
    const lit=!!readings(next).lights.Beacon
    return {state:next,id:'beacon',success:lit,feedback:'BCN · '+(lit?'信标已接通':'信标未亮')}
  }
  if((!target||target==='heading') && device?.controls?.length===1 && device.controls[0]==='Heading' && device.view==='display' && action!=='press') {
    const next=setControl(state,{type:'SET',id:'Heading',screen:'display',value:state.controls.Heading+(action==='right'?1:-1)})
    return {state:next,id:'heading',success:action==='right' && next.controls.Heading!==state.controls.Heading,
      feedback:'HDG · '+next.controls.Heading+'°'}
  }
  if(device?.readout===170 && device.view==='mfd' && action==='press' && readings(state).eis.mfd)
    return {state,id:'rpm',success:true,feedback:'发动机转速 · '+state.rpm+' RPM'}
  if(device?.no==='06' && action==='press') return {state,id:'airspeed',success:true,feedback:'备用空速表 · KNOTS'}
  return {state,success:false,feedback:device?.mark??'未选中可辨认的实物'}
}

export function airbusHit(state:Airbus,name:string,action:LocateAction,target?:string):LocateHit & {state:Airbus} {
  if(/^bat-1(?:Off|On)?$/.test(name) && action==='press') {
    if(target && target!=='bat-1') return {state,success:false,feedback:'BAT 1 · AUTO 操作未执行，保持原位'}
    const next={...state,...airbusEngines(state,'bat-1')}
    return {state:next,id:'bat-1',success:next.bat1,feedback:'BAT 1 · '+(next.bat1?'AUTO，白色 OFF 熄灭':'OFF')}
  }
  const part=resolvePart(name)
  if((!target||target==='hdg') && part?.node==='hdg' && !name.endsWith('Legend') && action!=='press') {
    const next=airbusModes(state,'hdg',action),value=modeReadings(next)?.headingWindow
    return {state:next,id:'hdg',success:action==='right' && !!value && next.selected.hdg!==state.selected.hdg,
      feedback:'HDG · '+(value??'无读数')}
  }
  if((name==='Voltage1'||name==='voltage-1') && action==='press')
    return {state,id:'voltage-1',success:true,feedback:'BAT 1 · 26.5 V（课堂读数）'}
  if(part?.node==='pedals' && action==='press') return {state,id:'pedals',success:true,feedback:'机长方向舵脚蹬'}
  return {state,success:false,feedback:part?.label??'未选中可辨认的实物'}
}

export function boeingHit(state:Boeing,name:string,action:LocateAction,target?:string):LocateHit & {state:Boeing} {
  const part=pickPart(name)
  if((!target||target==='bat-guard') && part.node==='bat-guard' && action==='press') {
    const systems=boeingEngines(state.systems,'bat-guard')
    return {state:{...state,systems},id:'bat-guard',success:systems.guardOpen,
      feedback:'BAT · 护盖'+(systems.guardOpen?'已打开':'已合上')}
  }
  if((!target||target==='heading') && part.node==='heading' && action!=='press') {
    const next=boeingModes(state,'heading',action==='right'?'forward':'back')
    return {state:next,id:'heading',success:action==='right' && next.heading!==state.heading,
      feedback:'HEADING · '+(modeReading(next,'heading')??'无读数')}
  }
  if(name==='meters' && action==='press') {
    const r=powerIndications(systemPower(state.systems))
    return {state,id:'meters',success:r.dc!==null,feedback:'电气表 · DC '+(r.dc??'—')+' V / AC '+(r.ac??'—')+' V'}
  }
  if(part.node==='tiller' && action==='press') return {state,id:'tiller',success:true,feedback:'机长前轮转向手轮'}
  return {state,success:false,feedback:part.label||'未选中可辨认的实物'}
}
