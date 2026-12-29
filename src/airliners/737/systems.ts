import type { Engine } from './engines'
import { initialPower, operatePower, powerIndications, type PowerState } from './power'

export const mainPumps=['fuel-aft-1','fuel-fwd-1','fuel-fwd-2','fuel-aft-2'] as const
export const pumpLabels={
  'fuel-aft-1':'1 AFT','fuel-fwd-1':'1 FWD','fuel-fwd-2':'2 FWD','fuel-aft-2':'2 AFT',
  'fuel-ctr-1':'CTR L','fuel-ctr-2':'CTR R',
  'hyd-0':'A ENG 1','hyd-1':'A ELEC 2','hyd-2':'B ELEC 1','hyd-3':'B ENG 2'
} as const
export const systemLabels={
  'bat-guard':'BAT 护盖',bat:'BAT','grd-pwr':'GRD PWR','grd-off':'GRD PWR OFF',
  'ground-available':'GRD POWER AVAILABLE','transfer-1':'左 TRANSFER BUS OFF','transfer-2':'右 TRANSFER BUS OFF',
  'source-1':'左 SOURCE OFF','source-2':'右 SOURCE OFF','gen-off-1':'1 GEN OFF BUS','gen-off-2':'2 GEN OFF BUS',
  'apu-gen-1':'左 APU GEN','apu-gen-2':'右 APU GEN','gen-1':'GEN 1','gen-2':'GEN 2',
  apu:'APU','apu-flag-1':'APU LOW OIL PRESSURE','apu-off-bus':'APU GEN OFF BUS',meters:'AC / DC',
  'apu-bleed':'APU BLEED','bleed-1':'1 BLEED','bleed-2':'2 BLEED','dual-bleed':'DUAL BLEED',
  'pack-1':'L PACK','pack-2':'R PACK',isolation:'ISOLATION VALVE','duct-press':'DUCT PRESS',
  'temp-source':'AIR TEMP 选位','air-temp':'AIR TEMP',
  ...pumpLabels,'hyd-low-0':'A ENG 1 低压','hyd-low-1':'A ELEC 2 低压','hyd-low-2':'B ELEC 1 低压','hyd-low-3':'B ENG 2 低压',
  'fuel-aft-1Low':'1 AFT 低压','fuel-fwd-1Low':'1 FWD 低压','fuel-fwd-2Low':'2 FWD 低压','fuel-aft-2Low':'2 AFT 低压',
  'fuel-ctr-1Low':'CTR L 低压','fuel-ctr-2Low':'CTR R 低压',
  'mfd-sys':'MFD · SYS',pfd:'机长 PFD',nd:'机长内屏','right-nd':'副驾驶内屏',advance:'推进模拟',gpu:'地勤 GPU'
} as const
export type SystemAction=keyof typeof systemLabels
export type SystemStart='cold'|'battery'|'generator'|'bleed'|'packs'|'pumps'
export type Step='back'|'forward'
export const airSettings={
  'pack-1':['OFF','AUTO','HIGH'],'pack-2':['OFF','AUTO','HIGH'],
  isolation:['CLOSE','AUTO','OPEN'],'temp-source':['L PACK','R PACK']
} as const
export type Systems=Omit<PowerState,'apuRunning'|'apuSelected'|'gen1'|'gen2'> & {
  left?:Engine
  right?:Engine
  apu:'off'|'on'|'starting'|'running'|'cooling'
  apuGen:[boolean,boolean]
  selfTest:boolean
  sys:boolean
  switches:Record<keyof typeof pumpLabels|'bleed-1'|'bleed-2'|'apu-bleed',boolean>
  air:Record<keyof typeof airSettings,number>
}
const tanks=[3400,0,3400] as const

export function initialSystems(start:SystemStart):Systems {
  const cold=start==='cold'||start==='battery'
  const ext=start==='generator'||start==='packs'||start==='pumps'
  const {guardOpen,battery,externalAvailable}=initialPower(cold?start==='battery'?'absent':'available':'apu')
  return {
    guardOpen,battery,externalAvailable,externalInUse:ext,
    apu:cold||start==='pumps'?'off':'running',apuGen:[start==='bleed',start==='bleed'],
    selfTest:false,sys:false,
    switches:{
      'apu-bleed':start==='generator'||start==='packs','bleed-1':true,'bleed-2':true,
      'fuel-fwd-1':!cold,'fuel-aft-1':!cold,'fuel-fwd-2':!cold&&start!=='pumps','fuel-aft-2':!cold,
      'fuel-ctr-1':false,'fuel-ctr-2':false,'hyd-0':true,'hyd-1':false,'hyd-2':false,'hyd-3':true
    },
    air:{'pack-1':1,'pack-2':1,isolation:start==='packs'?1:2,'temp-source':1}
  }
}

export function systemPower(s:Systems):PowerState {
  return {battery:s.battery,guardOpen:s.guardOpen,externalAvailable:s.externalAvailable,externalInUse:s.externalInUse,
    gen1:s.left?.gen,gen2:s.right?.gen,apuRunning:s.apu==='running',apuSelected:s.apu==='running'&&s.apuGen.some(Boolean)}
}

// 停机位固定样本。无地面气源。数字用于读表对照，不能作为游戏阈值。
export function systemIndications(s:Systems) {
  const p=powerIndications(systemPower(s))
  const ac=!!p.source,readable=ac&&!s.selfTest
  const sw=s.switches
  const air=s.apu==='running'&&sw['apu-bleed']
  const isolated=s.air.isolation===0||s.air.isolation===1&&sw['bleed-1']&&sw['bleed-2']&&!!s.air['pack-1']&&!!s.air['pack-2']
  const left=s.left?.phase==='running',right=s.right?.phase==='running'
  const engineAir=[left&&sw['bleed-1'],right&&sw['bleed-2']]
  const fromLeft=air||engineAir[0],fromRight=engineAir[1]
  const duct=ac?[fromLeft?38:fromRight&&!isolated?32:0,fromRight?36:fromLeft&&!isolated?34:0]:null
  const packs=[!!duct?.[0]&&!!s.air['pack-1'],!!duct?.[1]&&!!s.air['pack-2']]
  const hydA=left&&sw['hyd-0'],hydB=right&&sw['hyd-3']
  const side=s.air['temp-source']
  const temperature=!ac?null:!packs[side]?28:s.air[side?'pack-2':'pack-1']===2?10:14
  const lamps:Record<string,boolean>={
    'ground-available':p.available,'apu-off-bus':p.apuOffBus,'apu-flag-1':p.standby&&s.apu==='starting',
    'transfer-1':p.transferOff,'transfer-2':p.transferOff,
    'source-1':p.standby&&!s.externalInUse&&!s.apuGen[0]&&!s.left?.gen,'source-2':p.standby&&!s.externalInUse&&!s.apuGen[1]&&!s.right?.gen,
    'gen-off-1':p.standby&&!s.left?.gen,'gen-off-2':p.standby&&!s.right?.gen,
    'drive-1':p.standby&&!left,'drive-2':p.standby&&!right,
    'dual-bleed':p.standby&&air&&(sw['bleed-1']||sw['bleed-2']&&!isolated),
    'hyd-low-0':p.standby&&!hydA,'hyd-low-3':p.standby&&!hydB,'hyd-low-1':p.standby&&!(ac&&sw['hyd-1']),'hyd-low-2':p.standby&&!(ac&&sw['hyd-2']),
    'fuel-ctr-1Low':p.standby&&sw['fuel-ctr-1'],'fuel-ctr-2Low':p.standby&&sw['fuel-ctr-2']
  }
  if(s.left&&s.right) {
    lamps['valve-1-0']=lamps['valve-1-1']=p.standby&&!s.left.idle
    lamps['valve-2-0']=lamps['valve-2-1']=p.standby&&!s.right.idle
  }
  for(const pump of mainPumps) lamps[pump+'Low']=p.standby&&!(ac&&sw[pump])
  return {...p,apuOnline:s.apu==='running',readable,lamps,air,engineAir,isolated,duct,packs,temperature,
    fuel:readable?tanks:null,hyd:readable&&s.sys?[hydA||sw['hyd-1']?3000:0,hydB||sw['hyd-2']?2980:0]:null}
}

// 推进只跨越已经发生的请求或显示自检，不依赖计时、镜头和教练。
export function operateSystems(s:Systems,id:SystemAction,step?:Step):Systems {
  const before=systemPower(s)
  const next={...s}
  switch(id) {
    case 'bat':case 'bat-guard':case 'gpu':case 'grd-pwr':case 'grd-off':{
      if(step&&((id==='bat'&&s.battery===(step==='forward'))||(id==='bat-guard'&&s.guardOpen===(step==='back')))) return s
      const p=operatePower(before,id==='grd-pwr'&&step==='back'?'grd-off':id)
      next.battery=p.battery
      next.guardOpen=p.guardOpen
      next.externalAvailable=p.externalAvailable
      next.externalInUse=p.externalInUse
      if(p.externalInUse) {
        next.apuGen=[false,false]
        if(s.left?.gen) next.left={...s.left,gen:false}
        if(s.right?.gen) next.right={...s.right,gen:false}
      }
      if(!next.battery&&(s.apu==='starting'||s.apu==='running')) {
        next.apu=s.apu==='starting'?'on':'cooling'
        next.apuGen=[false,false]
      }
      break
    }
    case 'apu':
      if(step==='back'||!step&&(s.apu==='starting'||s.apu==='running')) {
        next.apu=s.apu==='running'||s.apu==='cooling'?'cooling':'off'
        next.apuGen=[false,false]
      } else if(s.apu==='off'||s.apu==='on') {
        next.apu=step&&s.apu==='off'||!s.battery?'on':'starting'
      }
      break
    case 'apu-gen-1':case 'apu-gen-2':case 'gen-1':case 'gen-2':{
      const apu=id.startsWith('apu-'),on=step!=='back'
      const side=id.endsWith('1')?'left':'right',motor=s[side]
      if(apu?s.apu!=='running':motor?.phase!=='running') return s
      if(on) next.externalInUse=false
      if(motor&&(!apu||on)) next[side]={...motor,gen:!apu&&on}
      if(apu||on) {
        next.apuGen=[...s.apuGen]
        next.apuGen[side==='left'?0:1]=apu&&on
      }
      break
    }
    case 'advance':
      if(s.apu==='starting') next.apu='running'
      if(s.apu==='cooling') next.apu='off'
      next.selfTest=false
      break
    case 'mfd-sys':
      if(s.selfTest||!powerIndications(before).pfd) return s
      next.sys=!s.sys
      break
    case 'pack-1':case 'pack-2':case 'isolation':case 'temp-source':{
      const value=s.air[id]
      const max=airSettings[id].length-1
      const delta=step?step==='back'?-1:1:value===max?-1:1
      next.air={...s.air,[id]:Math.max(0,Math.min(max,value+delta))}
      break
    }
    case 'apu-bleed':case 'bleed-1':case 'bleed-2':
    case 'fuel-ctr-1':case 'fuel-ctr-2':case 'fuel-fwd-1':case 'fuel-fwd-2':case 'fuel-aft-1':case 'fuel-aft-2':
    case 'hyd-0':case 'hyd-1':case 'hyd-2':case 'hyd-3':
      next.switches={...s.switches,[id]:step?step==='forward':!s.switches[id]}
      break
    default:return s
  }
  if(!powerIndications(systemPower(next)).pfd) next.sys=next.selfTest=false
  else if(!powerIndications(before).pfd) next.selfTest=true
  return next
}
