export type PilotScene='pilot'|'pilot-alt'
export function isPilotScene(scene:string):scene is PilotScene {
  return scene==='pilot' || scene==='pilot-alt'
}

export type AfcsInput={type:'AFCS'; key:'AP'|'FD'; screen:'display'|'mfd'}
export type Afcs={
  fd:boolean
  ap:boolean
  heading:number
  pressureAltitude:number
  ias:number
  tas:number
}

export function cruise(scene:PilotScene):Afcs {
  const alternate=scene==='pilot-alt'
  return {fd:true,ap:alternate,heading:alternate?270:90,pressureAltitude:alternate?4500:3500,ias:alternate?100:105,tas:alternate?108:112}
}

export function flightModes(afcs:Afcs|null) {
  return afcs?.fd?{lateral:'ROL',ap:afcs.ap?'AP':'',vertical:'PIT',armed:'ALTS'}:null
}

// 以姿态仪中心为横坐标原点，备份布局向右让出发动机栏。
export const modeY=95
export const modeCells=[
  {row:30,label:'横向',field:'lateral',x:-122,width:176},
  {row:31,label:'AP 栏',field:'ap',x:0,width:68},
  {row:32,label:'纵向',field:'vertical',x:78,width:88},
  {row:33,label:'高度预位',field:'armed',x:166,width:88}
] as const
export const modeCenter=(backup:boolean)=>backup?580:484
