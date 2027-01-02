import { bearing, headingWindows } from './altimeter'
import { modeText, visibleModes } from './autopilot'
import { firstPlanRow, guidance, planRowLabel, planRows, visiblePlanList } from './flightPlan'
import { visibleRoute } from './mfdPages'
import { eisWindows } from './eis'
import { instrumentData } from './instrumentData'
import { greenOil, lowVoltage, oilBand, readyPrime, readings, supplied, type Panel } from './panel'

export type Topic = 'engine'|'oil'|'power'
export const topics:Topic[] = ['engine','oil','power']
export type Screen = 'display'|'mfd'
export type Checks = { tested:boolean; primed:boolean; startReady:boolean }
export const emptyChecks:Checks = { tested:false,primed:false,startReady:false }
export type Pick = { screen:Screen; row:number; at:number; label:string; value:string }
export type Answer = { picks:Pick[]; choice?:string; stale?:boolean }
export type Answers = Partial<Record<Topic,Answer>>
export type Finding = { title:string; ok:boolean; detail:string; lesson:1|2|3|4|5; topic?:Topic; explanation?:string }
export type Verdict = { passed:boolean; findings:Finding[] }

const unavailable='读数不可用'
export const questions:Record<Topic,{title:string; prompt:string; options:string[]}> = {
  engine:{title:'发动机',prompt:'发动机现在怎样运转？',options:['未运转','仅带转','持续运转',unavailable]},
  oil:{title:'滑油压力',prompt:'滑油压力建立了吗？',options:['压力未建立','压力在绿色区',unavailable]},
  power:{title:'供电',prompt:'谁在供电？主电池在充电吗？',options:['电池供电','发电机供电，主电池充电',unavailable]}
}

// 点火会消耗预注量。用消耗前的油量和点火时的实际档位判断，后补的动作不改写历史。
export function startIssues(before:Panel,after:Panel):string[] {
  const c = after.controls
  return [
    before.prime<readyPrime && '预注未完成', !c.ParkBrake && '停车刹车未锁定',
    c.FuelSelector!==0 && '选油器未在 BOTH', !c.FuelShutoff && '燃油切断阀关闭',
    !c.Bat && 'BAT 未接通', !c.Alt && 'ALT 未接通', !c.Beacon && 'BCN 未打开',
    c.Bus1 && 'BUS 1 未关闭', c.Bus2 && 'BUS 2 未关闭', c.FuelPump && '电泵未关闭'
  ].filter(item=>typeof item==='string')
}

export function observe(checks:Checks, before:Panel, after:Panel):Checks {
  const tested = checks.tested || readings(after).testLamp
  const primed = checks.primed || (after.prime>before.prime && after.prime>=readyPrime)
  const ignition = before.engine!=='firing' && before.engine!=='running' &&
    (after.engine==='firing' || after.engine==='running')
  const startReady = ignition ? !startIssues(before,after).length : checks.startReady
  if (tested===checks.tested && primed===checks.primed && startReady===checks.startReady) return checks
  return {tested,primed,startReady}
}

// 只取屏上当前可见的数字或 RX 标志，不从机型底层读出被 VOL 遮住的频率。
export function captureCom(p:Panel,screen:Screen,row:number,at:number):Pick|undefined {
  const d=instrumentData(p)
  const page=screen==='display'?d.pfd:d.mfd
  if (page==='off' || page==='boot') return
  const standby=row===2?d.com:row===4?d.com2:''
  if (standby && !standby.startsWith('VOL'))
    return {screen,row,at,label:'COM'+(row/2)+' 待用',value:standby}
  const signal=row===12?d.signal1:row===13?d.signal2:''
  if (signal==='RX')
    return {screen,row,at,label:'COM'+(row-11)+' 接收',value:(row===12?d.comActive:d.com2Active)+' RX'}
}

export function captureMode(p:Panel,screen:Screen,row:number,at:number):Pick|undefined {
  if (screen!=='display') return
  const heading=headingWindows.find(w=>w.row===row)
  if (heading && p.afcs && readings(p).pfd==='on' && !p.proc.display && !p.plan.display && !p.direct.display)
    return {screen,row,at,label:heading.label,value:bearing(row===34?p.controls.Heading:p.afcs.heading)}
  const {modes}=instrumentData(p)
  if (!modes) return
  const cell=visibleModes(modes).find(cell=>cell.row===row)
  if (cell?.field==='ap' && modes.warning) {
    if (modes.warning==='dark') return
    return {screen,row,at,label:cell.label,value:modes.warning==='amber'?'琥珀 AP':'红白 AP'}
  }
  if (cell) return {screen,row,at,label:cell.label,value:modeText(modes,cell.field) || '空白'}
}

export function captureNavigation(p:Panel,screen:Screen,row:number,at:number):Pick|undefined {
  if (readings(p).backup) return
  const {target:active,status,from}=guidance(p)
  if (screen==='display' && row===20) return {screen,row,at,label:'GPS',value:status}
  const w=visiblePlanList(p.plan[screen])
  if (w && row>=22 && row<28) {
    const index=firstPlanRow(w)+row-22
    const point=planRows(p.plan)[index]
    if (point) return {screen,row,at,label:planRowLabel(p.plan,index),value:point.id}
  }
  if (screen==='mfd' && row===21 && active && visibleRoute(p))
    return {screen,row,at,label:'地图',value:(from?.id ?? 'SIMA')+' → '+active.id}
}

export function capture(p:Panel, screen:Screen, row:number, at:number):Pick {
  const d = instrumentData(p)
  const page = screen==='display' ? d.pfd : screen==='mfd' ? d.mfd : undefined
  const e = d.eis
  const pick = (label:string,value:string):Pick => ({screen,row,at,label,value})
  if (e && d.eisVisible[screen] && eisWindows(p.eis[screen]).some(w=>w.row===row)) {
    switch (row) {
      case 170: return pick('RPM',Math.round(e.rpm/10)*10+' RPM')
      case 281: return pick('FFLOW · GPH',e.flow.toFixed(1)+' GPH')
      case 366: return pick(p.eis[screen]==='system'?'Oil PSI':'OIL PRES · PSI',e.oil.toFixed(0)+' PSI'+
        (e.oil<=oilBand.low || e.oil>=oilBand.high ? '（红色）' : ''))
      case 418: if (e.oilTemp!==null) return pick('OIL TEMP',e.oilTemp+' °F'); break
      case 442: if (e.egt!==null) return pick('EGT',e.egt+' °F'); break
      case 498: if (e.left!==null) return pick('FUEL QTY L',e.left+' GAL'); break
      case 499: if (e.right!==null) return pick('FUEL QTY R',e.right+' GAL'); break
      case 532: if (e.hours!==null) return pick('ENG HRS',e.hours.toFixed(1)+' HRS'); break
      case 396: if (e.used!==null) return pick('GAL Used',e.used.toFixed(1)+' GAL'); break
      case 430: if (e.remaining!==null) return pick('GAL REM',e.remaining+' GAL'); break
      case 604: {
        const low = [e.mainVolts,e.essentialVolts].some(lowVoltage)
        return pick('M BUS E · VOLTS','M '+(e.mainVolts?.toFixed(1) ?? '—')+
          ' / E '+(e.essentialVolts?.toFixed(1) ?? '—')+' V'+(low ? '（红色低压）' : ''))
      }
      case 680: {
        const amps = (n:number|null)=>n===null ? '—' : (n>0 ? '+' : '')+n
        return pick('M BATT S · AMPS','M '+amps(e.amps)+' / S '+amps(e.standbyAmps)+' A')
      }
    }
  }
  return {screen,row:0,at,label:screen==='display' ? 'PFD' : 'MFD',
    value:page==='off' ? '屏幕未通电' : page==='boot' ? '屏幕自检中' : '位置已记录'}
}

function matches(p:Panel, pick:Pick) {
  const current = capture(p,pick.screen,pick.row,pick.at)
  return current.row===pick.row && current.label===pick.label && current.value===pick.value
}

export function pickedFuelFlow(p:Panel,answer?:Answer) {
  if (!answer || answer.stale || answer.choice===unavailable || answer.picks.length!==1) return false
  const [pick]=answer.picks
  return pick.row===281 && matches(p,pick)
}

export function invalidate(answers:Answers, before:Panel, after:Panel):Answers {
  const a = before.controls, b = after.controls
  const old = readings(before), now = readings(after)
  // 切断点火或供油后，下一拍才会看到指针回落。
  const live = before.engine==='running' || before.engine==='firing'
  const interrupted = live && ((a.Key===0)!==(b.Key===0) || supplied(a)!==supplied(b) || a.FuelShutoff!==b.FuelShutoff)
  const changed = {
    engine:before.engine!==after.engine || before.rpm!==after.rpm || old.steady!==now.steady ||
      (live && (a.Key!==b.Key || a.Throttle!==b.Throttle)),
    oil:before.oil!==after.oil,
    power:old.power.av1!==now.power.av1 || old.power.av2!==now.power.av2 || old.charging!==now.charging || old.mainVolts!==now.mainVolts ||
      old.essentialVolts!==now.essentialVolts || old.amps!==now.amps || old.standbyAmps!==now.standbyAmps
  }
  let result = answers
  for (const topic of topics) {
    const answer = answers[topic]
    if (!answer?.picks.length || answer.stale) continue
    if (interrupted || changed[topic] || answer.picks.some(pick=>!matches(after,pick)))
      result = {...result,[topic]:{...answer,stale:true}}
  }
  return result
}

export function assess(p:Panel, checks:Checks, answers:Answers):Verdict {
  const c = p.controls, r = readings(p)
  const steady = r.rpm!==null && p.engine==='running' && r.steady && c.Key===3 && supplied(c)
  const green = greenOil(p.oil)
  const charging = r.charging && r.amps!==null && r.amps>0
  const findings:Finding[] = []
  function check(lesson:Finding['lesson'],title:string,yes:string,...issues:(string|false)[]) {
    const problem = issues.filter(Boolean).join('，')
    findings.push({lesson,title,ok:!problem,detail:(problem || yes)+'。'})
  }
  check(2,'停车与油路','停车刹车已锁定，选油器在 BOTH，油路通畅',
    !c.ParkBrake && '停车刹车未锁定',c.FuelSelector!==0 && '选油器未在 BOTH',!c.FuelShutoff && '燃油切断阀已关闭')
  check(3,'备用电源','已观察网页 TEST 灯并拨到 ARM，灯只反映拨杆位置',
    !checks.tested && '未观察到 TEST 灯亮起',c.Standby!==1 && '备用电源未在 ARM')
  check(3,'主开关与信标','BAT、ALT 和 BCN 已接通',
    !c.Bat && 'BAT 未接通',!c.Alt && 'ALT 未接通',!c.Beacon && '防撞信标 BCN 未打开')
  check(4,'冷车预注','本题冷机起点已完成预注',!checks.primed && '预注未完成。停机时打开电泵并推入混合比，观察 FFLOW')
  check(4,'点火准备','本次点火前已完成预注和开关检查',
    !checks.startReady && '未记录到准备齐全的点火。停机后重新预注，锁定停车刹车，选 BOTH 并打开油路，接通 BAT、ALT 和 BCN，关闭两路航电和电泵')
  check(4,'供油与点火','供油已维持，电泵已关，钥匙在 BOTH',
    !supplied(c) && '供油中断，请检查混合比和油路',!!c.FuelPump && '电泵未关闭',c.Key!==3 && '钥匙未回到 BOTH')
  check(5,'持续运转','松手后转速已稳定',!steady && '松开钥匙后观察 RPM，确认转速能稳定维持')
  check(5,'滑油压力范围','滑油压力在绿色范围内',r.oil===null ? 'OIL PRES 不可见' : !green && '滑油压力尚未进入绿色范围')
  check(5,'发电状态','发电机供电，主电池电流为正',r.rpm===null || r.amps===null ?
    '主电池电流不可见，暂时无法确认充电状态' : !charging && '尚未充电，请核对 ALT、母线电压与主电池电流方向')
  check(5,'航电与显示','两路航电已接通，双屏就绪',!c.Bus1 && 'BUS 1 未接通',!c.Bus2 && 'BUS 2 未接通',
    r.pfd!=='on' && '主屏未就绪',r.mfd!=='on' && '副屏未就绪')

  const expected = {
    engine:steady ? '持续运转' : p.engine==='stopped' ? '未运转' : p.engine==='cranking' ? '仅带转' : undefined,
    oil:green ? '压力在绿色区' : p.oil===0 ? '压力未建立' : undefined,
    power:charging ? '发电机供电，主电池充电' : (r.amps ?? r.standbyAmps ?? 0)<0 ? '电池供电' : undefined
  }
  const rows = {engine:[170],oil:[366],power:[604,680]}
  const look = {engine:'松手后的 RPM',oil:'OIL PRES 指针与绿色区',power:'VOLTS 两列电压和 AMPS 电流方向'}
  const d = instrumentData(p)
  const screen = d.mfd==='map' || d.mfd==='startup' || d.mfd==='backup' ? 'mfd' : 'display'
  const value = (row:number) => capture(p,screen,row,0).value
  const oil = capture(p,answers.oil?.picks[0]?.screen ?? screen,366,0)
  // 交卷时的解释只描述屏幕能支持的结论。等待中的指针不能代替稳定读数。
  const explanation = {
    engine:value(170)+'。'+(steady ? '松开钥匙后转速仍稳定，发动机能持续运转。' :
      p.engine==='stopped' ? '转速为零，发动机未运转。' :
      p.engine==='cranking' ? '起动机仍在带转，还不能确认持续运转。' : '还要观察松开钥匙后转速能否维持。'),
    oil:!oil.row ? '当前屏幕看不到油压表。请在常规发动机栏取样。' :
      oil.label==='Oil PSI' ? 'Oil PSI '+oil.value+'。System 页只显示数值，按 Back 返回常规栏核对 OIL PRES 色区。' :
      'OIL PRES '+oil.value+'。'+(green ? '指针在绿色区，滑油压力已建立。' :
      p.oil===0 ? '压力未建立。' : '指针尚未进入绿色区。'),
    power:'VOLTS '+value(604)+'，AMPS '+value(680)+'。'+(charging ?
      '主电池 M 为正，发电机正给主电池充电。备用电池的充放电情况另读 S。' :
      r.amps!==null && r.amps<0 ? '主电池 M 电流为负，正在放电。' :
      r.standbyAmps!==null && r.standbyAmps<0 ? '备用电池 S 电流为负，正在放电。' : '暂时无法确认主电池充电。')
  }
  for (const topic of topics) {
    const answer = answers[topic]
    const wanted = rows[topic]
    let reason = ''
    if (!answer?.picks.length) reason = '还未选择仪表'
    else if (answer.stale) reason = '先前的读数已过期'
    else if (!d.eis && answer.choice===unavailable)
      reason = '已正确识别读数不可用，还需要启动后的证据'
    else if (answer.picks.length!==wanted.length || wanted.some(row=>!answer.picks.some(p=>p.row===row)))
      reason = '所选仪表不对或不完整'
    else if (answer.picks.some(pick=>!matches(p,pick))) reason = '当前屏幕或读数与记录不符'
    else if (topic==='oil' && oil.label==='Oil PSI') reason = 'System 页只有油压数值，按 Back 返回常规栏'
    else if (!answer.choice) reason = '还未选择结论'
    else if (!expected[topic]) reason = '当前读数还不能支持结论'
    else if (answer.choice!==expected[topic]) reason = '结论与读数不符'
    findings.push({lesson:5,title:questions[topic].title,topic,ok:!reason,
      explanation:d.eis ? explanation[topic] : '交卷时仪表读数不可用。等屏幕完成自检，再看'+look[topic]+'。',
      detail:reason ? reason+'，请核对'+look[topic]+'。' : '读数支持「'+expected[topic]+'」。'})
  }
  return {passed:findings.every(f=>f.ok),findings}
}
