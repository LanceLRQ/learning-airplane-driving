import type { LocateAircraft } from './locateTraining'

type Store=Pick<Storage,'getItem'|'setItem'>
export const favoriteKey=(aircraft:LocateAircraft)=>'learning-airplane-driving:favorites:v1:'+aircraft

export function decodeFavorites(raw:string) {
  let ids:unknown
  try {ids=JSON.parse(raw)} catch {return}
  if(!Array.isArray(ids) || !ids.every(id=>typeof id==='string' && id.length>0)) return
  const unique=new Set<string>(ids)
  if(unique.size===ids.length) return unique
}

export function favoriteSnapshot(aircraft:LocateAircraft,store?:Store) {
  try {return (store??localStorage).getItem(favoriteKey(aircraft))??'[]'}
  catch {return ''}
}

export function readFavorites(aircraft:LocateAircraft,store?:Store):ReadonlySet<string> {
  return decodeFavorites(favoriteSnapshot(aircraft,store))??new Set<string>()
}

export function toggleFavorite(aircraft:LocateAircraft,id:string,store?:Store) {
  const ids=decodeFavorites(favoriteSnapshot(aircraft,store))
  if(!ids || !id) return false
  if(!ids.delete(id)) ids.add(id)
  try {
    (store??localStorage).setItem(favoriteKey(aircraft),JSON.stringify([...ids]))
    return true
  } catch {return false}
}
