import { captureMode, type Screen } from './assessment'
import { modeCells, modeCenter, modeY, type PilotScene } from './autopilot'
import { details, explain } from './guide'
import type { GroundRound, GroundStep } from './ground'
import { readings, type Command, type Panel } from './panel'

export function pilotTask(scene:PilotScene) {
  return '在左屏点读横向、AP 栏和纵向。'+(scene==='pilot'?'单独关、开 FD，再接通 AP。':'断开 AP，再单独关、开 FD。')+'重新点读三栏。'
}

export function pilotStep(scene:PilotScene,round:GroundRound,p:Panel):GroundStep {
  const {pfd,backup}=readings(p)
  if (pfd==='off') return {title:'恢复左屏供电',help:'无电时不能判断模式。先接通 BAT。',target:explain('Bat')}
  if (pfd==='boot') return {title:'等左屏完成自检',help:'出现姿态仪后再核对模式栏。'}
  const {ap,fd}=p.afcs!
  const n=round.picks.length
  const key=(mark:string,title:string,help:string)=>({title,help,target:details.find(d=>d.mark===mark)})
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
  const cell=modeCells.find(c=>!current.some(pick=>pick.row===c.row))!
  const x=modeCenter(backup)+cell.x
  return {
    screen:'display',row:cell.row,title:'点读'+cell.label+(cell.row===31?'':'模式'),
    help:cell.row===30?'左屏顶部 GPS 下方是模式栏。点左区绿色 ROL，表示保持滚转。':
      cell.row===31?'点两条竖线之间。空白表示手动操纵，绿色 AP 表示自动驾驶接通。指引杆本身不能证明接管。':
      '点右区绿色 PIT，表示保持俯仰。白色 ALTS 只表示高度截获已预位。',
    target:{no:'05',name:cell.label,view:'display',mark:cell.label,note:'',point:[(x-512)*211/1024,(384-modeY)*158/768-100,-619]}
  }
}

export function pilotRead(scene:PilotScene,round:GroundRound,p:Panel,screen:Screen,row:number,at:number):GroundRound {
  const step=pilotStep(scene,round,p)
  if (!step.screen) return round
  const pick=captureMode(p,screen,row,at)
  if (!pick || row===33) return {...round,message:row===33?'白字是预位，请点绿色生效模式。':'请点左屏 GPS 下方的模式栏。'}
  if (round.picks.slice(round.picks.length<3?0:3).some(item=>item.row===row))
    return {...round,message:'本次已读过这一栏，请核对其他栏。'}
  return {...round,message:undefined,picks:[...round.picks,pick]}
}

export function pilotTransition(round:GroundRound,before:Panel,after:Panel,input?:Command):GroundRound {
  if (before.afcs===after.afcs) return round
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
