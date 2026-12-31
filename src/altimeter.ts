import type { Panel } from './panelState'
import { softkeys } from './transponder'

export const altimeterCases={
  altimeter:{pressureAltitude:500,heading:347,initial:2990,bug:358,selected:1500,pressure:2996,turn:2,target:2700},
  'altimeter-alt':{pressureAltitude:40,heading:14,initial:2994,bug:2,selected:3500,pressure:2986,turn:358,target:2300}
}
export type AltimeterScene=keyof typeof altimeterCases|'baro-check'
export function isAltimeterScene(scene:string):scene is AltimeterScene {
  return scene==='altimeter' || scene==='altimeter-alt' || scene==='baro-check'
}

export type Altimeter={
  sample:keyof typeof altimeterCases|null
  menu:'options'|'units'|null
  unit:'IN'|'HPA'
  standard:boolean
  previous:number
}
export const defaultAltimeter:Altimeter={sample:null,menu:null,unit:'IN',standard:false,previous:2992}
export const actualHeading=({afcs,altimeter:a}:Panel)=>afcs?.heading ?? (a.sample?altimeterCases[a.sample].heading:0)
export const bearing=(angle:number)=>String(angle || 360).padStart(3,'0')+'°'

// 设定值以 0.01 inHg 计，转 hPa 时用定点数保留不足一格的差值，切换显示单位不改设定。
const factor=33.86388667/100
export const hpa=(value:number)=>Math.round(value*factor)
export function turnHpa(value:number,steps:number) {
  return (Math.round(value*1e6)+steps*Math.round(1e6/factor))/1e6
}

export const pressureOffset=(baro:number)=>(Math.round(baro)-2992)*10

export function altimeterData(p:Panel) {
  const {controls:c,altimeter:a}=p
  // 固定静压样例。近地用每 1 inHg 约 1000 ft，两表共用同一压力高度。
  const base=p.afcs?Math.round(p.afcs.pressureAltitude): (a.sample?altimeterCases[a.sample].pressureAltitude:500)
  return {
    indicated:base+pressureOffset(c.Baro),standbyAltitude:base+(c.StandbyBaro-2992)*10,
    actualHeading:actualHeading(p),unit:a.unit,standard:a.standard,
    baro:a.unit==='IN'?(Math.round(c.Baro)/100).toFixed(2):String(hpa(c.Baro))
  }
}

export function pressureLabel(p:Panel) {
  const d=altimeterData(p)
  return d.standard?'STD BARO':d.baro+(d.unit==='IN'?' inHg':' hPa')
}

export function pressOption(p:Panel,key:number):Partial<Panel> {
  const a=p.altimeter
  const name=softkeys[a.menu ?? p.xpdr.page][key-1]
  switch (name) {
    case 'PFD Opt': return {altimeter:{...a,menu:'options'},nearest:p.nearest.list?{...p.nearest,list:null}:p.nearest}
    case 'ALT Units': return {altimeter:{...a,menu:'units'}}
    case 'STD Baro': return {altimeter:{...a,standard:!a.standard,previous:a.standard?a.previous:p.controls.Baro,menu:null},
      controls:{...p.controls,Baro:a.standard?a.previous:2992}}
    case 'IN': case 'HPA': return {altimeter:{...a,unit:name}}
    case 'Back': return {altimeter:{...a,menu:a.menu==='units'?'options':null}}
    default: return {}
  }
}

// 14–16 是左屏高度带上的三个读数窗，17 只由备用表实物命中。
export const altitudeWindows=[
  {row:14,label:'气压',y:467,height:19},
  {row:15,label:'指示高度',y:300,height:33},
  {row:16,label:'预选高度',y:116,height:20}
]
export function altitudeCell(x:number,y:number) {
  if (Math.abs(x-896)<=62) return altitudeWindows.find(w=>Math.abs(y-w.y)<=w.height)?.row
}

// 横坐标相对罗盘中心。窗口随备份布局一起移动。
export const headingWindows=[
  {row:34,label:'预选航向',x:-244,y:544,width:167,height:38},
  {row:35,label:'当前航向',x:0,y:437,width:114,height:41}
] as const
