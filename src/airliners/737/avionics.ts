import { initialSystems, operateSystems, systemIndications, type Step } from './systems'

export type AvionicsStart='A'|'B'|'radio-A'|'radio-B'|'radio-C'|'atc-A'|'atc-B'
type Route=[string,string,string]
export const trainingFixes=['LUMAB','NEROT','VESIK','RINAX','VOTEL','NEK12','LUQ34']
export const atcModes=['STBY','ALT OFF','XPNDR','TA ONLY','TA/RA'] as const

export function avionicsRoute(start:AvionicsStart):Route {
  return start==='B'?['VOTEL','NEROT','VESIK']:['LUMAB','RINAX','VESIK']
}

export function initialAvionics(start:AvionicsStart) {
  const cold=start==='A'
  const systems=initialSystems('cold')
  const alt=start==='B'
  const ready=start==='radio-B'
  return {
    systems:cold?systems:{...systems,battery:true,guardOpen:false,externalInUse:true},
    page:'IDENT' as 'IDENT'|'RTE'|'VIA'|'LEGS', flight:alt?'LAB42':'LAB21',
    active:avionicsRoute(start),
    pendingChange:false as false|Route, scratchpad:'', message:'',
    vhf:0, radios:[
      {active:118100,standby:119450},
      {active:ready?123850:121900,standby:ready?121900:start==='radio-C'?123225:124250}
    ],
    monitor:ready?false:start==='radio-C',volume:2,coarse:0,fine:0,
    code:start==='atc-B'?'0612':'2000', entry:'', mode:start==='atc-B'?2:0, unit:1
  }
}
export type Avionics=ReturnType<typeof initialAvionics>

export const avionicsParts=[
  'bat-guard','bat','grd-pwr','grd-off','ground-available','pfd',
  'cdu','cdu-init','cdu-rte','cdu-legs','cdu-prev','cdu-next','exec','exec-light','nd',
  'lsk-1l','lsk-2l','lsk-3l','lsk-4l','lsk-5l','lsk-6l','lsk-1r','lsk-2r','lsk-3r','lsk-4r','lsk-5r','lsk-6r',
  'cdu-clr','cdu-del','cdu-sp','cdu-dot','cdu-sign','cdu-slash',
  'rtp-0','rtp-1','rtp-on-0','rtp-on-1','rtp-active','rtp-standby','rtp-swap','rtp-coarse','rtp-fine','audio-1','mic-on-0',
  'xpdr','xpdr-mode','xpdr-select','xpdr-clr','xpdr-ident',
  'xpdr-0','xpdr-1','xpdr-2','xpdr-3','xpdr-4','xpdr-5','xpdr-6','xpdr-7'
] as const
export type AvionicsAction=typeof avionicsParts[number]|`cdu-${string}`|'gpu'|'advance'
export type AvionicsStep=Step|'read'
export const cduKeys=Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',ch=>'cdu-'+ch as AvionicsAction)
const symbols:Record<string,string>={'cdu-dot':'.','cdu-sign':'-','cdu-slash':'/','cdu-sp':' '}

export function cduDisplay(s:Avionics) {
  const status=s.pendingChange?'MOD':'ACT'
  const title=s.page==='IDENT'?'IDENT':status+' RTE 1'+(s.page==='LEGS'?' LEGS':'')
  return {title,route:s.pendingChange||s.active,entry:s.message||s.scratchpad,
    erase:!!s.pendingChange&&s.page==='LEGS',page:s.page==='VIA'?'2/2':s.page==='RTE'?'1/2':'1/1'}
}

// 所有课程读数均对应可点击的显示、指针或灯。CDU 预览不进入 ND。
export function avionicsReading(s:Avionics,id:AvionicsAction) {
  if(id==='ground-available') return s.systems.externalAvailable?'亮':'灭'
  if(!systemIndications(s.systems).readable) return
  const radio=s.radios[s.vhf]
  switch(id) {
    case 'pfd':return 'HDG 000 MAG'
    case 'cdu':{
      const d=cduDisplay(s)
      const data=s.page==='IDENT'?'737-8':s.page==='RTE'?s.flight:d.route.join(' → ')
      return [d.title,d.page,data,d.entry].filter(Boolean).join(' · ')
    }
    case 'exec-light':return s.pendingChange?'亮':'灭'
    case 'nd':return s.active.join(' → ')
    case 'rtp-active':return (radio.active/1000).toFixed(3)
    case 'rtp-standby':return (radio.standby/1000).toFixed(3)
    case 'rtp-on-0':case 'rtp-on-1':return s.vhf===Number(id.at(-1))?'亮':'灭'
    case 'mic-on-0':return '亮'
    case 'audio-1':return !s.monitor?'接收关闭':!s.volume?'接收灯亮 · 静音':'监听 · 音量 '+s.volume
    case 'xpdr':return s.entry?s.entry.padEnd(4,'-'):s.code
    case 'xpdr-mode':return atcModes[s.mode]
    case 'xpdr-select':return 'ATC '+s.unit
  }
}

export function operateAvionics(s:Avionics,id:AvionicsAction,step?:AvionicsStep):Avionics {
  if(step==='read') return s
  switch(id) {
    case 'bat-guard':case 'bat':case 'grd-pwr':case 'grd-off':case 'advance':case 'gpu':{
      const systems=operateSystems(s.systems,id,step)
      if(systemIndications(systems).readable) return {...s,systems}
      return {...s,systems,page:'IDENT',entry:'',message:'',scratchpad:'',pendingChange:false}
    }
  }
  if(!systemIndications(s.systems).readable) return s
  const delta=step==='back'?-1:1
  switch(id) {
    case 'rtp-0':case 'rtp-1':return {...s,vhf:id==='rtp-0'?0:1}
    case 'rtp-swap':case 'rtp-coarse':case 'rtp-fine':{
      // 固定 25 kHz 频道样本，整兆赫与小数独立环绕。切换对象不交换频率。
      const radios=[...s.radios],{active,standby}=radios[s.vhf]
      const mhz=Math.floor(standby/1000),khz=standby%1000
      if(id==='rtp-swap') radios[s.vhf]={active:standby,standby:active}
      if(id==='rtp-coarse') radios[s.vhf]={active,standby:(118+(mhz-118+delta+19)%19)*1000+khz}
      if(id==='rtp-fine') radios[s.vhf]={active,standby:mhz*1000+(khz+delta*25+1000)%1000}
      return {...s,radios,coarse:s.coarse+(id==='rtp-coarse'?delta:0),fine:s.fine+(id==='rtp-fine'?delta:0)}
    }
    case 'audio-1':return step?{...s,volume:Math.max(0,Math.min(4,s.volume+delta))}:{...s,monitor:!s.monitor}
    case 'xpdr-mode':return {...s,mode:Math.max(0,Math.min(atcModes.length-1,s.mode+delta))}
    case 'xpdr-select':return {...s,unit:step?step==='back'?1:2:3-s.unit}
    case 'xpdr-clr':return {...s,entry:s.entry.slice(0,-1)}
    case 'cdu-clr':return s.message?{...s,message:''}:{...s,scratchpad:s.scratchpad==='DELETE'?'':s.scratchpad.slice(0,-1)}
    case 'cdu-init':return {...s,page:'IDENT'}
    case 'cdu-rte':return {...s,page:'RTE'}
    case 'cdu-legs':return {...s,page:'LEGS'}
    case 'cdu-prev':case 'cdu-next':return s.page==='RTE'||s.page==='VIA'?{...s,page:s.page==='VIA'?'RTE':'VIA'}:s
  }
  if(/^xpdr-[0-7]$/.test(id)) {
    const entry=s.entry+id.at(-1)
    return entry.length===4?{...s,code:entry,entry:''}:{...s,entry}
  }
  if(s.message) return s
  if(id==='exec') return s.pendingChange&&!s.scratchpad?{...s,active:s.pendingChange,pendingChange:false}:s
  if(id==='cdu-del') return {...s,scratchpad:'DELETE'}
  const ch=symbols[id]??(/^cdu-[A-Z0-9]$/.test(id)?id.at(-1):undefined)
  if(ch) return s.scratchpad.length<22?{...s,scratchpad:s.scratchpad+ch}:s
  if(!id.startsWith('lsk-')) return s
  if(id==='lsk-6l'&&s.page==='LEGS'&&s.pendingChange) return {...s,pendingChange:false}
  if(s.page!=='LEGS'||!/^lsk-[123]l$/.test(id)) return {...s,message:'INVALID ENTRY'}
  const index=Number(id[4])-1
  const route:Route=[...(s.pendingChange||s.active)]
  if(!s.scratchpad) return {...s,scratchpad:route[index]}
  if(!trainingFixes.includes(s.scratchpad)) return {...s,message:s.scratchpad==='DELETE'?'INVALID DELETE':'NOT IN DATABASE'}
  if(route.some((name,i)=>i!==index&&name===s.scratchpad)) return {...s,message:'INVALID ENTRY'}
  if(route[index]===s.scratchpad) return {...s,scratchpad:''}
  route[index]=s.scratchpad
  return {...s,scratchpad:'',pendingChange:route.every((name,i)=>name===s.active[i])?false:route}
}
