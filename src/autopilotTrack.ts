import { guidance } from './flightPlan'
import { cancelTracking, pitchHold, type Afcs } from './autopilot'
import { cdiData } from './cdi'
import type { Panel } from './panelState'

type Track=NonNullable<Afcs['track']>
export type TrackInput={type:'TRACK';dots?:Track['dots'];path?:Track['path']}

// 偏差由固定情景提供。只在按键和外部条件变化时求值，教练、读回与时间均不参与。
export function trackMode(p:Panel,key?:'NAV'|'APR'):Afcs {
  const a=p.afcs!,track=a.track
  if (!track) return a
  const mode=key ?? track.mode
  const approach=p.plan.approach
  if (!mode || mode==='APR' && (!approach?.active || !approach.lpv || p.direct.active)) return a
  const {source,deviation}=cdiData(p)
  if (key===track.mode || source!=='GPS' || deviation===null) return cancelTracking(a)
  const captured=a.lateral==='GPS' || Math.abs(deviation)<1
  const gp=mode==='APR' && captured && guidance(p).faf && Math.abs(deviation)<2 && track.path==='on'
  const next:Afcs={...a,fd:true,lateral:captured?'GPS':a.lateral,track:{...track,mode}}
  if (gp) return {...next,vertical:'GP',reference:0}
  if (a.vertical==='GP') return pitchHold({...next,track:{...track,mode:'NAV'}})
  return next
}
