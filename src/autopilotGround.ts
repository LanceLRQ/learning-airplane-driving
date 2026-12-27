import { captureMode, type Screen } from './assessment'
import { altimeterData, altitudeWindows, bearing, headingWindows, pressureOffset } from './altimeter'
import { captureAltitude } from './altimeterGround'
import { closeDirect } from './directToGround'
import { closePlan } from './flightPlanGround'
import { closeProc } from './proceduresGround'
import { boundPressureAltitude, isClimbScene, isHoldScene, powerDirection, type ClimbScene, modeCenter, modeY, visibleModes, type HoldScene, type PilotScene } from './autopilot'
import { details, explain } from './guide'
import type { GroundRound, GroundStep } from './ground'
import { readings, type Command, type Panel } from './panel'

const key=(mark:string,title:string,help:string)=>({title,help,target:details.find(d=>!d.controls && d.mark===mark)})
const goals={hold:{heading:8,altitude:4700},'hold-alt':{heading:352,altitude:3300}}

export function pilotTask(scene:PilotScene) {
  if (isClimbScene(scene)) return (scene==='climb'?'VS +500 fpm 爬升':'FLC 107 kt 下降')+'至 4000 ft。手调油门。依次点读纵向绿字和预位白字，截获后再读两栏，最后点保持模式和稳定后的指示高度。错过可重新开始。'
  if (isHoldScene(scene)) {
    const {heading,altitude}=goals[scene]
    return '保持 AP 接通。同步后设 '+bearing(heading)+'，点预选航向。选 HDG，点横向模式、到达后的航向。预选 '+altitude+' ft 并点读。按 ALT，点指示高度和纵向模式。'
  }
  return '在左屏点读横向、AP 栏和纵向。'+(scene==='pilot'?'单独关、开 FD，再接通 AP。':'断开 AP，再单独关、开 FD。')+'重新点读三栏。'
}

export function pilotStep(scene:PilotScene,round:GroundRound,p:Panel):GroundStep {
  const {pfd,backup}=readings(p)
  if (pfd==='off') return {title:'恢复左屏供电',help:'无电时不能判断模式。先接通 BAT。',target:explain('Bat')}
  if (pfd==='boot') return {title:'等左屏完成自检',help:'出现姿态仪后再核对模式栏。'}
  if (isHoldScene(scene) || isClimbScene(scene)) {
    if (p.proc.display) return closeProc('display')
    if (p.plan.display) return closePlan('display')
    if (p.direct.display) return closeDirect('display')
    return isClimbScene(scene)?climbStep(scene,round,p,backup):holdStep(scene,round,p,backup)
  }
  const {ap,fd,lateral,vertical}=p.afcs!
  const n=round.picks.length
  const disconnect=key('AP','断开自动驾驶','按左框 HDG 旋钮下方的 AP。断开后中央变空白，指引仍在。接通时按 FD 无法关闭指引。')
  if (n>=3 && round.fdTrial!=='cycled') {
    if (ap) return disconnect
    if (fd) return key('FD','单独关闭飞行指引','中央空白，仍由你操纵。按 AP 右侧的 FD，观察品红指引杆和模式栏。')
  }
  if (!fd) return key('FD','打开飞行指引','按 FD 恢复指引杆和两轴模式。中央仍为空白时，自动驾驶没有接管。')
  const needAp=n<3?scene==='pilot-alt':scene==='pilot'
  if (needAp!==ap) return ap?disconnect:key('AP','接通自动驾驶','按左框 AP，检查中央是否出现绿色 AP。品红指引杆只给姿态参考。')
  if (n===6) return {complete:true,title:'指引与接通完成',help:ap?'中央绿色 AP 表示自动驾驶已接通。再按 AP 可断开，指引仍在。':'中央空白，操纵交还给你。两轴模式和指引杆仍可见。'}
  const current=round.picks.slice(n<3?0:3)
  const cell=visibleModes(vertical).find(c=>!current.some(pick=>pick.row===c.row))!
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
  if (isHoldScene(scene) || isClimbScene(scene)) {
    if (screen!==step.screen || step.row!==row)
      return {...round,message:'位置不符。请分清青色预选、白色实测和顶部绿色模式。'}
    const window=headingWindows.find(w=>w.row===row)
    const pick=window?{screen,row,at,label:window.label,value:bearing(row===34?p.controls.Heading:p.afcs!.heading)}:
      captureAltitude(p,screen,row,at) ?? captureMode(p,screen,row,at)
    return pick?{...round,message:undefined,picks:[...round.picks,pick]}:round
  }
  const pick=captureMode(p,screen,row,at)
  if (!pick || row===33) return {...round,message:row===33?'白字是预位，请点绿色生效模式。':'请点左屏 GPS 下方的模式栏。'}
  if (round.picks.slice(round.picks.length<3?0:3).some(item=>item.row===row))
    return {...round,message:'本次已读过这一栏，请核对其他栏。'}
  return {...round,message:undefined,picks:[...round.picks,pick]}
}

export function pilotTransition(round:GroundRound,before:Panel,after:Panel,input?:Command):GroundRound {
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
    if (readings(after).pfd!=='on') return {scene:round.scene,picks:[]}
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
  if (readings(after).pfd!=='on') return {scene:round.scene,picks:[],message:'供电中断，恢复后请重新读回。'}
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
  const vertical=p.afcs!.vertical
  return function read(row:number,title:string,help:string):GroundStep {
    const cell=headingWindows.find(w=>w.row===row) ?? visibleModes(vertical).find(w=>w.row===row)
    const x=cell?modeCenter(backup)+cell.x:896
    const y=cell?'y' in cell?cell.y:modeY:altitudeWindows.find(w=>w.row===row)!.y
    return {title,help,row,screen:'display',target:{no:'05',name:title,mark:title,view:'display',note:'',
      point:[(x-512)*211/1024,(384-y)*158/768-100,-619]}}
  }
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
    if (vertical!==mode) return key(mode,up?'选择 VS 爬升':'选择 FLC 下降',up?'目标 4000 ft。按左框倒数第二排 VS，先看垂直速度参考，单位是英尺每分。':'目标 4000 ft。按左框倒数第二排 FLC，先看空速参考，单位是节。')
    if (reference!==goal) {
      const nose=up===(goal>reference)?'NOSE +':'NOSE −'
      return key(nose,up?'设 +500 fpm':'设 107 kt','当前 '+reference+(up?' fpm。NOSE + 加 100，− 减 100。':' kt。NOSE + 减 1，− 加 1。')+'按底排 '+nose+'。')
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
      '黑色油门当前 '+Math.round(c.Throttle*100)+'%。'+(up?'向上':'向下')+'拖至 '+usual*100+'%。':
      up?'此时需要将黑色油门推到底（100%）。':'此时需要将黑色油门收到最小（0%）。'
    return {title:up?'推入油门':'收小油门',target:explain('Throttle'),
      help:action+(vertical==='FLC'?'FLC 不会自动收油。':'')+'也可用「发动机」分区的油门滑块。'}
  }
  return {title:vertical==='ALTS'?'观察转入保持':'观察高度变化',target:read(15,'指示高度','').target,help:'回到 G1000，看白色高度接近 4000 ft。'+(vertical==='ALTS'?'等待绿色 ALT。':'等 ALTS 变绿，可暂停观察。')}
}
