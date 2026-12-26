import { captureNavigation, type Screen } from './assessment'
import { cancelLabel, type DirectScene } from './directTo'
import type { GroundRound, GroundStep } from './ground'
import { details, explain } from './guide'
import { visibleRoute } from './mfdPages'
import { airports } from './pfdNearest'
import { ranges, readings, type Command, type Panel } from './panel'

export const directTarget=(scene:DirectScene)=>scene==='direct'?'SIMB':'SIMC'
export const navigationKey=(screen:Screen,mark:string)=>details.find(d=>d.view===screen && d.mark===mark)!
export function closeDirect(screen:Screen):GroundStep {
  return {title:'退出直飞窗口',help:'短按'+(screen==='display'?'左':'右')+'屏 CLR，已生效的目标保持不变。',target:navigationKey(screen,'CLR')}
}

export function navigationBlocker(p:Panel):GroundStep|undefined {
  const m=p.mfdPage
  const {pfd,mfd,backup}=readings(p)
  if (!p.controls.Bat) return {title:'恢复主电池',help:'接通红色 MASTER 右片 BAT，等双屏就绪。',target:explain('Bat')}
  if (!p.controls.Bus2) return {title:'恢复右屏',help:'接通白色 AVIONICS 右片 BUS 2，重新核对导航。',target:explain('Bus2')}
  if (pfd!=='on' || mfd!=='on') return {title:'等待自检结束',help:'出现 SYSTEM SELF TEST 时不能选目标或读回。'}
  if (backup) return {title:'恢复双屏',help:'按音频板下方的 DISPLAY BACKUP。备份画面没有地图，未确认的选择已放弃。',target:explain('Backup')}
  if (p.altimeter.menu || p.xpdr.page!=='home') return {title:'返回左屏首页',help:'点左屏第 11 键 Back 逐层退出。',target:{...navigationKey('display','NRST'),mark:'Back'}}
  if (m.menu!==null || m.load!==null || m.pointer) return {title:'退出右屏菜单或指针',help:'短按右屏 CLR，保留原值。',target:navigationKey('mfd','CLR')}
}

export const top=(title:string,help:string):GroundStep=>({screen:'display',row:20,title,help,
  target:{no:'05',name:'导航状态',mark:'GPS',view:'display',point:[-15,-31,-619],note:''}})

export function navigationReadStep(round:GroundRound,p:Panel,id:string):GroundStep {
  if (!round.picks.length) return top('读回左屏目标','点左屏顶栏中央品红色的 D→ '+id+'，核对 DIS 海里数。BRG 是目标方位。')
  const line=visibleRoute(p)
  if (!line) return {title:'调整右屏量程',help:'上下拖 RANGE 至 '+(round.scene.endsWith('-alt')?20:10)+' NM，让飞机和目标清晰可见。当前 '+ranges[p.controls.Range]+' NM。',target:explain('Range')}
  return {screen:'mfd',row:21,title:'读回右屏路线',help:'点右屏地图上从飞机连向 '+id+' 的品红线。停机时没有实际航迹。',
    target:{no:'10',name:'直飞路线',mark:'D→ '+id,view:'mfd',point:[346+(96+line.dx/2)*211/1024,-100-(31+line.dy/2)*158/768,-619],note:''}}
}

export function directStep(scene:DirectScene,round:GroundRound,p:Panel):GroundStep {
  const {direct,mfdPage:m,nearest:{list}}=p
  const id=directTarget(scene),phase=round.directPhase
  const {active}=direct
  const side=direct.display?'display':direct.mfd?'mfd':list?'display':m.page!=='map'?'mfd':round.directSide ?? (scene==='direct'?'display':'mfd')
  const draft=direct[side]
  const action=(mark:string,title:string,help:string):GroundStep=>({title,help,target:navigationKey(side,mark)})
  const open=()=>action('D→ · DIRECT-TO','按 D→ 查看 '+(active?.id??id),(side==='display'?'左':'右')+'屏 RANGE 下方第一排左键。青色表示待确认，顶部才是有效目标。')
  if (active && !draft) {
    if (list) return list.info ? action('CLR','返回机场列表','按 CLR 退出资料，准备收起列表。') :
      action('NRST','收起机场列表','按左屏 NRST 关掉列表，避免把高亮项带入窗口。')
    if (m.page!=='map') return action('CLR','长按 CLR 回地图','按住右屏 CLR 约一秒，直到显示 NAVIGATION MAP。')
  }
  if (draft && draft.menu!==null) return action('CLR','返回直飞窗口','短按 CLR 退出候选菜单。')
  const retry=!!active && (active.id!==id || !phase || phase==='previewed')
  if (active && (retry || phase==='exited')) {
    if (!draft) return open()
    if (draft.phase!=='cancel') return action('MENU',retry?'先取消当前直飞':'打开直飞菜单','点 D→ 旁的 MENU。'+(retry?'重新练习前先恢复无引导。':'刚才关窗后，目标仍然有效。'))
    return action('ENT','确认取消直飞','核对 '+cancelLabel+' 和 '+active.id+'，按 ENT 取消引导。')
  }
  if (draft) {
    if (active) return closeDirect(side)
    if (draft.source!=='list' || draft.target?.id!==id) return action('CLR','回到机场标识','短按 CLR。把光标移到 '+id+' 标识上，频率栏只用来调台。')
    if (!draft.cursor) return action('FMS','恢复光标','点 FMS 小旋钮中心，检查高亮。')
    if (phase==='previewed' && !round.directReopened?.[side])
      return action('CLR','先关闭旧预览','另一屏退出预览时，这边的窗口还开着。按 CLR 关闭，再选机场标识，按 D→ 重开。')
    if (draft.phase==='preview') return action('ENT','按一次 ENT','看 '+id+' 的距离与方位。按 FMS 上方右键 ENT，留意 Activate? 是否高亮。')
    return phase==='previewed'?action('ENT','激活 '+id,'现在 Activate? 已高亮。再按一次 ENT，核对两屏的变化。'):
      action('CLR','停在 Activate?','顶部仍是 NO LEG。先短按 FMS 上方左键 CLR 退出，确认没有改变引导。')
  }
  if (p.navSource) return {title:'切回 GPS',help:'按左屏第 6 键 CDI 循环选源。直飞不会替你切换罗盘来源。',target:navigationKey('display','CDI')}
  if (phase==='canceled') return round.picks.length===3?
    {title:'列表直飞完成',help:'无活动计划，取消直飞后没有引导。换组可从另一屏再试一次。',complete:true}:
    top('核对取消结果','右屏品红线已消失。点左屏顶部中央 NO LEG，确认已无活动航段。')
  if (active) {
    return round.picks.length===2?open():navigationReadStep(round,p,id)
  }
  const index=airports(p.nearest).findIndex(a=>a.id===id)
  if (side==='display') {
    if (!list) return action('NRST','从 SIMA 直飞 '+id,'左屏顶部 NO LEG 表示没有活动航段。按下沿第 11 键 NRST 打开最近机场。')
    if (list.info) return action('CLR','返回机场列表','按 CLR 从资料页返回。标识高亮时直接按 D→。')
    if (!list.cursor) return action('FMS','恢复光标','按右下角 FMS 小旋钮中心 PUSH CRSR。')
    if (list.cell===index*2) return open()
    return action('FMS','选中 '+id+' 标识','向'+(list.cell<index*2?'上':'下')+'拖右下角 FMS，每格约 9 像素。高亮左列标识，避开 COM 数字。')
  }
  if (m.page==='map') return {title:'从右屏直飞 '+id,help:'飞机停在 SIMA。点右屏 FMS 外圈左缘，切到 NRST 组。',target:{...navigationKey('mfd','FMS'),point:[465,-180,-605]}}
  if (m.page==='intersections') return action('FMS','切回机场页','下拖内圈一格至 Nearest Airports。')
  if (!m.cursor) return action('FMS','打开机场光标','点右下角 FMS 中心，检查机场标识出现青色高亮。')
  if (m.cursor==='freq') return action('APT','回到机场栏','按屏底第 5 键 APT，从频率栏切回标识。')
  if (m.airport===index) return open()
  return action('FMS','选中 '+id+' 标识','向'+(m.airport<index?'上':'下')+'拖内圈，每格约 9 像素。核对机场行高亮。')
}

export function directRead(round:GroundRound,p:Panel,expected:number|undefined,screen:Screen,row:number,at:number):GroundRound {
  if (!expected) return round
  const pick=captureNavigation(p,screen,row,at)
  if (!pick || expected!==row) return {...round,message:'请核对屏幕位置。'}
  return {...round,picks:[...round.picks,pick],message:undefined}
}

export function directTransition(scene:DirectScene,round:GroundRound,a:Panel,b:Panel,input?:Command):GroundRound {
  const reset={scene,picks:[]}
  if (readings(b).backup) return reset
  if (input?.type!=='FMS') return round
  const {screen,action}=input
  const draft=a.direct[screen],id=directTarget(scene)
  const next={...round,message:undefined}
  if (action==='nrst' || action==='outer') next.directSide=screen
  if (round.directPhase==='previewed' && action==='direct' && !draft && b.direct[screen])
    next.directReopened={...round.directReopened,[screen]:true}
  if (!draft || b.direct[screen]) return next
  if (action==='clr' || action==='direct') {
    if (round.directPhase!=='previewed' && !a.direct.active && draft.phase==='activate' && draft.source==='list' && draft.target?.id===id)
      return {...reset,directPhase:'previewed',directSide:screen}
    if (round.directPhase==='guided' && round.picks.length===2 && draft.phase==='preview' && draft.target?.id===id)
      return {...next,directPhase:'exited',directSide:screen}
  }
  if (action!=='ent') return next
  if (draft.phase==='cancel') return round.directPhase==='exited' && a.direct.active?.id===id ?
    {...next,directPhase:'canceled'} : reset
  return round.directPhase==='previewed' && draft.source==='list' && round.directReopened?.[screen] && b.direct.active?.id===id ?
    {...reset,directPhase:'guided',directSide:screen} : reset
}
