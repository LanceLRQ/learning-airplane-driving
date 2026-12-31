import { assess, startIssues, type Answers, type Checks, type Finding, type Pick, type Topic, type Verdict } from './assessment'
import { readings, readyPrime, type Panel } from './panelState'
import type { SegmentLesson } from './progress'
import type { Input } from './session'

export type Segment = {
  lesson:SegmentLesson
  fromLesson:boolean
  helped:boolean
  samples:Pick[]
  standby?:Pick
  column?:'M'|'S'|'不可用'
  mainRpm?:Pick
  flow?:Pick
  ignition?:{primed:boolean; issues:string[]; release?:'manual'|'interruption'}
}

export function newSegment(lesson:SegmentLesson,fromLesson=false):Segment {
  return {lesson,fromLesson,helped:false,samples:[]}
}

export function observeSegment(s:Segment,before:Panel,after:Panel,input?:Input):Segment {
  // 仅备用供电时也能看到零转速。断开 BAT 即便读数没变，也要接通后重新点读。
  if (s.lesson===3 && s.mainRpm && !after.controls.Bat) return {...s,mainRpm:undefined}
  if (s.lesson!==4) return s
  const wasLive=before.engine==='firing' || before.engine==='running'
  const live=after.engine==='firing' || after.engine==='running'
  if (!wasLive && live)
    return {...s,flow:s.ignition?undefined:s.flow,ignition:{primed:before.prime>=readyPrime,issues:startIssues(before,after)}}
  if (!s.ignition) return s
  // 点火才会消耗预注。停转后保留这次证据供回看，重新预注或带转时不再沿用。
  if (after.prime>before.prime || !live && after.controls.Key===4)
    return {...s,flow:undefined,ignition:undefined}
  if (before.controls.Key===4 && after.controls.Key===3 && input?.type==='RELEASE' && s.ignition.release!=='interruption')
    return {...s,ignition:{...s.ignition,release:input.cause ?? 'manual'}}
  return s
}

export function pickSegment(s:Segment,answers:Answers,topic:Topic,p:Panel,pick:Pick):{segment:Segment;answers:Answers} {
  if (s.lesson===3 && pick.row===680) {
    const r=readings(p)
    const valid=r.eis[pick.screen] && !p.controls.Bat && (r.standbyAmps ?? 0)<0
    return {segment:{...s,samples:[...s.samples,pick],standby:valid?pick:s.standby},answers}
  }
  if (s.lesson===4 && pick.row===281) {
    const r=readings(p)
    const valid=p.engine==='stopped' && p.controls.Key!==4 && p.prime>=readyPrime && r.eis[pick.screen] && r.flow
    return {segment:{...s,samples:[...s.samples,pick],flow:valid?pick:s.flow},answers}
  }
  if (s.lesson===3 && topic==='engine')
    s={...s,mainRpm:p.controls.Bat && pick.screen==='display' && pick.row===170 ? pick : undefined}
  const answer=answers[topic]
  const picks=topic==='power' && answer && !answer.stale && answer.picks.length===1 ? answer.picks : []
  return {segment:s,answers:{...answers,[topic]:{picks:[...picks,pick]}}}
}

export function segmentEvidence(s:Segment):Pick[] {
  return s.samples
}

export function assessSegment(s:Segment,p:Panel,checks:Checks,answers:Answers):Verdict {
  const all=assess(p,checks,answers).findings
  if (s.lesson===5) {
    const findings=all.filter(f=>f.lesson===5)
    return {passed:findings.every(f=>f.ok),findings}
  }
  if (s.lesson===3) {
    const {standby,column,mainRpm}=s, c=p.controls
    const findings=all.filter(f=>f.lesson===3)
    const off=!c.Bus1 && !c.Bus2 && !c.FuelPump && !c.Key
    const stopped=p.engine==='stopped' && readings(p).rpm===0
    const engine=all.find(f=>f.topic==='engine')!
    findings.push(
      {lesson:3,title:'备用电池电流',ok:!!standby && column==='S',
        detail:!standby?'未在仅备用供电时点读 AMPS。':standby.value+'。'+
          (column==='S'?'S 列为负，备用电池正在放电。':(column?'选择了「'+column+'」':'未选择放电列')+'，负值在 S 列。')},
      {lesson:3,title:'启动前开关',ok:off,detail:off?'两路航电、电泵和点火开关均已关闭。':'核对 BUS 1、BUS 2、电泵和钥匙是否都在 OFF。'},
      {...engine,lesson:3,ok:stopped && !!mainRpm && engine.ok,
        detail:!stopped?'主屏尚未显示停稳的零转速。':!mainRpm?'未在主电接通后点读主屏 RPM。':
          engine.ok?engine.detail:answers.engine?.stale?'先前的转速读数已过期。':'请根据当前 RPM 判断发动机是否运转。'}
    )
    return {passed:findings.every(f=>f.ok),findings}
  }
  const {flow,ignition}=s
  const primed=ignition?.primed ?? p.prime>=readyPrime
  const ready=!!ignition && !ignition.issues.length && checks.startReady
  const manual=ignition?.release==='manual'
  const findings:Finding[]=[
    {lesson:4,title:'冷车预注',ok:primed && !!flow,detail:!primed?'本次启动未完成预注。':
      flow?'预注时点读了 FFLOW，流量为 '+flow.value+'。':'本轮预注时未点读有效的 FFLOW。'},
    {lesson:4,title:'点火准备',ok:ready,detail:ready?'点火时准备齐全。':
      ignition?.issues.length?'点火时，'+ignition.issues.join('，')+'。':'本轮未记录到点火。'},
    {lesson:4,title:'松开钥匙',ok:manual,detail:manual?'点火后主动松开 START，钥匙回到 BOTH。':
      ignition?.release==='interruption'?'钥匙在中断时自动回位，未记录到主动松匙。':'未记录到点火后主动松开 START。'}
  ]
  for (const f of all) {
    if (f.title==='供油与点火' || f.title==='持续运转' || f.topic==='engine') findings.push({...f,lesson:4})
  }
  return {passed:findings.every(f=>f.ok),findings}
}
