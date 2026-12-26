import { captureCom, type Screen } from './assessment'
import type { GroundRound, GroundStep } from './ground'
import { details, explain } from './guide'
import { comPair, comVolume, initialPanel, mhz, readings, type AvionicsScene, type Command, type Panel } from './panel'
import { airports, loadedAirport } from './pfdNearest'

export function nearestTarget(scene:AvionicsScene) {
  return scene==='nearest' ? {radio:2,id:'SIMB'} as const : {radio:1,id:'SIMC'} as const
}

export function nearestStep(scene:AvionicsScene,round:GroundRound,p:Panel):GroundStep {
  const {radio,id}=nearestTarget(scene)
  const other=radio===2?1:2
  const {audio,pfd,mfd}=readings(p)
  const key=(mark:string)=>details.find(d=>d.mark===mark)!
  const select=(n:number)=>({title:'选中 COM'+n,help:'点屏框右上 COM 小旋钮中心，青框移到'+(n===1?'上':'下')+'排。MIC 1 仍负责发话。',target:explain('COM')})
  if (!p.controls.Bat) return {title:'恢复主电池供电',help:'接通左下方红色 MASTER 的 BAT，等左屏自检。',target:explain('Bat')}
  if (!p.controls.Bus2) return {title:'恢复 BUS 2 供电',help:'接通白色 AVIONICS 右片，等右屏和音频板恢复后重新查频。',target:explain('Bus2')}
  if (pfd!=='on' || mfd!=='on') return {title:'等双屏就绪',help:'自检和红叉期间不能取样。'}
  if (audio.tx) return {title:'松开 PTT',help:'发话会中断收听。等 TX 消失。'}
  if (audio.mic!==1) return {title:'保留 COM1 发话',help:'点音频板左列 MIC 1。要加听第二台，只需点右列 COM 2。',target:explain('Mic1')}
  if (p.altimeter.menu) return {title:'退出主屏选项',help:'按第 11 键 Back 返回，直到看到 NRST。',target:{...key('NRST'),mark:'Back'}}
  if (p.xpdr.page!=='home') return {title:'退出应答机菜单',help:'第 11 键现在是 Back。按它逐层返回，直到看到 NRST。',target:{...key('NRST'),mark:'Back'}}

  const start=initialPanel(scene)
  const original=comPair(start,radio)[0]
  const [active,standby]=comPair(p,radio)
  const [old,spare]=comPair(start,other)
  const [current,reserve]=comPair(p,other)
  const swapped=round.frequency==='swapped'
  const fixOther=current!==old || reserve!==spare
  if (fixOther || active!==(swapped?120825:original)) {
    const n=fixOther?other:radio
    if (p.com.selected!==n) return select(n)
    const desired=fixOther?current!==old?old:spare:original
    const title='还原 COM'+n
    if ((fixOther?reserve:standby)===desired)
      return {title,help:'先短按 COM ↔ 把 '+mhz(desired)+' 换回现用。查表装载后，先点待用读回再交换。',target:key('COM ↔')}
    return {title,help:'误改了频率。外圈调整数，内圈调小数，把待用调回 '+mhz(desired)+'。也可点「重新开始」。',target:explain('COM')}
  }
  const name='COM'+radio
  const list=p.nearest.list
  if (!round.frequency) {
    if (!list) return {title:'查 '+id+' · 目标 '+name,help:'按左屏下沿从左数第 11 键 NRST，打开最近机场。'+
      (standby===120825?'即使待用同值，也要从列表装入。':'退出或选错可重新打开。'),target:key('NRST')}
    if (list.info) return {title:'返回最近机场',help:'刚才选中的是机场标识。按 CLR 返回，再找 '+id+' 右侧的频率。',target:key('CLR')}
    if (!list.cursor) return {title:'恢复 FMS 光标',help:'点右下角 FMS 小旋钮中心 PUSH CRSR，恢复青色高亮。',target:key('FMS')}
    const delta=airports(p.nearest).findIndex(a=>a.id===id)*2+1-list.cell
    if (delta) return {title:'转 FMS 找 '+id,help:'按住左屏右下角 FMS 旋钮'+(delta>0?'向上':'向下')+'拖动，约 9 像素一格。让青色高亮落在 '+id+' 同行右侧的频率。',target:key('FMS')}
    if (p.com.selected!==radio) return select(radio)
    return {title:'按 ENT 装入 '+name,help:'核对青框所在行，按 FMS 上方右键 ENT。只改右边待用，左边现用保持原值。',target:key('ENT')}
  }
  if (list) return {title:'收起最近机场',help:'按 NRST 关窗，已装入的待用仍保留。',target:key('NRST')}
  const vol=radio===1?p.com.vol1Ticks:p.com.vol2Ticks
  if (!swapped) {
    if (vol) return {title:'等待待用值恢复',help:'VOL 暂时替代待用频率，等数字重新出现再核对。'}
    if (round.picks.length) return p.com.selected!==radio?select(radio):
      {title:'交换 '+name,help:'待用尚未接收。短按右上角 VOL 下方的 COM ↔，确认数字换到左边。',target:key('COM ↔')}
  } else {
    if (radio===2 && !p.controls.Listen2) return {title:'加听 COM 2',help:'点两屏之间音频板右列第二键 COM 2，保留 MIC 1。看 RX 和课堂天气字幕。',target:explain('Listen2')}
    if (!comVolume(p,radio)) return p.com.selected!==radio?select(radio):
      {title:'调高 '+name+' 音量',help:'向上拖右上角 VOL。网页静音也有字幕，但电台音量不能为零。',target:explain('COMVolume')}
    if (round.picks.length===2) return {complete:true,title:'左屏查频完成',help:id+' 的频率已从待用换到现用，'+name+' 正在接收。'}
  }
  const mark=name+(swapped?' RX':' 待用')
  return {title:'读回 '+mark,screen:'display',row:swapped?11+radio:radio*2,
    help:'点任一屏右上角'+(radio===1?'上':'下')+'排'+(swapped?'两栏之间的 RX，核对接收。':'右边的待用数字，确认现用未变。'),
    target:{no:'05',name:mark,mark,view:'display',note:'',point:[((swapped?827:895)-512)*211/1024,(384-(radio===1?20:52))*158/768-100,-619]}}
}

export function nearestRead(round:GroundRound,p:Panel,step:GroundStep,screen:Screen,row:number,at:number):GroundRound {
  if (!step.row) return round
  const pick=captureCom(p,screen,row,at)
  if (row!==step.row || !pick) return {...round,message:'位置不符，请核对电台行和栏位。'}
  return {...round,message:undefined,picks:[...round.picks,pick]}
}

export function nearestTransition(scene:AvionicsScene,round:GroundRound,before:Panel,after:Panel,input?:Command):GroundRound {
  const {radio,id}=nearestTarget(scene)
  const reset={scene,picks:[]}
  const {pfd,mfd,audio}=readings(after)
  if (pfd!=='on' || mfd!=='on') return reset
  const airport=loadedAirport(before,after,input)
  if (airport) return airport.id===id && before.com.selected===radio ? {...reset,frequency:'loaded'} :
    {...reset,message:airport.id===id?'装到了另一台，先恢复原频率。':'机场不符，请重新查找 '+id+'。'}
  const [active,standby]=comPair(after,radio)
  if (round.frequency==='loaded' && round.picks.length===1 && input?.type==='COM' && input.action==='swap' &&
      before.com.selected===radio && active===120825 && standby===comPair(initialPanel(scene),radio)[0])
    return {...round,frequency:'swapped',message:undefined}
  if (before.controls.COM!==after.controls.COM || before.com.active1!==after.com.active1 ||
      before.com.active2!==after.com.active2 || before.com.standby2!==after.com.standby2) return reset
  if (round.picks.length===2 && (audio.mic!==1 || audio.tx || !audio.volume || audio.source!==radio))
    return {...round,picks:round.picks.slice(0,1)}
  return input && round.message?{...round,message:undefined}:round
}
