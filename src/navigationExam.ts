import type { AvionicsRound, Finding } from './avionicsExam'
import { closestLeg, guidance, planOrder } from './flightPlan'
import { initialPanel, readings, type Panel } from './panel'
import { previewApproach } from './procedures'
import type { Moment } from './timeline'
import { airportPoints, waypoints } from './waypoint'

export const navigationCards={
  directA:{kind:'direct',scene:'direct',id:'SIMB'},directB:{kind:'direct',scene:'direct-alt',id:'SIMC'},
  fplA:{kind:'fpl',scene:'fpl',via:'SILON',end:'SIMC'},fplB:{kind:'fpl',scene:'fpl-alt',via:'ABC',end:'SIMB'},
  legA:{kind:'leg',scene:'leg'},legB:{kind:'leg',scene:'leg-alt'},
  procA:{kind:'proc',scene:'proc'},procB:{kind:'proc',scene:'proc-alt'}
} as const
type Card=typeof navigationCards[keyof typeof navigationCards]
export const navigationTargets={
  directSet:'直飞确认',route:'地图路线',edit:'计划修改',rows:'计划顺序',
  before:'取消前引导',cancel:'取消直飞',procedure:'程序状态',entry:'程序首点',gps:'当前引导'
}
type Target=keyof typeof navigationTargets
const readDrill=(drill:AvionicsRound['drill'])=>drill==='gps' || drill==='route' || drill==='entry' || drill==='rows'

function approach(card:Extract<Card,{kind:'proc'}>) {
  const alt=card.scene==='proc-alt'
  return previewApproach({phase:alt?'activate':'load',menu:1,airport:Number(!alt),approach:Number(alt),transition:Number(alt)})
}

export function navigationGoal(card:Card) {
  const source='保持 GPS。'
  switch (card.kind) {
    case 'direct':return source+'从空计划直飞 '+card.id+'。点左屏顶栏的当前目标和右屏地图上的直飞线。'
    case 'fpl':return source+(card.scene==='fpl'?'把 SIMA → SIMC 改成 ':'从空计划建立 ')+'SIMA → '+card.via+' → '+card.end+'。从上到下点计划的三个航点，核对第一段并点左屏顶栏。'
    case 'leg':return source+(card.scene==='leg'?'保留 SIMC → ABC → MABIX。':'保持空计划。')+'先点左屏顶栏的当前目标，取消临时直飞，再点左屏顶栏的引导状态。'
    case 'proc': {
      const a=approach(card)
      return source+'保留 SIMA → '+a.airport.id+'。'+(a.active?'激活':'只加载')+'进近 '+a.name+'，经 '+a.transition.id+'。点计划中的程序首点和左屏顶栏的当前引导。'
    }
  }
}

// 读回补练从目标状态开始，操作项与正式考核都从原情景开始。
export function navigationStart(card:Card,p:Panel,drill?:AvionicsRound['drill']) {
  if (card.kind==='leg') {
    if (drill==='gps') p.plan.leg=closestLeg(p.plan.points)
    else p.direct.active=airportPoints[1]
  }
  if (readDrill(drill)) {
    if (card.kind==='direct') p.direct.active=waypoints.find(w=>w.id===card.id)!
    if (card.kind==='fpl') {
      p.plan.points=['SIMA',card.via,card.end].map(id=>waypoints.find(w=>w.id===id)!)
      p.plan.leg=1
    }
    if (card.kind==='proc') p.plan.approach=approach(card)
    if (drill==='rows' || drill==='entry') p.plan.display={cursor:true,row:0}
  }
  return p
}

// 对每项分开保存有效证据和仍未纠正的首次错误。数组顺序保留同一拍内的先后。
export function assessNavigation(card:Card,{drill,moments}:AvionicsRound,start:Panel,final:Moment) {
  const proof:Partial<Record<Target,Moment>>={},wrong:Partial<Record<Target,Moment>>={}
  const operation=({direct:'directSet',fpl:'edit',leg:'cancel',proc:'procedure'} as const)[card.kind]
  const sample=({direct:'route',fpl:'rows',leg:'before',proc:'entry'} as const)[card.kind]
  const expected=navigationStart(card,initialPanel(card.scene),'gps')
  const procedure=expected.plan.approach,order=planOrder(expected.plan)
  function matchesOperation(p:Panel) {
    if (card.kind==='direct') return p.direct.active?.id===card.id
    if (!procedure) return !p.plan.approach && planOrder(p.plan)===order
    const a=p.plan.approach
    return a?.airport.id===procedure.airport.id && a.name===procedure.name &&
      a.transition.id===procedure.transition.id && a.active===procedure.active
  }
  const editsPlan=card.kind==='fpl' || card.kind==='proc'
  const matchesPlan=(p:Panel)=>p.plan.leg===expected.plan.leg && planOrder(p.plan)===order
  function matches(p:Panel) {
    return matchesOperation(p) && (card.kind==='direct' ||
      (editsPlan || !p.direct.active) && matchesPlan(p))
  }
  const preset=readDrill(drill),ids=expected.plan.points.map(w=>w.id)
  let a=start,rows=0,performed:Moment|undefined,diversion:Moment|undefined,planError:Moment|undefined
  for (const m of moments) {
    const {snapshot:b,input,pick,attempted}=m
    const ready=!readings(b).backup && !b.navSource
    // 程序题的原计划、程序选择、临时直飞分别纠正，各自保留尚未恢复的第一帧。
    if (editsPlan && b.direct.active) diversion ??= m
    else diversion=undefined
    if (procedure && !matchesPlan(b)) planError ??= m
    else planError=undefined
    const correct=matches(b)
    const operationCorrect=procedure?matchesOperation(b):correct
    function accept(target:Target) {
      proof[target]=m
      delete wrong[target]
    }
    function invalidate(target:Target) {
      if (!proof[target]) return
      delete proof[target]
      wrong[target]=m
    }
    const screen=input?.type==='FMS' && input.action==='ent'?input.screen:undefined
    const direct=screen && a.direct[screen],plan=screen && a.plan[screen],proc=screen && a.proc[screen]
    const cancelled=direct?.phase==='cancel' && !b.direct.active
    const changed=card.kind==='direct'?direct?.phase==='activate' && !!b.direct.active:
      card.kind==='fpl'?plan && (plan.entry || plan.remove) && a.plan.points!==b.plan.points:
      card.kind==='leg'?cancelled && a.direct.active?.id==='SIMB' && planOrder(a.plan)===order:
      proc && a.plan.approach!==b.plan.approach
    // 直飞时仍可改计划、加载程序。只登记实际确认的目标，换装后不能借用旧确认。
    if (changed) performed=matchesOperation(b)?m:undefined
    if (card.kind==='leg' && b.direct.active && !a.direct.active) {
      performed=undefined
      delete proof.before
      delete wrong.before
    }
    if (operationCorrect && performed) {
      if (diversion || planError) delete proof[operation]
      else proof[operation]=performed
      delete wrong[operation]
    } else if (!operationCorrect) {
      invalidate(operation)
      const partial=card.kind==='fpl' && !b.plan.approach && b.plan.points.length<ids.length &&
        b.plan.points.every((w,i,list)=>ids.includes(w.id) && (!i || ids.indexOf(list[i-1].id)<ids.indexOf(w.id)))
      const reset=card.kind==='direct' && cancelled ||
        card.kind==='leg' && b.direct.active?.id==='SIMB' && planOrder(b.plan)===order ||
        card.kind==='proc' && !b.plan.approach
      if (!performed && (partial || reset)) delete wrong[operation]
      else if (changed || !editsPlan && a.direct.active!==b.direct.active || a.plan.leg!==b.plan.leg || a.plan.approach!==b.plan.approach)
        wrong[operation] ??= m
    }
    if (!ready || !correct || diversion) {
      invalidate('gps')
      if (sample!=='before') invalidate(sample)
      if (rows && rows<3) wrong.rows ??= m
      rows=0
    }
    if (card.kind==='leg' && !performed) {
      if (!ready || b.direct.active?.id!=='SIMB' || planOrder(b.plan)!==order) invalidate('before')
      else if (pick) {
        if (pick.row===20) accept('before')
        else wrong.before ??= m
      }
    }
    if (pick && !diversion && (proof[operation] || preset)) {
      const target=attempted===20 || sample==='before' || sample==='route' && pick.screen==='display' && attempted!==21?'gps':sample
      if (correct && ready && pick.row===20) accept('gps')
      else if (correct && ready && sample==='route' && pick.row===21) accept('route')
      else if (correct && ready && sample==='entry' && pick.row===25) accept('entry')
      else if (correct && ready && sample==='rows' && pick.row===22+rows && rows<3) {
        if (++rows===3) accept('rows')
        else delete wrong.rows
      } else if (!proof[target]) wrong[target] ??= m
    }
    a=b
  }
  for (const error of [diversion,planError]) {
    const first=wrong[operation]
    if (error && (!first || moments.indexOf(error)<moments.indexOf(first))) wrong[operation]=error
  }
  const finalMatches=matches(final.snapshot) && (!editsPlan || !final.snapshot.direct.active)
  const issues:Finding[]=[],passed:Finding[]=[]
  function check(target:Target,detail:string) {
    if (drill && drill!==target) return
    const moment=proof[target]
    if (moment && (target==='before' || finalMatches && (target===operation || !readings(final.snapshot).backup && !final.snapshot.navSource))) passed.push({target,moment,detail})
    else issues.push({target,moment:wrong[target]??final,detail})
  }
  if (card.kind==='direct') {
    check('directSet','在 NRST 选 '+card.id+' 标识，按 D→、ENT，核对 Activate? 后再按 ENT。')
    check('route','右屏回地图，调到 '+(card.scene==='direct'?10:20)+' NM，点飞机与 '+card.id+' 之间的品红线。')
  } else if (card.kind==='fpl') {
    check('edit','用 FPL 建立 '+order+'。外圈选行，内圈下转选候选，ENT 插在高亮行前。')
    check('rows','在 FPL 列表里从上到下依次点 '+order+'。若被编辑窗遮住，先按 CLR。')
  } else if (card.kind==='leg') {
    check('before','取消前先点左屏顶栏的 D→ SIMB。已取消可重新直飞 SIMB 或重置本题。')
    check('cancel','保留原计划，按 D→、MENU，核对 Cancel Direct-To NAV 后按 ENT。CLR 只关窗。')
  } else if (procedure) {
    const restore=(planError?'用 FPL 恢复原计划 '+order+'。':'')+(diversion?'取消临时直飞。':'')
    const select='按 PROC，选 Select Approach，核对 '+procedure.airport.id+' '+procedure.name+' 经 '+procedure.transition.id+
      (procedure.active?'，选 Activate? 并确认。':'，选 Load? 并确认，保留原引导。')
    check('procedure',restore && performed && matchesOperation(final.snapshot)?restore:restore+select)
    check('entry','在 FPL 列表里跳过 ADD WPT，点 APR 首点 '+procedure.transition.id+'。')
  }
  check('gps','双屏就绪并选用 GPS 后，点左屏顶部中央的 '+guidance(expected).label+'。')
  const index=(m:Moment)=>m===final?moments.length:moments.indexOf(m)
  const byEvent=(x:Finding,y:Finding)=>index(x.moment)-index(y.moment)
  return {issues:issues.sort(byEvent),passed:passed.sort(byEvent),duration:final.at}
}
