import { autopilotPapers, assessPilot, pilotGoal, pilotMoments, pilotTargets } from './autopilotExam'
import { altimeterCases } from './altimeter'
import { captureAltitude } from './altimeterGround'
import { assessNavigation, navigationCards, navigationGoal, navigationStart, navigationTargets } from './navigationExam'
import { captureMode, capture, captureNavigation, captureCom, type Pick, type Screen } from './assessment'
import { cdiCases, cdiData } from './cdi'
import { captureCdi } from './cdiGround'
import { eisAvailable, fixedEisRun } from './eis'
import { mfdLoad } from './mfdPages'
import { airports, loadedAirport } from './pfdNearest'
import { initialPanel, mhz, navMHz, readings, type Panel } from './panel'
import type { Input } from './session'
import { appendMoment, type Moment } from './timeline'

export const subjects={freq:'查频',alt:'校表',cdi:'导航源',eis:'发动机读数',direct:'直飞',fpl:'改计划',leg:'恢复导航',proc:'辨认程序状态'}
export const cards={
  freqA:{kind:'freq',scene:'nearest',id:'SIMB'},freqB:{kind:'freq',scene:'map-alt',id:'SIMC'},
  altA:{kind:'alt',scene:'altimeter'},altB:{kind:'alt',scene:'altimeter-alt'},
  cdiA:{kind:'cdi',scene:'cdi'},cdiB:{kind:'cdi',scene:'cdi-alt'},
  eisA:{kind:'eis',scene:'eis'},eisB:{kind:'eis',scene:'eis-alt'},
  ...navigationCards,
  ...autopilotPapers
} as const
export type AvionicsPaper=keyof typeof cards
export function isNavigationCard(card:typeof cards[AvionicsPaper]) {
  return card.kind==='direct' || card.kind==='fpl' || card.kind==='leg' || card.kind==='proc'
}
export const targets={
  load:'列表装载',receive:'换频与接收',map:'返回地图',baro:'主表指示',standby:'备用高度表',altitude:'预选高度',
  source:'有效来源',course:'向台归中',rpm:'单屏转速',tanks:'分箱油量',remaining:'计算余量',
  ...navigationTargets,
  ...pilotTargets
}
type Target=keyof typeof targets
type Observation=Moment & {pick?:Pick;attempted?:number;input?:Input}
export type Finding={target:Target;moment:Moment;detail:string;deviation?:Moment;correction?:Moment}
export type AvionicsRound={
  paper:AvionicsPaper
  drill?:Target
  moments:Observation[]
  result?:{issues:Finding[];passed?:Finding[];duration:number}
}
const pressure=(n:number)=>(n/100).toFixed(2)

export function avionicsGoal(paper:AvionicsPaper) {
  const card=cards[paper]
  const p=initialPanel(card.scene)
  switch (card.kind) {
    case 'pilot':case 'hold':case 'track':case 'disconnect':return pilotGoal(card)
    case 'freq':return (paper==='freqA'?'从左屏列表查 SIMB，装入并点 COM2 待用。交换后加听，点 COM2 RX，原现用转为待用。':
      '从右屏列表查 SIMC，装入并点 COM2 待用，保留 COM2 现用，返回地图。')+
      '保留 MIC 1 和 COM1 两栏。初始现用 / 待用为 COM1 '+mhz(p.com.active1)+' / '+mhz(p.controls.COM)+'，COM2 '+mhz(p.com.active2)+' / '+mhz(p.com.standby2)+'。'
    case 'alt': {
      const s=altimeterCases[card.scene]
      return '两表从 '+pressure(s.initial)+' 调到 '+pressure(s.pressure)+' inHg，预选从 '+s.selected+' 改到 '+s.target+' ft。分别点主表指示高度、备用高度表和预选高度。'
    }
    case 'cdi': {
      const s=cdiCases[card.scene]
      return '选用 NAV'+s.radio+' 的 '+s.station+'（'+navMHz(s.frequency)+'），将航道向台归中。点选罗盘的来源和归中反馈。'
    }
    case 'eis':return '保持当前运转。单屏点左屏转速。恢复双屏，分别点右屏左箱、右箱油量和计算余量。交卷时恢复常规双屏地图。'
    default:return navigationGoal(card)
  }
}

export function avionicsPanel(paper:AvionicsPaper,drill?:Target) {
  const card=cards[paper]
  const p=initialPanel(card.scene)
  if (isNavigationCard(card)) return navigationStart(card,p,drill)
  if (drill==='receive' && card.kind==='freq') {
    p.com.selected=2
    p.com.standby2=airports(p.nearest).find(a=>a.id===card.id)!.frequency
  }
  if (drill==='map') p.mfdPage.page='airports'
  if (drill==='course' && card.kind==='cdi') p.navSource=p.nav.selected=cdiCases[card.scene].radio
  if (drill==='tanks' || drill==='remaining') {
    p.controls.Bus2=1
    p.mfdTicks=initialPanel('powered').mfdTicks
  }
  return p
}

// 每次转移单独保留，避免合并同一拍的连续操作时丢掉短暂失电或调离目标的记录。
export function avionicsTransition(round:AvionicsRound,a:Panel,b:Panel,at:number,input?:Input):AvionicsRound {
  if (round.result) return round
  const events=a.afcs?pilotMoments(at,a,b,input):appendMoment([],at,a,b,input)
  if (!events.length) return round
  return {...round,moments:[...round.moments,...events.map(event=>({...event,input}))]}
}

export function readAvionics(round:AvionicsRound,p:Panel,screen:Screen,row:number,at:number):AvionicsRound {
  if (round.result) return round
  // 航电题只接受退出弹窗后的发动机取证。旧课可直接读取没有被遮挡的仪表。
  const pick:Pick=p.afcs && !readings(p).pilotReady?{screen,row:0,at,label:'AP 练习',value:'供电条件不足，暂停取证'}:
    (p.afcs && captureMode(p,screen,row,at)) ?? captureNavigation(p,screen,row,at) ?? captureAltitude(p,screen,row,at) ?? captureCdi(p,screen,row,at) ??
    captureCom(p,screen,row,at) ?? capture(p,screen,eisAvailable(p,screen)?row:0,at)
  const title=(row===17?'':screen==='display'?'PFD · ':'MFD · ')+(pick.row?pick.label:row===20 && screen==='mfd'?'右屏顶栏':'点选位置')
  const event:Observation={at,title,detail:pick.value,lesson:5,important:true,snapshot:p,pick,attempted:row}
  return {...round,moments:[...round.moments,event]}
}

function onMap(p:Panel) {
  const m=p.mfdPage
  return !readings(p).backup && !p.proc.mfd && !p.plan.mfd && !p.direct.mfd && p.eis.mfd==='home' && m.page==='map' && m.menu===null && !m.pointer
}

// 只在交卷或单项补练时读时间线。独立的读数分开失效，漏项回到交卷画面。
export function assessAvionics({paper,drill,moments}:AvionicsRound,p:Panel,duration:number) {
  const card=cards[paper],start=avionicsPanel(paper,drill)
  const final:Moment={at:duration,title:'交卷',detail:'本项缺少操作或读数。',lesson:5,important:true,snapshot:p}
  if (card.kind==='pilot' || card.kind==='hold' || card.kind==='track' || card.kind==='disconnect')
    return assessPilot(card,{paper,drill,moments},start,final)
  if (isNavigationCard(card)) return assessNavigation(card,{paper,drill,moments},start,final)
  const issues:Finding[]=[]
  const first:Partial<Record<Target,Moment>>={}
  const picks=new Set<number>()
  const operated=new Set<Target>()
  let loaded=drill==='receive',swapped=false
  let a=start
  for (const m of moments) {
    const {snapshot:b,pick,input}=m
    const row=pick?.row,r=readings(b),c=b.controls
    const dual=r.pfd==='on' && r.mfd==='on'
    function miss(target:Target) { first[target] ??= m }
    function check(target:Target,id:number,valid:boolean) {
      if (m.attempted===id && !row) miss(target)
      if (valid && row===id) picks.add(id)
      if (!valid && (picks.delete(id) || row===id)) miss(target)
    }
    if (card.kind==='freq') {
      const left=loadedAirport(a,b,input),right=mfdLoad(a,b,input)
      const load=paper==='freqA'?left?.id===card.id && a.com.selected===2:right?.id===card.id && right.radio===2 && right.standby
      const changed=a.com.standby2!==b.com.standby2 || a.com.active2!==b.com.active2
      const swap=input?.type==='COM' && input.action==='swap' && a.com.selected===2
      if (load && dual && b.com.active2===start.com.active2) {
        loaded=true
        swapped=false
        picks.clear()
      } else if (swap && (loaded || swapped)) {
        swapped=!swapped
        loaded=!swapped
        if (swapped && (!picks.has(4) || paper==='freqB')) miss('load')
      } else if (changed || !dual || right?.radio===2 && right.standby || left && a.com.selected===2) {
        if (swapped || swap) miss('receive')
        if (loaded || swapped || swap || !dual) miss('load')
        loaded=swapped=false
        picks.clear()
      }
      if ((left || right) && !load || c.COM!==start.controls.COM || b.com.active1!==start.com.active1 || r.audio.mic!==1) miss('load')
      if (row===4 && loaded) picks.add(4)
      else if (pick && !swapped && !picks.has(4)) miss('load')
      check('receive',13,swapped && r.audio.mic===1 && r.audio.source===2 && !!r.audio.volume && !r.audio.tx)
      if (pick && swapped && row!==13) miss('receive')
      // 每次确认装载后重新核对回图。正常查表不算误离地图，已纠正的偏离不再回看。
      if (right || onMap(b)) delete first.map
      else if (operated.has('map') && onMap(a)) miss('map')
      if (!dual || right) operated.delete('map')
      else if (input?.type==='FMS' && input.screen==='mfd' && a.mfdPage.page!=='map' && b.mfdPage.page==='map') operated.add('map')
    } else if (card.kind==='alt') {
      const s=altimeterCases[card.scene]
      function dial(target:Target,id:'Baro'|'StandbyBaro'|'Altitude',row:number,goal:number) {
        const before=Math.round(a.controls[id]),after=Math.round(c[id])
        if (input && before!==after) {
          operated.add(target)
          if (Math.abs(after-goal)>Math.abs(before-goal)) miss(target)
        }
        check(target,row,dual && operated.has(target) && after===goal && (id!=='Baro' || b.altimeter.unit==='IN'))
      }
      dial('baro','Baro',15,s.pressure)
      dial('standby','StandbyBaro',17,s.pressure)
      dial('altitude','Altitude',16,s.target)
    } else if (card.kind==='cdi') {
      const s=cdiCases[card.scene],data=cdiData(b,r)
      const valid=dual && b.navSource===s.radio && data.station===s.station
      if (input?.type==='PFD' && a.navSource!==b.navSource) operated.add('source')
      if (input && a.controls.Course!==c.Course) operated.add('course')
      check('source',18,valid && operated.has('source'))
      check('course',19,valid && operated.has('course') && data.direction==='TO' && data.deviation===0)
    } else {
      const stable=r.pfd==='on' && r.steady && fixedEisRun(b) && c.Bat && c.Alt
      if (!stable || a.controls.Bus2 && !c.Bus2) {
        if (picks.has(170)) miss('rpm')
        picks.delete(170)
      }
      if (row===170) {
        if (stable && !c.Bus2 && pick?.screen==='display') picks.add(170)
        else miss('rpm')
      }
      if (input?.type==='SET' && input.id==='Bus2' && c.Bus2) operated.add('tanks')
      if (input?.type==='EIS' && input.screen==='mfd' && b.eis.mfd==='system') operated.add('remaining')
      if (!pick || pick.screen==='mfd' && !r.backup) {
        const ready=!!stable && dual && (!!start.controls.Bus2 || operated.has('tanks'))
        check('tanks',498,ready)
        check('tanks',499,ready)
        check('remaining',430,ready && operated.has('remaining'))
      } else if (m.attempted===498 || m.attempted===499) miss('tanks')
      else if (m.attempted===430) miss('remaining')
      // 同一错项可能缺读数，也可能未回图。各自记录与清除，交卷时按缺项回看。
      if (picks.has(430)) delete first.remaining
      else if (row===281 || row===396) miss('remaining')
      if (onMap(b)) delete first.map
      else if (picks.has(430) && onMap(a)) miss('map')
      if (!a.controls.Bus2 && c.Bus2 && !picks.has(170)) miss('rpm')
    }
    a=b
  }
  function check(target:Target,ok:boolean,detail:string,evidence=target) {
    if (!ok && (!drill || drill===target)) issues.push({target,detail,moment:first[evidence] ?? final})
  }
  const r=readings(p),dual=r.pfd==='on' && r.mfd==='on'
  if (card.kind==='freq') {
    const left=paper==='freqA'
    const preserved=r.audio.mic===1 && p.com.active1===start.com.active1 && p.controls.COM===start.controls.COM
    check('load',dual && preserved && picks.has(4) && (left || loaded && p.com.active2===start.com.active2),(left?'左屏 NRST 选频率，按 ENT。':'先选 COM2，再在右屏 FREQ 按 ENT，核对待用栏。若出现 Load Frequency，选 COM2 Standby 后确认。')+
      '点 COM2 待用，保留 COM1 和 MIC 1。')
    if (left) check('receive',dual && swapped && picks.has(13),'用 COM2 交换频率，保留 MIC 1，加听并点 RX。')
    else check('map',onMap(p) && operated.has('map'),'长按右屏 CLR 返回地图，退出显示备份。')
  } else if (card.kind==='alt') {
    check('baro',picks.has(15),'用 CRS / BARO 外圈设压，以 inHg 显示，点高度带中间的白字。')
    check('standby',picks.has(17),'用备用表左下旋钮单独设压，再点圆表。')
    check('altitude',picks.has(16),'转 ALT 外圈调千位，内圈调百位。点高度带顶部青字。')
  } else if (card.kind==='cdi') {
    check('source',picks.has(18),'用 CDI 选台并点罗盘来源。听到台标不代表选对了来源。')
    check('course',picks.has(19),'在有效来源上转动或按压 CRS，点选向台居中反馈 TO CTR。')
  } else {
    check('rpm',picks.has(170),'保持固定运转，BUS 2 断开时点左屏 RPM。')
    check('tanks',picks.has(498) && picks.has(499),'双屏就绪后，在右屏分别点 FUEL QTY 的 L 和 R。')
    check('remaining',picks.has(430) && onMap(p),'按右屏 Engine、System，点 GAL REM。按 Back 返回常规栏和地图。',
      picks.has(430)?'map':'remaining')
  }
  // 同一拍可有多次点读，交卷时才发现的漏项排在实际操作之后。
  const order=(m:Moment)=>m===final?moments.length:moments.indexOf(m)
  return {issues:issues.sort((x,y)=>order(x.moment)-order(y.moment)),duration}
}
