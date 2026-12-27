import { captureMode, type Screen } from './assessment'
import { altimeterData, altitudeWindows, bearing, headingWindows } from './altimeter'
import { captureAltitude } from './altimeterGround'
import { closeDirect } from './directToGround'
import { closePlan } from './flightPlanGround'
import { closeProc } from './proceduresGround'
import { isHoldScene, modeCenter, modeY, visibleModes, type HoldScene, type PilotScene } from './autopilot'
import { details, explain } from './guide'
import type { GroundRound, GroundStep } from './ground'
import { readings, type Command, type Panel } from './panel'

const key=(mark:string,title:string,help:string)=>({title,help,target:details.find(d=>!d.controls && d.mark===mark)})
const goals={hold:{heading:8,altitude:4700},'hold-alt':{heading:352,altitude:3300}}

export function pilotTask(scene:PilotScene) {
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
  if (isHoldScene(scene)) return holdStep(scene,round,p,backup)
  const {ap,fd,lateral,altitudeRef}=p.afcs!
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
  const cell=visibleModes(altitudeRef).find(c=>!current.some(pick=>pick.row===c.row))!
  const x=modeCenter(backup)+cell.x
  return {
    screen:'display',row:cell.row,title:'点读'+cell.label+(cell.row===31?'':'模式'),
    help:cell.row===30?(lateral==='HDG'?'点模式栏左区绿色 HDG，表示跟随预选航向。':'左屏顶部 GPS 下方是模式栏。点左区绿色 ROL，表示保持滚转。'):
      cell.row===31?'点两条竖线之间。空白表示手动操纵，绿色 AP 表示自动驾驶接通。指引杆本身不能证明接管。':
      altitudeRef!==null?'点右区绿色 ALT，核对保持参考。':'点右区绿色 PIT，表示保持俯仰。白色 ALTS 只表示高度截获已预位。',
    target:{no:'05',name:cell.label,view:'display',mark:cell.label,note:'',point:[(x-512)*211/1024,(384-modeY)*158/768-100,-619]}
  }
}

export function pilotRead(scene:PilotScene,round:GroundRound,p:Panel,screen:Screen,row:number,at:number):GroundRound {
  const step=pilotStep(scene,round,p)
  if (!step.screen) return round
  if (isHoldScene(scene)) {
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
  if (isHoldScene(round.scene)) {
    if (!input) return round
    if (readings(after).pfd!=='on') return {scene:round.scene,picks:[]}
    const a=before.afcs!,b=after.afcs!,c=after.controls
    const picks=round.picks.filter(({row})=>{
      if (row===34) return before.controls.Heading===c.Heading
      if (row===16) return before.controls.Altitude===c.Altitude
      if (a.ap!==b.ap) return false
      if (row===30 || row===35) return a.lateral===b.lateral && before.controls.Heading===c.Heading
      return a.altitudeRef===b.altitudeRef && before.controls.Baro===c.Baro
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

function holdStep(scene:HoldScene,round:GroundRound,p:Panel,backup:boolean):GroundStep {
  if (p.proc.display) return closeProc('display')
  if (p.plan.display) return closePlan('display')
  if (p.direct.display) return closeDirect('display')
  const {ap,lateral,altitudeRef,heading}=p.afcs!,c=p.controls
  const goal=goals[scene]
  const missing=(row:number)=>!round.picks.some(pick=>pick.row===row)
  function read(row:number,title:string,help:string):GroundStep {
    const cell=headingWindows.find(w=>w.row===row) ?? visibleModes(altitudeRef).find(w=>w.row===row)
    const x=cell?modeCenter(backup)+cell.x:896
    const y=cell?'y' in cell?cell.y:modeY:altitudeWindows.find(w=>w.row===row)!.y
    return {title,help,row,screen:'display',target:{no:'05',name:title,mark:title,view:'display',note:'',
      point:[(x-512)*211/1024,(384-y)*158/768-100,-619]}}
  }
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
  if (altitudeRef===null) return key('ALT','保持当前高度','按 FD 下方的 ALT 键，观察右区 PIT 改成 ALT。绿字给出按键时的保持参考。')
  if (altitudeRef!==altimeterData(p).indicated) return key('ALT','重新取保持参考','气压变化后指示值已变。按 ALT 回到 PIT，再按一次保持当前高度。')
  if (missing(15)) return read(15,'点指示高度','点高度带中间黑窗里的白字。比较顶部青字和模式栏保持参考。')
  if (missing(32)) return read(32,'点纵向模式与参考','点左屏顶部右区绿色 ALT 和英尺读数。')
  return {complete:true,title:'航向与高度保持完成',help:'HDG 跟随航向游标。ALT 保持按键时的高度，重调预选不会改变保持参考。'}
}
