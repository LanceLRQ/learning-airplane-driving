import { ranges } from './catalog'
export { ranges }

// 机械行程与仪表状态共用同一个输入边界。连续控制量用 0..1，操纵轴用 −1..1。
export const audioKeys = { Mic1:1, Mic2:0, Listen1:1, Listen2:0, PttL:0, PttR:0 }
export const initial = {
  ...audioKeys,
  Bat: 0, Alt: 0, Standby: 0, Bus1: 0, Bus2: 0, Key: 0,
  Beacon: 0, Landing: 0, Taxi: 0, NavLight: 0, Strobe: 0, Pitot: 0, FuelPump: 0,
  Dim: .7, DimStandby: .72, DimPedestal: .72, DimAvionics: .82, YokeMapKnob: 0,
  FloodLeft: 0, FloodRight: 0, DomeSwitch: 0,
  Throttle: 0, Mixture: 0, FuelShutoff: 1, FuelSelector: 0, ParkBrake: 0,
  Flaps: 0, TrimWheel: 0, AltStatic: 0, CabinHeat: 0, CabinAir: 0,
  Roll: 0, Pitch: 0, Rudder: 0, BrakeL: 0, BrakeR: 0,
  Backup: 0, Heading: 0, Course: 0, Baro: 2992, Altitude: 1500, Range: 2,
  NAV: 11390, COM: 121700, NAVVolume: .52, COMVolume: .63
}
export type Control = keyof typeof initial
export type EngineScene = 'dry-start' | 'primed-start' | 'fuel-cut' | 'magnetos' | 'shutdown'
export type RadioScene = 'monitor' | 'transmit' | 'com1' | 'com2' | 'com1-alt' | 'com2-alt'
export function isRadioScene(input:Start):input is RadioScene {
  return input==='monitor' || input==='transmit' || input==='com1' || input==='com2' || input==='com1-alt' || input==='com2-alt'
}
export type Ground = RadioScene | 'mfd-off' | 'mfd-boot' | 'standby' | 'lights' | 'configuration' | EngineScene
export type Start = 'cold' | 'powered' | Ground
export function isEngineScene(input:Start):input is EngineScene {
  return input==='dry-start' || input==='primed-start' || input==='fuel-cut' || input==='magnetos' || input==='shutdown'
}
export type ComInput = {type:'COM'; action:'push'|'swap'|'inner'|'outer'; steps:number; screen:'display'|'mfd'}
export type Command =
  | ComInput
  | { type: 'SET'; id: Control; value: number; screen?:'display'|'mfd' }
  | { type: 'TICK'; ticks: number }
  | { type: 'RESET'; input: Start }
  | { type: 'RELEASE' }
  | { type: 'RESTORE'; state: Panel }

export type Panel = {
  controls: typeof initial
  // v1 的 controls.COM 始终是 COM1 待用值。
  com: {selected:1|2; active1:number; active2:number; standby2:number; volume2:number; vol1Ticks:number; vol2Ticks:number}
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

export const defaultCom:Panel['com']={selected:1,active1:118300,active2:123450,standby2:119800,volume2:.63,vol1Ticks:0,vol2Ticks:0}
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
      if (input !== 'mfd-off') controls.Bus2 = 1
    }
  }
  const p:Panel = {
    controls, com:{...defaultCom}, engine: 'stopped', pfdTicks: electrical(controls).pfd ? boot : 0, mfdTicks: input === 'powered' ? boot : 0,
    prime: 0, crankTicks: 0, flareTicks: 0, steadyTicks: 0, flapAngle: input === 'configuration' ? 12.5 : 0, rpm: 0, oil: 0
  }
  if (isRadioScene(input)) {
    p.mfdTicks=boot
    if (input==='monitor' || input==='transmit') {
      p.com.selected=2
      p.com.active2=120825
      p.com.standby2=123450
    }
    if (input.endsWith('-alt')) {
      controls.COM=120600
      p.com.active1=124850
      p.com.standby2=121850
    }
  }
  if (isEngineScene(input)) {
    controls.Standby = controls.Alt = controls.Beacon = 1
    controls.Key = 3
    if (input==='dry-start' || input==='primed-start') {
      controls.Bus1 = controls.Bus2 = 0
      controls.Throttle = .1
      if (input==='primed-start') p.prime = readyPrime
    } else {
      controls.Mixture = 1
      controls.Throttle = input==='magnetos' ? runupThrottle : .18
      p.engine = 'running'
      p.rpm = runningRpm(controls)
      p.oil = oilPressure(p.rpm)
      p.mfdTicks = boot
      p.steadyTicks = 30
    }
  }
  return p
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
    case 'Baro': return clamp(Math.round(value), 2800, 3100)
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
    mfd:av2, mfdFan:av2, nav2:av2, com2:av2, xpdr:av2, audio:av2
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

// 地面课堂固定 25 kHz。先核对操作所在的屏框，再核对所选电台，停电时不改记忆频率。
export function operateCom(p:Panel,event:ComInput | {type:'SET';value:number}):Panel {
  const r=readings(p)
  if ((event.type==='COM' && event.screen==='mfd' ? r.mfd : r.pfd)!=='on') return p
  const {selected}=p.com
  if (event.type==='COM' && event.action==='push')
    return {...p,com:{...p.com,selected:selected===1?2:1}}
  if ((selected===1?r.pfd:r.mfd)!=='on') return p
  let [active,standby]=comPair(p)
  if (event.type==='SET') standby=constrain('COM',event.value)
  else if (event.action==='swap') [active,standby]=[standby,active]
  else {
    const coarse=Math.floor(standby/1000), fine=standby%1000
    const wrap=(n:number,size:number)=>(n%size+size)%size
    standby=event.action==='outer' ? (118+wrap(coarse-118+event.steps,19))*1000+fine :
      coarse*1000+wrap(fine+25*event.steps,1000)
  }
  if (selected===1) {
    if (p.com.active1===active && p.controls.COM===standby) return p
    return {...p,controls:{...p.controls,COM:standby},com:{...p.com,active1:active}}
  }
  if (p.com.active2===active && p.com.standby2===standby) return p
  return {...p,com:{...p.com,active2:active,standby2:standby}}
}

export function setControl(p: Panel, event: Extract<Command,{type:'SET'}>): Panel {
  const id = event.id
  if (id==='COM') return operateCom(p,event)
  const c = { ...p.controls, [id]: constrain(id, event.value) }
  if (id==='COMVolume') {
    const {pfd,mfd}=readings(p)
    if ((event.screen==='mfd'?mfd:pfd)!=='on' || p.com.selected===2 && mfd!=='on') return p
    const volume=Math.round(c.COMVolume*100)/100
    if (volume===comVolume(p)) return p
    return p.com.selected===1 ? {...p,controls:{...c,COMVolume:volume},com:{...p.com,vol1Ticks:20}} :
      {...p,com:{...p.com,volume2:volume,vol2Ticks:20}}
  }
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
    ...p, controls: c,
    steadyTicks: settled(p,c) ? p.steadyTicks : 0,
    pfdTicks: power.pfd ? p.pfdTicks : 0,
    mfdTicks: power.mfd ? p.mfdTicks : 0,
    crankTicks: starter(c) ? p.crankTicks : 0
  }
}

// 地面演示按 100 ms 推进，与渲染帧率解耦。数值只描述一架正常、各油箱均有油的教学机。
// 秒数、压力、转速和充放电量是可视化近似值，不作实机或游戏检查单判据。
export function advance(state: Panel, ticks: number) {
  const p = { ...state }
  const c = p.controls
  const power = electrical(c)
  const {vol1Ticks,vol2Ticks}=state.com
  if (vol1Ticks || vol2Ticks) p.com={...state.com,vol1Ticks:Math.max(0,vol1Ticks-ticks),vol2Ticks:Math.max(0,vol2Ticks-ticks)}
  for (let n = 0; n < ticks; n++) {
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
    p.rpm += clamp(speed - p.rpm, -70, 82)
    const pressure = oilPressure(p.rpm)
    p.oil += clamp(pressure - p.oil, -3, 2)
    p.steadyTicks = settled(p,c) ? Math.min(30,p.steadyTicks+1) : 0
  }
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
  const audio={mic,tx,rx1,rx2,volume:tx?0:Math.max(listen1,listen2),source:listen2>listen1?2:1}
  // 只比较开关负载。基础负载包含仪表和背光，未标定调光曲线及实际电流。
  const load = 4 + 2*c.Bus1 + 4*c.Bus2 + 3*c.FuelPump + 5*lights.Pitot +
    3*lights.Landing + 2*lights.Taxi + lights.Beacon + lights.NavLight + 2*lights.Strobe +
    lights.FloodLeft + lights.FloodRight + lights.DomeSwitch + Number(mapLight>0)
  return {
    power, audio, pfd, mfd, backup, eis, charging, steady: p.steadyTicks===30 && settled(p,c), testLamp: c.Standby === -1,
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
