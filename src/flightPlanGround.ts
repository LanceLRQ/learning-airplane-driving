import type { Screen } from './assessment'
import { closeDirect, navigationKey } from './directToGround'
import { planY, visiblePlanList, type PlanScene, type PlanWindow } from './flightPlan'
import type { GroundRound, GroundStep } from './ground'
import { readings, type Command, type Panel } from './panel'
import { waypoints } from './waypoint'

const cases={
  fpl:{end:'SIMC',via:'SILON',side:'display'},
  'fpl-alt':{end:'SIMB',via:'ABC',side:'mfd'}
} as const

export function planTask(scene:PlanScene) {
  const {end,via}=cases[scene]
  const start=scene==='fpl'?'已有 SIMA → SIMC。':'从空计划建立 SIMA → SIMB。'
  return start+'在 '+end+' 前插入 '+via+'。依次点三行和左屏活动段，先放弃删除，再删除 '+via+'。'
}

export function closePlan(screen:Screen):GroundStep {
  return {title:'收起飞行计划',help:'按'+(screen==='display'?'左':'右')+'屏 FPL，退出编辑。已确认的航点仍保留。',target:navigationKey(screen,'FPL')}
}

// 读回顺序取决于已完成的实际操作。哪侧可见由取样时点中的屏幕决定。
export function planReadRow(round:GroundRound,p:Panel) {
  if (round.planPhase!=='inserted' || p.navSource || p.direct.active || p.plan.leg!==1) return
  const i=round.picks.length
  return i<3?22+i:i===3?20:undefined
}

export function planRowStep(screen:Screen,i:number,id:string):GroundStep {
  return {screen,row:22+i,title:'读回第 '+(i+1)+' 行 · '+id,help:'从上往下点 FPL 的三行标识。品红箭头指向活动段终点，青色小三角表示插入位置。',
    target:{no:screen==='display'?'05':'10',name:'计划航点',mark:id,view:screen,note:'',
      point:[(screen==='display'?0:346)+(770-512)*211/1024,(384-planY(i))*158/768-100,-619]}}
}

export function selectLegStep(screen:Screen,w:PlanWindow,row:number,id:string,menuOnly=false):GroundStep {
  const button=(mark:string,title:string,help:string):GroundStep=>({title,help,target:navigationKey(screen,mark)})
  if (w.modified || w.entry || w.remove) return button('CLR','回到计划列表','短按 CLR 放弃当前操作，重新核对行号。')
  if (w.activate) {
    if (w.row!==row) return button('CLR','返回计划列表','短按 CLR，保留原航段。')
    if (w.activate==='menu') return button('ENT','选择 Activate Leg','按 ENT 进入确认。顶栏仍显示当前引导。')
    if (w.activate==='cancel') return button('FMS','选回 Activate?','向下拖内圈一格，核对高亮。')
    return button('ENT','确认激活至 '+id,'核对起点和终点，按 ENT 激活。')
  }
  if (!w.cursor) return button('FMS','打开计划光标','点右下角 FMS 中心 PUSH CRSR。')
  if (w.row!==row) return {title:'高亮终点 '+id,help:'向'+(w.row<row?'上':'下')+'拖 FMS 外圈 '+Math.abs(w.row-row)+' 格，每格约 9 像素。青色高亮只选行。',
    target:{...navigationKey(screen,'FMS'),point:[screen==='display'?119:465,-180,-605]}}
  return screen==='mfd' && !menuOnly?button('ACT Leg','选择至 '+id+' 的航段','可用时按 ACT Leg。若灰显，按 MENU 选 Activate Leg，再按 ENT。两处都不可用时核对终点行，游戏中可跳过。'):
    button('MENU','打开选段菜单','按 D→ 旁的 MENU，核对 Activate Leg。')
}

export function planStep(scene:PlanScene,round:GroundRound,p:Panel):GroundStep {
  const {end,via,side}=cases[scene]
  const {plan,direct,nearest,mfdPage}=p
  const key=(screen:Screen,mark:string,title:string,help:string):GroundStep=>({title,help,target:navigationKey(screen,mark)})
  if (direct.display || direct.mfd) {
    const screen=direct.display?'display':'mfd',draft=direct[screen]!
    if (!direct.active || draft.menu!==null) return closeDirect(screen)
    return draft.phase==='cancel'?key(screen,'ENT','确认取消直飞','按 ENT，核对恢复的计划航段。'):
      key(screen,'MENU','先取消直飞','按 MENU，核对 Cancel Direct-To NAV。')
  }
  if (!plan.display && nearest.list) return key('display','CLR','收起最近机场','短按 CLR 逐层退出。')
  if (direct.active || p.navSource) {
    if (plan.display) return closePlan('display')
    if (direct.active) return key('display','D→ · DIRECT-TO','检查临时直飞','按左屏 D→ 打开直飞窗口，计划内容仍保留。')
    return key('display','CDI','切回 GPS','按左屏第 6 键 CDI 循环选源。')
  }
  if (!plan.mfd && mfdPage.page!=='map') return key('mfd','CLR','回到地图','长按右屏 CLR 约一秒。')
  const read=planReadRow(round,p)
  if (read===20) return {screen:'display',row:20,title:'核对活动航段',help:'点左屏顶部中央的品红箭头，核对 SIMA → '+via+'。',
    target:{no:'05',name:'导航状态',mark:'GPS',view:'display',point:[-15,-31,-619],note:''}}
  const screen=read && !visiblePlanList(plan.display) && visiblePlanList(plan.mfd)?'mfd':plan.display?'display':plan.mfd?'mfd':side
  const w=plan[screen]
  const button=(mark:string,title:string,help:string)=>key(screen,mark,title,help)
  const ids=plan.points.map(w=>w.id)
  const prefix=ids[0]!=='SIMA'?0:ids[1]!==end?1:2
  const phase=round.planPhase
  if (phase==='done') return {complete:true,title:'飞行计划完成',help:'已恢复 SIMA → '+end+'。移动光标只改变插入位置，品红箭头标出当前航段。'}
  if (!w) return button('FPL','打开飞行计划','按'+(screen==='display'?'左':'右')+'屏 D→ 正下方的 FPL。'+(ids.length?'核对 '+ids.join(' → ')+'。':'从空计划逐点录入 SIMA → '+end+'。'))
  const {cursor,row,entry,remove,modified}=w
  if (modified) return button('ENT','核对另一屏的修改','按 ENT 回列表，重新确认行号和标识。')
  // 三点顺序没变，保留已读的行。先让学员选回第一段，再继续取样。
  if (phase==='inserted' && round.picks.length<4 && plan.leg!==1) return selectLegStep(screen,w,1,via,mfdPage.menuOnlyLeg)
  const deleting=phase?1:prefix
  const extra=!phase && prefix<ids.length
  const mustDelete=!read && (extra || !!phase)
  const desired=mustDelete?deleting:prefix===2?1:prefix
  const id=prefix===0?'SIMA':prefix===1?end:via
  if (remove) {
    if (!mustDelete || row!==desired) return button('CLR','放弃这次删除','按 CLR，原计划保持不变。')
    if (phase==='inserted') return button('CLR','先放弃删除','核对 Remove '+via+'?，短按 CLR。观察三点都还在。')
    return button('ENT','确认删除 '+ids[row],'核对 Remove '+ids[row]+'?，按 ENT。'+(extra?'移除多余点，再按顺序录入。':'看活动段与列表一起更新。'))
  }
  if (entry && (read || mustDelete || row!==desired)) return button('CLR','先退出输入','短按 CLR 取消未确认的输入，核对插入位置。')
  if (w.activate) return button('CLR','退出选段','短按 CLR，不改变当前活动段。')
  if (read) return planRowStep(screen,read-22,ids[read-22])
  if (!cursor) return button('FMS','激活光标','点右下角 FMS 小旋钮中心 PUSH CRSR，观察青色高亮。')
  if (row!==desired) {
    const delta=desired-row
    return {title:'选中 '+(ids[desired]??'末尾空行'),help:'向'+(delta>0?'上':'下')+'拖 FMS 外圈 '+Math.abs(delta)+' 格，每格约 9 像素。'+(mustDelete?'核对要删除的行。':'新点会插在高亮行之前。'),
      target:{...navigationKey(screen,'FMS'),point:[screen==='display'?119:465,-180,-605]}}
  }
  if (mustDelete) return button('CLR','尝试删除 '+ids[row],'短按 FMS 上方的 CLR，出现 Remove? 后先核对标识。')
  if (!entry) return button('FMS',(ids[row]?'在 '+ids[row]+' 前插入 ':'追加 ')+id,'向下拖 FMS 内圈一格，打开课堂候选。也可向上拖一格开空白窗手输。')
  if (entry.menu!==null) {
    const n=waypoints.findIndex(w=>w.id===id)-entry.menu
    if (n) return button('FMS','选择 '+id,'向'+(n>0?'上':'下')+'拖内圈 '+Math.abs(n)+' 格，每格约 9 像素。核对高亮标识。')
  } else if (entry.target?.id!==id) return button('CLR','核对输入 · '+id,'可继续用内圈选字、外圈移位，或按 CLR 退出后从候选选择。')
  return button('ENT','确认 '+id,'按 FMS 上方的 ENT，立即写入这一个点。')
}

export function planTransition(scene:PlanScene,round:GroundRound,a:Panel,b:Panel,input?:Command):GroundRound {
  const reset={scene,picks:[]}
  if (readings(b).backup) return reset
  if (input?.type!=='FMS') return round
  const {end,via}=cases[scene]
  const w=a.plan[input.screen]
  const next={...round,message:undefined}
  if (!w || w.row!==1) return a.plan.points!==b.plan.points?reset:next
  if (input.action==='clr' && w.remove && round.planPhase==='inserted' && round.picks.length===4)
    return {...next,planPhase:'kept'}
  if (a.plan.points===b.plan.points) return next
  if (input.action!=='ent') return reset
  if (w.remove && round.planPhase==='kept') return {...next,planPhase:'done'}
  const points=b.plan.points
  if (w.entry && points.length===3 && points[0].id==='SIMA' && points[1].id===via && points[2].id===end)
    return {...reset,planPhase:'inserted'}
  return reset
}
