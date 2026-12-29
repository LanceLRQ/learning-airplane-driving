import { altimeterData, bearing } from './altimeter'
import type { AvionicsRound, Finding } from './avionicsExam'
import { guidance } from './flightPlan'
import { readings, type Panel } from './panel'
import type { Input } from './session'
import { appendMoment, type Moment } from './timeline'

export const autopilotPapers={
  pilotA:{kind:'pilot',scene:'pilot'},pilotB:{kind:'pilot',scene:'pilot-alt'},
  holdA:{kind:'hold',scene:'hold',heading:4,altitude:3700},holdB:{kind:'hold',scene:'hold-alt',heading:356,altitude:4300},
  trackA:{kind:'track',scene:'track'},trackB:{kind:'track',scene:'track-alt'},
  disconnectA:{kind:'disconnect',scene:'disconnect'},disconnectB:{kind:'disconnect',scene:'disconnect-alt'}
} as const
type Card=typeof autopilotPapers[keyof typeof autopilotPapers]
export const pilotSubjects={pilot:'谁在控制',hold:'目标与模式',track:'导航未截获',disconnect:'断开与确认'}
export const pilotTargets={
  apBefore:'切换前 AP 栏',lateral:'横向模式',engaged:'切换后 AP 栏',vertical:'纵向模式',
  bug:'预选航向',selected:'预选高度',navSource:'导航来源',armed:'预位模式',captured:'截获模式',
  ack:'断开确认',alert:'自动断开告警'
}
type Target=keyof typeof pilotTargets

export function pilotGoal(card:Card) {
  switch (card.kind) {
    case 'pilot':return '先点读 AP 栏。'+(card.scene==='pilot'?'交给自动驾驶':'改为手动操纵，保留飞行指引')+'，再点读横向模式、AP 栏和纵向模式。'
    case 'hold':return '用自动驾驶跟随 '+bearing(card.heading)+'，保持本题起始高度，预选 '+card.altitude+' ft。点读两项预选和横向、纵向生效模式。'
    case 'track':return '用自动驾驶跟随'+(card.scene==='track'?
      '原航段 SIMA → SIMC，截获前保持航向。点读导航来源、偏差 1.5 格时的横向生效与预位模式，再点读 0.5 格时的截获模式。':
      '已装入的 LPV 12，截获垂直路径前保持高度。点读导航来源、「路径在上」时的横向、纵向生效和纵向预位模式，再点读「到达路径」后的纵向截获模式。')
    case 'disconnect':return card.scene==='disconnect'?
      '手动断开自动驾驶，主动确认提示，保留指引。点读确认后的 AP 栏和横向模式。':
      '在自动驾驶接通时选「指引失效」。点读自动断开告警，主动确认并恢复指引条件，重新接通后点读 AP 栏。'
  }
}

// 记录指令和课堂条件，不把闪烁的每次明暗切换都列为一次操作。
export function pilotMoments(at:number,a:Panel,b:Panel,input?:Input):Moment[] {
  const f=b.afcs!,track=f.track
  const title=input?.type==='AFCS'?(input.screen==='display'?'左框 ':'右框 ')+input.key:
    input?.type==='DISC'?'AP DISC':input?.type==='GUIDANCE'?(input.available?'恢复指引':'指引失效'):
    input?.type==='TRACK'?input.path?({before:'首点',above:'路径在上',invalid:'无垂直信号',susp:'SUSP',on:'到达路径'})[input.path]:
      track?.dots===null?'丢失 GPS':track?.dots+' 格':
    !input && a.afcs?.alert && !f.alert?'提示自行消隐':''
  if (!title) return appendMoment([],at,a,b,input)
  const ap=f.alert?(f.alert.kind==='automatic'?'红白 AP':'琥珀 AP'):f.ap?'AP':'手动'
  const detail=ap+(f.fd?' · '+f.lateral+' / '+f.vertical:' · 指引关闭')
  return [{at,title,detail,lesson:5,important:true,snapshot:b}]
}

export function assessPilot(card:Card,{drill,moments}:AvionicsRound,start:Panel,final:Moment) {
  let proof:Partial<Record<Target,Moment>>={},wrong:Partial<Record<Target,Moment>>={}
  let corrected:Partial<Record<Target,{deviation:Moment;correction:Moment}>>={}
  let pendingAlert:Moment|undefined
  let previous=start
  for (const m of moments) {
    const {snapshot:p,input,pick,attempted}=m
    if (!readings(p).pilotReady) {
      proof={}
      corrected={}
      wrong={}
      pendingAlert=undefined
      previous=p
      continue
    }
    const a=previous.afcs!,b=p.afcs!
    const ap=b.ap,handFlying=b.fd && !b.ap
    const manual=handFlying && !b.alert
    function miss(id:Target) {
      wrong[id] ??= m
      delete proof[id]
      delete corrected[id]
    }
    function accept(id:Target) {
      if (wrong[id]) corrected[id]={deviation:wrong[id],correction:m}
      delete wrong[id]
      proof[id]=m
    }
    // 同一时刻也按事件先后检查。仅保留本项前提未变的读数和有意比较的前一阶段。
    function read(id:Target,row:number,valid:boolean,retain=false) {
      if (valid && pick?.row===row && pick.screen==='display') accept(id)
      else if (!retain && (proof[id] ? !valid : attempted===row)) miss(id)
    }

    if (card.kind==='pilot') {
      const engage=card.scene==='pilot'
      const before=engage?manual:ap,after=engage?ap:handFlying
      read('apBefore',31,before,b.fd && !before)
      read('lateral',30,after && a.lateral===b.lateral)
      read('engaged',31,after && !b.alert,before && !proof.engaged)
      read('vertical',32,after && a.vertical===b.vertical && a.reference===b.reference)
    } else if (card.kind==='hold') {
      const heading=p.controls.Heading===card.heading
      const altitude=altimeterData(start).indicated
      const distance=(n:number)=>Math.abs((n-card.heading+540)%360-180)
      if (distance(p.controls.Heading)>distance(previous.controls.Heading)) miss('bug')
      if (Math.abs(p.controls.Altitude-card.altitude)>Math.abs(previous.controls.Altitude-card.altitude)) miss('selected')
      read('bug',34,heading)
      read('selected',16,p.controls.Altitude===card.altitude)
      read('lateral',30,ap && heading && b.lateral==='HDG')
      read('vertical',32,ap && b.vertical==='ALT' && b.reference===altitude && altimeterData(p).indicated===altitude)
    } else if (card.kind==='track') {
      const {dots,mode,path}=b.track!
      const {target,from,faf}=guidance(p)
      const gps=!p.navSource && dots!==null && !!target
      read('navSource',18,gps)
      if (card.scene==='track') {
        const route=ap && gps && mode==='NAV' && from?.id==='SIMA' && target.id==='SIMC'
        const waiting=route && dots===1.5 && b.lateral==='HDG'
        const captured=route && dots===.5 && b.lateral==='GPS'
        read('lateral',30,waiting,captured)
        read('armed',36,waiting,captured)
        read('captured',30,captured,waiting)
      } else {
        const gpsApproach=ap && gps && mode==='APR' && b.lateral==='GPS' && faf && dots!==2
        const waiting=gpsApproach && path==='above' && b.vertical==='ALT'
        const captured=gpsApproach && path==='on' && b.vertical==='GP'
        read('lateral',30,waiting,captured)
        read('vertical',32,waiting && a.reference===b.reference,captured)
        read('armed',33,waiting,captured)
        read('captured',32,captured,waiting)
      }
    } else {
      const auto=card.scene==='disconnect-alt'
      const alert=auto?'automatic':'manual'
      // 新告警待确认时回看本轮断开。直到确认或再次漏过，保留上一次漏确认的偏差。
      if (b.alert?.kind===alert && !a.alert) pendingAlert=m
      if (b.alert && !a.alert || !auto && b.ap) {
        if (proof.ack) miss('ack')
        if (proof.alert) miss('alert')
      }
      if (a.alert?.kind===alert && !b.alert) {
        pendingAlert=undefined
        if (input?.type==='DISC') accept('ack')
        else wrong.ack=m
      }
      if (auto) {
        read('alert',31,b.alert?.kind==='automatic',!!proof.ack)
        read('engaged',31,ap && !!proof.ack,!!b.alert && !proof.engaged)
      } else {
        read('engaged',31,manual && !!proof.ack)
        read('lateral',30,manual && !!proof.ack && a.lateral===b.lateral)
      }
    }
    previous=p
  }

  const issues:Finding[]=[],passed:Finding[]=[]
  function check(target:Target,detail:string) {
    if (drill && target!==drill) return
    const moment=proof[target]
    if (moment) passed.push({target,detail,moment,...corrected[target]})
    else issues.push({target,detail,moment:(target==='ack'?pendingAlert:undefined) ?? wrong[target] ?? final})
  }
  if (card.kind==='pilot') {
    const engage=card.scene==='pilot'
    check('apBefore','先点左屏模式栏中央'+(engage?'空白处，只有 FD 指引。':'绿色 AP，自动驾驶已接通。'))
    check('lateral','切换后点左屏模式栏左区绿字，表示横向指引。')
    check('engaged',engage?'按屏框 AP，点中央绿色 AP，确认自动驾驶接通。':'断开后确认提示或等它消隐，点两条竖线间的空白。')
    check('vertical','切换后点模式栏右区生效绿字，白字只表示预位。')
  } else if (card.kind==='hold') {
    check('bug','转 HDG 至 '+bearing(card.heading)+'，点罗盘左侧的青色航向窗。')
    check('selected','转 ALT 预选 '+card.altitude+' ft，点高度带上方青字。')
    check('lateral','接通 AP，设好航向并选择 HDG 模式，再点左区绿色 HDG。')
    check('vertical','接通 AP，按 ALT 保持起始高度，点右区 ALT '+altimeterData(start).indicated+' FT。改变预选不会改变保持参考。')
  } else if (card.kind==='track') {
    const approach=card.scene==='track-alt'
    check('navSource','用 CDI 选择 GPS，确认信号有效，点罗盘右侧来源。')
    if (approach) {
      check('lateral','用 PROC 激活 LPV 12，接通 AP，选择 APR。选「路径在上」，核对横向已截获并点绿色 GPS。')
      check('vertical','路径在上时，点右区绿色 ALT 和保持参考。')
      check('armed','路径在上时，点白色 GP。装入程序或没有垂直信号都不足以截获。')
      check('captured','保持 APR，核对 FAF 航段，选「到达路径」后点右区绿色 GP。')
    } else {
      check('lateral','保留原航段，在 1.5 格偏差时用 AP、HDG 维持航向，选择 NAV 后点绿色 HDG。')
      check('armed','偏差 1.5 格时，点左区白色 GPS。预位期间仍在跟随航向。')
      check('captured','保持 NAV 预位，选 0.5 格后点左区绿色 GPS。错过预位可重新选 HDG 再练。')
    }
  } else {
    const auto=card.scene==='disconnect-alt'
    if (auto) check('alert','接通 AP 后选择「指引失效」，点红白交替的 AP。此时指引也已退出。')
    check('ack',auto?'按左握把 AP DISC 确认，恢复指引条件不会代替确认。':'用 AP 或驾驶盘 AP DISC 断开，再按 AP DISC 确认琥珀提示。若已自行消隐，可重新接通再试。')
    check('engaged',auto?'确认并恢复指引后，按屏框 AP 再点中央绿色 AP。':'确认提示后，点模式栏中央空白处。自动驾驶已经退出。')
    if (!auto) check('lateral','确认后点模式栏左区绿字，指引仍在。')
  }
  const order=(m:Moment)=>m===final?moments.length:moments.indexOf(m)
  const byEvent=(x:Finding,y:Finding)=>order(x.moment)-order(y.moment)
  return {issues:issues.sort(byEvent),passed:passed.sort(byEvent),duration:final.at}
}
