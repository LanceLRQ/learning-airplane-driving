import { panelExercises } from './panelExercises'
import { allLocateTargets, locateHash, type LocateAircraft } from './locateTraining'

export function LocateLinks({aircraft,id,showShortPractice=true}:{aircraft:LocateAircraft;id:string;showShortPractice?:boolean}) {
  const exercise=panelExercises[aircraft]
  return <>
    {showShortPractice && exercise.cards.includes(id) && <a className="practice-link" href={'/'+exercise.href} target="_blank" rel="noopener">
      控件短练 · {exercise.title}
    </a>}
    {allLocateTargets(aircraft).filter(target=>target.card===id).map(target=>
      <a key={target.id} className="practice-link" target="_blank" rel="noopener"
        href={'/'+locateHash(aircraft,target.id)+'/single'}>单练 · {target.mark}</a>)}
  </>
}
