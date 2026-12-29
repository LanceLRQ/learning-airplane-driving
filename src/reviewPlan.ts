import type { AbilityCheck } from './abilityMap'
import { diagnosticHash, diagnosticRoute } from './courseRoutes'
import type { Aircraft } from './homeStudy'
import { locateHash } from './locateTraining'
import type { Mistake, MistakeAttempt } from './mistakeBook'
import { airlinerTaskRoute, c172ExamRoute, examHash } from './taskBookmark'

type Choice={href:string;label:string;reason:string}
type Pass=Pick<MistakeAttempt,'paper'|'paperTitle'|'date'>

export function reviewPlan(aircraft:Aircraft,checks:AbilityCheck[],mistakes:Mistake[],pass?:Pass,fallback?:Choice,now=Date.now()) {
  const miss=mistakes.find(m=>!m.resolved)
  const weak=checks.filter(c=>c.state==='review').sort((a,b)=>(b.date??0)-(a.date??0))[0]
  const due=checks.filter(c=>c.state==='passed' && c.date!==undefined && now-c.date>=7*86400000)
    .sort((a,b)=>a.date!-b.date!)[0]
  const first=checks.find(c=>!c.practiceHref.startsWith('#/locate-training/')&&c.state!=='passed')
  let short=fallback??{href:locateHash(aircraft),label:'座舱指认',reason:'先从左座找一个控件，熟悉它的位置。'}
  let medium:Choice=first?{href:first.practiceHref,label:first.label,reason:'这项能力还缺少独立证据，先从固定机况练起。'}:
    {href:aircraft==='c172'?'#/cockpit/c172/exam/cdiA':examHash(aircraft,'avionics-A'),label:'航电练习',reason:'用固定航电原题核对操作和读数。'}
  if(miss && (!weak||miss.date>=(weak.date??0))) {
    short={href:miss.practiceHref??miss.locateHref??miss.reviewHref??miss.retryHref,label:miss.title,reason:'最近待补练 · '+miss.paperTitle}
    medium={href:miss.retryHref,label:miss.paperTitle,reason:'从原题起点独立重做，核对「'+miss.title+'」。'}
  } else if(weak) {
    short={href:weak.reviewHref??weak.practiceHref,label:weak.label,reason:'最近待核对 · '+weak.source}
    medium={href:weak.examHref,label:weak.label,reason:'针对这项偏差，再从固定起点独立核对。'}
  } else {
    if(due) short={href:due.practiceHref,label:due.label,reason:'距离上次独立核对已满 7 天，先复习这一项。'}
    if(pass) {
      const next=pass.paper.replace(/[ABab]$/,v=>({A:'B',B:'A',a:'b',b:'a'})[v]!)
      const candidate=examHash(aircraft,next)
      const diagnostic=diagnosticRoute('#/cockpit/diagnostics/'+next)
      const href=next!==pass.paper&&(airlinerTaskRoute(candidate)||c172ExamRoute(candidate))?candidate:diagnostic?diagnosticHash(diagnostic):
        aircraft!=='c172'?examHash(aircraft,'avionics-A'):pass.paper==='turnaround'?'#/cockpit/c172/cold/exam':'#/cockpit/turnaround'
      medium={href,label:'换起点独立重做',reason:'已通过「'+pass.paperTitle+'」，换一个固定情景再核对。'}
    }
  }
  return {short,medium}
}
