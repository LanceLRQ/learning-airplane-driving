import { initialEngines } from './engines'
import { systemIndications, type Step } from './systems'

export type ModeStart='manual'|'nav'|'vertical'|'speed'|'ap'|'at'|'bar'
export const modeNodes=[
  'pfd','nd','course','fd','at-arm','speed','co','speed-mode','heading','hdg-sel','lnav',
  'altitude','alt-hld','vs','vs-mode','cmd-a','cmd-b','disengage','right-fd','right-course',
  'ap-disc','right-ap-disc','at-disc-1','at-disc-2','reset-0','reset-1','right-reset-0','right-reset-1'
] as const
export type ModeAction=typeof modeNodes[number]|'pause'|'advance'
export type ModeStep=Step|'read'

// 双发供电后的独立仪表快照。课堂按明确的输入切换样本，不接管地面系统课。
export function initialModes(start:ModeStart) {
  const manual=start==='manual',bar=start==='bar'
  return {
    systems:initialEngines('turn'),paused:false,leg:manual?'':'LUMAB',
    course:90,'right-course':90,heading:88,altitude:10000,speed:240,mach:false,vs:0,
    actualHeading:88,actualAltitude:10000,actualSpeed:240,actualVs:0,
    fd:!manual,'right-fd':false,autopilot:!manual&&!bar,channel:'A' as 'A'|'B',
    bar,apAlert:false,atAlert:false,
    thrust:(manual||start==='speed'?'':'MCP SPD') as ''|'ARM'|'MCP SPD',
    roll:(manual?'':'HDG SEL') as ''|'HDG SEL'|'LNAV',armed:false,
    pitch:(manual?'':'ALT HOLD') as ''|'ALT HOLD'|'V/S'|'ALT ACQ'
  }
}
export type Modes=ReturnType<typeof initialModes>

const degrees=(n:number)=>String((n%360+360)%360).padStart(3,'0')
const signed=(n:number)=>n>0?'+'+n:String(n)
// 本课固定空气条件近似折算。C/O 只改单位，不重选当前目标。
const machStep=5.5
export function modeDisplay(s:Modes,right=false) {
  const fd=right?s['right-fd']:s.fd
  return {
    heading:degrees(s.heading),course:degrees(s.course),'right-course':degrees(s['right-course']),
    altitude:String(s.altitude),speed:s.mach?(s.speed/(100*machStep)).toFixed(2).slice(1):String(s.speed),
    vs:s.pitch==='V/S'?signed(s.vs):'',
    hdg:degrees(s.actualHeading),alt:String(s.actualAltitude),ias:String(s.actualSpeed),vsi:signed(s.actualVs),
    thrust:s.thrust,roll:s.roll,armedRoll:s.armed?'LNAV':'',pitch:s.pitch,
    afds:s.autopilot?'CMD':fd?'FD':'',bars:fd&&!!(s.roll||s.pitch)
  }
}

export function modeReading(s:Modes,id:ModeAction) {
  if(!systemIndications(s.systems).readable) return
  const d=modeDisplay(s)
  switch(id) {
    case 'nd':return s.leg||'NO ACTIVE LEG'
    case 'pfd':return [
      'A/T '+(d.thrust||'—'),'横向 '+(d.roll||'—')+(d.armedRoll?' / 预位 '+d.armedRoll:''),
      '纵向 '+(d.pitch||'—'),'AFDS '+(d.afds||'—'),d.bars?'有指引杆':'无指引杆',
      d.hdg+'°',d.alt+' FT',d.ias+' KT',d.vsi+' FT/MIN'
    ].join(' · ')
    case 'heading':case 'course':case 'right-course':return d[id]+'°'
    case 'altitude':return d.altitude+' FT'
    case 'speed':return d.speed+(s.mach?' MACH':' KT')
    case 'vs':return d.vs?d.vs+' FT/MIN':'空窗'
    case 'reset-0':case 'right-reset-0':return s.apAlert?'A/P 闪亮':'A/P 灭'
    case 'reset-1':case 'right-reset-1':return s.atAlert?'A/T 闪亮':'A/T 灭'
    case 'fd':case 'right-fd':return s[id]?'ON':'OFF'
    case 'at-arm':return s.thrust?'ARM':'OFF'
    case 'disengage':return s.bar?'放下':'抬起'
  }
}

export function operateModes(s:Modes,id:ModeAction,step?:ModeStep):Modes {
  if(step==='read'||!systemIndications(s.systems).readable) return s
  if(id==='pause') return {...s,paused:!s.paused}
  if(s.paused) return s
  const n={...s}
  const delta=step==='back'?-1:1
  const toggle=(now:boolean)=>step?step==='forward':!now
  const guided=s.fd||s['right-fd']||s.autopilot
  const hold=s.pitch==='ALT HOLD'
  switch(id) {
    case 'course':case 'right-course':case 'heading':n[id]+=delta;break
    case 'speed':{
      const tick=s.mach?machStep:1
      n.speed=Math.min(340,Math.max(100,Math.round((Math.round(s.speed/tick)+delta)*tick)))
      break
    }
    case 'co':n.mach=!s.mach;break
    case 'altitude':
      n.altitude=Math.max(0,Math.min(50000,s.altitude+100*delta))
      if(s.pitch==='ALT ACQ'&&s.altitude!==n.altitude) n.pitch='V/S'
      break
    case 'fd':case 'right-fd':n[id]=toggle(s[id]);break
    case 'cmd-a':case 'cmd-b':
      if(s.bar||!s.roll||!s.pitch) return {...s,apAlert:true}
      n.autopilot=true
      n.channel=id==='cmd-a'?'A':'B'
      break
    case 'hdg-sel':
      if(!guided) return s
      n.roll='HDG SEL'
      n.armed=false
      break
    case 'lnav':
      if(!guided||!s.leg) return s
      n.armed=s.actualHeading!==90
      if(!n.armed) n.roll='LNAV'
      break
    case 'alt-hld':
      if(!guided) return s
      n.pitch='ALT HOLD'
      n.vs=n.actualVs=0
      if(s.thrust) n.thrust='MCP SPD'
      break
    case 'vs-mode':case 'vs':{
      if(!guided||hold&&s.altitude===s.actualAltitude) return s
      if(id==='vs') {
        if(s.pitch!=='V/S'&&!(hold&&Math.abs(s.altitude-s.actualAltitude)>100)) return s
        const inc=Math.abs(s.vs)<1000||s.vs*delta===-1000?50:100
        n.vs=Math.min(6000,Math.max(-7900,s.vs+inc*delta))
      }
      n.pitch='V/S'
      if(s.thrust) n.thrust='MCP SPD'
      break
    }
    case 'at-arm':
      if(toggle(!!s.thrust)) return s.thrust?s:{...s,thrust:'ARM'}
      return {...s,thrust:'',atAlert:s.atAlert||!!s.thrust}
    case 'speed-mode':
      if(!s.thrust) return s
      n.thrust=s.thrust==='ARM'?'MCP SPD':'ARM'
      break
    case 'ap-disc':case 'right-ap-disc':case 'disengage':
      if(id==='disengage') {
        n.bar=toggle(s.bar)
        if(!n.bar||!s.autopilot) return n
      }
      n.apAlert=s.autopilot
      n.autopilot=false
      break
    case 'at-disc-1':case 'at-disc-2':
      n.atAlert=!!s.thrust
      n.thrust=''
      break
    case 'reset-0':case 'right-reset-0':return {...s,apAlert:false}
    case 'reset-1':case 'right-reset-1':return {...s,atAlert:false}
    case 'advance':{
      // 只在本样本给定的切入航向进入航段。飞行指引单独工作时不改变实际姿态。
      if(s.thrust==='MCP SPD') n.actualSpeed=s.speed
      if(!s.autopilot) return n
      if(s.roll==='HDG SEL') n.actualHeading=Number(degrees(s.heading))
      if(s.armed&&n.actualHeading===90) {
        n.roll='LNAV'
        n.armed=false
      }
      if(s.pitch==='ALT ACQ') {
        n.actualAltitude=s.altitude
        n.pitch='ALT HOLD'
        n.vs=n.actualVs=0
      } else if(s.pitch==='V/S') {
        const remaining=s.altitude-s.actualAltitude
        const toward=remaining*s.vs>0
        const change=toward&&Math.abs(remaining)<=Math.abs(s.vs)?remaining/2:s.vs
        n.actualAltitude=Math.max(0,Math.min(50000,Math.round(s.actualAltitude+change)))
        n.actualVs=n.actualAltitude-s.actualAltitude
        if(toward&&Math.abs(s.altitude-n.actualAltitude)<=Math.abs(s.vs)) n.pitch='ALT ACQ'
      }
      break
    }
    default:return s
  }
  if(!n.autopilot&&!n.fd&&!n['right-fd']) {
    n.roll=n.pitch=''
    n.armed=false
    n.vs=0
  }
  return n
}
