import { capture, invalidate, type Answer, type Screen } from './assessment'
import { atSetting, format, items } from './catalog'
import { shutdownIssue } from './engineGround'
import type { Paper } from './groundProgress'
import { advance, initialPanel, readings, supplied, type Control, type Panel } from './panel'

type Target = Control|'reading'
type Task = {
  goal:string
  question:string
  options:string[]
  answer:number
  explanation:string
  settings:Partial<Record<Control,number>>
}
export const tasks:Record<Paper,Task>={
  dual:{
    goal:'保持停机并锁定驻车。两路航电都要有电，右屏应能显示地图。',
    question:'右屏准备好了吗？谁在供电？',
    options:['已就绪，发电机在充电','已就绪，主电池在放电','未就绪，只有备用供电'],
    answer:1,explanation:'右屏地图旁有可读的 VOLTS 和 AMPS。主母线有电压，主电池 M 电流为负，正在放电。',
    settings:{ParkBrake:1,Bat:1,Bus1:1,Bus2:1,Backup:0,Key:0}
  },
  reserve:{
    goal:'保持停机并锁定驻车。只用备用电源，尝试打开着陆灯，把襟翼手柄选到 10°，核对实际效果。',
    question:'哪条证据能解释设备没生效？',
    options:['主电池放电，襟翼已到 10°','备用电池待命，着陆灯亮','备用电池放电，灯灭、襟翼仍收起'],
    answer:2,explanation:'必要母线 E 有电压，备用电池 S 电流为负。M 横线表示无示值。单靠备用供电带不动着陆灯和襟翼，指针仍在 UP。',
    settings:{ParkBrake:1,Standby:1,Landing:1,Flaps:1,Bat:0,Key:0}
  },
  stop:{
    goal:'从运转且驻车的起点练到停转取证。保持主电源，收慢车、关航电，用混合比断油，停转后关闭点火，核对 RPM 与 FFLOW。本题只考到有电取证。',
    question:'发动机与供油是什么状态？',
    options:['已停转，燃油流量为零','仍在转动，燃油流量为零','持续运转，仍有燃油流量'],
    answer:0,explanation:'有电的屏幕上，RPM 与 FFLOW 都归零。只看流量不能排除惯性转动。本题只取停转证据。完整关车另练断油前卸载、取证后关电和停放检查。',
    settings:{Throttle:0,Bus1:0,Bus2:0,Mixture:0,Key:0,ParkBrake:1,Bat:1,FuelShutoff:1}
  },
  charge:{
    goal:'保持驻车、双路点火和发动机运转。恢复主电池充电，点亮滑行灯，确认襟翼完全收起。',
    question:'哪条证据说明充电恢复？',
    options:['主母线有电压，M 电流为负','升至发电电压，M 电流为正','只有必要母线有示值，S 电流为负'],
    answer:1,explanation:'VOLTS 显示发电电压，AMPS 中主电池 M 电流为正。备用电池需另读 S。固定负载下的安培数不作为游戏判据。',
    settings:{Alt:1,Taxi:1,Flaps:0,ParkBrake:1,Key:3}
  }
}

type Input={id:Control;at:number;firstInput:{id:Control;at:number};wrongSince?:number}
type ErrorKind='找错控件'|'操作错误'|'读错'|'证据不足'
type Finding={target:Target;kind:ErrorKind;at:number;detail:string}
export type ExamRound={
  paper:Paper
  drill?:Target
  inputs:Partial<Record<Control,Input>>
  answer:Answer
  chosenAt?:number
  staleAt?:number
  stoppedBy?:Input
  earlyCut?:{at:number;reason:string}
  earlyKey?:number
  flapDeviationAt?:number
  result?:{duration:number;issues:Finding[]}
}

export function examPanel(paper:Paper,drill?:Target) {
  const running=paper==='stop' || paper==='charge'
  const p=initialPanel(running?'shutdown':'cold')
  if (paper==='charge') {
    p.controls.Alt=0
    p.controls.Flaps=1
    p.flapAngle=10
  }
  if (!drill) return p
  // 单项补练仅在主动选择时加载独立起点，其它条件预置，绝不沿用考核记录。
  const original=p.controls
  p.controls={...original,...tasks[paper].settings}
  if (drill!=='reading') p.controls[drill]=original[drill]===tasks[paper].settings[drill] ?
    drill==='Key' ? (original.Key ? 2 : 1) : 1-original[drill] : original[drill]
  if (paper==='stop' && drill==='Mixture') p.controls.Key=3
  if (!p.controls.Bat) p.controls.Alt=0
  return advance(p,60)
}

export function examTransition(round:ExamRound,before:Panel,after:Panel,at:number,id?:Control):ExamRound {
  if (round.result) return round
  let next=round
  const c=after.controls
  if (before.controls!==c) {
    // SET 可联动多个开关，RELEASE 可让钥匙自动回位。都按实际变化更新错档。
    const inputs={...round.inputs}
    for (const changed of Object.keys(c) as Control[]) {
      if (before.controls[changed]===c[changed]) continue
      const prior=inputs[changed], target=tasks[round.paper].settings[changed]
      const wrong=target!==undefined && !atSetting(changed,c[changed],target)
      // 找错件归因于手拨的那片，联动只作为实际状态变化取证。
      const firstInput=prior?.firstInput ?? {id:id ?? changed,at}
      inputs[changed]={id:changed,at,firstInput,wrongSince:wrong ? prior?.wrongSince ?? at : undefined}
    }
    next={...round,inputs}
    if (round.paper==='stop' && id==='Key' && !c.Key && before.rpm>0) next.earlyKey=round.earlyKey ?? at
    if (round.paper==='stop' && id==='Mixture' && before.engine==='running' && supplied(before.controls) && !supplied(c)) {
      const reason=shutdownIssue(c,false)
      next.earlyCut=reason ? {at,reason} : undefined
    }
  }
  // 两题的实际目标都是 UP。选对手柄并不代表襟翼已到位，重新收好后清除偏离记录。
  if ((round.paper==='reserve' || round.paper==='charge') && !before.flapAngle!==!after.flapAngle)
    next={...next,flapDeviationAt:after.flapAngle ? at : undefined}
  if (round.paper==='stop' && before.engine!==after.engine) {
    if (after.engine==='running') next={...next,earlyCut:undefined,earlyKey:undefined,stoppedBy:undefined}
    if (before.engine==='running' && after.engine==='coasting') {
      const cause=!c.Key?'Key':!c.FuelShutoff?'FuelShutoff':'Mixture'
      next={...next,stoppedBy:next.inputs[cause]}
    }
  }
  if (!round.answer.stale && round.answer.picks.length) {
    const topic=round.paper==='stop'?'engine':'power'
    if (invalidate({[topic]:round.answer},before,after)[topic]?.stale ||
      round.paper==='stop' && before.controls.Bat!==c.Bat)
      next={...next,answer:{...round.answer,stale:true},staleAt:at}
  }
  return next
}

export function takeReading(round:ExamRound,p:Panel,screen:Screen,row:number,at:number):ExamRound {
  const previous=round.answer
  const picks=previous.stale || previous.picks.length===2 ? [] : previous.picks
  return {...round,answer:{picks:[...picks,capture(p,screen,row,at)]},chosenAt:undefined,staleAt:undefined}
}

export function assessGround(round:ExamRound,p:Panel,duration:number) {
  const {paper,answer,drill,inputs}=round
  const task=tasks[paper], c=p.controls, r=readings(p)
  const issues:Finding[]=[], onSubmit:Finding[]=[]
  const fail=(target:Target,kind:ErrorKind,detail:string,at?:number)=>{
    if (drill && drill!==target) return
    if (at===undefined) onSubmit.push({target,kind,detail,at:duration})
    else issues.push({target,kind,detail,at})
  }
  const initial=examPanel(paper,drill)
  const ids=Object.keys(task.settings) as Control[]
  if (drill && ids.some(id=>id!==drill && !atSetting(id,c[id],initial.controls[id])))
    fail(drill,'操作错误','补练起点的其他条件已改变。恢复原设置或重置本题。')
  const neighbors:Partial<Record<Control,Control[]>>={
    Alt:['Bat','Standby'],Bat:['Standby'],Standby:['Bat','Alt'],Landing:['Taxi','NavLight','Strobe'],
    Taxi:['Landing','NavLight','Strobe'],Mixture:['FuelShutoff'],ParkBrake:['BrakeL','BrakeR'],Flaps:['TrimWheel']
  }
  for (const id of ids) {
    const desired=task.settings[id]!
    const action=inputs[id]
    const label=items[id].mark
    const tried=action || atSetting(id,initial.controls[id],desired)
    if (!tried) {
      const other=Object.values(inputs).map(i=>i.firstInput).filter(i=>neighbors[id]?.includes(i.id)).sort((a,b)=>a.at-b.at)[0]
      if (other) fail(id,'找错控件','动了 '+items[other.id].mark+'，未操作 '+label+'。',other.at)
      else fail(id,'证据不足','没有记录到 '+label+' 的操作。')
    } else if (!atSetting(id,c[id],desired))
      fail(id,'操作错误',label+' 仍在 '+format(id,c[id])+'，目标是 '+format(id,desired)+'。',action?.wrongSince)
    else if (id==='Flaps' && p.flapAngle!==0) {
      const position='手柄在 '+format(id,c[id])+'，指针仍在 '+p.flapAngle+'°。'
      if (!c.Flaps && c.Bat) fail(id,'操作错误',position+'襟翼正在收起，等指针回到 UP 再核对。')
      else fail(id,'操作错误',position+'核对实际位置。',round.flapDeviationAt)
    }
    else if (id==='Bus2' && paper==='dual' && r.mfd==='boot')
      fail(id,'操作错误','右屏还在自检，尚未就绪。')
  }
  if ((paper==='dual' || paper==='reserve') && p.engine!=='stopped')
    fail('Key','操作错误','发动机仍在转动，未回到停机状态。')
  if (paper==='stop') {
    const cause=round.stoppedBy
    if (round.earlyCut && cause?.id==='Mixture')
      fail('Mixture','操作错误','混合比断油时'+round.earlyCut.reason+'。请重置本题再试。',round.earlyCut.at)
    if (round.earlyKey!==undefined) fail('Key','操作错误','停转前已关点火。应先用混合比断油，确认停转后再关钥匙。',round.earlyKey)
    if (cause?.id==='FuelShutoff') fail('Mixture','找错控件','停转由小红钮 FUEL SHUTOFF 引起。正常关车用大红柄 MIXTURE。',cause.at)
    else if (cause?.id!=='Mixture' || p.engine!=='stopped')
      fail('Mixture','操作错误','未观察到用 MIXTURE 切断供油后停转。',cause?.at)
  }
  if (paper==='charge' && c.Alt && (!r.charging || !supplied(c)))
    fail('Alt','操作错误','发动机没有维持发电。保持正常运转，核对供油、转速和 ALT。')
  if (paper==='charge' && c.Taxi && !r.lights.Taxi)
    fail('Taxi','操作错误','滑行灯开关已打开，灯没有受电。')
  // 当前证据只能支持当前机况。没有达到目标时，不把对现状的正确观察当成读错。
  const supported=paper==='dual' ? r.mfd==='on' && !r.backup && (r.amps ?? 0)<0 :
    paper==='reserve' ? !r.power.main && (r.standbyAmps ?? 0)<0 && !r.lights.Landing && !p.flapAngle :
    paper==='stop' ? p.engine==='stopped' && r.flow===0 : r.charging && (r.amps ?? 0)>0
  const rows=paper==='stop'?[170,281]:[604,680]
  const wanted=paper==='stop'?'RPM 和 FFLOW':'VOLTS 和 AMPS'
  const {picks,choice,stale}=answer
  const wrong=picks.find((pick,i)=>!rows.includes(pick.row) || i && pick.row===picks[0].row)
  if (stale || picks.some(pick=>capture(p,pick.screen,pick.row,pick.at).value!==pick.value))
    fail('reading','证据不足','机况已变化，先前的读数已过期。请重新核对 '+wanted+'。',round.staleAt)
  else if (wrong) fail('reading',wrong.row?'读错':'证据不足','所选位置重复或不符。需要两处不同的有效读数，核对 '+wanted+'。',wrong.at)
  else if (picks.length!==2 || !choice)
    fail('reading','证据不足','请取齐 '+wanted+' 两处读数并作出判断。')
  else if (!supported)
    fail('reading','证据不足','当前读数无法证明目标机况，请恢复目标条件后重新取证。')
  else if (choice!==task.options[task.answer])
    fail('reading','读错','所选结论与读数不符。',round.chosenAt)
  // 即使同一时刻交卷，已有时间记录的操作也排在交卷检查前。检查结果保留题目顺序。
  issues.sort((a,b)=>a.at-b.at)
  issues.push(...onSubmit)
  return {duration,issues:issues.filter((f,i,list)=>list.findIndex(other=>other.target===f.target)===i)}
}
