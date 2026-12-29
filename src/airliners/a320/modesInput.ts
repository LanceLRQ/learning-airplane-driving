import type { Dial } from '../Cockpit'
import { actionName, type Action } from './cockpit'
import { modeControls, modeReadings } from './modes'
import { readLabels, type ModeRead, type ModeRound } from './modesLesson'

export function fcuDials(apply:(node:'hdg'|'alt'|'alt-step',action:Action)=>void,ring?:100|1000) {
  return (name:string):Dial|undefined=>{
    const node=name.replace(/Line$/,'')
    if(node!=='hdg' && node!=='alt' && node!=='alt-step') return
    const dial:Dial={label:modeControls[node],turn:step=>{
      // 一次拖动可跨过多格。重绘前也要记住环已到达的端点。
      if(node==='alt-step') {
        const next=step===1?1000:100
        if(next===ring) return
        ring=next
      }
      apply(node,step===1?'right':'left')
    }}
    if(node!=='alt-step') dial.press=action=>apply(node,action)
    return dial
  }
}

// 机长屏上的像素范围与绘制、键盘瞄准共用。进近能力列在本情景留空。
export const fmaEdges=[164,366,496,611]
export const fmaHeight=126
export function readModeArea(name:string,uv?:{x:number;y:number}):ModeRead|undefined {
  if(name==='fcu') return 'fcu'
  if(name!=='pfd'||!uv) return
  const x=uv.x*768,y=uv.y*768
  if(y>=fmaHeight) return x<138 && y>=134 && y<=594?'speed-band':undefined
  if(x<fmaEdges[0]) return 'thrust'
  if(x<fmaEdges[1]) return 'vertical'
  if(x<fmaEdges[2]) return 'lateral'
  if(x>fmaEdges[3]) return 'status'
}

export function modeDescription({event,state:s}:ModeRound['history'][number]) {
  if(event.type==='answer') return '读回 · '+event.choice
  if(event.type==='tick') return '仪表 · '+Math.round(s.altitude)+' ft · '+s.heading+'°'
  if(event.type==='control') {
    const label=modeControls[event.id]+' · '+actionName[event.action??'press']
    if(event.id==='alt-step') return label+' · '+s.step+' ft'
    if(event.id.startsWith('thrust-')) return label+' · '+s.lever
    return label
  }
  const r=modeReadings(s)
  if(!r) return '无可读显示'
  const label=readLabels[event.id]+' · '
  switch(event.id) {
    case 'fcu':return label+[r.speedWindow,r.headingWindow,r.altWindow,r.vsWindow].join(' / ')
    case 'thrust':return label+(r.thrust||'空白')
    case 'vertical':return label+r.vertical+(s.vertical==='V/S'?' '+r.vsWindow:'')+(r.verticalArmed?' · ALT 预位':'')
    case 'lateral':return label+r.lateral+(r.lateralArmed?' · NAV 预位':'')
    case 'status':return label+(r.ap||'—')+' · '+r.fd+' · '+(r.athr==='off'?'—':r.athr==='armed'?'A/THR 蓝':'A/THR 白')
    case 'speed-band':return label+r.speedTarget+' kt · '+(r.managedSpeed?'品红':'青色')
  }
}
