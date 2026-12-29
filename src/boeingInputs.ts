import { pickPart } from './airliners/737/cockpit'
import { engineDisplay, initialEngines, operateEngines } from './airliners/737/engines'
import { initialModes, modeDisplay, type Modes } from './airliners/737/modes'
import { systemIndications } from './airliners/737/systems'
import { boeingTargets } from './boeingTargets'
import { boeingHit, type LocateAction, type LocateHit } from './locateInputs'

export function boeingSample(target:string) {
  if(target==='fma') return initialModes('nav')
  const state=initialModes('manual')
  if(!boeingTargets.some(t=>t.id===target)) return state
  state.systems=initialEngines(target==='bat'?'cold':'ready')
  if(target==='ground-available'||target==='grd-pwr') state.systems.externalAvailable=true
  return state
}

export function boeingPracticeHit(target:string,state:Modes,name:string,action:LocateAction,
  uv?:{x:number;y:number},released=false):LocateHit & {state:Modes} {
  const {node,label,side}=pickPart(name)
  const s=state.systems
  const press=action==='press'
  switch(target) {
    case 'bat':
      if(node==='bat'&&press&&s.guardOpen&&!s.battery) {
        const systems=operateEngines(s,'bat')
        return {state:{...state,systems},id:target,success:systems.battery,feedback:'BAT · ON'}
      }
      break
    case 'ground-available':
      if(node==='ground-available'&&press&&systemIndications(s).available)
        return {state,id:target,success:true,feedback:'GRD POWER AVAILABLE · 蓝灯亮，外电可用'}
      break
    case 'grd-pwr':
      if(node==='grd-pwr'&&released&&action==='right'&&s.externalAvailable&&!s.externalInUse) {
        const systems=operateEngines(s,'grd-pwr','forward')
        return {state:{...state,systems},id:target,success:systems.externalInUse,feedback:'GRD PWR · ON 请求已释放，拨杆回中'}
      }
      break
    case 'apu-gen':
      if(node==='apu-gen-1'&&press) return {state,id:target,success:true,feedback:'左侧 APU GEN'}
      break
    case 'duct':{
      const duct=systemIndications(s).duct
      if(node==='duct-press'&&press&&duct)
        return {state,id:target,success:true,feedback:'DUCT PRESS · 左 '+duct[0]+' · 右 '+duct[1]+' PSI'}
      break
    }
    case 'engine-start':
      if(node==='eng-start-1'&&action==='left'&&!s.left.grd) {
        const systems=operateEngines(s,'eng-start-1','back')
        const motoring=engineDisplay(systems)?.primary[0].motoring
        return {state:{...state,systems},id:target,success:systems.left.grd,
          feedback:'ENGINE START 1 · '+(systems.left.grd?'GRD':'OFF')+(motoring?' · 1 号 MOTORING':'')}
      }
      break
    case 'start-levers':
      if(node==='start-1'&&press) return {state,id:target,success:true,feedback:'1 号启动手柄 · CUTOFF'}
      break
    case 'fma':
      // instruments.ts 在机长 1024 × 768 纹理上横移 382 px，三列中心分别位于 508、637、766。
      if(name==='pfd'&&press&&uv&&Math.abs(uv.x*1024-637)<64.5&&uv.y*768<43&&systemIndications(s).readable) {
        const roll=modeDisplay(state).roll
        if(roll) return {state,id:target,success:true,feedback:'FMA · 横向 '+roll}
      }
      break
    default:return boeingHit(state,name,action,target)
  }
  return {state,success:false,feedback:[side,label].filter(Boolean).join(' · ')||'未选中可辨认的实物'}
}
