import { assign, setup } from 'xstate'
import { ranges } from './catalog'
export { ranges }

// 机械行程与仪表状态共用同一个输入边界。连续控制量用 0..1，操纵轴用 −1..1。
export const initial = {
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
export type Start = 'cold' | 'powered'
export type Command =
  | { type: 'SET'; id: Control; value: number }
  | { type: 'TICK'; ticks: number }
  | { type: 'RESET'; input: Start }
  | { type: 'RELEASE' }
  | { type: 'RESTORE'; state: Panel }

export type Panel = {
  controls: typeof initial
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

const boot = 24
export function initialPanel(input: Start): Panel {
  const powered = input === 'powered'
  return {
    controls: powered ? { ...initial, Bat: 1, Bus1: 1, Bus2: 1, ParkBrake: 1 } : { ...initial },
    engine: 'stopped', pfdTicks: powered ? boot : 0, mfdTicks: powered ? boot : 0,
    prime: 0, crankTicks: 0, flareTicks: 0, steadyTicks: 0, flapAngle: 0, rpm: 0, oil: 0
  }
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

const essential = (c: typeof initial) => c.Bat === 1 || c.Standby === 1
const mfdBus = (c: typeof initial) => c.Bat === 1 && c.Bus2 === 1
const starter = (c: typeof initial) => !!c.Bat && c.Key === 4
const pump = (c: typeof initial) => !!(c.FuelPump && c.Bat && c.FuelShutoff)
// 模型、课程与复盘共用的状态边界，仅适用于本网页的冷车情景。
export const readyPrime = 6
export const supplied = (c:typeof initial) => !!c.FuelShutoff && c.Mixture>.18
export const lowVoltage = (v:number|null) => v!==null && v<24.5
export const oilBand = {low:20,from:50,to:90,high:115}
export const throttleOpen = (c:typeof initial) => c.Throttle>.015
export const greenOil = (oil:number) => oil>=oilBand.from && oil<=oilBand.to
const runningRpm = (c:typeof initial) => Math.round(680 + c.Throttle*1720)
const oilPressure = (rpm:number) => Math.min(76,Math.round(rpm*.077))
const settled = (p:Panel,c:typeof initial) => p.engine==='running' && c.Key>0 && supplied(c) &&
  p.rpm===runningRpm(c) && p.oil===oilPressure(p.rpm)

export function setControl(p: Panel, event: Extract<Command,{type:'SET'}>): Panel {
  const id = event.id
  const c = { ...p.controls, [id]: constrain(id, event.value) }
  // MASTER 两片联锁。BAT 可以单独使用，ALT 不能独立留在接通位。
  if (id === 'Alt' && c.Alt) c.Bat = 1
  if (!c.Bat) c.Alt = 0
  return {
    ...p, controls: c,
    steadyTicks: settled(p,c) ? p.steadyTicks : 0,
    pfdTicks: essential(c) ? p.pfdTicks : 0,
    mfdTicks: mfdBus(c) ? p.mfdTicks : 0,
    crankTicks: starter(c) ? p.crankTicks : 0
  }
}

// 地面演示按 100 ms 推进，与渲染帧率解耦。数值只描述一架正常、各油箱均有油的教学机。
// 秒数、压力、转速和充放电量是可视化近似值，不作实机或游戏检查单判据。
function advance(state: Panel, ticks: number) {
  const p = { ...state }
  const c = p.controls
  for (let n = 0; n < ticks; n++) {
    if (essential(c)) p.pfdTicks = Math.min(boot, p.pfdTicks + 1)
    if (mfdBus(c)) p.mfdTicks = Math.min(boot, p.mfdTicks + 1)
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

export function readings(p: Panel, night = false) {
  const c = p.controls
  const pfd = display(essential(c), p.pfdTicks)
  const mfd = display(mfdBus(c), p.mfdTicks)
  const visible = pfd === 'on' || mfd === 'on'
  const charging = !!c.Alt && p.engine === 'running' && p.rpm >= 700
  const voltage = charging ? 28.1 : starter(c) ? 21.7 : 24.5
  const flow = p.engine === 'running' ? 1.8 + c.Throttle * 10 :
    pump(c) && supplied(c) ? 3.6 : 0
  const load = 4 + 2*c.Bus1 + 4*c.Bus2 + 3*c.FuelPump + 5*c.Pitot + 2*c.Landing + 2*c.Taxi + c.Beacon
  return {
    pfd, mfd, charging, steady: p.steadyTicks===30 && settled(p,c), testLamp: c.Standby === -1,
    rpm: visible ? p.rpm : null, oil: visible ? p.oil : null, flow: visible ? flow : null,
    mainVolts: c.Bat ? voltage : null,
    essentialVolts: c.Bat ? voltage : c.Standby === 1 ? 23.8 : null,
    amps: c.Bat ? charging ? 4 : -load : null,
    standbyAmps: c.Standby === 1 ? c.Bat ? 0 : -3 : null,
    flood: c.Bat*c.Dim, pedestal: c.Bat*c.DimPedestal, standby: c.Bat*c.DimStandby,
    avionics: essential(c) ? c.DimAvionics || (night ? .44 : .87) : 0,
    mapLight: c.Bat*c.NavLight*c.YokeMapKnob
  }
}

export const panel = setup({
  types: { input: {} as Start, context: {} as Panel, events: {} as Command }
}).createMachine({
  context: ({ input }) => initialPanel(input),
  on: {
    SET: { actions: assign(({context, event}) => setControl(context, event)) },
    RESET: { actions: assign(({event}) => initialPanel(event.input)) },
    RESTORE: { actions: assign(({event}) => event.state) },
    TICK: { actions: assign(({context,event}) => advance(context,event.ticks)) },
    RELEASE: { actions: assign(({context}) => {
      const c = { ...context.controls, Roll: 0, Pitch: 0, Rudder: 0, BrakeL: 0, BrakeR: 0 }
      if (c.Key === 4) c.Key = 3
      if (c.Standby === -1) c.Standby = 0
      return { controls: c, crankTicks: 0 }
    }) }
  }
})
