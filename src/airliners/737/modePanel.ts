import type { View } from '../Cockpit'
import { aimAt, closeViews, locatePart, pickPart } from './cockpit'
import { engineMotion } from './enginePanel'
import { modeDisplay, modeNodes, type Modes } from './modes'
import { systemIndications } from './systems'

export function modeAction(name:string) {
  const {node}=pickPart(name)
  return modeNodes.find(id=>id===node)
}

export function modeMotion(s:Modes) {
  return {...engineMotion(s.systems),heading:s.heading-88,course:s.course-90,'right-course':s['right-course']-90,
    altitude:(s.altitude-10000)/100,speed:s.speed-240,vs:s.vs/50,
    fd:Number(s.fd),'right-fd':Number(s['right-fd']),'at-arm':Number(!!s.thrust),disengage:Number(s.bar)}
}

export function modeWindows(s:Modes,right:boolean) {
  const d=modeDisplay(s,right)
  const on=systemIndications(s.systems).readable
  return {headingWindow:on?d.heading:'',speedWindow:on?d.speed:'',altitudeWindow:on?d.altitude:'',
    vsWindow:on?d.vs:'',courseWindow:on?d[right?'right-course':'course']:''}
}

export function modeLamps(s:Modes):Record<string,boolean> {
  const on=systemIndications(s.systems).readable
  return {
    'hdg-selAnnunciator':on&&s.roll==='HDG SEL',lnavAnnunciator:on&&(s.armed||s.roll==='LNAV'),
    'cmd-aAnnunciator':on&&s.autopilot&&s.channel==='A','cmd-bAnnunciator':on&&s.autopilot&&s.channel==='B',
    'alt-hldAnnunciator':on&&s.pitch==='ALT HOLD'&&s.altitude!==s.actualAltitude,
    'vs-modeAnnunciator':on&&s.pitch==='V/S','speed-modeAnnunciator':on&&s.thrust==='MCP SPD',
    'at-armLamp':on&&!!s.thrust,'reset-0':on&&s.apAlert,'right-reset-0':on&&s.apAlert,
    'reset-1':on&&s.atAlert,'right-reset-1':on&&s.atAlert
  }
}

export const modeViews:Record<string,View>={
  回正:closeViews.回正,遮光板:closeViews.遮光板,
  MCP:{eye:[-.035,-.076,-.218],target:[0,-.096,-.598],fov:48},
  航向与速度:{eye:[-.127,-.077,-.359],target:[-.115,-.097,-.598],fov:34},
  高度与接通:{eye:[.076,-.077,-.359],target:[.102,-.097,-.598],fov:34},
  PFD:{eye:[-.541,-.249,-.464],target:[-.544,-.293,-.738],fov:55},
  机长内屏:aimAt('nd'),断开灯:{eye:[-.447,-.222,-.517],target:[-.442,-.163,-.753],fov:22},
  驾驶盘:aimAt('ap-disc'),推力手柄:aimAt('at-disc-1')
}
export function modeView(id:string):View {
  if(id==='pfd') return modeViews.PFD
  const view=aimAt(id)
  if(id.includes('reset-')) return {...view,fov:22}
  if(pickPart(id).item?.zone==='glareshield') {
    const right=['cmd-a','cmd-b','vs','disengage','right-fd','right-course','vs-upLabel','vs-dnLabel'].includes(id)
    return {...view,eye:right?modeViews.高度与接通.eye:modeViews.航向与速度.eye,fov:31}
  }
  return view
}

export function modeLocation(id:string,term='') {
  if(id==='cmd') return modeView(term==='CMDB'?'cmd-b':'cmd-a')
  if(id==='speed') return modeView(term==='CO'?'co':term==='SPEED'?'speed-mode':'speed')
  if(id==='vs') return modeView(term==='VS'?'vs-mode':'vs')
  if(id==='disconnect-lights') return modeView(term==='AT灯'?'reset-1':'reset-0')
  if(id==='fma'||id==='pfd') return modeViews.PFD
  if(id==='mcp') return modeViews.MCP
  return locatePart(id,term)
}
