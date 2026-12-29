import type { PrinciplePath } from '../../Principle'
import type { View } from '../Cockpit'
import { resolvePart } from './cockpit'
import { engineReadings, isEngines } from './engines'
import { powerIndications, type PowerState } from './power'
import { hydraulicPressure, systemIndications, type Systems } from './systems'

export const energyTopics={power:'交流供电',start:'引气与右发',pumps:'翼泵与液压'}
export type EnergyTopic=keyof typeof energyTopics
type State=PowerState|Systems

// 178 mm 有效屏面。分别瞄准右发 N2、右下备忘和左下 FOB。
const offsets:Record<string,View['offset']>={right:[.043,0,0],memo:[.049,-.061,0],fob:[-.046,-.032,0]}

export function energyView(id:string):View {
  const offset=offsets[id]
  const view=resolvePart(offset?'ewd':id)!.view
  return offset?{...view,offset}:view
}

// 上屏的右发列、油量与备忘分开取证。区域沿用 instruments.ts 的 768 像素屏面。
export function energyPoint(s:State,id:string,uv?:{x:number;y:number}) {
  if(id==='external-read') return id
  if(!('page' in s)) {
    const p=powerIndications(s)
    if(id==='sd' && p.sd) return p.sd
    if(id==='pfd' && p.pfd) return id
    return
  }
  const i=systemIndications(s)
  if(id==='apu-startAvail' && i.start==='AVAIL' || id==='apu-startOn' && i.start==='ON') return 'apu-start'
  if(id==='apu-bleedOn' && i.bleedOn) return 'apu-bleed'
  if(!i.readable) return
  if(id==='sd') return s.page
  if(id!=='ewd'||!uv) return
  const x=uv.x*768,y=uv.y*768
  if(y>=547 && x>467) return 'memo'
  if(y>=480 && y<547 && x<350) return 'fob'
  if(y<480 && x>450 && isEngines(s)) return 'right'
}

export function energyPath(s:State,topic:EnergyTopic):PrinciplePath<string> {
  const p='page' in s?systemIndications(s):powerIndications(s)
  const nodes:PrinciplePath<string>['nodes']=[]
  const unavailable=p.sd==='SELF TEST'?'SELF TEST · 等待自检结束':'无可读显示'
  function page(id:string,detail:string,ready=true) {
    const selected=p.sd===id
    nodes.push({id,label:'SD · '+id,target:'sd',state:selected?ready?'on':'wait':'off',
      detail:selected?detail:p.sd && p.sd!=='SELF TEST'?'当前 '+p.sd+' 页，按 ECAM 的 '+id+' 键核对':unavailable})
  }
  const source=('bus1' in p && p.bus1!==p.bus2?'AC 1 · '+p.bus1+' / AC 2 · '+p.bus2:'AC 1 / 2 · '+p.source)+
    ' · BAT 1 / 2 '+(s.bat1?'AUTO':'OFF')+' / '+(s.bat2?'AUTO':'OFF')
  if(topic==='power'||!('ac' in p)||!('page' in s)) {
    nodes.push({id:'external-read',label:'EXT PWR 铭牌',target:'external-read',state:p.external==='ON'?'on':p.external?'wait':'off',
      detail:p.external==='ON'?'ON · 已选用':p.external?'AVAIL · 可用，尚未选用':'灯灭 · 外电不可用'})
    if('ac' in p) {
      nodes.push({id:'apu-start',label:'APU START',target:'apu-start',state:p.start==='AVAIL'?'on':p.start?'wait':'off',detail:p.start??'灯灭'})
      page('APU',p.apuN===null?'N、EGT 无示值':'N '+p.apuN+'% · EGT '+p.egt+' °C',p.apuN!==null)
    } else nodes.push({id:'pfd',label:'PFD',target:'pfd',state:p.pfd?'wait':'off',detail:p.pfd??'无可读显示'})
    page('ELEC',source)
    return {question:'外电可用就接入了吗？',nodes,note:p.sd!=='ELEC'?'灯态只说明外电选择。等下屏可读，再看 ELEC 的绿色供电线。':
      p.external==='AVAIL'?'外电仍可用。顺着 ELEC 的绿色线核对当前来源。':'沿 ELEC 绿色线分侧核对。课堂中各侧先用本侧发电机，再由可用电源自动接手。'}
  }
  const i=p
  page('ELEC',source)
  if(topic==='pumps') {
    const labels=['L 1','L 2','R 1','R 2']
    const off=labels.filter((_,n)=>!i.fuel[n])
    nodes.push({id:'wing',label:'L / R TK PUMPS',target:['fuel-l1','fuel-l2','fuel-r1','fuel-r2'][i.fuel.indexOf(false)]??'fuel-l1',
      state:i.ac?off.length?'wait':'on':'off',detail:!i.ac?'交流断开，灯窗不可判读':off.length?'交流已接通 · '+off.join('、')+' OFF':'交流已接通 · 四只 OFF 均灭'})
    page('FUEL',off.length?off.join('、')+' · 横线':'四只翼泵均为竖线',!off.length)
    nodes.push({id:'fob',label:'E/WD · FOB',target:'fob',state:i.readable?'on':'off',detail:i.readable?i.fob+' KG':unavailable},
      {id:'yellow',label:'YELLOW ELEC PUMP',target:'elec-pump-yellow',state:i.ac && s.yellowPump?'on':'off',
        detail:!i.ac?'交流断开，灯窗不可判读':s.yellowPump?'蓝色 ON':'ON 灭'})
    page('HYD','YELLOW · '+i.yellowSource+' · '+hydraulicPressure(i.yellow)+' PSI · '+(i.yellow?'ON':'LOW'),i.yellow)
    return {question:'泵开关能说明什么？',nodes,note:'先看交流供电，再核对 FUEL 的泵符号。油量固定，不演算消耗或转输。HYD 的黄系统压力只代表该路。'}
  }
  nodes.push({id:'apu-start',label:'APU START',target:'apu-start',state:i.start==='AVAIL'?'on':i.start?'wait':'off',detail:i.start??'灯灭'},
    {id:'apu-bleed',label:'APU BLEED',target:'apu-bleed',state:i.bleedOn?'on':'off',detail:i.bleedOn?'蓝色 ON':'ON 灭'})
  page('BLEED',i.ductPressure===null?'-- · 无压力示值':(i.air?'APU':'发动机')+' · '+i.ductPressure+' PSI',i.ductPressure!==null)
  nodes.push({id:'memo',label:'E/WD · 备忘',target:'memo',state:i.readable?'on':'off',
    detail:i.readable?i.memos.filter(m=>m!=='SEAT BELTS').join(' · ')||'无 APU 或点火备忘':unavailable})
  let note='发电和引气分别核实。'+(i.readable?'本课双发停机，右发列为 XX。':'等上屏可读再看备忘。')+'到双发课堂核对启动。'
  if(isEngines(s)) {
    const r=engineReadings(s)?.right
    nodes.push({id:'eng-mode',label:'ENG MODE',target:'eng-mode',state:s.ignition?'on':'off',detail:s.ignition?'IGN/START':'NORM'},
      {id:'eng-2',label:'ENG 2 MASTER',target:'eng-2',state:s.right.master?'on':'off',detail:s.right.master?'ON · 已请求':'OFF'},
      {id:'right',label:'E/WD · 右发',target:'right',state:!r?'off':s.right.phase==='idle'?'on':'wait',
        detail:r?'N2 '+r.n2.toFixed(1)+'% · FF '+r.ff+' KG/H'+(r.avail?' · AVAIL':''):unavailable})
    note=!r?'等上屏可读，再核对右发 N2 和 FF。':s.right.phase==='idle'?'右发已稳定。对照 N2、FF 和 AVAIL 消退。':
      r.avail?'AVAIL 短暂出现，继续观察同一列。':s.right.master && r.n2===0?'请求后仍未带转。核对交流供电、IGN/START 和 APU 引气，本题恢复条件后关回主开关再请求。':
      '供电和供气分别核实。主开关表示请求，点上屏右列对照带转、供油与稳定。'
  }
  return {question:'APU 可用，右发为什么没转？',nodes,note}
}
