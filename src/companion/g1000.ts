// C172S 默认 Engine Display 位置示例。null 表示该表有红叉，黑屏单独处理。
export type Engine = {
  screen:'PFD'|'MFD'|'off'
  field:'rpm'|'flow'|'oil'
  rpm:number|null
  flow:number|null
  oil:number|null
}

export const engineCases:Engine[]=[
  {screen:'PFD',field:'rpm',rpm:0,flow:0,oil:0},
  {screen:'MFD',field:'rpm',rpm:860,flow:2,oil:60},
  {screen:'MFD',field:'rpm',rpm:null,flow:3,oil:70},
  {screen:'off',field:'rpm',rpm:null,flow:null,oil:null},
  {screen:'MFD',field:'flow',rpm:2200,flow:9,oil:75},
  {screen:'PFD',field:'oil',rpm:980,flow:3,oil:65},
  {screen:'MFD',field:'oil',rpm:2100,flow:8,oil:null},
  {screen:'PFD',field:'flow',rpm:900,flow:null,oil:62},
  {screen:'PFD',field:'rpm',rpm:1250,flow:4,oil:65},
  {screen:'MFD',field:'rpm',rpm:0,flow:0,oil:0}
]

export function engineOptions(e:Engine) {
  return e.field==='rpm' ? ['0 RPM','860 RPM','1250 RPM','无法读数'] : ['左屏 PFD','右屏 MFD','无法读数']
}

export function engineReading(e:Engine) {
  if (e.screen==='off' || e[e.field]===null) return '无法读数'
  if (e.field==='rpm') return e.rpm+' RPM'
  return e.screen==='PFD' ? '左屏 PFD' : '右屏 MFD'
}

export function swap({active,standby}:{active:string;standby:string}) {
  return {active:standby,standby:active}
}

export type Values = {hdg:number;alt:number}
export type Flight = {actual:Values;selected:Values}

export function adjust(f:Flight,key:keyof Values,delta:number):Flight {
  const n=f.selected[key]+delta
  const value=key==='hdg' ? (n+360)%360 : Math.max(0,Math.min(n,20000))
  return {...f,selected:{...f.selected,[key]:value}}
}
