import type { Action } from './cockpit'
import { initialEngines, type Engines } from './engines'
import { systemIndications, type Systems } from './systems'

// 只读的空中仪表片段。无风、单 AP、右 FD 常开，两杆同步。数字与推进步长均为课堂样本。
export const modeSamples={
  A:{speed:250,heading:240,intercept:242,altitude:8000,target:8200,rate:200,phase:'CLB',waypoint:'RIVER'},
  B:{speed:230,heading:120,intercept:118,altitude:9000,target:8800,rate:-200,phase:'DES',waypoint:'NORTH'}
} as const
const approachFrames=10
export type ModeVariant=keyof typeof modeSamples
export type ModeStart='manual'|'heading'|'profile'|'track'|'thrust'
type Vertical='ALT'|'ALT*'|'CLB'|'DES'|'OP CLB'|'OP DES'|'V/S'
export const modeControls={
  speed:'SPD',hdg:'HDG',alt:'ALT','alt-step':'100 / 1000',vs:'V/S',reference:'HDG V/S · TRK FPA',
  'ap-1':'AP1','ap-2':'AP2',athr:'A/THR',fd:'FD','ap-disc':'AP DISC',
  'thrust-1':'THR 1','thrust-2':'THR 2','disc-1':'A/THR DISC 1','disc-2':'A/THR DISC 2'
}
export type ModeControl=keyof typeof modeControls
export type Modes=Engines & {
  sample:typeof modeSamples[ModeVariant]
  autopilot:false|1|2
  fd:boolean
  autoThrust:boolean
  lever:'CL'|'MCT'
  track:boolean
  managedSpeed:boolean
  navActive:boolean
  navArmed:boolean
  remaining:number
  vertical:Vertical
  altitude:number
  heading:number
  speed:number
  step:100|1000
  selected:{speed:number;hdg:number;alt:number;vs:number}
  preview:{speed:boolean;hdg:boolean;vs:boolean}
  rotation:{speed:number;hdg:number;alt:number;vs:number}
}

export function isModes(s:Systems):s is Modes {
  return 'sample' in s
}

export function initialModes(start:ModeStart,variant:ModeVariant='A'):Modes {
  const sample=modeSamples[variant]
  const {heading,altitude}=sample
  const speed=sample.speed+(variant==='A'?-2:2)
  return {
    ...initialEngines('parking'),brake:false,armed:false,flap1:false,trimUp:false,page:'ENG',
    sample,autopilot:start==='manual'?false:1,fd:true,autoThrust:start!=='manual',lever:start==='thrust'?'MCT':'CL',
    track:false,managedSpeed:true,navActive:start!=='heading',navArmed:start==='heading',remaining:approachFrames,vertical:'ALT',
    altitude,heading,speed,step:100,selected:{speed,hdg:heading,alt:altitude,vs:0},
    preview:{speed:false,hdg:false,vs:false},rotation:{speed:0,hdg:0,alt:0,vs:0}
  }
}

function signed(value:number,angle:boolean) {
  return (value<0?'-':'+')+(angle?Math.abs(value).toFixed(1):String(Math.abs(value)).padStart(4,'0'))
}

// 无风课堂取样本速度作为水平地速，1 kt 约为每分钟 101.27 ft。
function angle(s:Modes,rate:number) {
  return Math.round(Math.atan(rate/(s.sample.speed*101.27))*1800/Math.PI)/10
}

function demand(s:Modes) {
  const {vertical,selected,altitude}=s
  if(vertical==='ALT') return 0
  if(vertical==='ALT*') return (selected.alt-altitude)*12
  if(vertical==='V/S') return s.track?Math.round(Math.tan(selected.vs*Math.PI/180)*s.sample.speed*101.27):selected.vs
  return vertical.endsWith('CLB')?1500:-1500
}

export function modeReadings(s:Modes) {
  if(!systemIndications(s).readable) return
  const {selected,preview,vertical,navActive,managedSpeed}=s
  const headingUnit=s.track?'TRK':'HDG',rateUnit=s.track?'FPA':'V/S'
  const athr=!s.autoThrust?'off':s.lever==='CL'?'active':'armed'
  const thrust=s.lever==='MCT'?'MAN MCT':athr==='off'?'':vertical.endsWith('CLB')?'THR CLB':
    vertical.endsWith('DES')?'THR IDLE':'SPEED'
  const rate=demand(s)
  return {
    ap:s.autopilot?'AP'+s.autopilot:'',fd:s.fd?'1 FD 2':'- FD 2',athr,thrust,
    lateral:navActive?'NAV':headingUnit,lateralArmed:s.navArmed?'NAV':'',
    vertical:vertical==='V/S'?rateUnit:vertical,verticalArmed:vertical!=='ALT*' && rate*(selected.alt-s.altitude)>0?'ALT':'',
    managedSpeed,speedTarget:managedSpeed?s.sample.speed:selected.speed,altitudeTarget:selected.alt,rate,
    speedWindow:managedSpeed && !preview.speed?'---':String(selected.speed),
    headingWindow:navActive && !preview.hdg?'---':String(selected.hdg).padStart(3,'0'),headingUnit,rateUnit,
    vsWindow:vertical==='V/S'||preview.vs?signed(selected.vs,s.track):'-----',
    altWindow:String(selected.alt).padStart(5,'0')
  }
}

// 上屏用同一推力状态的两列样本，只呈现变化方向，不模拟发动机动态。
export function modeEngineReadings(s:Modes) {
  const thrust=modeReadings(s)!.thrust
  const [n1,egt,n2,ff]=thrust==='MAN MCT'?[92.8,807,95.6,2780]:
    thrust==='THR IDLE'?[26.3,461,69.2,370]:thrust==='SPEED'?[62.1,608,79.8,1360]:[87.2,750,91.4,2480]
  const left={n1,egt,n2,ff,avail:false}
  return {left,right:{...left,n1:n1+.2,egt:egt+3,n2:n2+.3,ff:ff+10}}
}

function approach(from:number,to:number,step:number) {
  return from+Math.sign(to-from)*Math.min(step,Math.abs(to-from))
}

// 固定片段仅响应真实的操纵条件。偏离截获航向、没有预位或没有 AP 都不会按倒计时截获。
function advance(s:Modes):Modes {
  const r=modeReadings(s)!
  const speed=r.athr==='active'?approach(s.speed,r.speedTarget,1):s.speed
  let {heading,altitude,remaining,navActive,navArmed,vertical}=s
  if(s.autopilot) {
    const target=navActive?s.sample.heading:s.selected.hdg
    const delta=(target-heading+540)%360-180
    heading=(heading+approach(0,delta,1)+360)%360
    if(!navActive) {
      const aligned=heading===s.sample.intercept && target===heading
      remaining=aligned?Math.max(0,remaining-1):approachFrames
    }
    if(navArmed && !remaining) {
      navActive=true
      navArmed=false
    }
    // 样本只覆盖初始高度上下各 300 ft，越出画面范围时冻结，不能宣告截获。
    const capture=vertical==='ALT*'||r.verticalArmed
    const next=capture?approach(altitude,s.selected.alt,vertical==='ALT*'?10:Math.abs(r.rate)/60):
      vertical==='V/S'?altitude+r.rate/60:altitude
    altitude=Math.max(s.sample.altitude-300,Math.min(s.sample.altitude+300,next))
    if(capture && altitude===next) {
      if(altitude===s.selected.alt) vertical='ALT'
      else if(Math.abs(altitude-s.selected.alt)<=50) vertical='ALT*'
    }
  }
  if(speed===s.speed && heading===s.heading && altitude===s.altitude && remaining===s.remaining && navActive===s.navActive) return s
  return {...s,speed,heading,altitude,remaining,navActive,navArmed,vertical}
}

export function operateModes(s:Modes,id:ModeControl|'tick',action:Action='press'):Modes {
  if(!systemIndications(s).readable) return s
  if(id==='tick') return advance(s)
  if(id==='thrust-1'||id==='thrust-2') {
    if(action!=='advance' && action!=='retard') return s
    return {...s,lever:action==='retard'?'CL':'MCT'}
  }
  if(action==='press') {
    switch(id) {
      case 'ap-1':case 'ap-2':{
        const ap=id==='ap-1'?1:2
        return {...s,autopilot:s.autopilot===ap?false:ap}
      }
      case 'ap-disc':return {...s,autopilot:false}
      case 'athr':return {...s,autoThrust:!s.autoThrust}
      case 'disc-1':case 'disc-2':return {...s,autoThrust:false}
      case 'fd':return {...s,fd:!s.fd}
      case 'reference':{
        const vs=s.track?Math.round(demand({...s,vertical:'V/S'})/100)*100:
          angle(s,s.selected.vs)
        return {...s,track:!s.track,selected:{...s.selected,vs}}
      }
      default:return s
    }
  }
  if(action==='left'||action==='right') {
    if(id==='alt-step') return {...s,step:action==='right'?1000:100}
    if(id!=='speed' && id!=='hdg' && id!=='alt' && id!=='vs') return s
    const dir=action==='right'?1:-1
    const selected={...s.selected}
    const preview={...s.preview}
    let vertical=s.vertical
    if(id==='alt') {
      selected.alt=Math.min(39000,Math.max(100,selected.alt+dir*s.step))
      if(vertical==='ALT*'||vertical.endsWith('CLB') && selected.alt<=s.altitude || vertical.endsWith('DES') && selected.alt>=s.altitude) vertical='ALT'
    } else {
      if(id==='speed') selected.speed=Math.max(100,Math.min(340,(!preview.speed && s.managedSpeed?s.speed:selected.speed)+dir))
      if(id==='hdg') selected.hdg=((!preview.hdg && s.navActive?s.heading:selected.hdg)+dir+360)%360
      if(id==='vs') {
        const value=!preview.vs && vertical!=='V/S'?0:selected.vs
        selected.vs=s.track?Math.max(-9.9,Math.min(9.9,Math.round(value*10+dir)/10)):Math.max(-5000,Math.min(5000,value+dir*100))
      }
      preview[id]=true
    }
    return {...s,selected,preview,vertical,rotation:{...s.rotation,[id]:s.rotation[id]+dir}}
  }
  if(action!=='pull' && action!=='push') return s
  const push=action==='push'
  switch(id) {
    case 'speed':{
      const speed=s.managedSpeed && !s.preview.speed?s.speed:s.selected.speed
      return {...s,managedSpeed:push,selected:{...s.selected,speed},preview:{...s.preview,speed:false}}
    }
    case 'hdg':{
      const hdg=s.navActive && !s.preview.hdg?s.heading:s.selected.hdg
      const crossing=!s.remaining && s.heading===s.sample.intercept && hdg===s.heading
      const navActive=push && (s.navActive || crossing)
      const vertical=!navActive && s.vertical==='CLB'?'OP CLB':!navActive && s.vertical==='DES'?'OP DES':s.vertical
      return {...s,navActive,navArmed:push && !navActive,remaining:!push && s.navActive?approachFrames:s.remaining,vertical,
        selected:{...s.selected,hdg},preview:{...s.preview,hdg:false}}
    }
    case 'alt':{
      const climb=s.selected.alt>s.altitude
      if(s.selected.alt===s.altitude || push && (!s.navActive || (s.sample.phase==='CLB')!==climb)) return s
      return {...s,vertical:push?s.sample.phase:climb?'OP CLB':'OP DES',preview:{...s.preview,vs:false}}
    }
    case 'vs':{
      const vs=push?0:s.preview.vs||s.vertical==='V/S'?s.selected.vs:s.track?angle(s,demand(s)):demand(s)
      return {...s,vertical:'V/S',selected:{...s.selected,vs},preview:{...s.preview,vs:false}}
    }
    default:return s
  }
}
