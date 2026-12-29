import { FavoriteFilter, useFavorites } from '../../FavoriteControls'
import type { ReadingView } from '../ReadingActions'
import { ClassroomFilter } from '../../ClassroomFilter'
import type { ClassroomLevel } from '../../classroom'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, ChevronRight, Search } from 'lucide-react'
import { controls, findControls, normalize, zones, type Zone } from './index'
import { ControlReading } from './Reference'
import '../lookup.css'

export default function Lookup({id,choose,cockpit,principle}:{principle?:ReactNode;cockpit:ReadingView;id?:string;choose:(id?:string,term?:string)=>void}) {
  const favorites=useFavorites('737')
  const [only,setOnly]=useState(false)
  const [query,setQuery]=useState('')
  const [level,setLevel]=useState<ClassroomLevel>()
  const [zone,setZone]=useState<Zone>()
  const search=useRef<HTMLInputElement>(null)
  const article=useRef<HTMLElement>(null)
  const active=controls.find(c=>c.id===id)
  const results=findControls(query,zone,level).filter(item=>!only||favorites.has(item.id))
  useLayoutEffect(()=>{
    if(active) {
      article.current?.focus({preventScroll:!!cockpit})
      article.current?.closest('.air-rail')?.scrollTo(0,0)
    }
    else search.current?.focus({preventScroll:true})
  },[active])
  return <div className="air-lookup">
    {active?<article tabIndex={-1} ref={article} aria-label={active.name}>
      <button onClick={()=>choose()}><ArrowLeft/>返回结果</button>
      {principle}
      <ControlReading key={active.id} item={active} cockpit={cockpit} choose={choose}/>
      <p className="air-reference-note">MSFS 2024 默认机 · Asobo / Working Title。课堂自编，游戏待核，原文需联网。</p>
      <a target="_blank" rel="noreferrer" href={'/companion/#737/'+active.id}>在平板页打开同一条目</a>
    </article>:<>
      <label><Search/><input type="search" ref={search} value={query} aria-label="搜索控件"
        onChange={e=>setQuery(e.target.value)} placeholder="搜铭牌、外观或现象，如黑屏"/></label>
      <div className="air-filters">
        <select value={zone??''} aria-label="面板区域" onChange={e=>setZone(e.target.value as Zone||undefined)}>
          <option value="">全部区域</option>
          {(Object.keys(zones) as Zone[]).map(k=><option key={k} value={k}>{zones[k].name}</option>)}
        </select>
        <ClassroomFilter value={level} change={setLevel}/>
        <FavoriteFilter active={only} change={setOnly}/>
        <span role="status">{results.length} 项</span>
        <button onClick={()=>{setQuery('');setZone(undefined);setOnly(false);setLevel(undefined);search.current?.focus()}}>重置筛选</button>
      </div>
      {!results.length && <p>没有匹配的控件。可重置筛选或查
        <a href="https://www.aviationhunt.com/b737-max-cockpit-panels/" target="_blank" rel="noreferrer"> MAX 面板目录</a>。</p>}
      {results.map(item=><button className="air-item" key={item.id} onClick={()=>choose(item.id,normalize(query))}
        aria-label={item.label+' · '+item.name} aria-description={item.classroom}>
        <span><strong>{item.label}</strong>{item.name}</span><small>{zones[item.zone].name} · {item.classroom}</small><ChevronRight/>
      </button>)}
    </>}
  </div>
}
