import type { Pick, Screen } from './assessment'
import { format } from './catalog'
import { cdiCases, cdiData, cdiWindows, cdiX, sources, type CdiScene } from './cdi'
import type { GroundRound, GroundStep } from './ground'
import { details, explain } from './devices'
import { navMHz, readings, type Command, type Panel } from './panel'
import { navTuneStep } from './radioGround'

export function captureCdi(p:Panel,screen:Screen,row:number,at:number):Pick|undefined {
  const r=readings(p)
  const w=cdiWindows.find(w=>w.row===row)
  if (!w || r.pfd!=='on' || (screen==='display'?p.nearest.list || p.proc.display || p.plan.display || p.direct.display:!r.backup || r.mfd!=='on')) return
  const {source,feedback}=cdiData(p,r)
  const value=row===18?source:(p.navSource?format('Course',p.controls.Course)+' · ':'')+feedback
  return {screen,row,at,label:w.label,value}
}

export function cdiTask(scene:CdiScene) {
  const {radio,station,turn}=cdiCases[scene]
  return '先点罗盘旁 112.20 对应的来源和下方反馈。切到 NAV'+radio+' 的 '+station+'，点来源。转 CRS 至 '+format('Course',turn)+'，点偏差。按压归中，再点偏差。'
}

export function cdiStep(scene:CdiScene,round:GroundRound,p:Panel):GroundStep {
  const {pfd,mfd,backup}=readings(p)
  if (!p.controls.Bat) return {title:'恢复主电池',help:'按左下方红色 MASTER 右片 BAT。等双屏完成自检后重新核对。',target:explain('Bat')}
  if (!p.controls.Bus2) return {title:'接通 BUS 2',help:'按白色 AVIONICS 右片，恢复 NAV2、音频板和右屏。红叉表示设备不可用。',target:explain('Bus2')}
  if (pfd!=='on' || mfd!=='on') return {title:'等双屏就绪',help:'自检期间暂不取样。'}
  const nrst=details.find(d=>d.mark==='NRST')!
  if (p.altimeter.menu || p.xpdr.page!=='home') return {title:'退出子菜单',help:'按第 11 键 Back，逐层回到显示 CDI 的首页。',target:{...nrst,mark:'Back'}}
  if (p.nearest.list) return {title:'收起最近机场',help:'窗口挡住了航道和来源，再按一次 NRST。',target:nrst}
  const n=round.picks.length
  const {radio,station,frequency,turn}=cdiCases[scene]
  const wanted=n<2?radio===1?2:1:radio
  const tune=navTuneStep(p,wanted,n<2?11220:frequency)
  if (tune) return tune
  if (p.navSource!==wanted) return {
    title:'切到 '+sources[wanted],target:details.find(d=>d.mark==='CDI'),
    help:(p.navSource?'罗盘当前选了 '+sources[p.navSource]+'。':p.direct.active?'GPS 正直飞 '+p.direct.active.id+'。':p.plan.approach?.active || p.plan.leg!==null?'GPS 有活动计划，查看顶栏。':'GPS 无活动航段，显示 NO LEG。')+
      '按左屏下沿第 6 键 CDI 循环选源。看罗盘右侧和左上角的绿色现用频率。'
  }
  function read(index:number,title:string,help:string):GroundStep {
    const {row,y,label}=cdiWindows[index]
    return {title,help,screen:'display',row,target:{no:'05',name:label,mark:label,view:'display',note:'',
      point:[(cdiX(backup)-512)*211/1024,(384-y)*158/768-100,-619]}}
  }
  if (!n) return read(0,'先点当前导航源','本组开始时已接通 '+station+' 识别音。看左屏下方罗盘，点右侧 CRS 下的来源。调谐和监听都不会切源。')
  if (n===1) return read(1,'核对无台反馈','点来源下的 NO SIG。现用 112.20 没有台标，没有偏差杆时不能判断居中。')
  if (n===2) return read(0,'点选有效来源','左上 NAV'+radio+' 现用 '+navMHz(frequency)+' 旁有 '+station+'。点罗盘右侧的来源，核对绿色'+(radio===1?'单':'双')+'线航道指针。')
  const target=explain('Course')
  if (n===3) {
    const delta=(turn-p.controls.Course+360)%360
    if (delta || round.courseAction!=='turned') return {title:'转 CRS 至 '+format('Course',turn),target,
      help:'左屏右框 CRS / BARO 小内圈'+(delta?delta<=180?'向上':'向下':'先转开一格，再转回。上下')+'拖动，每格 1°。大外圈调气压。'}
    return read(1,'点航道偏差','看绿色偏差杆，沿航道箭头看左右。点来源下方的反馈。TO 表示向台，L 在左，R 在右。')
  }
  if (n===4 && round.courseAction!=='centered') return {title:'按压 CRS 归中',target,help:'点一下刚才的小内圈中心 PUSH CRS CTR，观察偏差杆与向背台标记。'}
  if (n===4) return read(1,'读回归中结果','点来源下的反馈。CTR 表示偏差杆居中，还要看是向台 TO 还是背台 FROM。')
  return {complete:true,title:'导航源完成',help:station+' 向台居中。换频影响收台，音频板决定监听，CDI 决定罗盘使用的来源。'}
}

export function cdiRead(round:GroundRound,p:Panel,step:GroundStep,screen:Screen,row:number,at:number):GroundRound {
  if (step.complete) return round
  const pick=captureCdi(p,screen,row,at)
  if (!pick || row!==step.row) return {...round,message:step.row?'请核对罗盘旁的来源与反馈两行。':'先完成当前操作，再读屏。'}
  return {...round,picks:[...round.picks,pick],message:undefined}
}

export function cdiTransition(round:GroundRound,before:Panel,after:Panel,input?:Command):GroundRound {
  if (!input) return round
  const {scene,picks}=round
  if (!after.controls.Bat || !after.controls.Bus2) return {scene,picks:[]}
  const radio=before.navSource
  const changed=radio===1?before.nav.active1!==after.nav.active1:radio===2 && before.nav.active2!==after.nav.active2
  // 前两项为已完成的无台对照。中途切源或换台后，重新读取有效来源。
  if (radio!==after.navSource || changed) return {scene,picks:picks.length<2?[]:picks.slice(0,2)}
  if (picks.length>=3 && before.controls.Course!==after.controls.Course) {
    if (picks.length===4 && input.type==='CRS') return {scene,picks,courseAction:'centered'}
    return {scene,picks:picks.slice(0,3),courseAction:input.type==='SET'?'turned':undefined}
  }
  return round.message?{...round,message:undefined}:round
}
