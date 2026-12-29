import { captureMode, type Screen } from './assessment'
import { altimeterData, altitudeWindows, bearing, headingWindows, pressureOffset } from './altimeter'
import { captureAltitude } from './altimeterGround'
import { captureCdi } from './cdiGround'
import { cdiWindows, cdiX } from './cdi'
import { guidance } from './flightPlan'
import { eisBack } from './eisGround'
import { closeDirect, navigationBlocker, navigationKey, top } from './directToGround'
import { closePlan } from './flightPlanGround'
import { closeProc } from './proceduresGround'
import { isDisconnectScene, flightModes, isTrackScene, boundPressureAltitude, isClimbScene, isHoldScene, powerDirection, type ClimbScene, modeCenter, modeY, visibleModes, type HoldScene, type PilotScene } from './autopilot'
import { details, explain } from './guide'
import type { GroundRound, GroundStep } from './ground'
import { readings, type Command, type Panel } from './panel'

const key=(mark:string,title:string,help:string)=>({title,help,target:details.find(d=>!d.controls && d.mark===mark)})
const goals={hold:{heading:8,altitude:4700},'hold-alt':{heading:352,altitude:3300}}

export function pilotTask(scene:PilotScene) {
  if (isDisconnectScene(scene)) return scene==='disconnect'?
    '用 AP DISC 断开，再按一次确认闪烁。依次点读左屏中央 AP 栏和横向模式。错过可重新接通再练。':
    '选「指引失效」，点读左屏中央告警，确认后排除故障。重新接通，点读中央状态。'
  if (isTrackScene(scene)) return scene==='track'?
    '点读错源，切回并点读 GPS。偏差 1.5 格时按 NAV，点横向绿字、白字。选 0.5 格，再点横向绿字。':
    '点读装入目标，激活后点读首点和导航源。按 APR，点横向、纵向绿字和白色预位。选「路径在上」，点 FAF 航段。选「到达路径」，点纵向绿字。'
  if (isClimbScene(scene)) return (scene==='climb'?'VS +500 fpm 爬升':'FLC 107 kt 下降')+'至 4000 ft。手调油门。依次点读纵向绿字和预位白字，截获后再读两栏，最后点保持模式和稳定后的指示高度。错过可重新开始。'
  if (isHoldScene(scene)) {
    const {heading,altitude}=goals[scene]
    return '保持 AP 接通。同步后设 '+bearing(heading)+'，点预选航向。选 HDG，点横向模式、到达后的航向。预选 '+altitude+' ft 并点读。按 ALT，点指示高度和纵向模式。'
  }
  return '在左屏点读横向、AP 栏和纵向。'+(scene==='pilot'?'单独关、开 FD，再接通 AP。':'断开 AP，再单独关、开 FD。')+'重新点读三栏。'
}

export function pilotPowerStep(p:Panel):GroundStep|undefined {
  const {power,pfd}=readings(p)
  if (!power.main) return {title:'恢复主电源',help:'本题需要 BAT 和 BUS 2。接通 BAT，仅靠备用电池点亮左屏无法练习 AP。',target:explain('Bat')}
  if (!power.autopilot) return {title:'恢复 BUS 2 供电',help:'接通白色 AVIONICS 右片 BUS 2，再按题设选择模式并重新点读。复电后 AP 保持断开。',target:explain('Bus2')}
  if (pfd!=='on') return {title:'等左屏完成自检',help:'出现姿态仪后，按题设选择模式并重新点读。'}
}

export function pilotStep(scene:PilotScene,round:GroundRound,p:Panel):GroundStep {
  const blocked=pilotPowerStep(p)
  if (blocked) return blocked
  const {backup}=readings(p)
  if (isDisconnectScene(scene)) return disconnectStep(round,p,backup)
  if (isTrackScene(scene)) return trackStep(round,p)
  if (isHoldScene(scene) || isClimbScene(scene)) {
    if (p.proc.display) return closeProc('display')
    if (p.plan.display) return closePlan('display')
    if (p.direct.display) return closeDirect('display')
    return isClimbScene(scene)?climbStep(scene,round,p,backup):holdStep(scene,round,p,backup)
  }
  const {ap,fd,lateral,vertical}=p.afcs!
  const n=round.picks.length
  const disconnect=key('AP','断开自动驾驶','在有 AP 键组的屏框按 AP，回左屏读模式。断开后琥珀 AP 短暂闪烁，指引仍在。接通时按 FD 无法关闭指引。')
  if (n>=3 && round.fdTrial!=='cycled') {
    if (ap) return disconnect
    if (fd) return key('FD','单独关闭飞行指引','已由你操纵。按 AP 右侧的 FD，观察品红指引杆和模式栏。')
  }
  if (!fd) return key('FD','打开飞行指引','按 FD 恢复指引杆和两轴模式。只有中央绿色 AP 表示自动驾驶接通。')
  const needAp=n<3?scene==='pilot-alt':scene==='pilot'
  if (needAp!==ap) return ap?disconnect:key('AP','接通自动驾驶','在有 AP 键组的屏框按 AP，检查左屏中央是否出现绿色 AP。品红指引杆只给姿态参考。')
  if (p.afcs?.alert) return key('AP DISC','确认断开提示','按左握把红键或等琥珀 AP 消隐，再核对中央空白。')
  if (n===6) return {complete:true,title:'指引与接通完成',help:ap?'中央绿色 AP 表示自动驾驶已接通。再按 AP 可断开，指引仍在。':'中央空白，操纵交还给你。两轴模式和指引杆仍可见。'}
  const current=round.picks.slice(n<3?0:3)
  const cell=visibleModes(flightModes(p.afcs)!).find(c=>!current.some(pick=>pick.row===c.row))!
  const x=modeCenter(backup)+cell.x
  return {
    screen:'display',row:cell.row,title:'点读'+cell.label+(cell.row===31?'':'模式'),
    help:cell.row===30?(lateral==='HDG'?'点模式栏左区绿色 HDG，表示跟随预选航向。':'左屏顶部 GPS 下方是模式栏。点左区绿色 ROL，表示保持滚转。'):
      cell.row===31?'点两条竖线之间。空白表示手动操纵，绿色 AP 表示自动驾驶接通。指引杆本身不能证明接管。':
      vertical==='ALT'?'点右区绿色 ALT，核对保持参考。':'点右区绿色 PIT，表示保持俯仰。白色 ALTS 只表示高度截获已预位。',
    target:{no:'05',name:cell.label,view:'display',mark:cell.label,note:'',point:[(x-512)*211/1024,(384-modeY)*158/768-100,-619]}
  }
}

export function pilotRead(scene:PilotScene,round:GroundRound,p:Panel,screen:Screen,row:number,at:number):GroundRound {
  const step=pilotStep(scene,round,p)
  if (!step.screen) return round
  if (isDisconnectScene(scene)) {
    if (screen!==step.screen || row!==step.row) return {...round,message:'位置不符。核对左屏模式栏的中央和左区。'}
    const pick=captureMode(p,screen,row,at)
    return pick?{...round,picks:[...round.picks,pick],message:undefined}:round
  }
  if (isTrackScene(scene)) {
    if (screen!==step.screen || row!==step.row) return {...round,message:'位置不符。请区分顶部目标、白色预位、绿色生效模式和罗盘来源。'}
    const gps=guidance(p)
    const pick=row===20?{screen,row,at,label:'活动目标',
      value:(gps.faf?'':p.plan.approach?.active?'ACT · ':'LD · ')+gps.label}:
      captureCdi(p,screen,row,at) ?? captureMode(p,screen,row,at)
    return pick?{...round,picks:[...round.picks,pick],message:undefined}:round
  }
  if (isHoldScene(scene) || isClimbScene(scene)) {
    if (screen!==step.screen || step.row!==row)
      return {...round,message:'位置不符。请分清青色预选、白色实测和顶部绿色模式。'}
    const window=headingWindows.find(w=>w.row===row)
    const pick=window?{screen,row,at,label:window.label,value:bearing(row===34?p.controls.Heading:p.afcs!.heading)}:
      captureAltitude(p,screen,row,at) ?? captureMode(p,screen,row,at)
    return pick?{...round,message:undefined,picks:[...round.picks,pick]}:round
  }
  const pick=captureMode(p,screen,row,at)
  if (!pick || ![30,31,32].includes(row)) return {...round,message:row===33?'白字是预位，请点绿色生效模式。':'请点左屏 GPS 下方的模式栏。'}
  if (round.picks.slice(round.picks.length<3?0:3).some(item=>item.row===row))
    return {...round,message:'本次已读过这一栏，请核对其他栏。'}
  return {...round,message:undefined,picks:[...round.picks,pick]}
}

export function pilotTransition(round:GroundRound,before:Panel,after:Panel,input?:Command):GroundRound {
  if (!readings(after).pilotReady)
    return readings(before).pilotReady?{scene:round.scene,picks:[]}:round
  if (isDisconnectScene(round.scene)) {
    if (!input) return round
    const {scene,picks}=round,a=before.afcs!,b=after.afcs!
    if (a.ap && !b.ap) return {scene,picks:[],discPhase:input.type==='DISC'?'manual':undefined}
    if (input.type==='DISC' && a.alert && !b.alert && (round.discPhase==='manual' || a.alert.kind==='automatic' && picks.length===1))
      return {scene,picks,discPhase:'confirmed'}
    if (scene==='disconnect' && (b.ap || !b.fd || a.lateral!==b.lateral)) return {scene,picks:[]}
    return round.message?{...round,message:undefined}:round
  }
  if (isTrackScene(round.scene)) {
    if (!input) return round
    const {scene,picks}=round,a=before.afcs!,b=after.afcs!
    if (before.plan.points!==after.plan.points || before.direct.active!==after.direct.active)
      return {scene,picks:[]}
    // 保留已完成的对照。只在原预位正常转为生效时，沿用切换前的读数。
    let keep=picks.length
    if (scene==='track') {
      if (after.navSource) keep=1
      else if (!b.ap || !b.track?.mode || b.track.dots===null || b.lateral!=='HDG' && b.lateral!=='GPS') keep=2
      else if (b.lateral==='GPS' && (picks.length<4 || a.lateral!=='GPS' && a.track?.mode!=='NAV')) keep=2
      else if (b.track.dots!==.5) keep=4
    } else if (before.plan.approach!==after.plan.approach) keep=after.plan.approach?.active?1:0
    else if (after.navSource) keep=2
    else if (!b.ap || b.track?.mode!=='APR' || b.lateral!=='GPS' || b.vertical!=='ALT' && b.vertical!=='GP') keep=3
    else if (b.vertical==='GP' && picks.length<7) keep=3
    else if (b.track.path==='before') keep=6
    return {scene,picks:picks.slice(0,keep)}
  }
  if (isClimbScene(round.scene)) {
    if (!input) return round
    const a=before.afcs!,b=after.afcs!
    if (!b.fd || a.vertical!==b.vertical || a.reference!==b.reference ||
        before.controls.Altitude!==after.controls.Altitude || before.controls.Baro!==after.controls.Baro)
      return {scene:round.scene,picks:[]}
    return round.message?{...round,message:undefined}:round
  }
  if (isHoldScene(round.scene)) {
    if (!input) return round
    const a=before.afcs!,b=after.afcs!,c=after.controls
    const picks=round.picks.filter(({row})=>{
      if (row===34) return before.controls.Heading===c.Heading
      if (row===16) return before.controls.Altitude===c.Altitude
      if (a.ap!==b.ap) return false
      if (row===30 || row===35) return a.lateral===b.lateral && before.controls.Heading===c.Heading
      return a.vertical===b.vertical && a.reference===b.reference && before.controls.Baro===c.Baro
    })
    return {...round,picks,headingSynced:round.headingSynced || input.type==='HDG' && before.controls!==c,
      message:picks.length<round.picks.length?'设定或模式已变，请补读受影响的栏位。':undefined}
  }
  if (before.afcs===after.afcs || !input) return round
  const first=round.picks.length>=3
  let fdTrial=round.fdTrial
  if (first && input?.type==='AFCS' && input.key==='FD') {
    if (!after.afcs?.fd) fdTrial='off'
    else if (fdTrial==='off') fdTrial='cycled'
  }
  const picks=round.picks.slice(0,first?3:0)
  return {...round,fdTrial,picks,message:picks.length<round.picks.length?'模式已改变，请按当前状态重新核对。':undefined}
}

function reader(p:Panel,backup:boolean) {
  return function read(row:number,title:string,help:string):GroundStep {
    const cell=headingWindows.find(w=>w.row===row) ?? visibleModes(flightModes(p.afcs)!).find(w=>w.row===row)
    const x=cell?modeCenter(backup)+cell.x:896
    const y=cell?'y' in cell?cell.y:modeY:altitudeWindows.find(w=>w.row===row)!.y
    return {title,help,row,screen:'display',target:{no:'05',name:title,mark:title,view:'display',note:'',
      point:[(x-512)*211/1024,(384-y)*158/768-100,-619]}}
  }
}

function disconnectStep(round:GroundRound,p:Panel,backup:boolean):GroundStep {
  const {ap,alert,guidanceAvailable}=p.afcs!
  const {scene,discPhase,picks}=round
  const read=reader(p,backup)
  const engage=key('AP','重新接通 AP','按屏框 AP，核对中央绿色 AP。')
  if (scene==='disconnect') {
    if (ap) return key('AP DISC','用红键断开 AP','看左屏顶部绿色 AP。点左座驾驶盘左握把的红键，观察中央和指引杆。')
    if (alert && discPhase==='manual') return key('AP DISC','再按红键确认','琥珀 AP 闪烁约 5 秒，提示音约 3 秒。再按 AP DISC 提前结束提示。')
    if (discPhase!=='confirmed') return {...engage,help:(discPhase==='manual'?'提示已自行消隐，未手动确认。':'本轮需要用驾驶盘红键断开。')+engage.help+'再按两次红键。'}
    if (!picks.length) return read(31,'点读退出后的 AP 栏','点左屏顶部两条竖线之间的空白，确认 AP 已退出。')
    if (picks.length===1) return read(30,'点读仍在的横向模式','点左区绿色模式。品红指引杆还在，操纵已交还给你。')
    return {complete:true,title:'断开与恢复完成',help:'第一次按红键断开 AP，第二次确认提示。飞行指引仍在，按屏框 AP 可以恢复接通。'}
  }
  if (alert?.kind==='automatic') {
    if (!picks.length) return read(31,'点读自动断开告警','点左屏中央红白交替的 AP。默认指引无法计算，AP 与 FD 同时退出。')
    return key('AP DISC','确认自动断开告警','红白 AP 与告警音持续到确认。按左握把 AP DISC，静音不会确认。')
  }
  if (!guidanceAvailable) return {title:'恢复指引条件',help:'确认不会排除故障。当前无法接通 AP。选课堂条件「恢复指引」，再检查模式栏。'}
  if (!ap) return {...engage,help:discPhase==='confirmed'?'条件已恢复，自动驾驶仍未接通。按屏框 AP。':'还没有读到红白 AP。按屏框 AP 重新接通，再选「指引失效」。'}
  if (!picks.length) return {title:'模拟指引失效',help:'中央绿色 AP 表示接通。选课堂条件「指引失效」，观察模式栏和品红指引杆。'}
  if (picks.length===1) return read(31,'点读恢复后的 AP 栏','点左屏中央绿色 AP，核对自动驾驶重新接通。')
  return {complete:true,title:'断开与恢复完成',help:'这次自动断开也撤去了指引。确认只结束告警，排除故障后才能重新接通。'}
}

function holdStep(scene:HoldScene,round:GroundRound,p:Panel,backup:boolean):GroundStep {
  const {ap,lateral,vertical,reference,heading}=p.afcs!,c=p.controls
  const goal=goals[scene]
  const read=reader(p,backup)
  const missing=(row:number)=>!round.picks.some(pick=>pick.row===row)
  if (!ap) return key('AP','接通自动驾驶','按 AP，确认中央出现绿色 AP。仅有指引时机头不会跟随。')
  if (!round.headingSynced) {
    if (lateral==='HDG') return key('HDG','先回到 ROL','再按一次 HDG 模式键，停止跟随。然后按旋钮同步。')
    return {title:'按 HDG 旋钮同步',help:'点左屏左框 HDG 旋钮中心，让青色游标对齐白色当前航向。顶栏仍是 ROL。',target:explain('Heading')}
  }
  if (c.Heading!==goal.heading) return {title:'转 HDG 到 '+bearing(goal.heading),target:explain('Heading'),
    help:'在 HDG 旋钮上向'+((goal.heading-c.Heading+360)%360<=180?'上':'下')+'拖。'+(lateral==='HDG'?'HDG 已生效，机头会跟随。':'观察青色游标。ROL 生效时，机头保持原向。')}
  if (missing(34)) return read(34,'点预选航向','点罗盘左侧青色 HDG 窗，核对游标目标。')
  if (lateral!=='HDG') return key('HDG','选择 HDG 模式','按 AP 下方的 HDG 键。看左屏顶部 ROL 切成 HDG，再看白字航向逐步变化。')
  if (missing(30)) return read(30,'点横向模式','点左屏顶部绿色 HDG。品红指引杆给出转向建议，青色游标表示目标。')
  if (heading!==goal.heading) return {title:'观察当前航向',help:'看罗盘正上方白字向青色目标靠近。可暂停对照两窗。'}
  if (missing(35)) return read(35,'点当前航向','点罗盘正上方的白字，核对已到达的航向。')
  const delta=goal.altitude-c.Altitude
  if (delta) {
    const outer=Math.abs(delta)>=1000,knob=explain('Altitude')!
    return {title:'预选 '+goal.altitude+' ft',help:'左下 ALT '+(outer?'外圈右缘每格 1000':'内圈每格 100')+' ft。向'+(delta>0?'上':'下')+'拖。只改预选，当前高度不变。',
      target:outer?{...knob,node:undefined,point:[-119,-180,-605]}:knob}
  }
  if (missing(16)) return read(16,'点预选高度','点右侧高度带顶部青字。它与保持参考可以不同。')
  if (vertical!=='ALT') return key('ALT','保持当前高度','按 FD 下方的 ALT 键，观察右区 PIT 改成 ALT。绿字给出按键时的保持参考。')
  if (reference!==altimeterData(p).indicated) return key('ALT','重新取保持参考','气压变化后指示值已变。按 ALT 回到 PIT，再按一次保持当前高度。')
  if (missing(15)) return read(15,'点指示高度','点高度带中间黑窗里的白字。比较顶部青字和模式栏保持参考。')
  if (missing(32)) return read(32,'点纵向模式与参考','点左屏顶部右区绿色 ALT 和英尺读数。')
  return {complete:true,title:'航向与高度保持完成',help:'HDG 跟随航向游标。ALT 保持按键时的高度，重调预选不会改变保持参考。'}
}

function climbStep(scene:ClimbScene,round:GroundRound,p:Panel,backup:boolean):GroundStep {
  const {ap,vertical,reference,ias,verticalSpeed}=p.afcs!,c=p.controls
  const up=scene==='climb',mode=up?'VS':'FLC',goal=up?500:107
  const read=reader(p,backup),n=round.picks.length
  const {indicated}=altimeterData(p)
  const missed={title:'重新观察截获',help:'本轮缺少切换前的读数。点「重新开始」，先核对绿字和白字，再调油门。截获时可暂停对照。'}
  if (!ap) return key('AP','接通自动驾驶','指引仍需自动驾驶执行。按 AP，确认顶栏中央绿色 AP。')
  if (p.engine!=='running') return {title:'检查发动机',help:'样例需要发动机运转。请重新开始，调整黑色油门，保留红色混合比。'}
  if (c.Altitude!==4000) return {title:'恢复预选 4000 ft',target:explain('Altitude'),help:'转左下 ALT 旋钮。截获中改预选会退回 PIT，保持时改预选只改青字。'}
  const offset=pressureOffset(c.Baro)
  const closest=boundPressureAltitude(c.Altitude-offset)+offset
  if (closest!==c.Altitude) return {title:'预选高度超出样例范围',
    help:'按当前气压设定，指示高度最多只能'+(closest<4000?'升':'降')+'到 '+closest+' ft。点「重新开始」恢复 29.92 inHg 和初始高度。'}
  if (vertical==='ALT') {
    if (n<4 || reference!==4000) return missed
    if (n===4) return read(32,'点保持模式','点绿色 ALT 4000 FT。参考已设为预选高度，实际高度可能还在靠近。')
    if (indicated!==4000 || verticalSpeed) return {title:'等指示高度稳定',help:'比较绿色保持参考和右侧高度带中间的白字，看垂直速度回零。'}
    if (n===5) return read(15,'点稳定后的指示高度','点高度带中间白字，核对是否已到 4000 ft。')
    return {complete:true,title:'爬降与截获完成',help:'白色 ALTS 等待截获，绿色 ALTS 正在截获，绿色 ALT 表示保持。换组比较目标单位和油门方向。'}
  }
  if (vertical==='ALTS') {
    if (n<2) return missed
    if (n===2) return read(32,'点截获模式','点绿色 ALTS 和高度参考。此时正在截获，可暂停比较白字高度。')
    if (n===3) return read(33,'点保持预位','点右端白色 ALT，保持尚未生效。')
  } else {
    if ((4000-indicated)*(up?1:-1)<=0) return missed
    if (vertical!==mode) return key(mode,up?'选择 VS 爬升':'选择 FLC 下降',up?'目标 4000 ft。按 AP 键组中的 VS，先看垂直速度参考，单位是英尺每分。':'目标 4000 ft。按 AP 键组中的 FLC，先看空速参考，单位是节。')
    if (reference!==goal) {
      const nose=up===(goal>reference)?'NOSE +':'NOSE −'
      return key(nose,up?'设 +500 fpm':'设 107 kt','当前 '+mode+' 参考 '+reference+(up?' fpm':' kt')+'。本网页按 '+nose+(nose==='NOSE +'?'（NOSE UP）':'（NOSE DN）')+'。每次核对参考值是否朝 '+goal+(up?' fpm':' kt')+' 变化。')
    }
    if (!n) return read(32,'点纵向模式与目标','点左屏顶部绿色 '+(up?'VS +500 FPM，核对垂直速度。':'FLC 107 KT，核对空速。'))
    if (n===1) return read(33,'点高度截获预位','点紧邻绿字的白色 ALTS。只有实际接近目标才会截获。')
  }
  const speed=vertical==='FLC'?reference:ias,direction=up?1:-1
  if (powerDirection(c.Throttle,speed)!==direction) {
    const limit=up?1:0,usual=up ? .95 : .6
    if (powerDirection(limit,speed)!==direction) return {title:'动力不足以爬升',
      help:'当前空速 '+ias+' kt，样例中推满油门也无法爬升。点「重新开始」恢复 105 kt，再按 VS。'}
    const action=powerDirection(usual,speed)===direction?
      '黑色油门当前 '+Math.round(c.Throttle*1000)/10+'%。'+(up?'向上':'向下')+'拖至 '+usual*100+'%。':
      up?'可将黑色油门推到底（100%）。':'可将黑色油门收到最小（0%）。'
    return {title:up?'推入油门':'收小油门',target:explain('Throttle'),
      help:action+(vertical==='FLC'?'FLC 不会自动收油。':'')+'也可用「发动机」分区的油门滑块。'}
  }
  return {title:vertical==='ALTS'?'观察转入保持':'观察高度变化',target:read(15,'指示高度','').target,help:'回到 G1000，看白色高度接近 4000 ft。'+(vertical==='ALTS'?'等待绿色 ALT。':'等 ALTS 变绿，可暂停观察。')}
}

function trackStep(round:GroundRound,p:Panel):GroundStep {
  const {plan,proc,direct,navSource}=p
  const {ap,lateral,vertical,track}=p.afcs!
  const {dots,mode,path}=track!
  const n=round.picks.length,approach=round.scene==='track-alt'
  if (p.eis.display!=='home') return eisBack('display')
  if (p.eis.mfd!=='home') return eisBack('mfd')
  const blocked=navigationBlocker(p)
  if (blocked) return blocked
  if (direct.display || direct.mfd) return closeDirect(direct.display?'display':'mfd')
  if (plan.display || plan.mfd) return closePlan(plan.display?'display':'mfd')
  if (p.nearest.list) return key('CLR','收起机场窗口','按左屏 CLR 逐层退出，露出导航源。')
  const restart={restart:true,title:'恢复本组初值',help:'点「重新开始」，从 SIMA → SIMC 对比程序和跟随模式。'}
  if (direct.active || plan.points.length!==2 || plan.points[0].id!=='SIMA' || plan.points[1].id!=='SIMC' ||
      (approach?!plan.approach?.lpv:plan.approach)) return restart
  if (proc.display || proc.mfd) {
    const side=proc.display?'display':'mfd',w=proc[side]!
    if (!plan.approach?.active && approach && n===1 && w.phase==='menu' && w.menu===0)
      return {title:'确认激活进近',help:'核对 Activate Approach，按同一屏 ENT。',target:navigationKey(side,'ENT')}
    return closeProc(side)
  }
  if (!ap) return key('AP','接通自动驾驶','按 AP，核对中央绿色 AP。')
  const read=reader(p,false)
  const source=(title:string,help:string):GroundStep=>({title,help,screen:'display',row:18,
    target:{no:'05',name:'导航源',mark:'CDI',view:'display',note:'',point:[(cdiX(false)-512)*211/1024,(384-cdiWindows[0].y)*158/768-100,-619]}})
  const gps=key('CDI','切回 GPS','按左屏首页第 6 键 CDI 循环选源。左上 NAV 旋钮调台，灯光排 NAV 控制航行灯。')
  const lost={title:'恢复 GPS 信号',help:'在课堂条件中重新选偏差，再核对横向模式。'}
  if (!approach) {
    if (!n) return navSource?source('点读当前导航源','右屏已有品红航线。点左屏罗盘右侧来源，核对它是否与航线一致。'):
      key('CDI','对照错误来源','按 CDI 切至 VOR1，比较罗盘来源和顶部 GPS 航段。')
    if (navSource) return gps
    if (dots===null) return lost
    if (n===1) return source('点读 GPS 来源','点罗盘右侧品红 GPS。下方 DOT 表示偏差格数。')
    if (n<4) {
      if (lateral!=='HDG') return key('HDG','恢复 HDG','按 HDG 模式键，先观察跟随航向时的预位。')
      if (dots!==1.5) return {title:'选偏差 1.5 格',help:'在课堂条件中切回 1.5 格，观察大偏差时的等待。'}
      if (mode!=='NAV') return key('NAV','按 NAV 预位','点 AP 键组中 HDG 下方的 NAV。观察 GPS 白字和 HDG 绿字。')
      if (n===2) return read(30,'点横向生效模式','点左区绿色 HDG。当前仍跟随所选航向。')
      return read(36,'点横向预位','点 HDG 左侧白色 GPS。等多久都不会改变本组给定的偏差。')
    }
    if (lateral!=='GPS' || dots!==.5) return {title:'选偏差 0.5 格',help:lateral==='GPS'?
      'GPS 仍在跟随。恢复 0.5 格后，重新点读绿色 GPS。':'用课堂条件把偏差缩到一格内，看白色 GPS 转为绿色。'}
    if (n===4) return read(30,'点截获后的横向模式','点左区绿色 GPS，确认已由航向切换为航线跟随。')
    return {complete:true,title:'导航截获完成',help:'有航线时仍要核对 CDI 来源和生效模式。换组比较进近的两条轴。'}
  }
  if (!n) return plan.approach?.active?restart:top('点读仅装入时的目标','LPV 12 标为 LD。点左屏顶部品红航段，确认装入后仍指向 SIMC。')
  if (!plan.approach?.active) return key('PROC','激活已装入的进近','按左屏右框 PROC，第一项是 Activate Approach。仅装入时按 APR 不会截获。')
  if (navSource) return gps
  if (dots===null) return lost
  if (n===1) return path==='before'?top('点读激活后的目标','核对 ACT，点左屏顶部 APR TULIP。引导已转向程序首点。'):
    {title:'切回进近首点',help:'在课堂条件选「首点」，比较激活和到达 FAF 时的目标。'}
  if (n===2) return source('点读进近来源','点罗盘右侧 GPS。先核对来源，再选择进近模式。')
  if (n<7 && path==='on') return {title:'先看等待条件',help:'选「路径在上」，让垂直偏差离开中心。漏读可再次按 ALT 和 APR。'}
  if (vertical!=='ALT' && vertical!=='GP') return key('ALT','恢复 ALT','按 ALT 保持当前高度，再按 APR 预位。')
  if (mode!=='APR') return key('APR','按 APR 选择进近','点 AP 键组中 NAV 下方的 APR。NAV 只选横向，APR 还可预位 GP。')
  if (lateral!=='GPS' || dots===2) return {title:'选偏差 0.5 格',help:'先截获横向，横向满偏时不能截获 GP。'}
  if (n===3) return read(30,'点进近横向模式','点左区绿色 GPS，确认横向已经截获。')
  if (n===4) return read(32,'点纵向生效模式','点右区绿色 ALT。横向已截获，纵向仍保持高度。')
  if (n===5) return read(33,'点纵向预位','点右端白色 GP。核对垂直偏差和活动点。')
  if (path==='before' || path==='invalid' || path==='susp') return {title:'选「路径在上」',
    help:(path==='before'?'尚未进入 FAF 航段。':path==='invalid'?'垂直信号无效。':'SUSP 表示暂停自动排序。')+'切换课堂条件，核对 FAF12 和品红菱形。'}
  if (n===6) return top('点读 FAF 航段','点顶部 TULIP → FAF12。右屏品红线也已切到这一段，垂直路径仍在上方。')
  if (vertical!=='GP') return {title:'选「到达路径」',help:'观察高度带左侧菱形居中和 GP 转绿。'}
  if (n===7) return read(32,'点纵向截获模式','点右区绿色 GP，确认纵向已从高度保持切换为下滑道跟随。')
  return {complete:true,title:'进近截获完成',help:'激活决定目标，APR 选择模式。横向 GPS、纵向 GP 分别确认。课堂到截获为止。'}
}
