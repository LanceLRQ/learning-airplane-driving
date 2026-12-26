import type { Screen } from './assessment'
import { closeDirect, navigationKey, top } from './directToGround'
import { visiblePlanList } from './flightPlan'
import { closePlan, planRowStep } from './flightPlanGround'
import type { GroundRound, GroundStep } from './ground'
import { explain } from './guide'
import { visibleRoute } from './mfdPages'
import { readings, type Command, type Panel } from './panel'
import { procChoice, type ProcScene, type ProcedureWindow } from './procedures'

const cases={
  proc:{airport:'SIMC',name:'DEMO A',id:'ACD',side:'mfd'},
  'proc-alt':{airport:'SIMB',name:'DEMO B',id:'ABC',side:'display'}
} as const
export function procTask(scene:ProcScene) {
  const {airport,name,id}=cases[scene]
  return '依次高亮离场、进场、进近。预览 '+airport+' '+name+' 经 '+id+'，跳过最低值，点左屏原航段。'+
    (scene==='proc'?'仅加载，点计划中的原机场、程序首点和左屏航段，再激活已加载的进近。':'直接激活。')+'点左屏新目标和右屏品红线。'
}
export function closeProc(screen:Screen):GroundStep {
  return {title:'收起程序窗口',help:'按'+(screen==='display'?'左':'右')+'屏 PROC 放弃预览，已装入的程序保留。',target:navigationKey(screen,'PROC')}
}
function original(scene:ProcScene,p:Panel) {
  const {points,leg}=p.plan
  return points.length===2 && points[0].id==='SIMA' && points[1].id===cases[scene].airport && leg===1
}
function correct(scene:ProcScene,w:ProcedureWindow) {
  const alt=scene==='proc-alt'
  return !!procChoice(w) && w.airport===Number(!alt) && w.approach===Number(alt) && w.transition===Number(alt)
}

// 阶段与完成证据只来自本轮实际的按键、有效程序和读回，双屏预览不能互相代确认。
export function procTransition(scene:ProcScene,round:GroundRound,a:Panel,b:Panel,input?:Command):GroundRound {
  const reset={scene,picks:[]}
  if (readings(b).backup || a.plan.points!==b.plan.points || a.direct.active!==b.direct.active) return reset
  if (input?.type!=='FMS') return round
  const {screen,action}=input
  const before=a.proc[screen],w=b.proc[screen],phase=round.procPhase,n=round.picks.length
  const next={...round,message:undefined}
  if (a.plan.approach!==b.plan.approach) {
    if (!before || action!=='ent' || b.navSource || !original(scene,b)) return reset
    if (phase==='preview' && round.procSide===screen && n===1 && correct(scene,before)) {
      if (scene==='proc' && before.phase==='load') return {...next,procPhase:'loaded'}
      if (scene==='proc-alt' && before.phase==='activate') return {...next,procPhase:'active'}
    }
    if (phase==='loaded' && n===4 && before.phase==='menu' && before.menu===0 && b.plan.approach?.active)
      return {...next,procPhase:'active'}
    return reset
  }
  if (phase==='loaded' || phase==='active') return next
  if (round.procSide && b.proc[round.procSide]?.phase==='modified') return reset
  if (round.procSide && round.procSide!==screen) return next
  if (!w || w.phase==='modified') return reset
  if (w.phase==='menu' && (action==='outer' || action==='inner')) {
    if (w.menu===3 && before?.menu!==3) return {...reset,procPhase:'departure',procSide:screen}
    if (phase==='departure' && w.menu===2) return {...next,procPhase:'arrival',procSide:screen}
  }
  if (phase==='arrival' && w.phase==='airport' && before?.menu===1) return {...next,procPhase:'preview',procSide:screen}
  return next
}

export function procReadRow(scene:ProcScene,round:GroundRound,p:Panel) {
  if (p.navSource || p.direct.active || !original(scene,p)) return
  const {procPhase:phase,procSide:side,picks}=round,n=picks.length
  const a=p.plan.approach,w=side && p.proc[side]
  if (phase==='preview' && w && correct(scene,w) && !a && !n) return 20
  const {id,name,airport}=cases[scene]
  if (!a || a.transition.id!==id || a.name!==name || a.airport.id!==airport) return
  if (phase==='loaded' && !a.active) return n===1?23:n===2?25:n===3?20:undefined
  if (phase==='active' && a.active) {
    const index=n-(scene==='proc'?4:1)
    return index===0?20:index===1?21:undefined
  }
}

export function procStep(scene:ProcScene,round:GroundRound,p:Panel):GroundStep {
  const {plan,proc,direct}=p,{procPhase:phase,procSide}=round
  const alt=scene==='proc-alt',{airport,name,id,side}=cases[scene]
  const read=procReadRow(scene,round,p)
  const key=(screen:Screen,mark:string,title:string,help:string):GroundStep=>({title,help,target:navigationKey(screen,mark)})
  const restart={title:'恢复本组初值',help:'原计划或程序状态已改变。点「重新开始」，从 SIMA → '+airport+' 比较预览和激活。'}
  if (!original(scene,p) || plan.approach && phase!=='loaded' && phase!=='active') return restart
  if (direct.display || direct.mfd) {
    const screen=direct.display?'display':'mfd'
    if (!direct.active || direct[screen]?.menu!==null) return closeDirect(screen)
    return direct[screen]?.phase==='cancel'?key(screen,'ENT','确认取消','按 ENT 恢复计划。'):key(screen,'MENU','取消临时直飞','按 MENU 查看 Cancel Direct-To NAV。')
  }
  if (direct.active || p.navSource) {
    if (proc.display) return closeProc('display')
    if (plan.display) return closePlan('display')
    if (p.nearest.list) return key('display','CLR','收起机场窗口',p.nearest.list.info?'按左屏 CLR 退出机场资料。':'按左屏 CLR 收起最近机场列表。')
    if (direct.active) return key('display','D→ · DIRECT-TO','恢复原引导','按左屏 D→ 打开直飞窗口。')
    return key('display','CDI','切回 GPS','按左屏第 6 键 CDI 循环选源。')
  }
  if (read===20) return phase==='active'?top('读回进近首点','点左屏顶部 APR '+id+'，核对引导已转向程序首点。'):
    top(phase==='loaded'?'已装入，目标变了吗？':'预览时核对原航段','点左屏顶部 SIMA → '+airport+'。'+(phase==='loaded'?'Load 只改变了列表。':'还没确认，当前引导不变。'))
  if (read===23 || read===25) {
    const screen=visiblePlanList(plan.display)?'display':visiblePlanList(plan.mfd)?'mfd':side
    if (proc[screen]) return closeProc(screen)
    if (!plan[screen]) return key(screen,'FPL','查看计划','按 FPL 打开列表。')
    if (!visiblePlanList(plan[screen])) return key(screen,'CLR','恢复列表','按 CLR 退出编辑。')
    return {...planRowStep(screen,read-22,read===23?airport:id),help:read===23?'点原目的地 '+airport+'。品红箭头仍在这一行。':'跳过 ADD WPT 空行，点 APR 首点 '+id+'。课堂程序组只读。'}
  }
  if (phase!=='active' && (plan.display || plan.mfd)) return closePlan(plan.display?'display':'mfd')
  if (phase==='active') {
    if (proc.mfd) return closeProc('mfd')
    if (plan.mfd) return closePlan('mfd')
    if (p.mfdPage.page!=='map') return key('mfd','CLR','回到地图','长按右屏 CLR 一秒。')
    if (!read) return {complete:true,title:'程序辨认完成',help:'预览只看样例，Load 只装入计划。激活后，品红线才连到 '+id+'。'}
    const line=visibleRoute(p)
    if (!line) return {title:'调整量程',help:'把右屏 RANGE 调至 20 NM。',target:explain('Range')}
    return {screen:'mfd',row:21,title:'读回右屏进近引导',help:'点飞机到 '+id+' 的品红线。青色线是虚构程序后续段。',
      target:{no:'10',name:'进近引导',mark:'APR '+id,view:'mfd',point:[346+(96+line.dx/2)*211/1024,-100-(31+line.dy/2)*158/768,-619],note:''}}
  }
  const screen=procSide && proc[procSide]?procSide:proc.display?'display':proc.mfd?'mfd':side
  const w=proc[screen]
  const button=(mark:string,title:string,help:string)=>key(screen,mark,title,help)
  const turn=(delta:number,title:string,help=''):GroundStep=>({title,help:help+'在 FMS 外圈左缘向'+(delta>0?'上':'下')+'拖 '+Math.abs(delta)+' 格，每格约 9 像素。',
    target:{...navigationKey(screen,'FMS'),point:[screen==='display'?119:465,-180,-605]}})
  if (!w && screen==='display' && p.nearest.list) return button('CLR','收起机场窗口','按 CLR 逐层退出。')
  if (!w) return button('PROC',phase==='loaded'?'激活已加载的进近':'打开程序菜单','按'+(screen==='display'?'左':'右')+'屏 FPL 右侧的 PROC。'+(phase==='loaded'?'核对 Activate Approach。':'本组练 '+airport+' '+name+' 经 '+id+'。'))
  if (phase==='loaded') {
    if (w.phase!=='menu') return closeProc(screen)
    return w.menu?turn(-w.menu,'选回 Activate Approach'):button('ENT','激活已装入的进近','核对 '+name+'，按 ENT 改为引导至 '+id+'。')
  }
  if (w.phase==='modified') return button('ENT','关闭旧确认','另一屏已更改计划或引导，按 ENT 关闭后重新选择。')
  if (w.phase==='menu') {
    if (!phase && w.menu===3) return turn(-2,'重新辨认三个入口','先回到 Select Approach，再按顺序高亮。')
    if (!phase) return turn(3-w.menu,'辨认离场 Departure','离场从起飞机场接入航路。这里只认入口。')
    if (phase==='departure') return turn(2-w.menu,'辨认进场 Arrival','进场从航路进入目的地区域。这里只认入口。')
    if (w.menu!==1) return turn(1-w.menu,'辨认进近 Approach','进近从过渡点引向跑道方向。')
    return button('ENT','选择进近 Approach','按 ENT 查看虚构样例。离场、进场仅辨认。')
  }
  if (phase!=='preview' || procSide!==screen) return button('PROC','先辨认三个入口','按 PROC 退出，重开后在同一屏依次高亮离场、进场和进近。')
  if (w.phase==='airport') return w.airport!==Number(!alt)?turn(Number(!alt)-w.airport,'选择 '+airport):button('ENT','确认机场 '+airport,'按 ENT 接受 Airport 栏。')
  if (w.airport!==Number(!alt)) return closeProc(screen)
  if (w.phase==='approach') return w.approach!==Number(alt)?turn(Number(alt)-w.approach,'选择 '+name):button('ENT','确认 '+name,'按 ENT，核对虚构程序名称。')
  if (w.approach!==Number(alt)) return closeProc(screen)
  if (w.phase==='transition') return w.transition!==Number(alt)?turn(Number(alt)-w.transition,'选择 '+id):button('ENT','确认过渡点 '+id,'这里是程序的首点。按 ENT。')
  if (w.transition!==Number(alt)) return closeProc(screen)
  if (w.phase==='minimums') return button('ENT','跳过最低值','最低值 Minimums 保持 OFF，按 ENT。')
  if (w.phase!==(alt?'activate':'load')) return turn(alt?1:-1,alt?'选择 Activate?':'选回 Load?')
  return button('ENT',alt?'直接激活':'仅装入计划',alt?'核对 Activate?，按 ENT 同时装入并激活。':'核对 Load?，按 ENT 后比较 FPL 和顶部引导。')
}
