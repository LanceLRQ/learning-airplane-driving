import { useMemo, useState, useSyncExternalStore } from 'react'
import { Star } from 'lucide-react'
import type { LocateAircraft } from './locateTraining'
import { decodeFavorites, favoriteSnapshot, toggleFavorite } from './favorites'
import './favorites.css'

const changed='cockpit-favorites-changed'
function subscribe(refresh:()=>void) {
  window.addEventListener('storage',refresh)
  window.addEventListener(changed,refresh)
  return ()=>{
    window.removeEventListener('storage',refresh)
    window.removeEventListener(changed,refresh)
  }
}

export function useFavorites(aircraft:LocateAircraft):ReadonlySet<string> {
  const raw=useSyncExternalStore(subscribe,()=>favoriteSnapshot(aircraft))
  return useMemo(()=>decodeFavorites(raw)??new Set<string>(),[raw])
}

export function FavoriteButton({aircraft,id}:{aircraft:LocateAircraft;id:string}) {
  const active=useFavorites(aircraft).has(id)
  const [failed,setFailed]=useState('')
  if(!id) return null
  return <>
    <button type="button" className="favorite-toggle" aria-pressed={active} onClick={()=>{
      if(!toggleFavorite(aircraft,id)) return setFailed(id)
      setFailed('')
      window.dispatchEvent(new Event(changed))
    }}><Star/>{active?'取消收藏':'收藏'}</button>
    {failed===id && <small role="status" className="favorite-warning">收藏更改未保存，请检查本机存储。</small>}
  </>
}

export function FavoriteFilter({active,change}:{active:boolean;change:(active:boolean)=>void}) {
  return <button type="button" className="favorite-toggle" aria-pressed={active} onClick={()=>change(!active)}>
    <Star/>只看收藏
  </button>
}
