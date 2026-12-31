import { altimeterData } from './altimeter'
import { powerDirection } from './autopilot'
import { capture, captureCom, captureMode, captureNavigation, type Screen } from './assessment'
import { captureAltitude } from './altimeterGround'
import { captureCdi } from './cdiGround'
import type { DiagnosticId } from './courseRoutes'
import { guidance } from './flightPlan'
import { instrumentData } from './instrumentData'
import { electrical, readings, type Panel } from './panel'
export { diagnosticIds } from './courseRoutes'

type Target=number|'Bus2'|'Bat'|'Listen2'
type Evidence={target:Target;screen?:Screen;label:string;value:string;at:number}
export type DiagnosticRound={
  id:DiagnosticId
  before:Evidence[]
  after:Evidence[]
  missed?:boolean
  captured?:boolean
  message?:string
  guided?:boolean
  hint?:boolean
}

export function newDiagnostic(id:DiagnosticId):DiagnosticRound {
  return {id,before:[],after:[]}
}

const power={after:[604],task:'核对右屏与供电。双屏就绪后，在右屏复读母线电压。'}
const radio={after:[3,'Listen2' as const]}
const listenTask='用 COM2 加听 120.825。保留 COM1 两栏频率和 MIC 1 发话选择，两台机内音量都要高于零。'
const volumeHint='若误换上排，先选 COM1，恢复现用 118.300、待用 121.700。青框不在要调的行才按 COM 小旋钮切换。静音时用 VOL 恢复该台音量。'
const route={before:[20,18,30],after:[18,30,31],task:'核对活动航段、导航源和横向模式。让 AP 跟随 SIMA → SIMC，再读来源、横向和 AP 栏。'}
const altitude={after:[16,32,33]}
export const diagnostics:Record<DiagnosticId,{before:Target[];after:Target[];task:string;help:string}>={
  'mfd-a':{...power,before:['Bat','Bus2',0],help:'点右屏黑色屏面。指认红色 MASTER 的 BAT 和白色 AVIONICS 的 BUS 2，核对上游电源后接通 BUS 2。等右屏自检结束，点地图左下 VOLTS。'},
  'mfd-b':{...power,before:[37,'Bus2'],help:'点右屏中央的 SYSTEM SELF TEST 字样，再指认白色 AVIONICS 右片 BUS 2。保持供电，等地图出现后点左下 VOLTS。'},
  'com2-a':{...radio,before:[4,'Listen2'],task:listenTask+'复读现用频率和监听或接收指示。',help:'点右上角下排右侧待用值，指认音频板第二排右键 COM 2。如目标仍在待用，确认青框在下排再短按 COM ↔。已现用就不交换。再点下排左侧现用值和旁边的 RX。'+volumeHint},
  'com2-b':{...radio,before:[3,'Listen2'],task:listenTask+'复读现用频率和监听指示。',help:'点右上角下排左侧现用值，指认音频板第二排右键 COM 2。RX 只是收到信号。仅灯灭时点 COM 2 加听，再指认亮灯的键并复读现用值。'+volumeHint},
  'route-a':{...route,help:'点顶栏航段、罗盘右侧来源与左上绿色 HDG。来源不是 GPS 时用左屏下沿 CDI 切到 GPS。未跟随也未预位才按屏框 NAV。复读来源、绿色横向模式与中央 AP。'},
  'route-b':{...route,help:'点顶栏航段、罗盘右侧 GPS 与左上绿色 HDG。未跟随也未预位才按屏框 NAV。白色 GPS 只表示预位。确认绿色 GPS，复读来源、横向与中央 AP。'},
  'altitude-a':{...altitude,before:[16,32,33],task:'核对预选、纵向和预位。保持 AP 接通，以 VS +300 FPM 爬向 4000 ft，再读三栏。',help:'点高度带上方青色预选、绿色 PIT 和白色 ALTS。预位不会发出爬升指令。未进入 VS 才按 VS。用 NOSE + 或 − 调到 +300 FPM，复读预选、VS 和 ALTS。'},
  'altitude-b':{...altitude,before:[16,32],task:'核对预选和纵向。保持 AP 接通，以 VS −300 FPM 降向 4000 ft，再读预选、纵向和预位。',help:'点高度带上方青色预选和绿色 ALT 的保持参考。ALT 仍保持 4200 ft。未进入 VS 才按 VS。用 NOSE − 或 + 调到 −300 FPM，复读预选、VS 和 ALTS。'}
}

export function evidence(p:Panel,target:Target,screen:Screen,at:number):Evidence|undefined {
  const {power,mfd,pfd}=readings(p)
  const item=(label:string,value:string)=>({target,at,label,value})
  if (target==='Listen2') return power.audio?item('COM 2 监听',p.controls.Listen2?'亮':'灭'):undefined
  if (target==='Bat' || target==='Bus2') return item(target==='Bat'?'BAT':'BUS 2',p.controls[target]?'ON':'OFF')
  if (target===0 && screen==='mfd' && mfd==='off') return {...item('MFD','黑屏'),screen}
  if (target===37 && screen==='mfd' && mfd==='boot') return {...item('MFD','SYSTEM SELF TEST'),screen}
  if ((screen==='mfd'?mfd:pfd)!=='on') return
  if (target===20 && screen==='mfd') return {...item('GPS',guidance(p).status),screen}
  if (target===1 || target===3) {
    const d=instrumentData(p)
    const value=target===1?d.comActive:d.com2Active
    if (value) return {...item(target===1?'COM1 现用':'COM2 现用',value),screen}
    return
  }
  const pick=target===604?screen==='mfd' && capture(p,screen,target,at):
    captureCom(p,screen,target,at) ?? captureCdi(p,screen,target,at) ??
    captureMode(p,screen,target,at) ?? captureAltitude(p,screen,target,at) ?? captureNavigation(p,screen,target,at)
  if (pick && pick.row===target) return {...pick,target}
}

// 初态证据和纠正后证据分开。中间操作可以走不同路径，最终仍要看机型的实际模式。
function condition(id:DiagnosticId,p:Panel) {
  const {controls:c,com,afcs:a}=p
  const {audio,mfd,pfd,backup}=readings(p)
  if (id==='mfd-a' || id==='mfd-b') {
    const supply=c.Bat && c.Bus1 && pfd==='on' && !c.Backup && p.engine==='stopped'
    return {initial:supply && (id==='mfd-a'?!c.Bus2:c.Bus2),fixed:supply && mfd==='on'}
  }
  if (id==='com2-a' || id==='com2-b') {
    const available=!backup && !audio.tx && c.Mic1 && com.volume2>0
    const initial=available && (id==='com2-a'?com.active2===123450 && com.standby2===120825 && c.Listen2:
      com.active2===120825 && !c.Listen2)
    return {initial,fixed:available && audio.source===2 && audio.volume>0 && c.COMVolume>0 && com.active1===118300 && c.COM===121700}
  }
  if (!a?.ap || backup || p.engine!=='running') return {initial:false,fixed:false}
  if (id==='route-a' || id==='route-b') {
    const {from,target}=guidance(p)
    const leg=from?.id==='SIMA' && target?.id==='SIMC'
    return {initial:leg && p.navSource===(id==='route-a'?1:0) && a.lateral==='HDG' && !a.track?.mode,
      fixed:leg && !p.navSource && a.lateral==='GPS' && a.track?.mode==='NAV'}
  }
  const up=id==='altitude-a'
  const direction=up?1:-1
  const moving=powerDirection(c.Throttle,a.ias)===direction && Math.sign(c.Altitude-altimeterData(p).indicated)===direction
  return {initial:c.Altitude===4000 && (up?a.vertical==='PIT':a.vertical==='ALT' && a.reference===4200),
    fixed:moving && c.Altitude===4000 && a.vertical==='VS' && a.reference===(up?300:-300)}
}

export function diagnosticPhase(round:DiagnosticRound,p:Panel) {
  const {id,before,after}=round
  if (round.missed) return 'missed'
  if (round.captured) return 'done'
  const {initial,fixed}=condition(id,p)
  if (before.length<diagnostics[id].before.length) return initial?'check':'retry'
  if (!fixed) return id.startsWith('mfd') && readings(p).mfd==='boot'?'wait':'correct'
  return after.length===diagnostics[id].after.length?'done':'read'
}

export function diagnosticTransition(round:DiagnosticRound,before:Panel,after:Panel):DiagnosticRound {
  const {id}=round
  if (round.missed) return round
  if (id==='mfd-b' && (!after.controls.Bus2 || !after.controls.Bat ||
      readings(after).mfd!=='boot' && !round.before.some(e=>e.target===37)))
    return {...round,before:[],after:[],missed:true,message:undefined}
  if (!round.before.length) return round
  if (after.afcs && !readings(after).pilotReady)
    return {...round,before:[],after:[],captured:false,message:'供电中断。恢复题设后重新初查，或选「重新开始」。'}
  // 已经完成 VS 复读后自然进入截获，保留当时的对照。漏读者不可用 ALTS 补交 VS。
  if (id.startsWith('altitude') && after.afcs?.ap && after.engine==='running' &&
      after.controls.Altitude===4000 && after.afcs.reference===4000 && !readings(after).backup &&
      (after.afcs.vertical==='ALTS' || after.afcs.vertical==='ALT')) {
    if (round.captured) return round
    if (after.afcs.vertical==='ALTS' && before.afcs?.vertical==='VS' && diagnosticPhase(round,before)==='done')
      return {...round,captured:true}
  }
  const state=condition(id,after)
  const checked=round.before.length===diagnostics[id].before.length
  const changed=(entries:Evidence[])=>entries.some(e=>evidence(after,e.target,e.screen ?? 'display',e.at)?.value!==e.value)
  if (!checked && (!state.initial || changed(round.before.filter(e=>e.target!==37))) ||
      checked && id==='mfd-a' && (!after.controls.Bat || electrical(before.controls).av2 && !electrical(after.controls).av2))
    return {...round,before:[],after:[],message:'现场已变化，请重新取证。'}
  if (round.captured || round.after.length && (!state.fixed || changed(round.after)))
    return {...round,captured:false,after:[],message:'读数已过期，请在恢复后复读。'}
  return round
}

export function diagnosticRead(round:DiagnosticRound,p:Panel,target:Target,screen:Screen,at:number):DiagnosticRound {
  const phase=diagnosticPhase(round,p)
  if (phase!=='check' && phase!=='read') return round
  const key=phase==='check'?'before':'after'
  const entries=round[key]
  const alternate=key==='after' && round.id==='com2-a'
  const slot=(t:Target)=>alternate && t===13?'Listen2':t
  const pick=evidence(p,target,screen,at)
  if (!pick || !diagnostics[round.id][key].includes(slot(target)))
    return {...round,message:'这里没有本次所需的可见读数。'}
  if (entries.some(e=>slot(e.target)===slot(target))) return {...round,message:'本项已读，请核对其他位置。'}
  return {...round,[key]:[...entries,pick],message:undefined}
}
