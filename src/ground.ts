import { isPilotScene, type PilotScene } from './autopilot'
import { pilotRead, pilotStep, pilotTransition } from './autopilotGround'
import { isProcScene } from './procedures'
import { closeProc, procReadRow, procStep, procTransition } from './proceduresGround'
import { isLegScene } from './activeLeg'
import { legReadRow, legStep, legTransition } from './activeLegGround'
import { isPlanScene } from './flightPlan'
import { closePlan, planReadRow, planStep, planTransition } from './flightPlanGround'
import { isWaypointScene } from './waypoint'
import { waypointStep, waypointTransition } from './waypointGround'
import { isDirectScene } from './directTo'
import { closeDirect, navigationBlocker, directRead, directStep, directTransition } from './directToGround'
import { isEisScene } from './eis'
import { eisBack, eisStep, eisTransition } from './eisGround'
import { isCdiScene } from './cdi'
import { cdiRead, cdiStep, cdiTransition } from './cdiGround'
import { isAltimeterScene } from './altimeter'
import { altimeterRead, altimeterStep, altimeterTransition } from './altimeterGround'
import { capture, invalidate, type Pick, type Screen } from './assessment'
import { details, devices, explain, type Device } from './guide'
import { radioRead, radioStep, radioTransition } from './radioGround'
import { nearestRead, nearestStep, nearestTransition } from './nearestGround'
import { mfdStep, mfdTransition } from './mfdGround'
import { isMfdScene, isAvionicsScene, isRadioScene, isEngineScene, readings, type Command, type Control, type Ground, type Panel } from './panel'
import { configurationStep, configurationTransition, type ConfigurationPhase } from './configurationGround'
import { lightStep, lightTransition } from './lightGround'
import { engineStep, engineTransition, type EngineStop } from './engineGround'

export const groundScenes:Record<Ground,string> = {
  proc:'程序辨认','proc-alt':'程序辨认 · B 组',
  leg:'恢复航段','leg-alt':'恢复航段 · B 组',
  fpl:'飞行计划','fpl-alt':'飞行计划 · B 组',
  waypoint:'输入航点','waypoint-alt':'输入航点 · B 组',
  direct:'列表直飞','direct-alt':'列表直飞 · B 组',
  eis:'发动机与油量','eis-alt':'发动机与油量 · B 组',
  cdi:'导航源','cdi-alt':'导航源 · B 组',
  altimeter:'气压与高度','altimeter-alt':'气压与高度 · B 组',
  nearest:'左屏查频','nearest-alt':'左屏查频 · B 组',
  map:'右屏与地图','map-alt':'右屏与地图 · B 组','map-start':'右屏启动',
  xpdr:'XPDR 应答机',nav:'NAV 识别',monitor:'监听与发话',transmit:'改用 COM2',
  com1:'COM1 单台',com2:'COM2 双台','com1-alt':'COM1 单台 · B 组','com2-alt':'COM2 双台 · B 组',
  'mfd-off':'右屏黑了',
  'mfd-boot':'右屏正在自检',
  standby:'单屏备份',
  'dry-start':'只带转，没点着',
  'primed-start':'预注后启动',
  'fuel-cut':'运转中断油',
  magnetos:'单磁电机对照',
  shutdown:'正常关车',
  lights:'灯光与空速管加温',
  configuration:'地面构型检查'
}

export type GroundRound = {
  scene:Ground | PilotScene
  discPhase?:'manual'|'confirmed'
  fdTrial?:'off'|'cycled'
  picks:Pick[]
  procPhase?:'departure'|'arrival'|'preview'|'loaded'|'active'
  procSide?:Screen
  legConfirm?:Partial<Record<Screen,boolean>>
  legPhase?:'diverted'|'closed'|'restored'|'kept'|'activated'
  planPhase?:'inserted'|'kept'|'done'
  directPhase?:'previewed'|'guided'|'exited'|'canceled'
  directSide?:Screen
  directReopened?:Partial<Record<Screen,boolean>>
  courseAction?:'turned'|'centered'
  headingSynced?:boolean
  frequency?:'loaded'|'swapped'
  mapPhase?:'zoomed'|'centered'|'done'
  navFind?:0|1|2
  message?:string
  restored?:boolean
  stop?:EngineStop
  earlyCut?:string
  dryObserved?:boolean
  primeObserved?:boolean
  phase?:ConfigurationPhase
}

export type GroundStep = {
  title:string
  help:string
  complete?:boolean
  target?:Device
  screen?:Screen
  row?:number
}

export function groundStep(round:GroundRound,p:Panel):GroundStep {
  const {scene,picks,restored}=round
  if (isPilotScene(scene)) return pilotStep(scene,round,p)
  if (!isProcScene(scene) && (p.proc.display || p.proc.mfd)) return closeProc(p.proc.display?'display':'mfd')
  if (!isProcScene(scene) && !isLegScene(scene) && !isPlanScene(scene) && (p.plan.display || p.plan.mfd)) return closePlan(p.plan.display?'display':'mfd')
  if (isProcScene(scene) || isLegScene(scene) || isDirectScene(scene) || isWaypointScene(scene) || isPlanScene(scene)) {
    if (p.eis.mfd!=='home') return eisBack('mfd')
    if (p.eis.display!=='home') return eisBack('display')
    if (isProcScene(scene)) return navigationBlocker(p) ?? procStep(scene,round,p)
    if (p.plan.approach) return {title:'恢复本组初值',help:'程序组只读。点「重新开始」清除进近，恢复本组计划和引导。'}
    if (isDirectScene(scene) && p.plan.leg!==null) return {title:'恢复无计划初值',help:'本题取消直飞后应无引导。点「重新开始」清除额外计划，或在 FPL 中删除多余点。'}
    return navigationBlocker(p) ?? (isLegScene(scene)?legStep(scene,round,p):isPlanScene(scene)?planStep(scene,round,p):isWaypointScene(scene)?waypointStep(scene,round,p):directStep(scene,round,p))
  }
  if (p.direct.display || p.direct.mfd) return closeDirect(p.direct.display?'display':'mfd')
  if (isEisScene(scene)) return eisStep(round,p)
  if (p.eis.display!=='home' && (isAvionicsScene(scene) || isRadioScene(scene))) return eisBack('display')
  if (p.eis.mfd!=='home' && isMfdScene(scene)) return eisBack('mfd')
  if (isCdiScene(scene)) return cdiStep(scene,round,p)
  if (isAltimeterScene(scene)) return altimeterStep(scene,round,p)
  if (isMfdScene(scene)) return mfdStep(scene,round,p)
  if (isAvionicsScene(scene)) return nearestStep(scene,round,p)
  if (isRadioScene(scene)) return radioStep(scene,round,p)
  if (scene==='configuration') return configurationStep(round,p)
  if (scene==='lights') return lightStep(round,p)
  if (isEngineScene(scene)) return engineStep(round,p)
  const c=p.controls, r=readings(p)
  const operate=(id:Control,title:string,help:string)=>({title,help,target:explain(id)})
  const read=(screen:Screen,row:number,title:string,help:string)=>({
    screen,row,title,help,target:{...details.find(d=>d.readout===row)!,view:screen}
  })
  const boot={title:'等右屏完成自检',help:'出现 SYSTEM SELF TEST 时右屏已有电。等地图出现，先从左屏看发动机栏。',target:devices[9]}
  const dual=scene==='mfd-boot'
  const reserve=scene==='standby' && !restored
  if (p.engine!=='stopped' || c.Key) return {title:'回到停机示例',help:'本题只比较停机时的电路。点上方重新开始，恢复固定起点。'}
  if (r.testLamp) return operate('Standby','松开 TEST','绿灯只示范档位，不检查电池容量。松手回到 OFF。')
  if (reserve && c.Standby!==1) return operate('Standby','接通备用电池','在 MASTER 上方将 STBY BATT 拨到 ARM，给必要母线供电。')
  if (reserve || !c.Bat) {
    if (c.Bus1 || c.Bus2) return operate(c.Bus1?'Bus1':'Bus2','先关两路航电','切换主电源前，先把两片白色 AVIONICS 开关都拨到 OFF。')
    if (reserve && c.Bat) return operate('Bat','先单看备用供电','保持 ARM，关闭红色 MASTER 的 BAT，等左屏就绪后重新取证。')
    if (!reserve) return operate('Bat','恢复主电池供电','白色航电开关需要上游电源。先接通红色 MASTER 右半片 BAT。')
  }
  if (r.pfd!=='on') return {title:'等左屏完成自检',help:'已供电，读数还不可用。等左屏出现姿态和刻度。',target:devices[4]}
  if (reserve) {
    if (!picks.length) return read('display',604,'左屏靠谁供电？','在左屏发动机栏下部点 VOLTS。比较主母线 M 和必要母线 E。')
    if (picks.length===1) return read('display',680,'核对备用电池电流','M 的横线表示没有示例值。点下一行 AMPS，看备用电池 S 的正负。')
    return operate('Bat','接回主电源','E 有电压，S 为负，备用电池正在放电。保持 ARM，接通红色 BAT。')
  }
  if (r.mfd==='boot') return boot
  if (!c.Bus1) return operate('Bus1','接通 BUS 1','左屏还有必要母线供电。接通白色左片，恢复前部与主屏风扇供电。')
  if (!c.Bus2) return operate('Bus2','让右屏获得电力','左屏有电，右屏和第二组电台无电。找到白色 AVIONICS 右半片，接通 BUS 2。')
  if (dual && !restored) {
    if (!c.Backup) return operate('Backup','比较两块屏幕','右屏已就绪。按两屏之间的红色 DISPLAY BACKUP 键，让两屏同时显示发动机栏。')
    if (!picks.length) return read('display',170,'先查左屏转速','点左屏左上方的 RPM 表。指针和数字都可见时，零才是有效读数。')
    if (picks.length===1) return read('mfd',170,'再查右屏转速','点右屏同一位置的 RPM 表，核对两处读数。')
    return operate('Backup','恢复常规双屏','两处转速一致。再按一次 DISPLAY BACKUP，核对右屏恢复地图。')
  }
  if (c.Backup) return operate('Backup','退出手动备份','两屏都已就绪。按音频面板下方的红键恢复右屏地图。')
  if (scene==='mfd-off') {
    if (!picks.length) return read('mfd',604,'确认仪表换到右屏','地图左侧找到发动机栏，点下方 VOLTS。核对 M 与 E 两列。')
    if (picks.length===1) return read('mfd',680,'检查电流方向','点 VOLTS 下方的 AMPS。左列 M 是主电池，右列 S 是备用电池。')
  }
  return {title:'双屏已恢复',help:scene==='mfd-off'?'两条母线有电压，主电池电流为负。停机时用的是主电池。':
    dual?'手动备份能重复显示发动机栏。右屏自检时，左屏会自动保留这一栏。':'主电池已接手，备用电池待命。右屏需要主电源和 BUS 2，单靠 ARM 点不亮。'}
}

export function groundRead(round:GroundRound,p:Panel,screen:Screen,row:number,at:number):GroundRound {
  if (isPilotScene(round.scene)) return pilotRead(round.scene,round,p,screen,row,at)
  if (isProcScene(round.scene)) return directRead(round,p,procReadRow(round.scene,round,p),screen,row,at)
  if (p.plan.approach && (isLegScene(round.scene) || isPlanScene(round.scene))) return round
  if (isLegScene(round.scene)) return directRead(round,p,legReadRow(round.scene,round,p),screen,row,at)
  if (isPlanScene(round.scene)) return directRead(round,p,planReadRow(round,p),screen,row,at)
  const step=groundStep(round,p)
  if (isDirectScene(round.scene) || isWaypointScene(round.scene)) return directRead(round,p,step.row,screen,row,at)
  if (isCdiScene(round.scene)) return cdiRead(round,p,step,screen,row,at)
  if (isAltimeterScene(round.scene)) return altimeterRead(round,p,step,screen,row,at)
  if (isAvionicsScene(round.scene) && !isEisScene(round.scene)) return nearestRead(round,p,step,screen,row,at)
  if (isRadioScene(round.scene)) return radioRead(round,p,step,screen,row,at)
  if (!step.screen) return round
  const pick=capture(p,screen,row,at)
  if (step.screen!==screen || step.row!==pick.row)
    return {...round,message:!pick.row && pick.value!=='位置已记录' ? pick.value+'，暂时不能读表。' : '表位不符，按「找位置」查看目标。'}
  const next={...round,picks:[...round.picks,pick],message:undefined}
  if (round.scene==='dry-start' && round.stop==='dry' && row===170) next.dryObserved=true
  return next
}

// 只有在当前两份证据仍有效时，紧随其后的恢复动作才能完成比较。复电不能复用旧读数。
export function groundTransition(round:GroundRound,before:Panel,after:Panel,input?:Command):GroundRound {
  const {scene,picks}=round
  if (isPilotScene(scene)) return pilotTransition(round,before,after,input)
  if (isProcScene(scene)) return procTransition(scene,round,before,after,input)
  if (after.plan.approach && (isLegScene(scene) || isPlanScene(scene) || isDirectScene(scene) || isWaypointScene(scene))) return {scene,picks:[]}
  if (isLegScene(scene)) return legTransition(scene,round,before,after,input)
  if (isPlanScene(scene)) return planTransition(scene,round,before,after,input)
  if ((isWaypointScene(scene) || isDirectScene(scene)) && input?.type==='FMS' && before.plan[input.screen]?.activate==='confirm' && input.action==='ent')
    return {scene,picks:[]}
  if (isWaypointScene(scene)) return waypointTransition(scene,round,before,after,input)
  if (isDirectScene(scene)) return directTransition(scene,round,before,after,input)
  if (isEisScene(scene)) return eisTransition(round,before,after)
  if (isCdiScene(scene)) return cdiTransition(round,before,after,input)
  if (isAltimeterScene(scene)) return altimeterTransition(scene,round,before,after,input)
  if (isMfdScene(scene)) return mfdTransition(scene,round,before,after,input)
  if (isAvionicsScene(scene)) return nearestTransition(scene,round,before,after,input)
  if (isRadioScene(scene)) return radioTransition(scene,round,before,after,input)
  if (scene==='configuration') return configurationTransition(round,before,after)
  if (scene==='lights') return lightTransition(round,before,after)
  if (isEngineScene(scene)) return engineTransition(round,before,after)
  const a=before.controls,c=after.controls
  if (round.restored && (!c.Bat || (scene==='mfd-boot' && (!c.Bus2 || c.Backup)) ||
      (scene==='standby' && c.Standby!==1))) return {scene,picks:[],message:'供电或显示改变，请重新比较。'}
  if (picks.length===2 && (scene==='standby' && !a.Bat && c.Bat && !c.Bus1 && !c.Bus2 ||
      scene==='mfd-boot' && a.Backup && !c.Backup && c.Bus1))
    return {scene,picks:[],restored:true}
  const topic=scene==='mfd-boot'?'engine':'power'
  if (picks.length && (invalidate({[topic]:{picks}},before,after)[topic]?.stale || c.Key))
    return {scene,picks:[],message:'读数已过期，请重新取证。'}
  if (round.message && a!==c)
    return {...round,message:undefined}
  return round
}
