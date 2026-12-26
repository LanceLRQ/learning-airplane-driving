import { legRoute, type LegScene } from './activeLeg'
import type { Screen } from './assessment'
import { closeDirect, navigationKey, top } from './directToGround'
import { visiblePlanList } from './flightPlan'
import { closePlan, planRowStep, selectLegStep } from './flightPlanGround'
import type { GroundRound, GroundStep } from './ground'
import { readings, type Command, type Panel } from './panel'
import { waypoints } from './waypoint'

export function legTask(scene:LegScene) {
  return (scene==='leg'?'三点计划':'空计划')+'。点左屏初始引导，直飞 SIMB。再开窗退出，点左屏目标，然后取消直飞。'+
    (scene==='leg'?'依次点计划三行和左屏恢复段。尝试激活 SIMC → ABC，先放弃再确认，点左屏新航段。':'点左屏取消后的状态。')
}

function originalPlan(scene:LegScene,{plan}:Panel) {
  return scene==='leg'?plan.points.length===3 && legRoute.every((w,i)=>w.id===plan.points[i].id):!plan.points.length
}

export function legReadRow(scene:LegScene,round:GroundRound,p:Panel) {
  if (p.navSource || !originalPlan(scene,p)) return
  const n=round.picks.length
  if (p.direct.active) return n===1 && round.legPhase==='closed' && p.direct.active.id==='SIMB'?20:undefined
  if (n===0 && (scene==='leg-alt' || p.plan.leg===1)) return 20
  if (round.legPhase==='restored') {
    if (scene==='leg-alt') return n===2?20:undefined
    if (p.plan.leg===2) return n<5?22+n-2:n===5?20:undefined
  }
  if (round.legPhase==='activated' && n===6 && p.plan.leg===1) return 20
}

// 仅跟踪已改变机型状态的动作。旧窗口、光标移动或取消删除不能代替本轮的关窗和放弃选段。
export function legTransition(scene:LegScene,round:GroundRound,a:Panel,b:Panel,input?:Command):GroundRound {
  const reset={scene,picks:[]}
  if (readings(b).backup || a.plan.points!==b.plan.points) return reset
  if (input?.type!=='FMS' || !originalPlan(scene,b)) return round
  const {screen,action}=input
  const draft=a.direct[screen],w=a.plan[screen]
  const {legPhase:phase,picks}=round
  const next={...round,message:undefined}
  if (draft && action==='ent' && !b.direct[screen]) {
    if (draft.phase==='cancel' && phase==='closed' && picks.length===2 && a.direct.active?.id==='SIMB')
      return {...next,legPhase:'restored'}
    if (draft.phase==='activate' && b.direct.active?.id==='SIMB' && picks.length===1)
      return {...next,directReopened:{},legPhase:'diverted'}
    return reset
  }
  if (phase==='diverted') {
    if (!draft && b.direct[screen]) return {...next,directReopened:{...round.directReopened,[screen]:true}}
    if (round.directReopened?.[screen] && draft?.phase==='preview' && !b.direct[screen] &&
      (action==='clr' || action==='direct') && draft.target?.id==='SIMB') return {...next,legPhase:'closed'}
  }
  if (picks.length===6 && w?.row===1 && a.plan.leg===2 && b.plan[screen]?.activate==='confirm' &&
    (!w.activate && action==='actLeg' || action==='ent' && w.activate==='menu'))
    return {...next,legConfirm:{...round.legConfirm,[screen]:true}}
  if (w?.activate && w.activate!=='menu' && !b.plan[screen]?.activate) {
    if (action==='ent' && w.activate==='confirm') {
      if (a.direct.active || phase==='activated') return reset
      if (phase==='kept' && round.legConfirm?.[screen] && w.row===1 && a.plan.leg===2 && b.plan.leg===1) return {...next,legPhase:'activated'}
    }
    if (phase==='restored' && round.legConfirm?.[screen] && w.row===1 && a.plan.leg===2 &&
      (action==='clr' || action==='ent' && w.activate==='cancel')) return {...next,legPhase:'kept',legConfirm:{}}
  }
  return next
}

export function legStep(scene:LegScene,round:GroundRound,p:Panel):GroundStep {
  const {plan,direct}=p
  const {legPhase:phase,picks}=round
  const alt=scene==='leg-alt'
  const key=(screen:Screen,mark:string,title:string,help:string):GroundStep=>({title,help,target:navigationKey(screen,mark)})
  if (!originalPlan(scene,p)) return {title:'恢复本组计划',help:'计划已改变。点「重新开始」恢复'+(alt?'空计划。':'SIMC → ABC → MABIX，也可以在 FPL 中改回原顺序。')}
  if (p.navSource) {
    if (plan.display) return closePlan('display')
    if (direct.display) return closeDirect('display')
    return key('display','CDI','切回 GPS','按左屏第 6 键 CDI 循环选源。')
  }
  const read=legReadRow(scene,round,p)
  if (read===20) {
    if (!picks.length) return top('读回初始引导','点左屏顶部中央的 '+(alt?'NO LEG，确认没有活动航段。':'SIMC → ABC，再看右屏品红线。'))
    if (direct.active) return top('关窗后再看目标','点左屏顶部 D→ SIMB。关窗后直飞仍有效。')
    if (alt) return top('核对取消结果','点左屏顶部 NO LEG。没有计划航段可以恢复。')
    return phase==='activated'?top('核对新航段','点左屏顶部 SIMC → ABC，观察右屏品红线已切换。'):
      top('核对最近航段','点左屏顶部 ABC → MABIX。机位离 ABC 较近，引导却指向这条最近航段的终点 MABIX。')
  }
  if (picks.length===(alt?3:7)) return {title:'恢复航段完成',complete:true,
    help:alt?'无计划时取消直飞，GPS 显示 NO LEG。':'取消直飞恢复了第二段。激活第一段后，三点顺序不变。换组可比较空计划。'}
  if (!direct.active && (!picks.length || phase==='restored' || phase==='kept')) {
    const screen=read && visiblePlanList(plan.mfd)?'mfd':read && visiblePlanList(plan.display)?'display':
      plan.mfd?.activate?'mfd':plan.display?.activate?'display':plan.mfd?'mfd':plan.display?'display':'mfd'
    const w=plan[screen]
    const button=(mark:string,title:string,help:string)=>key(screen,mark,title,help)
    if (direct[screen]) return closeDirect(screen)
    if (!w) return button('FPL','打开飞行计划','按右屏 D→ 下方的 FPL，核对原计划。')
    if (read && visiblePlanList(w)) return planRowStep(screen,read-22,legRoute[read-22].id)
    const row=picks.length && plan.leg!==2?2:1
    if (w.activate && read) return button('CLR','返回计划列表','短按 CLR，保留原航段。')
    if (w.activate && w.activate!=='menu' && w.row===row && picks.length && plan.leg===2) {
      if (!round.legConfirm?.[screen]) return button('CLR','退出旧确认窗','短按 CLR，重新选段后再确认。')
      if (phase==='restored') return button('CLR','先放弃激活','短按 CLR，核对 ABC → MABIX 仍在。也可选 Cancel 再按 ENT。')
    }
    return selectLegStep(screen,w,row,legRoute[row].id)
  }
  const screen=direct.display?'display':direct.mfd?'mfd':alt?'mfd':'display'
  const button=(mark:string,title:string,help:string)=>key(screen,mark,title,help)
  const draft=direct[screen]
  if (plan[screen]) return closePlan(screen)
  if (!draft && screen==='display' && p.nearest.list) return button('CLR','退出最近机场','短按 CLR 逐层返回。')
  if (!draft && screen==='mfd' && p.mfdPage.page!=='map') return button('CLR','返回右屏地图','长按右屏 CLR 约一秒，避免 D→ 带入列表里的机场。')
  if (!draft) return button('D→ · DIRECT-TO',direct.active?'再开直飞窗口':'临时直飞 SIMB','按'+(alt?'右':'左')+'屏 RANGE 下方的 D→。原计划会保留。')
  if (direct.active) {
    if (phase==='diverted' || draft.menu!==null) return closeDirect(screen)
    if (draft.phase==='cancel') return button('ENT','确认取消直飞','核对 Cancel Direct-To NAV，按 ENT。')
    return button('MENU','取消当前直飞','按 D→ 右侧的 MENU。')
  }
  if (!draft.cursor) return button('FMS','恢复光标','点 FMS 中心 PUSH CRSR。')
  if (draft.menu!==null) {
    const n=waypoints.findIndex(w=>w.id==='SIMB')-draft.menu
    if (n) return button('FMS','选择 SIMB','向'+(n>0?'上':'下')+'拖内圈 '+Math.abs(n)+' 格，每格约 9 像素。')
  } else if (draft.target?.id!=='SIMB') {
    if (draft.phase!=='preview' || draft.text) return closeDirect(screen)
    return button('FMS','打开候选列表','向下拖右下角 FMS 小旋钮一格，准备选择 SIMB。')
  }
  return draft.phase==='activate'?button('ENT','激活直飞','看到 Activate? 后再按 ENT。'):button('ENT','预览 SIMB','按 ENT，核对标识和距离。')
}
