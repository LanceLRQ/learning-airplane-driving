import { initialPower, operatePower, powerBuses, powerIndications, type PowerState } from './power'

// 左外、左内、中央、右内、右外。地面停机样例不模拟消耗或转输。
const tanks=[700,2400,0,2400,700] as const
export const fob=tanks.reduce<number>((sum,kg)=>sum+kg,0)
export const wingPumps=['fuel-l1','fuel-l2','fuel-r1','fuel-r2'] as const
export const ecamKeys={
  'ecam-elec':'ELEC','ecam-apu':'APU','ecam-bleed':'BLEED','ecam-fuel':'FUEL','ecam-hyd':'HYD'
} as const
export const enginePages={'ecam-eng':'ENG','ecam-door':'DOOR/OXY','ecam-sts':'STATUS'} as const
export const systemLabels={
  'bat-1':'BAT 1','bat-2':'BAT 2','ext-pwr':'EXT PWR','apu-gen':'APU GEN',
  'apu-master':'APU MASTER SW','apu-start':'APU START','apu-bleed':'APU BLEED',
  'fuel-l1':'L TK PUMP 1','fuel-l2':'L TK PUMP 2','fuel-r1':'R TK PUMP 1','fuel-r2':'R TK PUMP 2',
  'elec-pump-yellow':'YELLOW ELEC PUMP',beacon:'BEACON','nav-logo':'NAV & LOGO',dome:'DOME','seat-belts':'SEAT BELTS',
  ...ecamKeys,sd:'SD',ewd:'E/WD',gpu:'地勤 GPU',advance:'推进模拟'
} as const
export type SystemAction=keyof typeof systemLabels
export type SystemStart='cold'|'battery'|'bleed'|'pumps'|'lights'
export type SystemPage=typeof ecamKeys[keyof typeof ecamKeys] | typeof enginePages[keyof typeof enginePages]
export type Systems=Omit<PowerState,'apu'|'gen1'|'gen2'> & {
  ignition?:boolean
  left?:{running:boolean}
  right?:{running:boolean}
  gpuService:boolean
  master:boolean
  starting:boolean
  apuOnline:boolean
  generator:boolean
  bleed:boolean
  selfTest:boolean
  page:SystemPage
  pumps:Record<typeof wingPumps[number],boolean>
  yellowPump:boolean
  beacon:boolean
  nav:boolean
  dome:boolean
  belts:boolean
}

export function initialSystems(start:SystemStart):Systems {
  const ready=start==='bleed'
  const ext=start==='pumps'||start==='lights'
  const {bat1,bat2,externalAvailable}=initialPower(ready?'apu':start==='battery'?'absent':'available')
  return {
    bat1:ext||bat1,bat2:ext||bat2,externalAvailable,externalInUse:ext,
    gpuService:start!=='battery',master:ready,starting:false,apuOnline:ready,generator:true,bleed:false,
    selfTest:false,page:ready?'APU':start==='pumps'?'FUEL':'ELEC',
    pumps:{'fuel-l1':ext,'fuel-l2':ext,'fuel-r1':ext,'fuel-r2':start==='lights'},
    yellowPump:false,beacon:false,nav:false,dome:false,belts:false
  }
}

// 与上电样件共用同一套交流来源选择。APU 在运行和发电机可接入是两个条件。
export function systemPower(s:Systems):PowerState {
  return {bat1:s.bat1,bat2:s.bat2,externalAvailable:s.externalAvailable,externalInUse:s.externalInUse,
    apu:s.apuOnline && s.generator,gen1:s.left?.running,gen2:s.right?.running}
}

export const hydraulicPressure=(on:boolean)=>on?3000:0

export function systemIndications(s:Systems) {
  const power=systemPower(s)
  const {source,external}=powerIndications(power)
  const {bus1,bus2}=powerBuses(power)
  const ac=!!source
  const dc=ac || s.bat1 && s.bat2
  const readable=ac && !s.selfTest
  const air=s.bleed && s.apuOnline
  const engineAir=[!!s.left?.running && !air,!!s.right?.running && !air]
  const pressure=air?35:null
  const memos:string[]=[]
  if(readable) {
    if(s.belts) memos.push('SEAT BELTS')
    if(s.apuOnline) memos.push(air?'APU BLEED':'APU AVAIL')
    if(s.ignition) memos.push('IGNITION')
  }
  return {
    source,external,bus1,bus2,ac,dc,readable,air,engineAir,memos,tanks,fob,bleedOn:dc && s.bleed,
    // 固定课堂数值只用于观察各区，不能用作真实阈值。
    apuN:readable?(s.apuOnline?100:s.starting?43:null):null,egt:readable?(s.apuOnline?430:s.starting?310:null):null,
    pressure,ductPressure:pressure??(engineAir.some(Boolean)?39:null),
    yellowSource:s.right?.running?'ENG 2':'ELEC',
    load:s.apuOnline && s.generator?(source==='APU GEN'?26:bus1==='APU GEN'||bus2==='APU GEN'?13:0):null,
    start:s.apuOnline?'AVAIL':s.starting?'ON':null,
    sd:readable?s.page:ac?'SELF TEST':null,
    fuel:wingPumps.map(k=>ac && s.pumps[k]),green:!!s.left?.running,
    yellow:!!s.right?.running || ac && s.yellowPump,blue:ac && (!!s.left?.running || !!s.right?.running),
    beacon:ac && s.beacon,nav:ac && s.nav,dome:ac && s.dome
  } as const
}

// 一次推进只跨过当前的启动或自检画面。计时、读屏、教练和相机均不触发转换。
export function operateSystems(s:Systems,id:SystemAction):Systems {
  const before=systemIndications(s)
  let next={...s}
  switch(id) {
    case 'bat-1':case 'bat-2':case 'ext-pwr':case 'gpu':{
      if(id==='gpu' && !s.gpuService) return s
      const {bat1,bat2,externalAvailable,externalInUse}=operatePower(systemPower(s),id)
      next={...s,bat1,bat2,externalAvailable,externalInUse}
      break
    }
    case 'apu-gen':next.generator=!s.generator;break
    case 'apu-master':
      if(!s.master && !before.dc) return s
      next.master=!s.master
      if(!next.master) next.starting=next.apuOnline=false
      break
    case 'apu-start':
      if(!s.master || !before.dc || s.apuOnline || s.starting) return s
      next.starting=true
      break
    case 'advance':
      if(!s.starting && !s.selfTest) return s
      if(s.starting) {
        next.starting=false
        next.apuOnline=true
      }
      next.selfTest=false
      break
    case 'apu-bleed':next.bleed=!s.bleed;break
    case 'fuel-l1':case 'fuel-l2':case 'fuel-r1':case 'fuel-r2':
      next.pumps={...s.pumps,[id]:!s.pumps[id]}
      break
    case 'elec-pump-yellow':next.yellowPump=!s.yellowPump;break
    case 'dome':next.dome=!s.dome;break
    case 'beacon':next.beacon=!s.beacon;break
    case 'nav-logo':next.nav=!s.nav;break
    case 'seat-belts':next.belts=!s.belts;break
    case 'sd':case 'ewd':return s
    default:
      if(!before.readable || s.page===ecamKeys[id]) return s
      return {...s,page:ecamKeys[id]}
  }
  const after=systemIndications(next)
  if(!after.dc && !next.apuOnline) next.starting=next.master=false
  if(!after.ac) {
    next.selfTest=false
    next.page='ELEC'
  } else if(!before.ac) next.selfTest=true
  return next
}
