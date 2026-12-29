import { allLocateTargets, extraTargets, locateTargets, type LocateAircraft, type LocateRecord, type LocateTarget } from './locateTraining'

export function locatePool(aircraft:LocateAircraft,stars:ReadonlySet<string>,records:LocateRecord[]) {
  const all=allLocateTargets(aircraft)
  // 与错题本相同，只有独立答对能结清误点。每组历史按新到旧读取。
  const latest=new Map<string,boolean>()
  for(const r of records) {
    if(!latest.has(r.target) && (!r.correct || r.level==='independent')) latest.set(r.target,r.correct)
  }
  return {
    basic:locateTargets[aircraft],all,
    favorites:all.filter(t=>stars.has(t.card)),
    missed:all.filter(t=>latest.get(t.id)===false),
    passed:extraTargets[aircraft].filter(t=>latest.get(t.id)).length
  }
}

export function sampleTargets(pool:LocateTarget[]) {
  const options=[...pool],result:LocateTarget[]=[]
  while(options.length && result.length<4) {
    const [row]=options.splice(Math.floor(Math.random()*options.length),1)
    result.push(row)
  }
  return result
}
