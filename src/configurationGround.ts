import { explain } from './guide'
import type { GroundRound, GroundStep } from './ground'
import type { Control, Panel } from './panel'

export type ConfigurationPhase = 'extend'|'retract'|'left'|'right'|'leftToe'|'rightToe'|'park'|'roll'|'releaseRoll'|'pitch'|'releasePitch'|'down'|'up'|'center'

export function configurationTransition(round:GroundRound,before:Panel,after:Panel):GroundRound {
  const a=before.controls,c=after.controls
  if (after.engine!=='stopped' || c.Key) return round
  if (round.phase && round.phase!=='extend' && round.phase!=='retract' && (c.Flaps || after.flapAngle)) return round
  const next=(phase:ConfigurationPhase)=>({...round,phase})
  switch (round.phase) {
    case undefined:
      if (!c.Bat && c.Flaps===2 && after.flapAngle!==20 && a.Flaps!==2) return next('extend')
      break
    case 'extend':
      if (c.Bat && c.Flaps===2 && after.flapAngle===20) return next('retract')
      break
    case 'retract':
      if (c.Bat && !c.Flaps && !after.flapAngle) return next('left')
      break
    case 'left': if (!c.ParkBrake && !a.Rudder && c.Rudder<0) return next('right'); break
    case 'right': if (!c.ParkBrake && !a.Rudder && c.Rudder>0) return next('leftToe'); break
    case 'leftToe': if (!c.ParkBrake && !a.BrakeL && c.BrakeL && !c.BrakeR) return next('rightToe'); break
    case 'rightToe': if (!c.ParkBrake && !a.BrakeR && c.BrakeR && !c.BrakeL) return next('park'); break
    case 'park': if (!a.ParkBrake && c.ParkBrake) return next('roll'); break
    // 只为看清舵面留出行程。一次斜拖只练一轴，松盘后再练下一轴。
    case 'roll': if (c.ParkBrake && c.Roll>=.2 && a.Roll!==c.Roll) return next('releaseRoll'); break
    case 'releaseRoll': if (!c.Roll && !c.Pitch) return next('pitch'); break
    case 'pitch': if (c.ParkBrake && c.Pitch>=.2 && a.Pitch!==c.Pitch) return next('releasePitch'); break
    case 'releasePitch': if (!c.Roll && !c.Pitch) return next('down'); break
    case 'down': if (c.ParkBrake && c.TrimWheel<=-.25 && c.TrimWheel<a.TrimWheel) return next('up'); break
    case 'up': if (c.ParkBrake && c.TrimWheel>=.25 && c.TrimWheel>a.TrimWheel) return next('center'); break
  }
  return round
}

export function configurationStep({phase}:GroundRound,p:Panel):GroundStep {
  const c=p.controls
  const move=(id:Control,title:string,help:string)=>({title,help,target:explain(id)})
  const power=move('Bat','恢复襟翼供电','接通红色 MASTER 右半片 BAT。看指针和两翼一起移动，航电开关不管襟翼。')
  if (p.engine!=='stopped' || c.Key) return {title:'回到停机示例',help:'点上方重新开始，保持发动机停转。'}
  if (!phase) {
    if (!c.Bat && p.flapAngle===20) return {title:'恢复中途断电',help:'指针已到 20°。点上方重新开始，恢复断电停在两档之间的示例。'}
    if (c.Bat) return move('Bat','先关掉 BAT','断开主电池，看指针停在何处。')
    if (c.Flaps!==3) return move('Flaps','先选 30°','下拖白柄到底。没电时只有手柄换档。')
    return move('Flaps','断电换到 20°','上拖白柄或按 Shift 单击退档。比较左侧小指针和机外襟翼，两者仍停在原位。')
  }
  if (phase==='extend') {
    if (c.Flaps!==2) return move('Flaps','调回 20°','上拖减小、下拖增大。让白柄选在 20°，再核对左侧指针。')
    if (!c.Bat) return power
    return move('Flaps','看指针走到 20°','白柄已选好。等左侧小指针到位，核对机翼内侧后缘。')
  }
  if (phase==='retract' || c.Flaps || p.flapAngle) {
    if (c.Flaps) return move('Flaps','收回襟翼','把白柄向上拖到 UP。小指针和机外襟翼要过一会儿才跟上。')
    if (!c.Bat) return power
    return move('Flaps','等两侧收起','手柄已在 UP。看左侧小指针回到顶端。')
  }
  if (c.Rudder || c.BrakeL || c.BrakeR)
    return {title:'松脚看回位',help:c.Rudder?'两座同侧下横杆一起动，方向舵跟着偏。松开鼠标或按键。':'脚尖只管同侧主轮。松开后，观察脚刹和驻车各自的状态。'}
  if (phase==='left' || phase==='right' || phase==='leftToe' || phase==='rightToe') {
    if (c.ParkBrake) return move('ParkBrake','先松开停车刹车','机身固定。单击左座下方竖着的黑柄，核对两主轮解除保持。')
    const pedals={
      left:['Rudder','PedalL','踩左脚蹬','按住左座左脚蹬下横杆。看副座同侧同步前移，方向舵向左。'],
      right:['Rudder','CopilotPedalR','试试副座右脚蹬','按住副座最右侧下横杆。两座联动，方向舵向右，脚刹保持松开。'],
      leftToe:['BrakeL','BrakeL','用左脚尖制动','按住左座左侧上踏面。看两座同侧踏面转动，方向舵不偏。'],
      rightToe:['BrakeR','CopilotBrakeR','试试副座右脚刹','按住副座最右侧上踏面。核对右主轮制动、左主轮松开。']
    } as const
    const [id,node,title,help]=pedals[phase]
    return {title,help,target:{...explain(id)!,node,view:'console'}}
  }
  if (phase==='park' && c.ParkBrake)
    return move('ParkBrake','先松开停车刹车','现在襟翼已收好。单击黑柄松开，再练一次锁定。')
  if (!c.ParkBrake) return move('ParkBrake','锁定停车刹车','先踩双脚刹，再拉柄下转 90°。网页下拖黑柄合并这两步，松手后看两轮保持。')
  if ((c.Roll || c.Pitch) && phase!=='roll' && phase!=='pitch')
    return {title:'松开驾驶盘',help:'左右盘联动。看副翼、升降舵回中，配平指针不跟着动。'}
  if (phase==='roll') return move('Roll','向右转盘','按住左座驾驶盘向右拖一段。看两只驾驶盘同步，左副翼下偏、右副翼上偏。')
  if (phase==='pitch') return move('Pitch','向后拉盘','按住驾驶盘向下拖一段，观察两侧升降舵上偏。松开回中。')
  if (phase==='down' && c.TrimWheel<=-.25)
    return move('TrimWheel','先把配平调回中间','下拖中央台黑轮到中间刻度附近，再向上拖。')
  if (phase==='down') return move('TrimWheel','向下配平','上拖中央台黑轮至少一格，指针靠近 NOSE DOWN。右升降舵上的蓝色配平片相对上偏。')
  if (phase==='up' && c.TrimWheel>=.25)
    return move('TrimWheel','先把配平调回中间','上拖中央台黑轮到中间刻度附近，再向下拖。')
  if (phase==='up') return move('TrimWheel','向上配平','下拖黑轮越过中间刻度至少一格，靠近 NOSE UP。配平片相对下偏，升降舵保持不动。')
  if (phase==='center' && Math.abs(c.TrimWheel)<=.04)
    return {complete:true,title:'地面构型检查完成',help:'两主轮驻车保持，襟翼已收，配平在中间附近。可再试断电、复电，或重新开始。'}
  return move('TrimWheel','配平回中',(c.TrimWheel>0?'上拖':'下拖')+'到中间附近。单击向下微调，Shift 单击向上微调。')
}
