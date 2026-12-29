import SourceNotes from '../../SourceNotes'
import SendGuide from '../../SendGuide'
import { LocateLinks } from '../../LocateLinks'
import { locatePart } from './cockpit'
import { FavoriteFilter, useFavorites, FavoriteButton } from '../../FavoriteControls'
import { ReadingActions, ReadingDetails, ReadingMap, type ReadingView } from '../ReadingActions'
import { ClassroomFilter } from '../../ClassroomFilter'
import { classroomLabel, classroomNotes, type ClassroomLevel } from '../../classroom'
import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowUpRight, ChevronRight, RotateCcw, Search } from 'lucide-react'
import { checklists, controls, findControls, manualPage, panelName, qrc, zones, type Control, type Zone } from './index'

function Locator({zone,right}:{zone:Zone;right?:boolean}) {
  return <svg className="ac-locator" viewBox="0 0 300 162" style={right?{transform:'scaleX(-1)'}:undefined}
    aria-label={'座舱示意 · '+(right?'副驾驶侧':zones[zone].name)} role="img"
    fill="none" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.6" strokeLinecap="round">
    <path d="M4 104 14 58 57 21 115 12M185 12 243 21 286 58 296 104M30 64 59 27 84 62M270 64 241 27 216 62M63 26 105 21 116 58 89 61M237 26 195 21 184 58 211 61"/>
    <g className={zone==='overhead'?'active':''}>
      <path d="M115 5H185L177 53H123Z" fill="currentColor" fillOpacity=".1"/>
      <path d="M130 5 134 53M170 5 166 53M131 18H169M132 31H168M133 42H167M138 23H146M154 23H162M139 36H161"/>
    </g>
    <g className={zone==='glareshield'?'active':''}>
      <rect x="61" y="66" width="178" height="15" rx="3" fill="currentColor" fillOpacity=".1"/>
      <path d="M105 66V81M195 66V81M70 70H96M204 70H230M115 70H138M162 70H185M145 76H155"/>
      {[76,90,119,134,166,181,210,224].map(x=><circle key={x} cx={x} cy="76" r="2"/>)}
    </g>
    <g className={zone==='captain'?'active':''}>
      <rect x="57" y="85" width="61" height="28" rx="2" fill="currentColor" fillOpacity=".1"/>
      <path d="M62 89H84V109H62ZM89 89H112V109H89ZM65 99H81M66 103H80M93 105Q100 87 108 105M57 118H118"/>
    </g>
    <g className={zone==='center'?'active':''}>
      <rect x="123" y="85" width="54" height="41" rx="2" fill="currentColor" fillOpacity=".1"/>
      <path d="M138 89H162V105H138ZM138 109H162V122H138ZM166 90H173M166 95H173M166 100H173"/>
      <circle cx="130" cy="97" r="4"/><circle cx="170" cy="117" r="4"/>
    </g>
    <path d="M182 85H243V113H182ZM187 89H210V109H187ZM216 89H238V109H216ZM182 118H243"/>
    <g className={zone==='pedestal'?'active':''}>
      <path d="M121 130H179L185 159H115Z" fill="currentColor" fillOpacity=".1"/>
      <path d="M125 134H138V143H124ZM162 134H175L176 143H162ZM146 142V155M154 142V155M143 141H157M143 138H157M122 149H137M163 149H178"/>
    </g>
    <g className={zone==='side'?'active':''}>
      <path d="M16 74 49 68 51 89 12 96ZM12 101 49 95 46 127 5 138Z" fill="currentColor" fillOpacity=".1"/>
      <path d="M20 77 45 73M23 116 25 107 29 106 29 117M17 121H36"/>
    </g>
    <path d="M284 74 251 68 249 89 288 96ZM288 101 251 95 254 127 295 138Z"/>
  </svg>
}

export function ControlReading({item,choose,cockpit,term}:{item:Control;term?:string;choose?:(id:string)=>void;cockpit?:ReadingView}) {
  const right=!!item.mirrorOf || item.id==='fo'
  const id=item.mirrorOf??item.id
  const faq:Record<string,[string,string]>={
    acp:['24063-how-to-transmitreceive-audio-for-atc-audio-control-panel','ACP 收发与音量'],
    xpdr:['24091-how-to-set-transponder-xpdr-tcas-modes','应答机与 TCAS'],
    checklists:['24090-how-to-complete-and-exit-pre-flight-walkaround','绕机与入舱'],
    payload:['24065-how-to-fuel-payload-management','机载载荷页'],
    send:['24085-how-to-import-flightplans-from-simbrief','航线导入']
  }
  const source=faq[id]
  const area=zones[item.zone]
  const pages=[...new Set([...item.pages,area.page])].map(manualPage)
  return <>
    <div className="ac-reading-head">
      <div><span>{right?'副驾驶侧':area.name}</span><h2>{item.label}</h2><strong>{item.name}</strong></div>
      <ReadingMap><Locator zone={right&&item.zone==='center'?'captain':item.zone} right={right}/></ReadingMap>
    </div>
    <FavoriteButton aircraft="a320" id={item.id}/>
    {choose&&<LocateLinks aircraft="a320" id={item.id}/>}
    {choose&&<SendGuide aircraft="a320" control={item.id}/>}
    {choose&&<ReadingActions aircraft="a320" id={item.id} term={term} controls={controls} choose={choose} cockpit={cockpit}/>}
    <ReadingDetails compact={!!cockpit}>
      <p className="ac-readback" lang="en">{item.english}</p>
      <dl>
        <dt>从左座找</dt><dd>{right?'':area.view+'。'}{item.position}</dd>
        <dt>网页课堂 · {classroomLabel(item.classroom)}</dt><dd>{item.classroomNote??classroomNotes[item.classroom]}</dd>
        <dt>手册 · {item.scope}</dt><dd>{item.note}</dd>
        {item.difference && <><dt>{item.mirrorOf?'机长侧资料与课例':'复核提示'}</dt><dd>{item.difference}</dd></>}
      </dl>
    </ReadingDetails>
    <SourceNotes aircraft="a320" topic={item.id}/>
    <div className="ac-citations">
      <strong>iniBuilds · A320neo V2 手册 1.0.4</strong>
      <div>{pages.map(p=><a key={p.pdf} href={p.url} target="_blank" rel="noreferrer">
        {p.pdf===area.page?'布局图 · ':''}PDF {p.pdf} · 印刷 {p.printed}<ArrowUpRight/></a>)}
        {source && <a href={'https://forum.inibuilds.com/topic/'+source[0]+'/'} target="_blank" rel="noreferrer">iniBuilds · 2024 默认机 · {source[1]}<ArrowUpRight/></a>}
        {item.id==='checklists' && <a href={checklists} target="_blank" rel="noreferrer">MSFS 2024 SDK · Checklists<ArrowUpRight/></a>}
      </div>
    </div>
    {!choose&&<LocateLinks aircraft="a320" id={item.id}/>}
  </>
}

export default function Reference() {
  const favorites=useFavorites('a320')
  const [only,setOnly]=useState(false)
  const [query,setQuery]=useState('')
  const [level,setLevel]=useState<ClassroomLevel>()
  const [zone,setZone]=useState<Zone>()
  const [picked,setPicked]=useState<Control>()
  const search=useRef<HTMLInputElement>(null)
  const detail=useRef<HTMLElement>(null)
  const last=useRef<HTMLButtonElement>(null)
  const results=findControls(query,zone,level).filter(item=>!only||favorites.has(item.id))
  const active=picked ?? results[0]

  useLayoutEffect(()=>{
    if (picked) detail.current?.focus()
    else if (last.current) {
      last.current.focus()
      last.current=null
    }
  },[picked])

  function filter(text:string,area?:Zone) {
    last.current=null
    setPicked(undefined)
    setQuery(text)
    setZone(area)
  }

  return <div className={'ac-wrap ac-reference'+(picked?' drilled':'')}>
    <a className="ac-more" href="#/hangar/a320"><ArrowLeft/>返回机库</a>
    <div className="ac-ref-heading">
      <h1>A320neo 座舱面板索引</h1>
      <span>MSFS 2024 默认机型 · iniBuilds</span>
    </div>
    <p>按固定网页情景筛选。V2 手册用途另列，游戏待核，不计分。</p>
    <div className="ac-ref-body">
      <div className="ac-ref-filter">
        <label><Search/><input ref={search} type="search" aria-label="搜索控件" autoComplete="off"
          value={query} onChange={e=>filter(e.target.value,zone)} placeholder="搜铭牌、外观或现象，如黑屏"/></label>
        <div className="ac-ref-zones" role="group" aria-label="按区域筛选">
          <button aria-pressed={!zone} onClick={()=>filter(query)}>全部</button>
          {(Object.keys(zones) as Zone[]).map(key=><button key={key} aria-pressed={zone===key}
            onClick={()=>filter(query,key)}>{zones[key].name}</button>)}
        </div>
        <div className="row" style={{flexWrap:'wrap'}}>
          <ClassroomFilter value={level} change={next=>{filter(query,zone);setLevel(next)}}/>
          <FavoriteFilter active={only} change={active=>{filter(query,zone);setOnly(active)}}/>
          <span role="status">{results.length} 项</span>
          <button onClick={()=>{setOnly(false);setLevel(undefined);filter('');search.current?.focus()}}><RotateCcw/>重置筛选</button>
        </div>
        <ul key={JSON.stringify([zone,query,level])} aria-label="面板条目">
          {results.map(item=><li key={item.id}>
            <button aria-current={active===item?'true':undefined} onClick={e=>{last.current=e.currentTarget;setPicked(item)}}>
              <span><strong>{item.label}</strong>{item.name}</span><small>{panelName(item)} · {item.classroom}</small><ChevronRight/>
            </button>
          </li>)}
        </ul>
      </div>
      {active?<article className="ac-reading" ref={detail} tabIndex={-1} aria-label={active.name}
        onKeyDown={e=>{if (e.key==='Escape') setPicked(undefined)}}>
        <button className="ac-back-results" onClick={()=>setPicked(undefined)}><ArrowLeft/>返回结果</button>
        <ControlReading item={active} term={locatePart(active.id,query)?.view.node!==locatePart(active.id)?.view.node?query:undefined}
          choose={id=>setPicked(controls.find(c=>c.id===id))}/>
      </article>:<div className="ac-ref-empty">
        <h2>没有匹配的控件</h2>
        <p>可重置筛选，按六个区域浏览，或打开手册目录。</p>
      </div>}
    </div>
    <div className="ac-ref-links">
      <a href={manualPage(3).url} target="_blank" rel="noreferrer">手册目录 · PDF 3 · 印刷 2<ArrowUpRight/></a>
      <a href={qrc+'#page=1'} target="_blank" rel="noreferrer">QRC 1.0.1 · 启动前后 · PDF 1<ArrowUpRight/></a>
      <a href={qrc+'#page=2'} target="_blank" rel="noreferrer">QRC 1.0.1 · 短停与离机 · PDF 2<ArrowUpRight/></a>
    </div>
    <p>中英文说明由课堂自编。原文需联网，快速参考卡无印刷页码。V2 手册早于 MSFS 2024，交互和辅助设置以本局为准。</p>
  </div>
}
