import { useEffect, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { abilityStatuses, readAbilityMap, type AbilityMap, type CurrentC172 } from './abilityMap'
import { aircraftNames, type Aircraft } from './homeStudy'
import { bookmarkEvent, readTaskBookmark } from './taskBookmark'

export default function AbilityMapPanel({aircraft,data,log,radioLog,avionicsLog,warning}:{aircraft:Aircraft}&CurrentC172) {
  const [map,setMap]=useState<AbilityMap>()
  const [bookmark,setBookmark]=useState(()=>readTaskBookmark(aircraft))
  useEffect(()=>{
    let revision=0
    function load(disk=false) {
      const request=++revision
      setBookmark(readTaskBookmark(aircraft))
      readAbilityMap(aircraft,disk?undefined:{data,log,radioLog,avionicsLog,warning}).then(result=>{
        if(request===revision) setMap(result)
      }).catch(()=>{
        if(request===revision) setMap({abilities:[],warnings:['未能读取能力地图。请刷新后重试。']})
      })
    }
    const reload=()=>load(true)
    load()
    window.addEventListener('storage',reload)
    window.addEventListener(bookmarkEvent,reload)
    return ()=>{revision++;window.removeEventListener('storage',reload);window.removeEventListener(bookmarkEvent,reload)}
  },[aircraft,data,log,radioLog,avionicsLog,warning])
  return <section className="ac-wrap ability-map" aria-label={aircraftNames[aircraft]+' 能力地图'}>
    <div className="ability-heading">
      <h2>{aircraftNames[aircraft]} 能力地图</h2>
      <div>
        {bookmark && <a href={bookmark.href}>继续上次任务 · {bookmark.label}<ChevronRight/></a>}
        <a href={'#/courses/mistakes/'+aircraft}>座舱错题本<ChevronRight/></a>
      </div>
    </div>
    {!map && <p role="status">正在读取学习记录</p>}
    {map?.warnings.map(message=><p role="status" key={message}>{message}</p>)}
    <div className="ability-grid">
      {map?.abilities.map(a=><article key={a.id} aria-label={a.title}>
        <div className="ability-heading"><h3>{a.title}</h3><span data-state={a.status}>{abilityStatuses[a.status]}</span></div>
        {a.lesson && <small>{a.lesson}</small>}
        <ul>{a.checks.map(c=><li key={c.id}>
          <span aria-label={abilityStatuses[c.state]} data-state={c.state} className="ability-dot"/>
          <div>{c.label}
            {c.source && <small>{abilityStatuses[c.state]} · {c.source}</small>}
          </div>
        </li>)}</ul>
        <a className="ability-action" href={a.action.href} aria-label={a.title+'，'+a.action.label}>{a.action.label}<ChevronRight/></a>
      </article>)}
    </div>
  </section>
}
