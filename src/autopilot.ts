export type HoldScene='hold'|'hold-alt'
export function isHoldScene(scene:string):scene is HoldScene {
  return scene==='hold' || scene==='hold-alt'
}
export type ClimbScene='climb'|'climb-alt'
export function isClimbScene(scene:string):scene is ClimbScene {
  return scene==='climb' || scene==='climb-alt'
}
export type TrackScene='track'|'track-alt'
export function isTrackScene(scene:string):scene is TrackScene {
  return scene==='track' || scene==='track-alt'
}
export type DisconnectScene='disconnect'|'disconnect-alt'
export function isDisconnectScene(scene:string):scene is DisconnectScene {
  return scene==='disconnect' || scene==='disconnect-alt'
}
export type PilotScene='pilot'|'pilot-alt'|HoldScene|ClimbScene|TrackScene|DisconnectScene
export function isPilotScene(scene:string):scene is PilotScene {
  return scene==='pilot' || scene==='pilot-alt' || isHoldScene(scene) || isClimbScene(scene) || isTrackScene(scene) || isDisconnectScene(scene)
}

export type AfcsInput={type:'AFCS'; key:'NAV'|'APR'|'AP'|'FD'|'HDG'|'ALT'|'VS'|'FLC'|'NOSE +'|'NOSE −'; screen:'display'|'mfd'}
export type Afcs={
  track?:{dots:.5|1.5|2|null;path:'before'|'above'|'invalid'|'susp'|'on';mode:'NAV'|'APR'|null}
  guidanceAvailable?:boolean
  alert?:{kind:'manual'|'automatic';ticks:number}
  fd:boolean
  ap:boolean
  lateral:'ROL'|'HDG'|'GPS'
  vertical:'GP'|'PIT'|'VS'|'FLC'|'ALTS'|'ALT'
  reference:number
  verticalSpeed:number|null
  heading:number
  pressureAltitude:number
  ias:number
  tas:number
}

export function cruise(scene:PilotScene):Afcs {
  const level={fd:true,lateral:'ROL',vertical:'PIT',reference:0,verticalSpeed:null} as const
  if (isDisconnectScene(scene)) return {...level,ap:true,heading:90,pressureAltitude:3500,ias:105,tas:112,
    guidanceAvailable:scene==='disconnect-alt'?true:undefined}
  if (isTrackScene(scene)) return {...level,ap:true,heading:40,lateral:'HDG',vertical:'ALT',reference:3500,pressureAltitude:3500,ias:105,tas:112,
    track:{dots:scene==='track'?1.5:.5,path:'before',mode:null}}
  if (isClimbScene(scene)) return {...level,ap:true,heading:90,pressureAltitude:scene==='climb'?3800:4200,ias:105,tas:112,verticalSpeed:0}
  if (isHoldScene(scene)) return {...level,ap:true,heading:scene==='hold'?352:8,pressureAltitude:scene==='hold'?3480:4520,ias:105,tas:112}
  const alternate=scene==='pilot-alt'
  return {...level,ap:alternate,heading:alternate?270:90,pressureAltitude:alternate?4500:3500,ias:alternate?100:105,tas:alternate?108:112}
}

export function cancelTracking(a:Afcs):Afcs {
  if (!a.track?.mode) return a
  return {...a.vertical==='GP'?pitchHold(a):a,lateral:a.lateral==='GPS'?'ROL':a.lateral,track:{...a.track,mode:null}}
}

export function directorOff(afcs:Afcs):Afcs {
  return {...cancelTracking(afcs),fd:false,ap:false,lateral:'ROL',vertical:'PIT',reference:0,verticalSpeed:afcs.verticalSpeed===null?null:0}
}

export function disconnect(a:Afcs):Afcs {
  if (a.ap) return {...a,ap:false,alert:{kind:'manual',ticks:0}}
  return a.alert?{...a,alert:undefined}:a
}

export function setGuidance(a:Afcs,available:boolean):Afcs {
  if (a.guidanceAvailable===undefined || a.guidanceAvailable===available) return a
  if (available) return {...a,guidanceAvailable:true}
  return {...directorOff(a),guidanceAvailable:false,alert:a.ap?{kind:'automatic',ticks:0}:a.alert}
}

export function advanceAlert(a:Afcs):Afcs {
  if (!a.alert) return a
  const {kind,ticks}=a.alert
  if (kind==='manual' && ticks===49) return {...a,alert:undefined}
  // 自动告警持续到确认，只保留一秒内的闪烁相位。
  return {...a,alert:{kind,ticks:kind==='manual'?ticks+1:(ticks+1)%10}}
}

const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n))

export function pitchHold(a:Afcs):Afcs {
  return {...a,vertical:'PIT',reference:clamp((a.verticalSpeed ?? 0)/100,-15,20)}
}

export function pressMode(afcs:Afcs,key:Exclude<AfcsInput['key'],'NAV'|'APR'>,indicated:number):Afcs {
  if (afcs.guidanceAvailable===false || afcs.alert?.kind==='automatic') return afcs
  const {vertical,reference,verticalSpeed}=afcs
  switch (key) {
    case 'AP': return afcs.ap?disconnect(afcs):{...afcs,fd:true,ap:true,alert:undefined}
    case 'FD': return afcs.ap?afcs:afcs.fd?directorOff(afcs):{...afcs,fd:true}
    case 'HDG': return {...cancelTracking(afcs),fd:true,lateral:afcs.lateral==='HDG'?'ROL':'HDG'}
    case 'ALT': {
      const a=afcs.track?.mode==='APR'?{...afcs,track:{...afcs.track,mode:'NAV' as const}}:afcs
      return vertical==='ALT'?pitchHold(a):{...a,fd:true,vertical:'ALT',reference:Math.round(indicated/10)*10}
    }
    case 'VS': case 'FLC':
      if (verticalSpeed===null) return afcs
      if (vertical===key) return pitchHold(afcs)
      return {...afcs,fd:true,vertical:key,reference:key==='VS'?clamp(Math.round(verticalSpeed/100)*100,-2000,1500):afcs.ias}
    case 'NOSE +': case 'NOSE −': {
      if (!afcs.fd || verticalSpeed===null || vertical==='ALTS' || vertical==='ALT') return afcs
      const up=key==='NOSE +'?1:-1
      const value=vertical==='VS'?clamp(reference+100*up,-2000,1500):
        vertical==='FLC'?clamp(reference-up,70,150):clamp(reference+.5*up,-15,20)
      return reference===value?afcs:{...afcs,reference:value}
    }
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

// 课堂动力余量。空速目标高时，需要更大的开度才能继续爬升。
export function powerDirection(throttle:number,speed:number) {
  const margin=throttle-.8-(speed-105)*.005
  return margin>.075?1:margin<-.075?-1:0
}

export const boundPressureAltitude=(feet:number)=>clamp(feet,3000,5000)

// 每拍 0.1 秒，压力高度保留小数，只有表窗读数才取整。超出短情景的范围停止推进。
export function advanceVertical(a:Afcs,selected:number,offset:number,throttle:number,running:boolean):Afcs {
  if (a.verticalSpeed===null) return a
  const {vertical,reference,pressureAltitude}=a
  const tracking=vertical==='ALTS' || vertical==='ALT'
  const target=(tracking?reference:selected)-offset
  const error=target-pressureAltitude
  const flc=vertical==='FLC'
  const power=powerDirection(throttle,flc?reference:a.ias)
  const rate=tracking || flc?Math.sign(error)*(flc?500:300):vertical==='VS'?reference:reference*100
  const moving=a.ap && running && (vertical==='ALT' || !rate || Math.sign(rate)===power)
  const ias=moving && flc?a.ias+Math.sign(reference-a.ias):a.ias
  const approaching=rate*error>0
  const delta=moving?rate/600:0
  const altitude=boundPressureAltitude(approaching && Math.abs(error)<=Math.abs(delta)?target:pressureAltitude+delta)
  const verticalSpeed=altitude===pressureAltitude || altitude===target?0:rate
  const remaining=Math.abs(target-Math.round(altitude))
  if (altitude!==pressureAltitude && approaching && !tracking && remaining<=100)
    return {...a,vertical:'ALTS',reference:selected,pressureAltitude:altitude,verticalSpeed,ias,tas:ias+7}
  if (vertical==='ALTS' && moving && remaining<50)
    return {...a,vertical:'ALT',pressureAltitude:altitude,verticalSpeed}
  if (altitude===pressureAltitude && a.verticalSpeed===verticalSpeed && ias===a.ias) return a
  return {...a,pressureAltitude:altitude,verticalSpeed,ias,tas:ias+7}
}

export function flightModes(afcs:Afcs|null) {
  if (!afcs?.fd && !afcs?.alert) return null
  const {vertical,lateral,alert}=afcs
  const flash=alert && alert.ticks%10<5
  const warning=!alert?undefined:alert.kind==='automatic'?flash?'red':'white':flash?'amber':'dark'
  if (!afcs.fd) return {warning,ap:'',lateral:'',vertical:'',lateralArmed:'',armed:'',reference:null}
  return {warning,lateral,lateralArmed:afcs.track?.mode && lateral!=='GPS'?'GPS':'',ap:afcs.ap?'AP':'',vertical,armed:vertical==='GP'?'':afcs.track?.mode==='APR'?'GP':vertical==='ALT'?'':vertical==='ALTS'?'ALT':'ALTS',
    reference:vertical==='PIT' || vertical==='GP'?null:afcs.reference}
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
const climbCells=[modeCells[0],modeCells[1],{...modeCells[2],x:106,width:144},{...modeCells[3],x:209,width:62}] as const
const lateralWait=[{row:36,label:'横向预位',field:'lateralArmed',x:-166,width:88},{...modeCells[0],x:-78,width:88}] as const
const gpWait=[climbCells[2],{...climbCells[3],label:'下滑道预位'}] as const
export function visibleModes({vertical,armed,lateralArmed}:NonNullable<ReturnType<typeof flightModes>>) {
  if (!vertical) return [modeCells[1]]
  const cells=vertical==='PIT'?modeCells:vertical==='ALT' || vertical==='GP'?holdCells:climbCells
  if (!lateralArmed && armed!=='GP') return cells
  return [...(lateralArmed?lateralWait:[modeCells[0]]),modeCells[1],...(armed==='GP'?gpWait:cells.slice(2))]
}
export function modeText(modes:NonNullable<ReturnType<typeof flightModes>>,field:typeof modeCells[number]['field']|'lateralArmed') {
  const {vertical,reference}=modes
  if (field!=='vertical' || reference===null) return modes[field]
  if (vertical==='VS') return 'VS '+(reference>0?'+':'')+reference+' FPM'
  return vertical+' '+reference+(vertical==='FLC'?' KT':' FT')
}
export const modeCenter=(backup:boolean)=>backup?580:484
