import { avionicsReading, avionicsParts, cduKeys, type Avionics, type AvionicsAction } from './avionics'
import type { View } from '../Cockpit'
import { aimAt, closeViews, locatePart, pickPart } from './cockpit'
import { systemMotion } from './systemPanel'
import { systemIndications } from './systems'

export const avionicsNodes=[...avionicsParts,...cduKeys]
export function avionicsAction(name:string) {
  const {node}=pickPart(name)
  return node==='grd-on'?'grd-pwr':avionicsNodes.find(id=>id===node)
}

export function avionicsKey({key,code,shiftKey}:Pick<KeyboardEvent,'key'|'code'|'shiftKey'>,atc:boolean):AvionicsAction|undefined {
  if(key==='Backspace') return atc?'xpdr-clr':'cdu-clr'
  if(atc) return /^[0-7]$/.test(key)?avionicsAction('xpdr-'+key):undefined
  if(shiftKey&&/^Digit[1-6]$/.test(code)) return avionicsAction('lsk-'+code.at(-1)+'l')
  if(/^[a-z0-9]$/i.test(key)) return `cdu-${key.toUpperCase()}`
  switch(key) {
    case 'PageUp':return 'cdu-rte'
    case 'PageDown':return 'cdu-legs'
    case 'Delete':return 'cdu-del'
    case ' ':return 'cdu-sp'
    case '.':return 'cdu-dot'
    case '/':return 'cdu-slash'
  }
}

export function avionicsMotion(s:Avionics) {
  return {...systemMotion(s.systems),'rtp-coarse':s.coarse,'rtp-fine':s.fine,
    'audio-1':s.volume-2,'xpdr-mode':s.mode,'xpdr-select':s.unit===1?-1:1}
}

export function avionicsLamps(s:Avionics):Record<string,boolean> {
  const on=systemIndications(s.systems).readable
  return {'rtp-on-0':on&&s.vhf===0,'rtp-on-1':on&&s.vhf===1,'mic-on-0':on,
    'audio-0Lamp':on,'audio-1Lamp':on&&s.monitor,'exec-light':on&&!!s.pendingChange,
    'right-rtp-on-1':on,'right-mic-on-1':on,'right-audio-1Lamp':on}
}

export function radioReception(s:Avionics) {
  if(!s.monitor||!s.volume||!systemIndications(s.systems).readable) return
  const active=s.radios[1].active
  if(active!==124250&&active!==123850) return
  return {caption:'VHF 2 · '+(active/1000).toFixed(3)+' · 课堂试音',volume:s.volume}
}

export function avionicsWindows(s:Avionics,right:boolean) {
  const selected=right?{...s,vhf:1}:s
  return {'rtp-active':avionicsReading(selected,'rtp-active')??'',
    'rtp-standby':avionicsReading(selected,'rtp-standby')??'',xpdr:avionicsReading(s,'xpdr')??''}
}

const down:View['up']=[0,0,-1]
export const avionicsViews:Record<string,View>={
  回正:closeViews.回正,电源近看:closeViews.电源近看,双侧终端:closeViews.双侧终端,
  CDU:{eye:[-.18,-.273,-.501],target:[-.18,-.532,-.621],up:down,fov:49},
  机长内屏:aimAt('nd'),后电子台:closeViews.后电子台,
  RTP:{eye:[-.151,-.351,.018],target:[-.151,-.576,.018],up:down,fov:28},
  ACP:{eye:[-.151,-.351,.184],target:[-.151,-.576,.184],up:down,fov:34},
  ATC:{eye:[0,-.351,.162],target:[0,-.576,.162],up:down,fov:28}
}
export function avionicsView(id:string):View {
  const view=aimAt(id)
  if(id==='xpdr-select') return {...view,eye:[.012,-.344,.172],offset:[0,0,.014],fov:30}
  if(id.startsWith('rtp-')) return {...view,eye:avionicsViews.RTP.eye,fov:27}
  if(id==='audio-1'||id==='mic-on-0') return {...view,eye:avionicsViews.ACP.eye,fov:24}
  if(id.startsWith('xpdr')) return {...view,eye:avionicsViews.ATC.eye,fov:28}
  return view
}

// 同一张卡可从不同铭牌进入，定位到检索的实物。输入框查询和点读都不发动作。
export function avionicsLocation(id:string,term='') {
  switch(id) {
    case 'xpdr':
      if(term==='IDENT') return avionicsView('xpdr-ident')
      if(/^ATC[12]$/.test(term)) return avionicsView('xpdr-select')
      if(['ALTOFF','STBY','XPNDR','TAONLY','TARA'].includes(term)) return avionicsView('xpdr-mode')
      return avionicsView('xpdr')
    case 'rtp':
      if(term==='VHF1'||term==='VHF2') return avionicsView(term==='VHF1'?'rtp-0':'rtp-1')
      if(term==='STANDBY'||term==='待用') return avionicsView('rtp-standby')
      if(term==='换频') return avionicsView('rtp-swap')
      if(term==='内圈'||term==='外圈') return avionicsView(term==='内圈'?'rtp-fine':'rtp-coarse')
      break
    case 'acp':return avionicsView(/MIC|发射|发话/.test(term)?'mic-0':'audio-1')
    case 'erase':return avionicsView('lsk-6l')
    case 'scratchpad':return avionicsView(term==='DEL'?'cdu-del':term==='CLR'?'cdu-clr':'cdu')
    case 'legs':
      if(term==='NEXTPAGE'||term==='PREVPAGE') return avionicsView(term==='NEXTPAGE'?'cdu-next':'cdu-prev')
  }
  return locatePart(id,term)
}
