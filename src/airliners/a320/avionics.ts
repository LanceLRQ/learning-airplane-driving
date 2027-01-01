import { initialSystems, operateSystems, systemIndications, type Systems } from './systems'

// 固定机位、虚构机场和离场。平板只给任务单，不向 FMGC 发送数据。
export const briefs={
  A:{pair:'XXAA/XXBB',flight:'SK241',database:'SIM 01',qnh:1013,sid:'RIVER2',vhf:1,frequency:'125.025',code:'0426',mode:'AUTO'},
  B:{pair:'XXCC/XXDD',flight:'AB508',database:'SIM 02',qnh:1021,sid:'NORTH3',vhf:2,frequency:'124.100',code:'5031',mode:'STBY'}
} as const
export type AvionicsStart=keyof typeof briefs
export const departures={
  NONE:{to:'DELTA',x:384,y:267},
  CEDAR1:{to:'CEDAR',x:205,y:461},
  RIVER2:{to:'RIVER',x:409,y:460},
  NORTH3:{to:'NORTH',x:602,y:475}
}
type Sid=keyof typeof departures
type Terminal='A/C STATUS'|'DATA INDEX'|'INIT'|'F-PLN'|'LAT REV'|'DEPARTURES'
type Radio={active:number;standby:number}
export const modes=['STBY','AUTO','ON'] as const
export const radioDials=['rmp-outer','rmp-inner','xpdr-switch1']
export type Avionics=Systems & {
  brief:typeof briefs[AvionicsStart]
  tablet:boolean
  terminal:Terminal
  scratch:string
  message:string
  flight:string
  activePlan:{pair:string;sid:Sid}
  pendingChange:false|Sid
  turns:{outer:number;inner:number}
  radioOn:boolean
  vhf:1|2
  radios:Record<1|2,Radio>
  mode:typeof modes[number]
  code:string
  editingCode:boolean
  digits:string
}

export function isAvionics(s:Systems):s is Avionics {
  return 'brief' in s
}

export function dialMoved(before:Avionics,after:Avionics) {
  return before.mode!==after.mode || before.turns.outer!==after.turns.outer || before.turns.inner!==after.turns.inner
}

export function initialAvionics(start:AvionicsStart):Avionics {
  const brief=briefs[start],cold=start==='A'
  return {
    ...initialSystems('cold'),bat1:!cold,bat2:!cold,externalInUse:!cold,
    brief,tablet:true,terminal:cold?'A/C STATUS':'F-PLN',scratch:'',message:'',
    flight:cold?'':'AB580',activePlan:{pair:brief.pair,sid:'CEDAR1'},pendingChange:cold?false:'RIVER2',
    turns:{outer:0,inner:0},radioOn:true,vhf:1,radios:{1:{active:122800,standby:124000},2:{active:125700,standby:125125}},
    mode:cold?'STBY':'ON',code:cold?'7000':'1035',digits:'',editingCode:false
  }
}

export function avionicsReadings(s:Avionics) {
  if(!systemIndications(s).readable) return
  const radio=s.radios[s.vhf]
  return {
    page:s.pendingChange && s.terminal==='F-PLN'?'TMPY F-PLN':s.terminal,
    scratchpad:s.message||s.scratch,
    to:departures[s.activePlan.sid].to,
    preview:s.pendingChange?departures[s.pendingChange].to:undefined,
    active:s.radioOn?(radio.active/1000).toFixed(3):undefined,
    standby:s.radioOn?(radio.standby/1000).toFixed(3):undefined,
    code:s.editingCode?s.digits.padEnd(4,'-'):s.code
  }
}

const punctuation:Record<string,string>={slash:'/',space:' ',dot:'.',sign:'-'}
const pages:Record<string,Terminal>={data:'DATA INDEX',init:'INIT','f-pln':'F-PLN'}
function mcdu(s:Avionics,key:string):Avionics {
  if(key==='clr') return s.message?{...s,message:''}:{...s,scratch:s.scratch.slice(0,-1)}
  if(pages[key]) return {...s,terminal:pages[key]}
  if(s.message) return s
  const char=/^[a-z0-9]$/.test(key)?key.toUpperCase():punctuation[key]
  if(char) return s.scratch.length<24?{...s,scratch:s.scratch+char}:s
  if(!/^[lr][1-6]$/.test(key)) return s
  const entry=s.scratch
  const format={...s,message:'FORMAT ERROR'}
  if(s.terminal==='DATA INDEX' && key==='l4') return {...s,terminal:'A/C STATUS'}
  if(s.terminal==='INIT') {
    if(key==='l3') {
      if(!entry) return {...s,scratch:s.flight}
      if(!/^[A-Z0-9]{1,8}$/.test(entry)) return format
      return {...s,scratch:'',flight:entry}
    }
    if(key==='r1') {
      if(!entry) return {...s,scratch:s.activePlan.pair}
      if(!/^[A-Z]{4}\/[A-Z]{4}$/.test(entry)) return format
      if(!Object.values(briefs).some(b=>b.pair===entry)) return {...s,message:'NOT IN DATABASE'}
      if(entry===s.activePlan.pair) return {...s,scratch:''}
      return {...s,scratch:'',activePlan:{pair:entry,sid:'NONE'},pendingChange:false}
    }
  }
  if(!entry) {
    if(s.terminal==='F-PLN' && key==='l1') return {...s,terminal:'LAT REV'}
    if(s.terminal==='LAT REV' && key==='l1') return {...s,terminal:'DEPARTURES'}
    if(s.terminal==='DEPARTURES' && /^l[2-5]$/.test(key)) {
      const sid=(Object.keys(departures) as Sid[])[Number(key[1])-2]
      return {...s,pendingChange:sid===s.activePlan.sid?false:sid}
    }
    if(s.terminal==='F-PLN'||s.terminal==='DEPARTURES') {
      if(key==='l6') return {...s,terminal:'F-PLN',pendingChange:false}
      if(key==='r6' && s.pendingChange) return {...s,terminal:'F-PLN',pendingChange:false,activePlan:{...s.activePlan,sid:s.pendingChange}}
    }
  }
  return {...s,message:'NOT ALLOWED'}
}

export function operateAvionics(s:Avionics,id:string,direction:1|-1=1,legacy=false):Avionics {
  if(id==='bat-1'||id==='bat-2'||id==='ext-pwr'||id==='gpu'||id==='advance') {
    return {...s,...operateSystems(s,id)}
  }
  if(id==='efb-power') return {...s,tablet:!s.tablet}
  if(id==='rmp-on') return {...s,radioOn:!s.radioOn}
  if(id==='xpdr-switch1') return {...s,mode:modes[Math.min(2,Math.max(0,modes.indexOf(s.mode)+direction))]}
  if(!systemIndications(s).readable) return s
  if(id.startsWith('mcdu-')) return mcdu(s,id.slice(5))
  if(id==='xpdr-clr') return {...s,digits:s.digits.slice(0,-1),editingCode:!legacy||s.digits.length>1}
  if(/^xpdr-[0-7]$/.test(id)) {
    if(!s.editingCode && !legacy) return s
    const digits=s.digits+id.slice(-1)
    return digits.length===4?{...s,code:digits,digits:'',editingCode:false}:{...s,digits,editingCode:true}
  }
  if(!s.radioOn) return s
  if(id==='rmp-vhf1'||id==='rmp-vhf2') return {...s,vhf:id==='rmp-vhf1'?1:2}
  const {active,standby}=s.radios[s.vhf]
  const mhz=Math.trunc(standby/1000),khz=standby%1000
  // 课堂只取 25 kHz 栅格，两个旋钮各自循环，不推定游戏里的步进。
  let next:Radio
  switch(id) {
    case 'rmp-outer':next={active,standby:(118+(mhz-118+direction+19)%19)*1000+khz};break
    case 'rmp-inner':next={active,standby:mhz*1000+(khz+direction*25+1000)%1000};break
    case 'rmp-swap':next={active:standby,standby:active};break
    default:return s
  }
  const turns=id==='rmp-outer'?{...s.turns,outer:s.turns.outer+direction}:
    id==='rmp-inner'?{...s.turns,inner:s.turns.inner+direction}:s.turns
  return {...s,turns,radios:{...s.radios,[s.vhf]:next}}
}
