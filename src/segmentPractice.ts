import { assess, startIssues, type Answers, type Checks, type Finding, type Pick, type Topic, type Verdict } from './assessment'
import { readings, readyPrime, type Panel } from './panelState'
import type { SegmentLesson } from './progress'
import type { Input } from './session'

export type Segment = {
  lesson:SegmentLesson
  helped:boolean
  samples:Pick[]
  flow?:Pick
  ignition?:{primed:boolean; issues:string[]; release?:'manual'|'interruption'}
}

export function newSegment(lesson:SegmentLesson):Segment {
  return {lesson,helped:false,samples:[]}
}

export function observeSegment(s:Segment,before:Panel,after:Panel,input?:Input):Segment {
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
  if (pick.row===281) {
    const r=readings(p)
    const valid=p.engine==='stopped' && p.controls.Key!==4 && p.prime>=readyPrime && r.eis[pick.screen] && r.flow
    return {segment:{...s,samples:[...s.samples,pick],flow:valid?pick:s.flow},answers}
  }
  return {segment:s,answers:{...answers,[topic]:{picks:[pick]}}}
}

export function segmentEvidence(s:Segment):Pick[] {
  return s.samples
}

export function assessSegment(s:Segment,p:Panel,checks:Checks,answers:Answers):Verdict {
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
  for (const f of assess(p,checks,answers).findings) {
    if (f.title==='供油与点火' || f.title==='持续运转' || f.topic==='engine') findings.push({...f,lesson:4})
  }
  return {passed:findings.every(f=>f.ok),findings}
}
