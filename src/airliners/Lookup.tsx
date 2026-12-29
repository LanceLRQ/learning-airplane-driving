import { FavoriteFilter, useFavorites } from '../FavoriteControls'
import type { ReadingView } from './ReadingActions'
import { ClassroomFilter } from '../ClassroomFilter'
import type { ClassroomLevel } from '../classroom'
import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, ChevronRight, Search } from 'lucide-react'
import { controls, findControls, manualPage, panelName, zones, type Zone } from './a320'
import { ControlReading } from './a320/Reference'
import './lookup.css'

type Props={principle?:React.ReactNode;cockpit?:ReadingView;picked?:string;choose:(id?:string,query?:string)=>void;tablet?:boolean;related?:string[]}

export default function Lookup({principle,picked,choose,tablet,related,cockpit}:Props) {
  const favorites=useFavorites('a320')
  const [only,setOnly]=useState(false)
  const [query,setQuery]=useState('')
  const [level,setLevel]=useState<ClassroomLevel>()
  const [zone,setZone]=useState<Zone>()
  const [local,filter]=useState(false)
  const results=findControls(query,zone,level).filter(item=>!only||favorites.has(item.id)).filter(item=>!local||!related||related.includes(item.id))
  const active=controls.find(item=>item.id===picked)
  const card=useRef<HTMLElement>(null)
  const search=useRef<HTMLInputElement>(null)
  useLayoutEffect(()=>{
    if(active) {
      card.current?.focus({preventScroll:!!cockpit})
      card.current?.closest('.air-rail')?.scrollTo(0,0)
    }
    else if(!related) search.current?.focus({preventScroll:true})
  },[active])
  return <div className="air-lookup">
    {active?<article tabIndex={-1} ref={card} aria-label={active.name} onKeyDown={e=>{
      if(!cockpit&&e.key==='Escape'){e.stopPropagation();choose()}
    }}>
      <button onClick={()=>choose()}><ArrowLeft/>{related?'回到本步':'返回结果'}</button>
      {principle}
      <ControlReading key={active.id} item={active} cockpit={cockpit} choose={tablet?undefined:choose}/>
      <p className="air-reference-note">课堂自编 · 原文需联网。V2 手册早于 MSFS 2024，游戏待核，不计分。</p>
      {!tablet && <a target="_blank" rel="noopener" href={'/companion/#a320/'+active.id}>在平板页打开同一条目</a>}
    </article>:<>
      <label><Search/><input type="search" ref={search} value={query} onChange={e=>setQuery(e.target.value)}
        autoComplete="off" placeholder="搜铭牌、外观或现象，如黑屏" aria-label="搜索控件"/></label>
      {related && <button aria-pressed={local} onClick={()=>filter(!local)}>{local?'显示全部控件':'只看本段控件'}</button>}
      <div className="air-filters">
        <select value={zone??''} aria-label="面板区域" onChange={e=>setZone(e.target.value as Zone||undefined)}>
          <option value="">全部区域</option>
          {(Object.keys(zones) as Zone[]).map(key=><option key={key} value={key}>{zones[key].name}</option>)}
        </select>
        <ClassroomFilter value={level} change={setLevel}/>
        <FavoriteFilter active={only} change={setOnly}/>
        <span role="status">{results.length} 项</span>
        <button onClick={()=>{setQuery('');setZone(undefined);setOnly(false);setLevel(undefined);filter(false);search.current?.focus()}}>重置筛选</button>
      </div>
      {!results.length && <p>没有匹配的控件。试试分区浏览，或查
        <a href={manualPage(3).url} target="_blank" rel="noreferrer">手册目录 · PDF 3 · 印刷 2</a>。</p>}
      {results.map(item=><button className="air-item" key={item.id} aria-label={item.label+' · '+item.name} aria-description={item.classroom} onClick={()=>choose(item.id,query)}>
        <span><strong>{item.label}</strong>{item.name}</span><small>{panelName(item)} · {item.classroom}</small><ChevronRight/>
      </button>)}
    </>}
  </div>
}
