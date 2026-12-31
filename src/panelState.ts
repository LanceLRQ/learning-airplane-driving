import type { DiagnosticId } from './courseRoutes'
import type { TrackInput } from './autopilotTrack'
import { advanceAlert, advanceHeading, advanceVertical, isClimbScene, isTrackScene, pitchHold, cruise, directorOff, isHoldScene, isPilotScene, type AfcsInput, type Afcs, type PilotScene } from './autopilot'
import { practiceApproach, emptyProc, isProcScene, type ProcScene } from './procedures'
import { isLegScene, legRoute, type LegScene } from './activeLeg'
import { emptyPlan, isPlanScene, type FlightPlan, type PlanScene } from './flightPlan'
import { airportPoints, isWaypointScene, type WaypointScene } from './waypoint'
import { emptyDirect, isDirectScene, type DirectScene, type DirectTo } from './directTo'
import { defaultEis, isEisScene, sampleThrottle, type EisScene } from './eis'
import { pressureOffset, altimeterCases, defaultAltimeter, isAltimeterScene, type Altimeter, type AltimeterScene } from './altimeter'
import { cdiCases, isCdiScene, type CdiScene } from './cdi'
import type { MfdPage } from './mfdPages'
import type { FmsInput, Nearest } from './pfdNearest'
export type { FmsInput } from './pfdNearest'
import { advanceXpdr, standby, type Transponder } from './transponder'
import { ranges } from './catalog'
export { ranges }

// 机械行程与仪表状态共用同一个输入边界。连续控制量用 0..1，操纵轴用 −1..1。
export const navKeys = { NavListen1:0, NavListen2:0 }
export const audioKeys = { ...navKeys, Mic1:1, Mic2:0, Listen1:1, Listen2:0, PttL:0, PttR:0 }
export const initial = {
  ...audioKeys,
  Bat: 0, Alt: 0, Standby: 0, Bus1: 0, Bus2: 0, Key: 0,
  Beacon: 0, Landing: 0, Taxi: 0, NavLight: 0, Strobe: 0, Pitot: 0, FuelPump: 0,
  Dim: .7, DimStandby: .72, DimPedestal: .72, DimAvionics: .82, YokeMapKnob: 0,
  FloodLeft: 0, FloodRight: 0, DomeSwitch: 0,
  Throttle: 0, Mixture: 0, FuelShutoff: 1, FuelSelector: 0, ParkBrake: 0,
  Flaps: 0, TrimWheel: 0, AltStatic: 0, CabinHeat: 0, CabinAir: 0,
  Roll: 0, Pitch: 0, Rudder: 0, BrakeL: 0, BrakeR: 0,
  Backup: 0, Heading: 0, Course: 0, Baro: 2992, StandbyBaro: 2992, Altitude: 1500, Range: 2,
  NAV: 11390, COM: 121700, NAVVolume: .52, COMVolume: .63
}
export type Control = keyof typeof initial
export type EngineScene = 'dry-start' | 'primed-start' | 'fuel-cut' | 'magnetos' | 'shutdown'
export type RadioScene = 'xpdr' | 'xpdr-alt' | 'nav' | 'monitor' | 'transmit' | 'com1' | 'com2' | 'com1-alt' | 'com2-alt'
export function isRadioScene(input:Start):input is RadioScene {
  return input==='xpdr' || input==='xpdr-alt' || input==='nav' || input==='monitor' || input==='transmit' || input==='com1' || input==='com2' || input==='com1-alt' || input==='com2-alt'
}
export type MfdScene='map'|'map-alt'|'map-start'
export function isMfdScene(input:Start):input is MfdScene {
  return input==='map' || input==='map-alt' || input==='map-start'
}
export type AvionicsScene = ProcScene | LegScene | PlanScene | WaypointScene | DirectScene | 'nearest' | 'nearest-alt' | MfdScene | AltimeterScene | CdiScene | EisScene
export function isAvionicsScene(input:Start):input is AvionicsScene {
  return isProcScene(input) || isLegScene(input) || isPlanScene(input) || isWaypointScene(input) || isDirectScene(input) || isEisScene(input) || isCdiScene(input) || isAltimeterScene(input) || isMfdScene(input) || input==='nearest' || input==='nearest-alt'
}
export type Ground = AvionicsScene | RadioScene | 'mfd-off' | 'mfd-boot' | 'standby' | 'lights' | 'configuration' | EngineScene
export type Start = 'cold' | 'powered' | Ground | PilotScene
export function isEngineScene(input:Start):input is EngineScene {
  return input==='dry-start' || input==='primed-start' || input==='fuel-cut' || input==='magnetos' || input==='shutdown'
}
export type ComInput = {type:'COM'; action:'push'|'swap'|'inner'|'outer'; steps:number; screen:'display'|'mfd'}
export type RadioInput = ComInput | {type:'NAV'; action:ComInput['action']|'id'; steps:number; screen:'display'|'mfd'}
export type Command =
  | TrackInput
  | AfcsInput
  | {type:'DISC'}
  | {type:'GUIDANCE';available:boolean}
  | FmsInput
  | { type:'EIS'; screen:'display'|'mfd'; key:number }
  | RadioInput
  | { type:'PFD'; key:number }
  | { type:'HDG'; screen?:'display'|'mfd' }
  | { type:'CRS'; screen?:'display'|'mfd' }
  | { type:'XPDR'; key:number }
  | { type: 'SET'; id: Control; value: number; screen?:'display'|'mfd' }
  | { type: 'TICK'; ticks: number }
  | { type: 'RESET'; input: Start }
  | { type: 'RELEASE'; id?:'PttL'|'PttR'; cause?:'interruption' }
  | { type: 'RESTORE'; state: Panel }

export type Panel = {
  afcs:Afcs|null
  controls: typeof initial
  eis:typeof defaultEis
  proc:typeof emptyProc
  plan:FlightPlan
  direct:DirectTo
  navSource:0|1|2
  altimeter:Altimeter
  mfdPage:MfdPage
  nearest:Nearest
  xpdr:Transponder
  // v1 的 controls.COM 始终是 COM1 待用值。
  com: {selected:1|2; active1:number; active2:number; standby2:number; volume2:number; vol1Ticks:number; vol2Ticks:number}
  nav: Panel['com'] & {id1:boolean; id2:boolean}
  engine: 'stopped' | 'cranking' | 'firing' | 'running' | 'coasting'
  pfdTicks: number
  mfdTicks: number
  prime: number
  crankTicks: number
  flareTicks: number
  steadyTicks: number
  flapAngle: number
  rpm: number
  oil: number
}

export const defaultMfd:MfdPage={page:'map',startup:false,outer:0,inner:0,airport:0,cursor:null,menu:null,load:null,pointer:null,detail:0}
export const defaultNearest:Nearest={alternate:false,outer:0,inner:0,list:null}
export const defaultCom:Panel['com']={selected:1,active1:118300,active2:123450,standby2:119800,volume2:.63,vol1Ticks:0,vol2Ticks:0}
export const defaultNav:Panel['nav']={selected:1,active1:11260,active2:11220,standby2:10920,volume2:.52,vol1Ticks:0,vol2Ticks:0,id1:false,id2:false}
export function navVolume(p:Panel,radio=p.nav.selected) {
  return radio===1?p.controls.NAVVolume:p.nav.volume2
}
export function navPair(p:Panel,radio=p.nav.selected) {
  return radio===1 ? [p.nav.active1,p.controls.NAV] : [p.nav.active2,p.nav.standby2]
}
export const navMHz=(value:number)=>(value/100).toFixed(2)
export function comVolume(p:Panel,radio=p.com.selected) {
  return radio===1?p.controls.COMVolume:p.com.volume2
}
export function comPair(p:Panel,radio=p.com.selected) {
  return radio===1 ? [p.com.active1,p.controls.COM] : [p.com.active2,p.com.standby2]
}
export const mhz = (khz:number)=>(khz/1000).toFixed(3)

const boot = 24
export function initialPanel(input: Start): Panel {
  const controls = { ...initial }
  if (input !== 'cold') {
    controls.ParkBrake = 1
    if (input === 'configuration') controls.Flaps = 3
    else if (input === 'lights') controls.Standby = controls.Landing = 1
    else if (input === 'standby') controls.Standby = 1
    else {
      controls.Bat = controls.Bus1 = 1
      if (input !== 'mfd-off' && !isEisScene(input)) controls.Bus2 = 1
    }
  }
  const p:Panel = {
    afcs:isPilotScene(input)?cruise(input):null,
    proc:{...emptyProc},plan:input==='fpl'?{...emptyPlan,points:[airportPoints[0],airportPoints[2]],leg:1}:{...emptyPlan,points:[]},
    direct:{...emptyDirect},eis:{...defaultEis},navSource:1,altimeter:{...defaultAltimeter},
    mfdPage:input==='map-start'?{...defaultMfd,page:'startup',startup:true}:{...defaultMfd},
    nearest:{...defaultNearest,alternate:input==='nearest-alt' || input==='map-alt'},
    controls, xpdr:{...standby}, com:{...defaultCom}, nav:{...defaultNav}, engine: 'stopped', pfdTicks: electrical(controls).pfd ? boot : 0, mfdTicks: input === 'powered' ? boot : 0,
    prime: 0, crankTicks: 0, flareTicks: 0, steadyTicks: 0, flapAngle: input === 'configuration' ? 12.5 : 0, rpm: 0, oil: 0
  }
  if (input==='map-alt') p.mfdPage.directFrequency=true
  if (input==='fpl-alt') p.mfdPage.menuOnlyLeg=true
  if (isRadioScene(input) || isAvionicsScene(input)) {
    p.mfdTicks=boot
    if (isProcScene(input) || isPlanScene(input) || isLegScene(input)) {
      if (isProcScene(input)) p.plan={...emptyPlan,points:[airportPoints[0],airportPoints[input==='proc'?2:1]],leg:1}
      if (input==='leg') p.plan={...emptyPlan,points:legRoute.slice(),leg:1}
      p.navSource=0
      controls.Range=4
    }
    else if (isDirectScene(input) || isWaypointScene(input)) {
      p.navSource=0
      controls.Range=input.endsWith('-alt')?4:3
      if (isWaypointScene(input)) p.direct.active=airportPoints[input==='waypoint'?1:2]
    }
    else if (isEisScene(input)) p.eis.sample=input
    else if (isCdiScene(input)) {
      const {radio,initial,frequency}=cdiCases[input]
      p.navSource=p.nav.selected=radio===1?2:1
      p.nav.active1=radio===1?frequency:11220
      p.nav.active2=radio===2?frequency:11220
      p.nav.id1=radio===1
      p.nav.id2=radio===2
      controls[radio===1?'NavListen1':'NavListen2']=1
      controls.Course=initial
    }
    else if (isAltimeterScene(input)) {
      p.altimeter.sample=input==='baro-check'?'altimeter-alt':input
      const sample=altimeterCases[p.altimeter.sample]
      if (input==='baro-check') {
        p.altimeter.standard=true
        controls.Baro=2992
        p.altimeter.previous=controls.StandbyBaro=sample.pressure
      } else controls.Baro=controls.StandbyBaro=sample.initial
      controls.Heading=sample.bug
      controls.Altitude=sample.selected
    }
    else if (input==='xpdr-alt') p.xpdr.immediate=true
    else if (input==='monitor' || input==='transmit') {
      p.com.selected=2
      p.com.active2=120825
      p.com.standby2=123450
    }
    else if (input.endsWith('-alt')) {
      controls.COM=120600
      p.com.active1=124850
      p.com.standby2=121850
    }
  }
  if (p.afcs) {
    controls.ParkBrake=0
    controls.Heading=isHoldScene(input)?0:p.afcs.heading
    controls.Altitude=isClimbScene(input)?4000:isHoldScene(input)?constrain('Altitude',p.afcs.pressureAltitude):p.afcs.pressureAltitude+1000
    p.navSource=0
    p.xpdr.mode='ALT'
    if (isTrackScene(input)) {
      p.plan={...emptyPlan,points:[airportPoints[0],airportPoints[2]],leg:1}
      if (input==='track-alt') p.plan.approach={...practiceApproach}
      else p.navSource=1
      controls.Range=4
    }
  }
  if (p.afcs || isEngineScene(input) || isEisScene(input)) {
    controls.Standby = controls.Alt = controls.Beacon = 1
    controls.Key = 3
    if (input==='dry-start' || input==='primed-start') {
      controls.Bus1 = controls.Bus2 = 0
      controls.Throttle = .1
      if (input==='primed-start') p.prime = readyPrime
    } else {
      controls.Mixture = 1
      controls.Throttle = isClimbScene(input) ? .8 : p.afcs ? .9 : input==='magnetos' ? runupThrottle : sampleThrottle
      p.engine = 'running'
      p.rpm = runningRpm(controls)
      p.oil = oilPressure(p.rpm)
      p.mfdTicks = controls.Bus2 ? boot : 0
      p.steadyTicks = 30
    }
  }
  return p
}

// 排查题从原机型指定的固定起点进入，重开和回放沿用同一份初值。
export function diagnosticPanel(id:DiagnosticId) {
  const start=id==='mfd-a'?'mfd-off':id==='mfd-b'?'mfd-boot':
    id==='com2-a' || id==='com2-b'?'monitor':id==='route-a' || id==='route-b'?'track':
    id==='altitude-a'?'climb':'climb-alt'
  const state=initialPanel(start)
  if (id==='com2-a') {
    state.controls.Listen2=1
    state.com.active2=123450
    state.com.standby2=120825
  }
  if (start==='track') {
    state.navSource=id==='route-a'?1:0
    state.afcs!.track!.dots=.5
  }
  if (start==='climb' || start==='climb-alt') {
    state.controls.Throttle=start==='climb'?.9:.7
    state.rpm=runningRpm(state.controls)
    if (start==='climb-alt') {
      state.afcs!.vertical='ALT'
      state.afcs!.reference=4200
    }
  }
  return {start,state} as const
}

const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n))
export function constrain(id: Control, value: number) {
  switch (id) {
    case 'Roll': case 'Pitch': case 'Rudder': case 'TrimWheel':
      return clamp(value, -1, 1)
    case 'Standby': case 'FuelSelector': return clamp(Math.round(value), -1, 1)
    case 'Key': return clamp(Math.round(value), 0, 4)
    case 'Flaps': return clamp(Math.round(value), 0, 3)
    case 'Throttle': case 'Mixture': case 'Dim': case 'DimStandby': case 'DimPedestal':
    case 'DimAvionics': case 'YokeMapKnob': case 'BrakeL': case 'BrakeR':
    case 'CabinHeat': case 'CabinAir': case 'NAVVolume': case 'COMVolume':
      return clamp(value, 0, 1)
    case 'Heading': case 'Course': return (Math.round(value) % 360 + 360) % 360
    case 'Baro': return clamp(Math.round(value*1e6)/1e6, 2800, 3100)
    case 'StandbyBaro': return clamp(Math.round(value), 2800, 3100)
    case 'Altitude': return clamp(Math.round(value/100)*100, 0, 20000)
    case 'Range': return clamp(Math.round(value), 0, ranges.length-1)
    case 'NAV': return clamp(Math.round(value/5)*5, 10800, 11795)
    case 'COM': return clamp(Math.round(value/25)*25, 118000, 136975)
    default: return value >= .5 ? 1 : 0
  }
}

// 172S NAV III 图 7-7，第 2 张。两条主电气母线共用主电源，未模拟支路故障。
export function electrical(c: typeof initial) {
  const main = !!c.Bat
  const essential = main || c.Standby === 1
  const av1 = main && !!c.Bus1, av2 = main && !!c.Bus2
  const primary = essential || av1
  return {
    main, essential, av1, av2,
    pfd:primary, adcAhrs:primary, nav1:primary, engineData:primary,
    com1:essential, standbyLights:essential, frontFans:av1,
    autopilot:av2, mfd:av2, mfdFan:av2, nav2:av2, com2:av2, xpdr:av2, audio:av2
  }
}
const starter = (c: typeof initial) => !!c.Bat && c.Key === 4
const pump = (c: typeof initial) => !!(c.FuelPump && c.Bat && c.FuelShutoff)
// 模型、课程与复盘共用的状态边界，仅适用于本网页的地面情景。
export const readyPrime = 6
export const mixtureOpen = (c:typeof initial) => c.Mixture>.18
export const supplied = (c:typeof initial) => !!c.FuelShutoff && mixtureOpen(c)
export const lowVoltage = (v:number|null) => v!==null && v<24.5
export const oilBand = {low:20,from:50,to:90,high:115}
export const throttleOpen = (c:typeof initial) => c.Throttle>.015
export const greenOil = (oil:number) => oil>=oilBand.from && oil<=oilBand.to
// 172S NAV III 4-30。固定试车位约 1800 RPM，单路降幅只演示趋势，未经游戏标定。
export const runupThrottle = .65
const runningRpm = (c:typeof initial) => Math.round(680 + c.Throttle*1720) - (c.Key===1 || c.Key===2 ? 90 : 0)
const oilPressure = (rpm:number) => Math.min(76,Math.round(rpm*.077))
const settled = (p:Panel,c:typeof initial) => p.engine==='running' && c.Key>0 && supplied(c) &&
  p.rpm===runningRpm(c) && p.oil===oilPressure(p.rpm)

// COM 用 kHz，NAV 沿用旧档的 0.01 MHz。两圈分别回绕，选台不改变导航源或发话台。
export function operateRadio(p:Panel,event:RadioInput | Extract<Command,{type:'SET'}>):Panel {
  const {pfd,mfd}=readings(p)
  if ((event.screen==='mfd'?mfd:pfd)!=='on') return p
  const nav=event.type==='NAV' || event.type==='SET' && (event.id==='NAV' || event.id==='NAVVolume')
  const key=nav?'nav':'com'
  const id=nav?'NAV':'COM'
  const radio=p[key]
  const {selected}=radio
  if (event.type!=='SET' && event.action==='push')
    return {...p,[key]:{...radio,selected:selected===1?2:1}}
  if ((selected===1?pfd:mfd)!=='on') return p
  if (event.type==='NAV' && event.action==='id') {
    const flag=selected===1?'id1':'id2'
    return {...p,nav:{...p.nav,[flag]:!p.nav[flag]}}
  }
  if (event.type==='SET' && (event.id==='COMVolume' || event.id==='NAVVolume')) {
    const volume=Math.round(constrain(event.id,event.value)*100)/100
    if (volume===(nav?navVolume(p):comVolume(p))) return p
    return selected===1 ? {...p,controls:{...p.controls,[event.id]:volume},[key]:{...radio,vol1Ticks:20}} :
      {...p,[key]:{...radio,volume2:volume,vol2Ticks:20}}
  }
  let [active,standby]=nav?navPair(p):comPair(p)
  if (event.type==='SET') standby=constrain(id,event.value)
  else if (event.action==='swap') [active,standby]=[standby,active]
  else {
    const unit=nav?100:1000, base=nav?108:118
    const coarse=Math.floor(standby/unit), fine=standby%unit
    const wrap=(n:number,size:number)=>(n%size+size)%size
    standby=event.action==='outer' ? (base+wrap(coarse-base+event.steps,nav?10:19))*unit+fine :
      coarse*unit+wrap(fine+(nav?5:25)*event.steps,unit)
  }
  if (selected===1) {
    if (radio.active1===active && p.controls[id]===standby) return p
    return {...p,controls:{...p.controls,[id]:standby},[key]:{...radio,active1:active}}
  }
  if (radio.active2===active && radio.standby2===standby) return p
  return {...p,[key]:{...radio,active2:active,standby2:standby}}
}

export function setControl(p: Panel, event: Extract<Command,{type:'SET'}>): Panel {
  const id = event.id
  if (id==='COM' || id==='NAV' || id==='COMVolume' || id==='NAVVolume') return operateRadio(p,event)
  if (id==='Course' && !p.navSource) return p
  if (id==='Course' || id==='Baro' || id==='Heading' || id==='Altitude') {
    const r=readings(p)
    if (r.pfd!=='on' || event.screen==='mfd' && r.mfd!=='on') return p
  }
  if (id==='Range' && (p.proc.mfd || p.plan.mfd || p.direct.mfd || readings(p).backup || p.mfdPage.page!=='map' || p.mfdPage.menu!==null)) return p
  const c = { ...p.controls, [id]: constrain(id, event.value) }
  if ((id==='NavListen1' || id==='NavListen2') && !electrical(c).audio) return p
  if (id==='Mic1' || id==='Mic2' || id==='Listen1' || id==='Listen2') {
    if (!electrical(c).audio || c.PttL || c.PttR) return p
    if (id==='Mic1' || id==='Mic2') {
      c.Mic1=Number(id==='Mic1')
      c.Mic2=1-c.Mic1
    }
    if (c.Mic1) c.Listen1=1
    if (c.Mic2) c.Listen2=1
    if (c[id]===p.controls[id]) return p
  }
  if ((id==='PttL' || id==='PttR') && c[id]) {
    const {audio,power}=readings(p)
    if (!audio.mic || id==='PttR' && !power.audio || audio.tx) return p
  }
  // MASTER 两片联锁。BAT 可以单独使用，ALT 不能独立留在接通位。
  if (id === 'Alt' && c.Alt) c.Bat = 1
  if (!c.Bat) c.Alt = 0
  const power = electrical(c)
  if (power.audio!==electrical(p.controls).audio || !power.com1) c.PttL=c.PttR=0
  return {
    ...p, controls:c,
    afcs:p.afcs && !power.autopilot && electrical(p.controls).autopilot?{...directorOff(p.afcs),alert:undefined}:
      p.afcs?.vertical==='ALTS' && c.Altitude!==p.controls.Altitude?pitchHold(p.afcs):p.afcs,
    eis:c.Backup!==p.controls.Backup || !power.pfd && p.eis.display!=='home' || !power.mfd && p.eis.mfd!=='home'
      ? {...defaultEis,sample:p.eis.sample} : p.eis,
    altimeter:!power.pfd && p.altimeter.menu?{...p.altimeter,menu:null}:
      id==='Baro' && p.altimeter.standard?{...p.altimeter,standard:false}:p.altimeter,
    proc:(!power.pfd || !power.mfd || c.Backup) && (p.proc.display || p.proc.mfd)?{...emptyProc}:p.proc,
    plan:!power.pfd ? {...emptyPlan} : (!power.mfd || c.Backup) && (p.plan.display || p.plan.mfd)
      ? {...p.plan,display:null,mfd:null} : p.plan,
    direct:!power.pfd ? {...emptyDirect} : (!power.mfd || c.Backup) && (p.direct.display || p.direct.mfd)
      ? {...emptyDirect,active:p.direct.active} : p.direct,
    nearest:power.pfd || !p.nearest.list?p.nearest:{...p.nearest,list:null},
    mfdPage:!power.mfd && electrical(p.controls).mfd ? {...p.mfdPage,...defaultMfd,startup:p.mfdPage.startup,page:p.mfdPage.startup?'startup':'map'} :
      c.Backup && !p.controls.Backup ? {...p.mfdPage,cursor:null,menu:null,load:null,pointer:null} : p.mfdPage,
    xpdr:power.xpdr?p.xpdr:{...p.xpdr,...standby,code:p.xpdr.code},
    steadyTicks: settled(p,c) ? p.steadyTicks : 0,
    pfdTicks: power.pfd ? p.pfdTicks : 0,
    mfdTicks: power.mfd ? p.mfdTicks : 0,
    crankTicks: starter(c) ? p.crankTicks : 0
  }
}

// 地面演示按 100 ms 推进，与渲染帧率解耦。数值只描述一架正常、各油箱均有油的教学机。
// 秒数、压力、转速和充放电量是可视化近似值，不作实机或游戏检查单判据。
export function advance(state: Panel, ticks: number) {
  const p = { ...state, xpdr:advanceXpdr(state.xpdr,ticks) }
  const c = p.controls
  const power = electrical(c)
  for (const key of ['com','nav'] as const) {
    const {vol1Ticks,vol2Ticks}=state[key]
    if (vol1Ticks || vol2Ticks) Object.assign(p,{[key]:{...state[key],vol1Ticks:Math.max(0,vol1Ticks-ticks),vol2Ticks:Math.max(0,vol2Ticks-ticks)}})
  }
  for (let n = 0; n < ticks; n++) {
    if (p.afcs) p.afcs=advanceHeading(advanceAlert(p.afcs),c.Heading)
    if (power.pfd) p.pfdTicks = Math.min(boot, p.pfdTicks + 1)
    if (power.mfd) p.mfdTicks = Math.min(boot, p.mfdTicks + 1)
    if (c.Bat) p.flapAngle += clamp(c.Flaps * 10 - p.flapAngle, -.5, .5)

    const cranking = starter(c)
    const feed = supplied(c)
    const ignition = c.Key > 0 && !!c.FuelShutoff
    p.crankTicks = cranking ? Math.min(12,p.crankTicks + 1) : 0
    if (pump(c) && feed && p.engine === 'stopped') p.prime = Math.min(24, p.prime + 1)
    if (!ignition) p.flareTicks = 0
    const firing = p.engine === 'firing' || p.engine === 'running'
    if (!firing && cranking && p.crankTicks >= 12 && ignition && throttleOpen(c) &&
        (feed || p.prime >= readyPrime)) {
      p.flareTicks = p.prime >= readyPrime ? 45 : 0
      p.prime = 0
      p.engine = 'firing'
    }
    if ((p.engine === 'firing' || p.engine === 'running') && ignition && (feed || p.flareTicks)) {
      p.flareTicks = feed ? 0 : Math.max(0, p.flareTicks - 1)
      p.engine = feed && p.rpm > 480 ? 'running' : 'firing'
    } else {
      p.engine = cranking ? 'cranking' : p.rpm > 0 ? 'coasting' : 'stopped'
    }
    const speed = p.engine === 'running' ? runningRpm(c) :
      p.engine === 'firing' ? 760 : cranking ? 210 : 0
    if (p.afcs) p.afcs=advanceVertical(p.afcs,c.Altitude,pressureOffset(c.Baro),c.Throttle,p.engine==='running')
    p.rpm += clamp(speed - p.rpm, -70, 82)
    const pressure = oilPressure(p.rpm)
    p.oil += clamp(pressure - p.oil, -3, 2)
    p.steadyTicks = settled(p,c) ? Math.min(30,p.steadyTicks+1) : 0
  }
  if (p.eis.display!=='home' && !readings(p).backup) p.eis={...p.eis,display:'home'}
  return p
}

function display(power: boolean, elapsed: number): 'off' | 'boot' | 'on' {
  return !power ? 'off' : elapsed < boot ? 'boot' : 'on'
}

// 只看各主轮是否制动。停车刹车等效为踩住双侧再锁定，不模拟液压。
export function brakes(c:typeof initial) {
  return {left:!!(c.ParkBrake || c.BrakeL),right:!!(c.ParkBrake || c.BrakeR)}
}

export function readings(p: Panel, night = false) {
  const c = p.controls
  const power = electrical(c)
  const pfd = display(power.pfd, p.pfdTicks)
  const mfd = display(power.mfd, p.mfdTicks)
  const visible = power.engineData && (pfd === 'on' || mfd === 'on')
  const backup = (power.audio && !!c.Backup) || mfd !== 'on' || pfd !== 'on'
  const eis = {display:visible && pfd === 'on' && backup, mfd:visible && mfd === 'on'}
  const charging = !!c.Alt && p.engine === 'running' && p.rpm >= 700
  const voltage = charging ? 28.1 : starter(c) ? 21.7 : 24.5
  const flow = !supplied(c) ? 0 : p.engine === 'running' ? 1.8 + c.Throttle * 10 : pump(c) ? 3.6 : 0
  // 分立灯具（7-59 至 7-61）。电气母线 1、2 共用主电源，不受两个航电开关控制。
  const lights = {
    Beacon:c.Bat*c.Beacon, Landing:c.Bat*c.Landing, DomeSwitch:c.Bat*c.DomeSwitch,
    FloodLeft:c.Bat*c.FloodLeft, FloodRight:c.Bat*c.FloodRight,
    Taxi:c.Bat*c.Taxi, NavLight:c.Bat*c.NavLight, Strobe:c.Bat*c.Strobe, Pitot:c.Bat*c.Pitot
  }
  const mapLight = lights.NavLight*c.YokeMapKnob
  // GMA 无电时只演示左座直通第一台。信号、接收选择和耳机音量分别判断。
  const mic=power.audio && c.Mic2 ? (mfd==='on'?2:null) : pfd==='on'?1:null
  const tx=c.PttL || power.audio && c.PttR ? mic : null
  const rx1=tx!==1 && pfd==='on' && p.com.active1===120825
  const rx2=tx!==2 && mfd==='on' && p.com.active2===120825
  const listen1=rx1 && (!power.audio || !!c.Listen1) ? c.COMVolume : 0
  const listen2=rx2 && power.audio && c.Listen2 ? p.com.volume2 : 0
  const alert=p.afcs?.alert
  const disconnectTone=pfd==='on' && !!alert && (alert.kind==='automatic' || alert.ticks<30) && alert.ticks%5<3
  const audio={mic,tx,rx1,rx2,volume:tx?0:Math.max(listen1,listen2),source:listen2>listen1?2:1}
  // 只有现用频道能解码台标。ID 与音频板只影响识别音，不控制导航源。
  function receiveNav(on:boolean,active:number,id:boolean,listen:number,volume:number) {
    const station=on && active===11395?'LAB':on && active===11225?'EDU':''
    return {station,volume:station && power.audio && listen && id && !tx ? volume : 0} as const
  }
  const nav1=receiveNav(pfd==='on',p.nav.active1,p.nav.id1,c.NavListen1,c.NAVVolume)
  const nav2=receiveNav(mfd==='on',p.nav.active2,p.nav.id2,c.NavListen2,p.nav.volume2)
  // 只比较开关负载。基础负载包含仪表和背光，未标定调光曲线及实际电流。
  const load = 4 + 2*c.Bus1 + 4*c.Bus2 + 3*c.FuelPump + 5*lights.Pitot +
    3*lights.Landing + 2*lights.Taxi + lights.Beacon + lights.NavLight + 2*lights.Strobe +
    lights.FloodLeft + lights.FloodRight + lights.DomeSwitch + Number(mapLight>0)
  return {
    power, audio, nav1, nav2, disconnectTone, pfd, mfd, pilotReady:power.autopilot && pfd==='on', xpdr:power.xpdr && pfd==='on' && mfd==='on', backup, eis, charging, steady: p.steadyTicks===30 && settled(p,c), testLamp: c.Standby === -1,
    rpm: visible ? p.rpm : null, oil: visible ? p.oil : null, flow: visible ? flow : null,
    mainVolts: c.Bat ? voltage : null,
    // 备用供电示例沿用静态电池电压，M 无示例读数，不表示测得零伏。
    essentialVolts: power.essential ? voltage : null,
    amps: c.Bat ? charging ? 4 : -load : null,
    standbyAmps: c.Standby === 1 ? c.Bat ? 0 : -3 : null,
    flood: c.Bat*c.Dim, pedestal: c.Bat*c.DimPedestal, standby: power.standbyLights ? c.DimStandby : 0,
    avionics: power.pfd || power.mfd ? c.DimAvionics || (night ? .44 : .87) : 0,
    pfdKeys: power.main ? c.DimAvionics : 0, mfdKeys: power.av2 ? c.DimAvionics : 0,
    lights, mapLight
  }
}
