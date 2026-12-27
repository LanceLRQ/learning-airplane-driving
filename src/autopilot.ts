export type HoldScene='hold'|'hold-alt'
export function isHoldScene(scene:string):scene is HoldScene {
  return scene==='hold' || scene==='hold-alt'
}
export type PilotScene='pilot'|'pilot-alt'|HoldScene
export function isPilotScene(scene:string):scene is PilotScene {
  return scene==='pilot' || scene==='pilot-alt' || isHoldScene(scene)
}

export type AfcsInput={type:'AFCS'; key:'AP'|'FD'|'HDG'|'ALT'; screen:'display'|'mfd'}
export type Afcs={
  fd:boolean
  ap:boolean
  lateral:'ROL'|'HDG'
  altitudeRef:number|null
  heading:number
  pressureAltitude:number
  ias:number
  tas:number
}

export function cruise(scene:PilotScene):Afcs {
  const level={fd:true,lateral:'ROL',altitudeRef:null} as const
  if (isHoldScene(scene)) return {...level,ap:true,heading:scene==='hold'?352:8,pressureAltitude:scene==='hold'?3480:4520,ias:105,tas:112}
  const alternate=scene==='pilot-alt'
  return {...level,ap:alternate,heading:alternate?270:90,pressureAltitude:alternate?4500:3500,ias:alternate?100:105,tas:alternate?108:112}
}

export function directorOff(afcs:Afcs):Afcs {
  return {...afcs,fd:false,ap:false,lateral:'ROL',altitudeRef:null}
}

export function pressMode(afcs:Afcs,key:AfcsInput['key'],indicated:number):Afcs {
  switch (key) {
    case 'AP': return {...afcs,fd:true,ap:!afcs.ap}
    case 'FD': return afcs.ap?afcs:afcs.fd?directorOff(afcs):{...afcs,fd:true}
    case 'HDG': return {...afcs,fd:true,lateral:afcs.lateral==='HDG'?'ROL':'HDG'}
    case 'ALT': return {...afcs,fd:true,altitudeRef:afcs.altitudeRef===null?Math.round(indicated/10)*10:null}
  }
}

export function headingError(afcs:Afcs|null,target:number) {
  return afcs?.fd && afcs.lateral==='HDG'?(target-afcs.heading+540)%360-180:0
}

// 小角度课堂按短弧每拍转一度，不模拟大幅旋转游标时的转向选择。
export function advanceHeading(afcs:Afcs,target:number) {
  const turn=afcs.ap?Math.sign(headingError(afcs,target)):0
  return turn?{...afcs,heading:(afcs.heading+turn+360)%360}:afcs
}

export function flightModes(afcs:Afcs|null) {
  if (!afcs?.fd) return null
  const reference=afcs.altitudeRef
  return {lateral:afcs.lateral,ap:afcs.ap?'AP':'',vertical:reference===null?'PIT':'ALT',armed:reference===null?'ALTS':'',reference}
}

// 以姿态仪中心为横坐标原点，备份布局向右让出发动机栏。
export const modeY=95
export const modeCells=[
  {row:30,label:'横向',field:'lateral',x:-122,width:176},
  {row:31,label:'AP 栏',field:'ap',x:0,width:68},
  {row:32,label:'纵向',field:'vertical',x:78,width:88},
  {row:33,label:'高度预位',field:'armed',x:166,width:88}
] as const
const holdCells=[modeCells[0],modeCells[1],{...modeCells[2],x:122,width:176}] as const
export const visibleModes=(reference:number|null)=>reference===null?modeCells:holdCells
export function modeText(modes:NonNullable<ReturnType<typeof flightModes>>,field:typeof modeCells[number]['field']) {
  return field==='vertical' && modes.reference!==null?modes.vertical+' '+modes.reference+' FT':modes[field]
}
export const modeCenter=(backup:boolean)=>backup?580:484
