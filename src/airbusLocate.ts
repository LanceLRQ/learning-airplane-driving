import { resolvePart } from './airliners/a320/cockpit'
import { initialEngines, operateEngines, type Engines } from './airliners/a320/engines'
import { readModeArea } from './airliners/a320/modesInput'
import { systemIndications } from './airliners/a320/systems'
import { initialModes, isModes, modeReadings } from './airliners/a320/modes'
import type { LocateAction, LocateHit } from './locateInputs'

export function airbusSample(target:string):Engines {
  switch(target) {
    case 'ext-pwr':case 'sd':return {...initialEngines('secure'),bleed:false,externalAvailable:true}
    case 'apu-master':case 'apu-start':
      return {...initialEngines('cold'),bat1:true,bat2:true,externalInUse:true,master:target==='apu-start',page:'APU'}
    case 'apu-bleed':return {...initialEngines('secure'),bleed:false,page:'BLEED'}
    case 'eng-mode':case 'eng-2':return {...initialEngines('secure'),page:'BLEED'}
    case 'fma':return initialModes('heading')
    default:return {...initialModes('heading'),bat1:false}
  }
}

export function airbusLocateHit(state:Engines,id:string,name:string,action:LocateAction,uv?:{x:number;y:number}):LocateHit & {state:Engines} {
  if(id==='eng-mode' && action==='right' && (name===id || name==='eng-modeLine') && !state.ignition) {
    const next=operateEngines(state,id)
    return {id,state:next,success:next.ignition,feedback:'ENG MODE · IGN/START'}
  }
  if(action==='press') {
    if(id==='ext-pwr' && (name==='external-read' || name==='ext-pwrLegend')) {
      const {external}=systemIndications(state)
      return {id,state,success:!!external,feedback:'EXT PWR · '+(external==='AVAIL'?'AVAIL，可用但未选用':external?'ON，已选用':'灯灭')}
    }
    if(id==='sd' && name==='sd' && uv) {
      const {sd,bus1,bus2}=systemIndications(state)
      // instruments.ts 在 768 像素画布上分左右绘制电源框，名称在电压、频率两行上方。
      const x=uv.x*768,y=uv.y*768
      const source=Math.abs(x-184)<=137?bus1:Math.abs(x-584)<=137?bus2:null
      if(sd==='ELEC' && source && y>=501 && y<565)
        return {id,state,success:true,feedback:'SD · ELEC · '+source}
    }
    if(id==='fma' && isModes(state) && uv && readModeArea(name,uv)==='lateral') {
      const reading=modeReadings(state)
      // 有效模式的基线在 44，预位在 83，两行不能互相代替。
      if(reading && uv.y*768<56) return {id,state,success:true,feedback:'FMA · 当前横向模式 '+reading.lateral}
    }
    if(id==='eng-2' && (name===id || name==='eng-2Legend'))
      return {id,state,success:true,feedback:'ENG 2 MASTER · 保持原位'}
    if(name===id && (id==='apu-master' || id==='apu-start' || id==='apu-bleed')) {
      const next=operateEngines(state,id)
      if(id==='apu-master' && !state.master && next.master)
        return {id,state:next,success:true,feedback:'APU MASTER SW · ON'}
      if(id==='apu-start' && !state.starting && next.starting)
        return {id,state:next,success:true,feedback:'APU START · ON，已请求启动，尚未可用'}
      if(id==='apu-bleed' && !state.bleed && systemIndications(next).air)
        return {id,state:next,success:true,feedback:'APU BLEED · ON，已供气'}
    }
  }
  return {state,success:false,feedback:resolvePart(name)?.label??'未选中可辨认的实物'}
}
