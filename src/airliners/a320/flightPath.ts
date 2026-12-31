import type { PrinciplePath } from '../../Principle'
import { avionicsReadings, type Avionics } from './avionics'
import { actionName, type Action } from './cockpit'
import { modeReadings, type Modes } from './modes'

export type FlightTopic='radio'|'route'|'track'
type Path=PrinciplePath<string>

// 实物窗口和模式栏才可点读。FCU 使用 drawFcu 的 1620 像素屏面，避开速度与高度窗。
export function flightPoint(path:Path,id:string,uv?:{x:number}) {
  if(id==='fcu' && (!uv || uv.x*1620<320 || uv.x*1620>620)) return
  if(['rmp','rmp-stby','mcdu','nd','fcu','lateral','status'].includes(id) &&
    path.nodes.some(n=>n.id===id && n.state!=='off')) return id
}

export function avionicsPath(s:Avionics,topic:'radio'|'route'):Path {
  const r=avionicsReadings(s)
  const blank=s.selfTest?'等待自检结束':'无可读显示'
  if(topic==='radio') {
    const band='VHF'+s.vhf+' · '
    const empty=r?'RMP OFF · 无可读显示':blank
    return {
      question:'调过频率，哪一窗才生效？',
      nodes:[
        {id:'rmp-inner',target:'rmp-inner',label:'调谐旋钮',state:r?.standby?'on':'off',
          detail:r?.standby?band+'外圈调 MHz，内圈调 kHz':empty},
        {id:'rmp-stby',target:'rmp-stby',label:'STBY/CRS',state:r?.standby?'wait':'off',
          detail:r?.standby?band+r.standby+' · 待用':empty},
        {id:'rmp-swap',target:'rmp-swap',label:'换频键',state:r?.active?'on':'off',
          detail:r?.active?'双箭头交换本台两窗':'无可交换的读数'},
        {id:'rmp',target:'rmp',label:'ACTIVE',state:r?.active?'on':'off',
          detail:r?.active?band+r.active+' · 生效':empty}
      ],
      note:'调谐只改待用窗。换频后复读 ACTIVE。ACP 发射键行程不能证明实际收发，接收和音量另有短练。'
    }
  }
  const plan=r && (r.page==='F-PLN'||r.page==='TMPY F-PLN'||r.page==='DEPARTURES')
  const pending=plan && r.preview
  const blocked=pending && r.scratchpad
  return {
    question:'临时航路已经生效了吗？',
    nodes:[
      {id:'mcdu',target:'mcdu',label:'MCDU',state:!plan||s.message?'off':pending?'wait':'on',
        detail:!r?blank:s.message?s.message:!plan?r.page+' · 请看 F-PLN':r.page+' · '+(s.pendingChange||s.activePlan.sid)+
          (r.page==='DEPARTURES'?'':' · TO '+(r.preview??r.to))},
      {id:'mcdu-r6',target:'mcdu-r6',label:'INSERT*',state:pending&&!blocked?'wait':'off',
        detail:blocked?'先按 CLR 清除消息或暂存行':pending?'右六确认，左六 *ERASE 撤销':'当前未显示确认提示'},
      {id:'nd',target:'nd',label:'ND',state:r?'on':'off',
        detail:r?'实线生效 '+r.to+(r.preview?' · 虚线预览 '+r.preview:''):blank}
    ],
    note:!r?'等待 MCDU 和 ND 可读。':r.preview?'临时修改仅供预览。确认后再核对 ND 右上目标。':'核对 ND 右上目标与 F-PLN 的 TO。'
  }
}

export function modePath(s:Modes,action?:Action):Path {
  const r=modeReadings(s)
  const blank='无可读显示'
  const heading=r?.headingUnit??'HDG'
  const hidden=r?.headingWindow==='---'
  return {
    question:'推入后，NAV 已经接管横向了吗？',
    nodes:[
      {id:'fcu',target:'fcu',label:heading+' 窗',state:!r||hidden?'off':r.lateral==='NAV'?'wait':'on',
        detail:!r?blank:hidden?'--- · 无选定值显示':(heading==='TRK'?'航迹 ':'航向 ')+r.headingWindow+'°'+(r.lateral==='NAV'?' · 预选':' · 选定')},
      {id:'hdg',target:'hdg',label:'HDG 旋钮',state:action?'on':'wait',
        detail:(action?'最近'+actionName[action]+' · ':'')+'拉出选定，推入请求 NAV'},
      {id:'lateral',target:'lateral',label:'FMA 横向',state:!r?'off':r.lateralArmed?'wait':'on',
        detail:r?'上行生效 '+r.lateral+(r.lateralArmed?' · 下行 NAV 预位':' · 下行空白'):blank},
      {id:'status',target:'status',label:'FMA 右列',state:!r?'off':r.ap?'on':'wait',
        detail:r?(r.ap||'AP 未接通')+' · '+r.fd:blank}
    ],
    note:!r?'等待 FCU 与 FMA 可读。':r.lateral==='NAV'?'NAV 已生效。右列另看 AP，FD 可单独显示。':
      !r.lateralArmed?'NAV 未预位。推入请求后再读横向栏。':
      !r.ap?'AP 未接通，本片段不会自动交汇。':
      r.headingWindow!==String(s.sample.intercept)?'交汇条件未满足。本片段需 AP 跟随 '+s.sample.intercept+'°。':
      '已选交汇方向，等待 AP 跟随。上行变为 NAV 才表示截获。'
  }
}
