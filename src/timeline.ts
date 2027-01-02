import { procStatus } from './procedures'
import { guidance } from './flightPlan'
import { planStatus, directStatus } from './directTo'
import type { Input } from './session'
import { engineKeys } from './eis'
import { cdiData } from './cdi'
import { pressureLabel } from './altimeter'
import { mfdLoad, mfdStatus } from './mfdPages'
import { loadedAirport } from './pfdNearest'
import { softkeys } from './transponder'
import { capture, startIssues } from './assessment'
import { format, items, momentary } from './catalog'
import { comPair, comVolume, mhz, navPair, navVolume, navMHz, greenOil, readyPrime, readings, supplied, throttleOpen, type Control, type Panel } from './panel'

export type Moment = {at:number; title:string; detail:string; lesson:2|3|4|5; important:boolean; snapshot:Panel; startPressed?:boolean; beforeRelease?:Panel; engineChange?:boolean; ignition?:boolean; missing?:string[]}
type Drag = {id:Control; before:Panel; both?:boolean}
const yoke = (id:Control) => id==='Roll' || id==='Pitch'
const setting = (p:Panel,id:Control) => id==='NAVVolume'?navVolume(p):id==='COMVolume'?comVolume(p):p.controls[id]

export { timeLabel } from './timeLabel'

export function appendMoment(list:Moment[],at:number,before:Panel,after:Panel,input?:Input):Moment[] {
  if (input?.type==='RELEASE' && input.cause==='interruption') return list
  const a = before.controls, c = after.controls
  if (input?.type==='AFCS' || input?.type==='TRACK' || input?.type==='DISC' || input?.type==='GUIDANCE') return list // 冷舱课没有空中模式
  if (input?.type==='EIS') {
    const title=(input.screen==='mfd'?'MFD':'PFD')+' · '+engineKeys[input.key-1]
    const detail=after.eis[input.screen]==='system'?'Fuel Calc':'发动机常规栏'
    return [...list,{at,title,detail,lesson:5,important:false,snapshot:after}]
  }
  if (input?.type==='CRS' || input?.type==='PFD' && before.navSource!==after.navSource) {
    const {source,feedback}=cdiData(after)
    const title=input.type==='CRS'?'CRS 归中':'PFD · CDI'
    const detail=source+' · '+(after.navSource?format('Course',c.Course)+' · ':'')+feedback
    return [...list,{at,title,detail,lesson:5,important:false,snapshot:after}]
  }
  if (input?.type==='PFD' || input?.type==='HDG') {
    const title=input.type==='HDG'?'HDG 同步':'PFD · '+softkeys[before.altimeter.menu ?? before.xpdr.page][input.key-1]
    const detail=input.type==='HDG'?format('Heading',c.Heading):pressureLabel(after)
    return [...list,{at,title,detail,lesson:5,important:false,snapshot:after}]
  }
  if (input?.type==='FMS') {
    if (before.proc[input.screen] || after.proc[input.screen]) {
      const title=(input.screen==='mfd'?'MFD':'PFD')+' · PROC '+(input.action==='proc'?'':input.action.toUpperCase())
      const detail=after.proc[input.screen]?procStatus(after,input.screen):after.plan[input.screen]?planStatus(after,input.screen):'关闭程序 · '+guidance(after).status
      return [...list,{at,title,detail,lesson:5,important:false,snapshot:after}]
    }
    if (before.direct!==after.direct && !before.plan[input.screen]) {
      const draft=after.direct[input.screen]
      const title=(input.screen==='mfd'?'MFD':'PFD')+' · D→ '+(input.action==='direct'?'':input.action.toUpperCase())
      const detail=(draft?directStatus(draft)+' · 当前引导 ':'')+guidance(after).status
      return [...list,{at,title,detail,lesson:5,important:false,snapshot:after}]
    }
    if (before.plan!==after.plan) {
      const title=(input.screen==='mfd'?'MFD':'PFD')+' · FPL '+(input.action==='fpl'?'':input.action==='actLeg'?'ACT Leg':input.action.toUpperCase())
      const detail=after.plan[input.screen]?planStatus(after,input.screen):'关闭计划 · '+guidance(after).status
      return [...list,{at,title,detail,lesson:5,important:false,snapshot:after}]
    }
    if (input.screen==='mfd') {
      const source=mfdLoad(before,after,input)
      const title=source?source.id+' 装入 COM'+source.radio+(source.standby?' 待用':' 现用'):'MFD · '+input.action.toUpperCase()
      return [...list,{at,title,detail:source?mhz(source.frequency)+' MHz':mfdStatus(after.mfdPage),lesson:5,important:false,snapshot:after}]
    }
    const airport=loadedAirport(before,after,input)
    const title=airport?airport.id+' 装入 COM'+after.com.selected+' 待用':'PFD · '+input.action.toUpperCase()
    const detail=airport?mhz(airport.frequency)+' MHz':after.nearest.list?.info?'机场资料':after.nearest.list?'最近机场':'关闭最近机场'
    return [...list,{at,title,detail,lesson:5,important:false,snapshot:after}]
  }
  if (input?.type==='XPDR' || before.xpdr.code!==after.xpdr.code) {
    const {code,mode,draft}=after.xpdr
    const action=input?.type==='XPDR'?softkeys[before.xpdr.page][input.key-1]:'代码生效'
    list=[...list,{at,title:'XPDR '+action,detail:code+' '+mode+(draft?' · 编辑 '+draft:''),lesson:5,important:false,snapshot:after}]
    // 定时生效时继续记录同一拍的点火等机况变化。
    if (input?.type==='XPDR') return list
  }
  if (input?.type==='NAV' || input?.type==='SET' && input.id==='NAV') {
    const title=input.type==='SET' ? '调谐待用' : {push:'选台',swap:'交换频率',inner:'调小数',outer:'调整数',id:'切换识别音'}[input.action]
    const [active,standby]=navPair(after)
    return [...list,{at,title:'NAV'+after.nav.selected+' '+title,detail:'待用 '+navMHz(standby)+'，现用 '+navMHz(active)+'。',lesson:5,important:false,snapshot:after}]
  }
  if (input?.type==='COM' || input?.type==='SET' && input.id==='COM') {
    const title=input.type==='SET' ? '调谐待用' : {push:'选台',swap:'交换频率',inner:'调小数',outer:'调整数'}[input.action]
    const [active,standby]=comPair(after)
    return [...list,{at,title:'COM'+after.com.selected+' '+title,detail:'现用 '+mhz(active)+'，待用 '+mhz(standby)+'。',lesson:5,important:false,snapshot:after}]
  }
  // 合并拖动时，档位与读数都从同一个起点算起。保留中间的供油等关键转折。
  let drag:Drag|undefined
  const last:(Moment & {drag?:Drag})|undefined = list.at(-1)
  if (input?.type==='SET' && items[input.id].scale && setting(before,input.id)!==setting(after,input.id)) {
    if (last?.drag && !last.important && at-last.at<=4 &&
        (last.drag.id===input.id || yoke(last.drag.id) && yoke(input.id))) {
      drag=last.drag.id===input.id ? last.drag : {...last.drag,both:true}
      list=list.slice(0,-1)
    } else drag={id:input.id,before}
  }
  const origin = drag?.before ?? before
  const old = readings(origin), r = readings(after)
  const notes:string[] = []
  let missing:string[]|undefined
  let title = '', lesson:Moment['lesson'] = 2, important = false
  function mark(label:string,course:Moment['lesson'],...detail:string[]) {
    if (title) notes.push(label)
    else { title=label; lesson=course }
    important = true
    notes.push(...detail)
  }
  function explainCranking() {
    if (!c.FuelShutoff) notes.push('燃油切断阀关闭，需打开油路')
    else if (!supplied(c) && after.prime<readyPrime) notes.push('预注不足，混合比也未供油')
    if (!throttleOpen(c)) notes.push('油门开度不足，需略微推开')
  }

  // 复用判读题的屏幕选择与舍入规则。自检时机内仍有电压，但仪表还不能读。
  const value = (row:number) => capture(after,r.mfd==='on' ? 'mfd' : 'display',row,at).value
  function change(row:number) {
    if (r.rpm===null) return '仪表读数不可用'
    const previous = capture(origin,old.mfd==='on' ? 'mfd' : 'display',row,at).value
    const current = value(row)
    return old.rpm===null || previous===current ? current : previous+' → '+current
  }

  if (input) {
    const ids:Control[] = input.type==='RELEASE' ? (Object.keys(a) as Control[]).filter(id=>a[id]!==c[id])
      : drag?.both ? ['Roll','Pitch'] : [input.id]
    if (input.type==='RELEASE' && last?.drag?.both && !last.important && ids.length && ids.every(yoke)) {
      return [...list.slice(0,-1),{at,title:last.title,detail:last.detail+'松开驾驶盘，两轴归中。',
        lesson:last.lesson,important:false,snapshot:after}]
    }
    if (drag?.both) title='拖动驾驶盘 AILERON · ELEVATOR'
    for (const id of ids) {
      if (!drag?.both && setting(before,id)===setting(after,id)) continue
      const {name,mark:label} = items[id]
      const hold = (id==='Key' && c.Key===4) || (id==='Standby' && r.testLamp) || momentary(id)
      const released = input.type==='RELEASE' || (id==='PttL' || id==='PttR') && !c[id]
      const action = released ? '松开' : hold ? '按住' : ''
      if (id==='NAVVolume' || id==='COMVolume') {
        title=(id==='NAVVolume'?'NAV'+after.nav.selected:'COM'+after.com.selected)+' '+name
        lesson=5
      } else if (!title) title = action+name+' '+label
      const display=(p:Panel)=>id==='Baro'?pressureLabel(p):format(id,setting(p,id))
      notes.push((ids.length>1 ? name+' ' : '')+display(origin)+' → '+display(after))
      if (['Bat','Alt','Standby','Beacon'].includes(id)) lesson=3
      if (['Key','FuelPump','Throttle','Mixture'].includes(id)) lesson=4
      if (id==='Bus1' || id==='Bus2') lesson=5
      if (id==='Standby' && old.testLamp!==r.testLamp) notes.push(r.testLamp ? 'TEST 灯亮起' : 'TEST 灯熄灭')
      if (id==='Alt' && a.Bat!==c.Bat) notes.push('BAT 联动接通')
      if (id==='Bat' && a.Alt!==c.Alt) notes.push('ALT 联动断开')
      if (id==='Key' && c.Key===4 && !c.Bat) notes.push('BAT 未接通，起动机无法带转')
      if (id==='Key' && a.Key===4) {
        if (!r.steady) notes.push(change(170))
        if (after.engine==='stopped') {
          const prior = list.at(-2)
          if (!c.Bat) notes.push('BAT 未接通，起动机无法带转')
          else if (prior && prior.snapshot.controls.Key!==4 && list.at(-1)?.at===at) notes.push('还未带转就离开了 START')
          else notes.push('离开 START 时发动机处于停转状态')
        } else if (after.engine==='cranking') {
          notes.push('离开 START 时只有起动机带转')
          explainCranking()
        } else if (after.engine==='firing' || after.engine==='running') {
          if (!c.FuelShutoff) notes.push('燃油切断阀已关闭，供油中断')
          else if (!supplied(c)) notes.push(after.flareTicks>0 ? '预注只能短暂维持点火，需推入混合比供油' : '混合比未维持供油')
          else if (!r.steady) notes.push('继续观察转速能否维持')
        }
      }
      if (id==='Mixture' && supplied(a)!==supplied(c)) {
        notes.push(supplied(c) ? '混合比已推入供油位' : '混合比切断供油')
        important=true
      }
      if (id==='FuelPump' && c.FuelPump && !c.Bat) notes.push('BAT 未接通，电泵没有电源')
      if (['Bat','Standby','Bus1','Bus2'].includes(id) || (id==='Key' && (a.Key===4 || c.Key===4))) important=true
    }
  }

  const pages = (['pfd','mfd'] as const).filter(page=>old[page]!==r[page])
  for (const page of pages) {
    const main = page==='pfd', name = main ? '主屏' : '副屏', course = main ? 3 : 5
    mark(name+(r[page]==='off' ? '断电' : r[page]==='boot' ? '开始自检' : '自检完成'),course)
  }
  if (pages.some(page=>r[page]==='off'))
    notes.push(r.rpm===null ? '仪表读数不可用' : '另一块屏幕仍能显示发动机数据')
  if (pages.some(page=>r[page]==='on')) {
    notes.push(value(170),value(366))
    if (after.engine==='stopped') notes.push('发动机未运转，点火并松开钥匙后还要看转速能否维持')
  }
  if (r.flow!==null && old.flow!==null && r.flow!==old.flow) notes.push('FFLOW '+change(281))
  if (before.prime<readyPrime && after.prime>=readyPrime) mark('预注完成',4,change(281))
  if (before.engine!==after.engine) {
    if (after.engine==='cranking') {
      mark('起动机带转',4,change(170))
      explainCranking()
    }
    if (after.engine==='firing') mark('发动机点火',4,change(170))
    if (after.engine==='running') mark('发动机开始运转',4,change(170),'还要确认松手后转速能否维持')
    if (before.engine!=='firing' && before.engine!=='running' && (after.engine==='firing' || after.engine==='running')) {
      // 点火会消耗预注量。只核对这次点火前的机况，不用交卷时的开关倒推。
      missing = startIssues(before,after)
      if (missing.length) notes.push('点火前'+missing.join('，'))
    }
    if (after.engine==='coasting') mark('转速回落',4,change(170),
      before.engine==='cranking' ? '起动机退出，发动机未能自行运转' : !c.Key ? '钥匙已回到 OFF' :
        !c.FuelShutoff ? '燃油切断阀已关闭' : '混合比未维持供油')
    if (after.engine==='stopped') mark('发动机停转',4,change(170),
      after.prime<readyPrime ? '停稳后检查油路和油门，重新预注再试' : '检查油路和油门后再试')
  }
  if (r.oil!==null && old.oil!==null && greenOil(old.oil)!==greenOil(r.oil))
    mark(greenOil(r.oil) ? '滑油压力进入绿色区' : '滑油压力离开绿色区',5,change(366))
  if (r.rpm!==null && (old.rpm===null || r.mainVolts!==old.mainVolts || r.amps!==old.amps || r.standbyAmps!==old.standbyAmps)) {
    const source = r.charging ? '发电机供电，主电池充电' : r.amps===null ? '备用电池放电' : '主电池放电'
    if (old.charging!==r.charging) mark(r.charging ? '发电机开始供电' : '发电机停止供电',5)
    const volts = old.rpm===null || old.mainVolts!==r.mainVolts ? 'VOLTS '+change(604)+'，' : ''
    notes.push(volts+'AMPS '+change(680)+'，'+source)
  }
  const steady=r.steady && c.Key!==4 && (!old.steady || a.Key===4)
  if (steady) {
    mark('发动机稳定运转',5,change(170))
    if (r.oil!==null) notes.push(value(366))
  }
  if (!title) return list
  const moment:Moment & {drag?:Drag} = {at,title,detail:notes.join('。')+'。',lesson,important,snapshot:after}
  if (a.Key!==4 && c.Key===4) moment.startPressed=true
  if (a.Key===4 && c.Key!==4) moment.beforeRelease=before
  if (steady || before.engine!==after.engine) moment.engineChange=true
  if (drag) moment.drag=drag
  if (missing) moment.ignition=true
  if (missing?.length) moment.missing=missing
  return [...list,moment]
}

// 同一计时刻也能先松手再按下，按事件次序分开两次尝试。
function lastStart(events:Moment[]) {
  const start=events.map(m=>m.startPressed).lastIndexOf(true)
  return start<0 ? [] : events.slice(start)
}

const startRpm=(p:Panel)=>capture(p,readings(p).mfd==='on'?'mfd':'display',170,0)

export function startReading(p:Panel) {
  const speed=startRpm(p)
  if (!speed.row) return speed.value
  const oil=capture(p,speed.screen,366,0)
  return speed.value+' · '+(oil.row?oil.value:'油压不可读')
}

// 本次启动的关键帧只取自时间线，当前读数取自核对时的座舱。
export function startReview(events:Moment[],p:Panel) {
  const attempt=lastStart(events)
  if (!attempt.length) return
  const missing=attempt.filter(m=>m.missing).at(-1)
  const combustion=attempt.filter(m=>m.ignition || m.snapshot.engine==='cranking')
  const following=attempt.filter(m=>m.beforeRelease || m.engineChange && m.snapshot.controls.Key!==4)
  const release=following.find(m=>m.beforeRelease)
  const coast=following.find(m=>m.snapshot.engine==='coasting')
  const stable=following.find(m=>readings(m.snapshot).steady)
  const stop=following.find(m=>m.snapshot.engine==='stopped')
  const frames=following.filter(m=>m===release || m===coast || m===stable || m===stop)

  const now=startRpm(p)
  let summary:string
  if (!now.row) summary=now.value+'，无法确认当前转速。'
  else if (p.controls.Key===4) summary='钥匙还在 START，尚不能确认松手后能否维持运转。'
  else if (readings(p).steady) summary='发动机保持运转，转速已稳定在 '+now.value+
    (p.controls.Key===3?'。':'，但钥匙在 '+format('Key',p.controls.Key)+' 档，未回到 BOTH。')
  else if (p.engine==='firing' || p.engine==='running') summary='目前显示 '+now.value+'，转速尚未稳定。'
  else if (stable) {
    const first=startRpm(stable.snapshot)
    summary='发动机曾稳定'+(first.row?'在 '+first.value:'运转')+(p.engine==='stopped'?'，随后停转。':'，现在转速正在回落。')
  } else if (combustion.at(-1)?.ignition) {
    summary=p.engine==='stopped'?'本次曾点火，转速回落后停转，没能维持运转。':'本次曾点火，转速正在回落。'
    const c=coast?.snapshot.controls
    if (c?.Key===3 && c.FuelShutoff && c.Mixture===0)
      summary+='回落时混合比在切断位，复核推入红杆的时机。'
  } else if (combustion.some(m=>m.ignition)) {
    summary='本次曾点火，随后又靠起动机带转'+(p.engine==='stopped'?'，最终停转。':'。')
  } else if (combustion.length) summary='本次只有起动机带转，未记录到点火。'
  else summary='本次未见带转或点火记录。'

  const result=stable ?? stop
  const pair=release?.beforeRelease && {
    release,result,before:startReading(release.beforeRelease),after:result?startReading(result.snapshot):'未记录到稳定或停转时刻',
    conclusion:summary,stopped:result?.snapshot.engine==='stopped'
  }
  return {summary,frames,pair,missing}
}

export function releaseReview(events:Moment[]) {
  const last=events.at(-1)
  return last && startReview(events,last.snapshot)?.pair
}
