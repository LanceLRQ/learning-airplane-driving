import type { GroundRound, GroundStep } from './ground'
import { details, explain } from './guide'
import { mfdLoad, mfdMenu } from './mfdPages'
import { airports } from './pfdNearest'
import { comPair, initialPanel, mhz, readings, type Command, type MfdScene, type Panel } from './panel'

export const mapAirport=(scene:MfdScene)=>scene==='map-alt'?'SIMC':'SIMB'

export function mfdStep(scene:MfdScene,round:GroundRound,p:Panel):GroundStep {
  const {audio,pfd,mfd,backup}=readings(p)
  const m=p.mfdPage
  const key=(mark:string)=>details.find(d=>d.mark===mark && d.view==='mfd')!
  const outer={...key('FMS'),point:[465,-180,-605] as [number,number,number]}
  const range=explain('Range')
  if (!p.controls.Bat) return {title:'接通 BAT',help:'红色 MASTER 右半片接通后，等主屏完成自检。',target:explain('Bat')}
  if (!p.controls.Bus2) return {title:'恢复 BUS 2',help:'接通白色 AVIONICS 右片。等右屏自检结束，断电前未确认的选择已取消。',target:explain('Bus2')}
  if (pfd!=='on' || mfd!=='on') return {title:'等待自检结束',help:'SYSTEM SELF TEST 期间不能读回或装载。'}
  if (backup) return {title:'恢复双屏',help:'备份时两屏都有发动机栏。再按音频板下方红键 DISPLAY BACKUP，回到常规显示。',target:explain('Backup')}
  if (m.page==='startup') return {title:'确认右屏启动页',help:'读完课堂数据范围后，按右屏 FMS 上方右键 ENT。检查地图与左侧发动机栏。',target:key('ENT')}
  const home={title:'长按 CLR 回地图',help:'按住右屏 FMS 上方左键 CLR 约一秒再松开。短按只取消当前窗口或光标。',target:key('CLR')}
  if (scene==='map-start') {
    if (m.page!=='map' || m.menu!==null || m.pointer) return home
    if (!round.restored) return {title:'试用显示备份',help:'按音频板下方红键 DISPLAY BACKUP。对比两块屏的姿态与发动机栏。',target:explain('Backup')}
    return {title:'已恢复地图',complete:true,help:'试试断开再接通 BUS 2。右屏黑屏时左屏保留发动机栏，自检后再按右屏 ENT。'}
  }
  if (audio.tx) return {title:'松开 PTT',help:'等 TX 消失，再核对发话台。'}
  if (audio.mic!==1) return {title:'恢复 COM1 发话',help:'点两屏间音频板左上角 MIC 1。',target:explain('Mic1')}
  const start=initialPanel(scene)
  for (const radio of [1,2] as const) {
    const [active,standby]=comPair(p,radio)
    const [old,spare]=comPair(start,radio)
    if (active===old && (radio===2 || standby===spare)) continue
    const desired=active!==old?old:spare
    const swap=p.com.selected===radio && active!==old && standby===old
    return {title:'还原 COM'+radio,target:swap?details.find(d=>d.mark==='COM ↔'):explain('COM'),
      help:p.com.selected!==radio?'按 COM 小旋钮选中第 '+radio+' 行。':swap?'短按 COM ↔，把原值换回现用。':
        '用 COM 外圈调整数、内圈调小数，把待用调至 '+mhz(desired)+'。'+
          (active===old?'还原后从右屏重新装入 COM2 待用。':'再按 COM ↔ 换回现用。')}
  }
  const id=mapAirport(scene)
  const cancel={title:'短按 CLR 取消',help:'误选时点一下右屏 CLR，回到上一层。频率保持原值。',target:key('CLR')}
  if (!round.frequency) {
    if (m.pointer) return {title:'先退出指针',help:'再点一次 RANGE 回中，再换页组。',target:range}
    if (m.menu!==null) {
      if (m.page!=='airports') return cancel
      const selected=airports(p.nearest)[m.airport].id===id
      const index=selected?1:0
      const option=mfdMenu(m)[index]
      if (m.menu!==index) return {title:selected?'选择频率窗口':'先选机场窗口',
        help:'向'+(selected?'上':'下')+'拖 FMS 小旋钮一格，高亮 '+option+'。',target:key('FMS')}
      return {title:selected?'确认频率窗口':'确认机场窗口',
        help:'按 ENT 确认 '+option+'，'+(selected?'核对 '+id+' 的 COM 频率。':'再选 '+id+'。'),target:key('ENT')}
    }
    if (m.page==='map') return {title:'从右屏查 '+id,help:'退出光标后转右屏 FMS 大圈到 NRST，再用小圈找 Nearest Airports。本网页只收录 MAP、NRST 两组。',target:outer}
    if (m.page==='intersections') return {title:'回到机场页',help:'这是交叉点。保持光标关闭，转 FMS 小圈，核对 Nearest Airports 页名。',target:key('FMS')}
    if (!m.cursor) return {title:'激活机场光标',help:'点 FMS 旋钮中心 PUSH CRSR，观察机场栏青色高亮。',target:key('FMS')}
    const delta=airports(p.nearest).findIndex(a=>a.id===id)-m.airport
    if (m.load!==null && (delta || m.load===0)) return cancel
    if (delta && m.cursor==='freq') return {title:'返回机场栏',help:'点右屏第 5 键 APT，重新选择 '+id+'。',target:key('APT')}
    if (delta) return {title:'选中 '+id,help:'按住 FMS 小旋钮向'+(delta>0?'上':'下')+'拖，每格约 9 像素。看机场标识旁的高亮。',target:key('FMS')}
    if (m.cursor==='apt') return {title:'切到频率栏',help:'向上转 FMS 外圈，或按右屏下沿第 7 键 FREQ，核对 '+id+' 的 COM 数字。也可在 MENU 里选频率窗口。',target:key('FREQ')}
    if (m.load===null) {
      if (m.directFrequency && p.com.selected!==2) return {title:'先选 COM2 待用',help:'按 COM 小旋钮，核对青框在第二台。MIC 1 保持发话。',target:explain('COM')}
      return {title:m.directFrequency?'装入 COM2 待用':'打开 Load Frequency',
        help:'按右屏 ENT，先看 COM 待用栏。若出现 Load Frequency，再选 COM2 Standby 确认。',target:key('ENT')}
    }
    if (m.load!==3) return {title:'选 COM2 待用',help:'向上拖 FMS 小旋钮'+(m.load===2?'一':'两')+'格，选 COM2 Standby。Active 是现用，误选可短按 CLR。',target:key('FMS')}
    return {title:'按 ENT 确认',help:'核对 COM2 Standby，按右屏 ENT。只应改变右上角下排右栏。',target:key('ENT')}
  }
  if (!round.picks.length) {
    if (p.com.vol2Ticks) return {title:'等 VOL 消失',help:'音量暂时遮住待用频率。等数字恢复再读回。'}
    return {title:'读回 COM2 待用',help:'点屏幕右上角下排右栏。核对另一列和 COM1 都没变。',screen:'mfd',row:4,
      target:{no:'10',name:'通信待用频率',mark:'COM2 待用',view:'mfd',note:'',point:[346+(895-512)*211/1024,(384-52)*158/768-100,-619]}}
  }
  if (m.page!=='map') return home
  if (m.menu!==null) return round.mapPhase==='centered'?{title:'确认 Declutter',help:'按 ENT 切换地图细节。观察道路、空域或机场符号的变化。',target:key('ENT')}:cancel
  if (m.pointer) return round.mapPhase==='zoomed' && !m.pointer.x && !m.pointer.y?
    {title:'平移地图',help:'在 RANGE 旋钮上向右拖动，观察指针距离与飞机符号的位置。',target:range}:
    {title:'按 RANGE 回中',help:'再按一次 RANGE。指针消失，飞机回到中央，量程保持不变。',target:range}
  if (!round.mapPhase) return {title:'转 RANGE 缩放',help:'在右框中部 RANGE 上向'+(p.controls.Range===6?'下':'上')+'拖一格，观察右下角 NM 和地图比例。',target:range}
  if (round.mapPhase==='zoomed') return {title:'按 RANGE 开指针',help:'点一下 RANGE 中心 PUSH PAN，确认出现指针。',target:range}
  if (round.mapPhase==='centered') return {title:'调整地图细节',help:'按 RANGE 下方的 MENU，找到 Declutter。也可以按屏底 Detail。',target:key('MENU')}
  return {title:'右屏与地图完成',help:'只改了 COM2 待用。已验证量程、平移、回中和图层。按 Detail 可循环恢复全部细节。',complete:true}
}

export function mfdTransition(scene:MfdScene,round:GroundRound,before:Panel,after:Panel,input?:Command):GroundRound {
  const {pfd,mfd,backup}=readings(after)
  const reset={scene,picks:[]}
  if (pfd!=='on' || mfd!=='on') return reset
  const a=before.mfdPage,b=after.mfdPage
  if (scene==='map-start') return before.controls.Backup && !backup && b.page==='map'?{...reset,restored:true}:round
  const source=mfdLoad(before,after,input)
  if (source) return source.radio===2 && source.standby && source.id===mapAirport(scene)?{...reset,frequency:'loaded'}:reset
  if (before.controls.COM!==after.controls.COM || before.com.active1!==after.com.active1 ||
    before.com.active2!==after.com.active2 || before.com.standby2!==after.com.standby2) return reset
  if (input && round.message) round={...round,message:undefined}
  if (!input || !round.picks.length || backup || a.page!=='map' || b.page!=='map') return round
  if (!round.mapPhase && before.controls.Range!==after.controls.Range) return {...round,mapPhase:'zoomed'}
  if (round.mapPhase==='zoomed' && input.type==='FMS' && input.action==='pointer' && a.pointer &&
      (a.pointer.x || a.pointer.y) && !b.pointer) return {...round,mapPhase:'centered'}
  if (round.mapPhase==='centered' && a.detail!==b.detail) return {...round,mapPhase:'done'}
  return round
}
