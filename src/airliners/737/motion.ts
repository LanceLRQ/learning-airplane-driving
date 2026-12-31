// 认识座舱的局部机构状态。只在此视图生效，不向供电课程或系统发送控制事件。
export type Motion=Record<string,number>
export type Direction='back'|'forward'|'press'
export type Pulse={node:string;sign:number;held?:boolean}
export const directions={back:'左转 / 退',forward:'右转 / 进',press:'按下'}
const gates:Record<string,string>={'bat':'bat-guard','standby-switch':'standby-power','bus-switch':'bus-transfer'}
const settings:Record<string,[number,string[]]>={
  'eng-start-1':[1,['GRD','OFF','CONT','FLT']],
  'eng-start-2':[1,['GRD','OFF','CONT','FLT']],
  'irs-mode-1':[0,['OFF','ALIGN','NAV','ATT']],
  'irs-mode-2':[0,['OFF','ALIGN','NAV','ATT']],
  'pack-1':[1,['OFF','AUTO','HIGH']],
  'pack-2':[1,['OFF','AUTO','HIGH']],
  'isolation':[1,['CLOSE','AUTO','OPEN']],
  'standby-switch':[2,['BAT','OFF','AUTO']],
  'bus-switch':[0,['AUTO','OFF']],
  'start-1':[0,['CUTOFF','IDLE']],
  'start-2':[0,['CUTOFF','IDLE']],
  'parking-brake':[0,['放下','拉起']],
  'flaps':[0,['UP','1','2','5','10','15','25','30','40']],
  'speed-brake':[0,['DOWN','ARMED','FLIGHT DETENT','UP']],
  'bat':[0,['ON','OFF']],
  'xpdr-mode':[0,['STBY','ALT OFF','XPNDR','TA ONLY','TA/RA']],
  'autobrake':[1,['RTO','OFF','1','2','3','MAX']],
  'panel-light':[2,['低','中','高']],
  'flood-light':[1,['低','中','高']],
  'shade':[0,['收起','放下']],
  'disengage':[0,['抬起','放下']]
}
const press=/^(?:exec|cdu-(?!brt$|frame$).+|lsk-.+|mfd-.+|xpdr-(?:\d|ident|clr)|rtp-(?:swap|\d)|mic-\d|acp-\d|nav-(?:\d|CLR|ENT|swap|tfr)|irs-key-\d+|wxr|sta|wpt|arpt|data|pos|terr|fpv|mtrs|ap-disc|at-disc-\d|ptt|cmd-[ab]|cws-[ab]|co|hdg-sel|alt-hld|change|app|loc|vnav|lnav|vs-mode|n1|speed-mode|spd-intv|alt-intv)$/
const rotate=/^(?:heading|course|speed|altitude|vs|trim|wheel|bank|cdu-brt|rtp-(?:coarse|fine)|audio-\d+|map-light|chart-light|baro|range|minimums|efis)$/
const limits:Record<string,[number,number]>={
  trim:[-6,9],wheel:[-6,6],speed:[-60,200],altitude:[-100,300],vs:[-50,50]
}
const toggle=/^(?:fuel-(?:fwd|aft|ctr)-[12]|hyd-[0-3]|bleed-[12]|apu-bleed|fd|at-arm|thrust-[12]|bus-transfer|standby-power|bat-guard)$/

// 画面和实物反馈使用同一套课堂预选值。左右航道旋钮各用自己的累计刻度。
export function targetValue(name:string,turns=0) {
  switch(name) {
    case 'course':case 'right-course':case 'heading':return String((turns%360+360)%360).padStart(3,'0')
    case 'speed':return String(100+turns)
    case 'altitude':return String(10000+100*turns)
    case 'vs':return turns?String(turns*100):''
    default:return ''
  }
}
export function move(state:Motion,node:string,action?:Direction):{state:Motion;message:string;pulse?:string;sign?:number} {
  if(node.endsWith('Label')) return {state,message:'仅辨认'}
  const part=node.replace(/^right-/,'')
  const sign=action==='back'?-1:1
  if(gates[node]&&!state[gates[node]]) return {state,message:'护盖闭合。先翻开护盖。'}
  if(press.test(part)) return action && action!=='press'
    ? {state,message:'这是按键，选择「按下」。'}:{state,pulse:node,message:'按下后弹回'}
  if(action==='press') return {state,message:'此处不能按下。'}
  if(/^(?:apu-gen-[12]|gen-[12]|grd-pwr|grd-on|grd-off)$/.test(node)) {
    const off=node==='grd-off'||(node!=='grd-on'&&sign===-1)
    return {state,pulse:node.startsWith('grd-')?'grd-pwr':node,sign:off?-1:1,message:(off?'OFF':'ON')+' · 瞬时拨动后回中'}
  }
  const key=part==='trim'||part==='wheel'?part:node
  const value=state[key]??0
  let next:number,message:string
  const dial=settings[part]
  if(dial) {
    const [base,labels]=dial
    const index=value+base
    const step=action?sign:index===labels.length-1?-1:1
    next=Math.max(0,Math.min(labels.length-1,index+step))-base
    message=labels[next+base]
  } else if(rotate.test(part)) {
    const bounds=limits[part]
    next=bounds?Math.min(bounds[1],Math.max(bounds[0],value+sign)):value+sign
    message=[sign>0?'右转':'左转',targetValue(key,next)].filter(Boolean).join(' · ')
  } else if(toggle.test(part)) {
    next=action?Number(sign>0):1-value
    message=/-guard$|^(bus-transfer|standby-power)$/.test(part)?next?'护盖已翻开':'护盖已合上':
      part.startsWith('thrust-')?next?'向前推':'向后收':next?'ON':'OFF'
  } else return {state,message:'仅辨认'}
  if(next===value) return {state,message:'已到限位 · '+message}
  const updated={...state,[key]:next}
  if(next===0) {
    if(key==='bat-guard') updated.bat=0
    if(key==='bus-transfer') updated['bus-switch']=0
    if(key==='standby-power') updated['standby-switch']=0
  }
  return {state:updated,message}
}
