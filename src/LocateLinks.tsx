import { allLocateTargets, locateHash, type LocateAircraft } from './locateTraining'

export function LocateLinks({aircraft,id}:{aircraft:LocateAircraft;id:string}) {
  return allLocateTargets(aircraft).filter(target=>target.card===id).map(target=>
    <a key={target.id} className="practice-link" target="_blank" rel="noopener"
      href={'/'+locateHash(aircraft,target.id)+'/single'}>单练 · {target.mark}</a>)
}
