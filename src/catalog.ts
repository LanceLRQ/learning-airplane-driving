import { bearing } from './altimeter'
import type { Control } from './panel'
import type { View } from './Seat'

export const ranges = [1, 2, 5, 10, 20, 35, 50]
type Item = {
  name: string
  mark: string
  view?: View
  options?: string[]
  min?: number
  scale?: [number, number, number]
}
export const items: Record<Control,Item> = {
  Bat: { name:'主电池', mark:'BAT' },
  Alt: { name:'发电机', mark:'ALT' },
  Standby: { name:'备用电池', mark:'STBY BATT', min:-1, options:['TEST','OFF','ARM'] },
  Bus1: { name:'航电汇流条 1', mark:'BUS 1' },
  Bus2: { name:'航电汇流条 2', mark:'BUS 2' },
  Key: { view:'ignition', name:'点火钥匙', mark:'MAGNETOS', options:['OFF','R','L','BOTH','START'] },
  Beacon: { name:'防撞信标灯', mark:'BCN' },
  Landing: { name:'着陆灯', mark:'LAND' },
  Taxi: { name:'滑行灯', mark:'TAXI' },
  NavLight: { name:'航行灯', mark:'NAV' },
  Strobe: { name:'频闪灯', mark:'STROBE' },
  Pitot: { name:'空速管加温', mark:'PITOT HEAT' },
  FuelPump: { view:'power', name:'电动燃油泵', mark:'FUEL PUMP' },
  Dim: { name:'开关与断路器', mark:'SW / CB', scale:[0,1,.01] },
  DimStandby: { name:'备用仪表', mark:'STBY IND', scale:[0,1,.01] },
  DimPedestal: { view:'ignition', name:'中央台背光', mark:'PEDESTAL', scale:[0,1,.01] },
  DimAvionics: { view:'ignition', name:'航电背光', mark:'AVIONICS', scale:[0,1,.01] },
  YokeMapKnob: { view:'map', name:'驾驶盘地图灯', mark:'MAP LIGHT', scale:[0,1,.01] },
  FloodLeft: { name:'左侧阅读灯', mark:'PILOT' },
  FloodRight: { name:'右侧阅读灯', mark:'COPILOT' },
  DomeSwitch: { view:'dome', name:'后舱顶灯', mark:'DOME' },
  Throttle: { name:'油门', mark:'THROTTLE', scale:[0,1,.01] },
  Mixture: { name:'混合比', mark:'MIXTURE', scale:[0,1,.01] },
  FuelShutoff: { name:'燃油切断阀', mark:'FUEL SHUTOFF', options:['关闭','打开'] },
  FuelSelector: { name:'选油器', mark:'FUEL SELECTOR', min:-1, options:['LEFT','BOTH','RIGHT'] },
  ParkBrake: { view:'pedals', name:'停车刹车', mark:'PARK BRAKE', options:['松开','锁定'] },
  Flaps: { name:'襟翼手柄', mark:'FLAPS', options:['UP','10°','20°','30°'] },
  TrimWheel: { name:'升降舵配平轮', mark:'ELEV TRIM', scale:[-1,1,.01] },
  AltStatic: { name:'备用静压源', mark:'ALT STATIC' },
  CabinHeat: { view:'air', name:'暖风', mark:'CABIN HT', scale:[0,1,.01] },
  CabinAir: { view:'air', name:'进气', mark:'CABIN AIR', scale:[0,1,.01] },
  Roll: { view:'home', name:'驾驶盘左右转动', mark:'AILERON', scale:[-1,1,.01] },
  Pitch: { view:'home', name:'驾驶盘推拉', mark:'ELEVATOR', scale:[-1,1,.01] },
  Rudder: { name:'方向舵脚蹬', mark:'RUDDER', scale:[-1,1,.01] },
  BrakeL: { name:'左侧脚刹', mark:'L BRAKE', scale:[0,1,.01] },
  BrakeR: { name:'右侧脚刹', mark:'R BRAKE', scale:[0,1,.01] },
  Backup: { view:'center', name:'显示备份', mark:'DISPLAY BACKUP' },
  Heading: { name:'预选航向', mark:'HDG', scale:[0,359,1] },
  Course: { name:'航道', mark:'CRS', scale:[0,359,1] },
  StandbyBaro: { view:'altimeter', name:'备用表气压', mark:'IN HG', scale:[2800,3100,1] },
  Baro: { name:'气压设定', mark:'BARO', scale:[2800,3100,1] },
  Altitude: { name:'预选高度', mark:'ALT SEL', scale:[0,20000,100] },
  Range: { view:'mfd', name:'地图量程', mark:'RANGE', scale:[0,ranges.length-1,1] },
  NAV: { name:'导航待用频率', mark:'NAV', scale:[10800,11795,5] },
  COM: { name:'通信待用频率', mark:'COM', scale:[118000,136975,25] },
  NAVVolume: { name:'导航音量', mark:'NAV VOL', scale:[0,1,.01] },
  Mic1: { name:'一号发话台', mark:'MIC 1' },
  Mic2: { name:'二号发话台', mark:'MIC 2' },
  Listen1: { name:'监听第一台', mark:'COM 1' },
  Listen2: { name:'监听第二台', mark:'COM 2' },
  NavListen1: { name:'监听导航一台', mark:'NAV 1' },
  NavListen2: { name:'监听导航二台', mark:'NAV 2' },
  PttL: { name:'左座通话键', mark:'MIC / PTT' },
  PttR: { name:'右座通话键', mark:'MIC / PTT' },
  COMVolume: { name:'通信音量', mark:'COM VOL', scale:[0,1,.01] }
}

// 音频板按钮中心（毫米），与 GLB 中的共用 Button 网格对应。
export const audioButtons=[
  ['Mic1',165.5,-17],['Listen1',180.5,-17],
  ['Mic2',165.5,-29.25],['Listen2',180.5,-29.25],
  ['NavListen1',180.5,-90.5],['NavListen2',180.5,-102.75]
] as const

export const groups: { name: string; view: View; ids: Control[] }[] = [
  { name:'供电与航电', view:'power', ids:['Bat','Alt','Standby','Bus1','Bus2'] },
  { name:'发动机', view:'engine', ids:['Key','Throttle','Mixture','FuelPump','Flaps','AltStatic'] },
  { name:'中央台', view:'console', ids:['FuelSelector','FuelShutoff','ParkBrake','TrimWheel'] },
  { name:'外部灯与加温', view:'lower', ids:['Beacon','Landing','Taxi','NavLight','Strobe','Pitot'] },
  { name:'面板调光', view:'power', ids:['Dim','DimStandby','DimPedestal','DimAvionics','YokeMapKnob'] },
  { name:'舱内设备', view:'overhead', ids:['FloodLeft','FloodRight','DomeSwitch','CabinHeat','CabinAir'] },
  { name:'操纵与脚蹬', view:'pedals', ids:['Roll','Pitch','Rudder','BrakeL','BrakeR'] },
  { name:'飞行仪表', view:'display', ids:['Baro','StandbyBaro','Heading','Altitude','Course','Range','Backup'] },
  { name:'通信与导航', view:'display', ids:['COM','COMVolume','Mic1','Listen1','Mic2','Listen2','PttL','PttR','NAV','NAVVolume','NavListen1','NavListen2'] }
]
export const momentary = (id: Control) => ['Roll','Pitch','Rudder','BrakeL','BrakeR','PttL','PttR'].includes(id)

// 手柄可能停在两个刻度之间。教学按可见百分比核对，供油和运转仍由机型判定。
export function atSetting(id:Control,value:number,target:number) {
  return id==='Throttle' || id==='Mixture' ? format(id,value)===format(id,target) : value===target
}

export function format(id: Control, value: number) {
  const { options, min, scale } = items[id]
  if (options) return options[value-(min ?? 0)]
  switch (id) {
    case 'TrimWheel': return value ? (value<0?'NOSE DOWN ':'NOSE UP ')+Math.round(Math.abs(value)*100)+'%' : '居中'
    case 'Heading': return bearing(value)
    case 'Course': return String(value).padStart(3,'0') + '°'
    case 'Baro': case 'StandbyBaro': return (value/100).toFixed(2)+' inHg'
    case 'NAV': return (value/100).toFixed(2)+' MHz'
    case 'COM': return (value/1000).toFixed(3)+' MHz'
    case 'Altitude': return value+' ft'
    case 'Range': return ranges[value]+' NM'
    case 'DimAvionics': if (!value) return '自动'
  }
  if (scale) return Math.round(value*100)+'%'
  return value ? 'ON' : 'OFF'
}
