import type { Screen } from './assessment'
import { fixedEisRun } from './eis'
import type { GroundRound, GroundStep } from './ground'
import { details, explain } from './devices'
import { readings, type Panel } from './panel'

export const eisTask='单屏点左 RPM。恢复双屏，点右 RPM、流量、油压、油温、排气温度、左右油量和工时。切系统页点已用、余量，返回。打开备份，依次点左、右 RPM，再恢复地图。'

const normal=[
  [170,'核对右屏转速','地图左边找到 RPM。和刚才左屏读的是同一台发动机。'],
  [281,'读燃油流量','点 FFLOW。GPH 表示每小时多少美制加仑。'],
  [366,'读滑油压力','点下一条 OIL PRES。看压力单位 PSI 和指针位置。'],
  [418,'读滑油温度','点 OIL TEMP。这里用华氏度，和上方压力分开看。'],
  [442,'读排气温度','点 EGT。这里只示意排气温度，不提供气缸头温度 CHT。'],
  [498,'点左油箱指示','在 FUEL QTY 下点左半边 L。GAL 表示美制加仑。'],
  [499,'点右油箱指示','在同一行点右半边 R。两箱分别指示，记下合计量。'],
  [532,'读发动机工时','在电气区上方点 ENG HRS。末位是十分之一小时。']
] as const

export function eisBack(screen:Screen):GroundStep {
  return {title:'返回'+(screen==='mfd'?'右':'左')+'屏首页',help:'按该屏下沿第 11 键 Back，逐层恢复常规栏和首页软键。',
    target:{no:screen==='mfd'?'10':'05',name:'返回',mark:'Back',view:screen,point:[screen==='mfd'?421.825:75.825,-186.7,-610],note:''}}
}

export function eisStep(round:GroundRound,p:Panel):GroundStep {
  const n=round.picks.length,c=p.controls,m=p.mfdPage
  const {pfd,mfd,steady}=readings(p)
  const key=(screen:Screen,mark:string,title:string,help:string):GroundStep=>{
    const target=details.find(d=>d.view===screen && d.mark===mark)
    return {title,help,target}
  }
  const read=(screen:Screen,row:number,title:string,help:string):GroundStep=>({
    screen,row,title,help,target:{...details.find(d=>d.readout===row)!,view:screen}
  })
  if (!c.Bat || !c.Alt) return {title:'恢复主电源',help:'接通红色 MASTER 的 BAT 和 ALT，等屏幕完成自检。',target:explain(c.Bat?'Alt':'Bat')}
  if (!fixedEisRun(p))
    return {title:'恢复固定运转样例',help:'发动机或操纵位置已改变。点「重新开始」恢复当前组，再从单屏取样。'}
  if (!steady || pfd!=='on') return {title:'等发动机和左屏就绪',help:'转速稳定、屏幕自检结束后再取样。'}
  if (p.xpdr.page!=='home' || p.altimeter.menu || p.eis.display!=='home') return eisBack('display')
  if (p.nearest.list) return key('display','NRST','收起左屏列表','再按左屏下沿 NRST。')
  if (c.Backup && (n<11 || !c.Bus2)) return {title:'先退出备份',help:'按两屏中间下方的红色 DISPLAY BACKUP。',target:explain('Backup')}
  if (!n) {
    if (c.Bus2) return {title:'回到单屏',help:'关白色 AVIONICS 右片 BUS 2，让发动机栏回到左屏后重新取样。',target:explain('Bus2')}
    return read('display',170,'单屏读转速','右屏无电。点左屏左上方的 RPM 表。清晰的零才是零转速，黑屏不能读数。')
  }
  if (!c.Bus2) return {title:'接通 BUS 2',help:'按白色 AVIONICS 右片。等右屏自检结束，观察发动机栏转移。',target:explain('Bus2')}
  if (mfd!=='on') return {title:'等右屏自检结束',help:'自检中仍在左屏显示，地图出现后再点右屏。'}
  const offMap=!c.Backup && (m.menu!==null || m.load!==null || m.page!=='map' || m.pointer)
  if (p.eis.mfd!=='home' && (n<9 || n>=11 || offMap)) return eisBack('mfd')
  if (offMap)
    return key('mfd','CLR','回到右屏地图','长按右屏 CLR 回图，关闭窗口和指针。')
  if (n<=normal.length) {
    const [row,title,help]=normal[n-1]
    return read('mfd',row,title,help)
  }
  if (n<11) {
    if (p.eis.mfd==='home') return key('mfd','Engine','打开发动机菜单','按右屏下沿第 1 键 Engine，看屏底软键改变。')
    if (p.eis.mfd==='engine') return key('mfd','System','切到系统页','按同排第 3 键 System，找到 Fuel Calc。')
    return n===9?read('mfd',396,'读累计已用量','点 GAL Used。流量按时间累计得到已用量，别点上方的每小时流量。'):
      read('mfd',430,'读计算剩余量','点 GAL REM。对照两箱指示之和，想想累计器上次从多少开始算。')
  }
  if (n===13 && !c.Backup) return {complete:true,title:'发动机与油量完成',
    help:'两箱指示合计 34 GAL。累计器从'+(round.scene==='eis'?' 40':' 46')+' GAL 扣去 6 GAL。换组对照，分箱指示相同，计算余量可以不同。'}
  if (!c.Backup) return {title:'比较显示备份',help:'按两屏之间音频板下方的红键 DISPLAY BACKUP，两屏都应显示发动机栏。',target:explain('Backup')}
  if (n===11) return read('display',170,'点备份左屏 RPM','先点左屏转速表。')
  if (n===12) return read('mfd',170,'点备份右屏 RPM','再点右屏转速表，对照同一时刻的转速。')
  return {title:'恢复常规双屏',help:'再按红键 DISPLAY BACKUP，核对地图恢复。',target:explain('Backup')}
}

export function eisTransition(round:GroundRound,before:Panel,after:Panel):GroundRound {
  const {scene,picks}=round
  const r=readings(after)
  if (picks.length && (!r.steady || !fixedEisRun(after) || !after.controls.Bat || !after.controls.Alt ||
      r.pfd!=='on' || before.controls.Bus2 && !after.controls.Bus2))
    return {scene,picks:[],message:'供电或运转条件改变，原读数已过期。'}
  if (picks.length===12 && !after.controls.Backup) return {scene,picks:picks.slice(0,11),message:'请在备份显示时重新比较两屏。'}
  return round.message && before.controls!==after.controls?{...round,message:undefined}:round
}
