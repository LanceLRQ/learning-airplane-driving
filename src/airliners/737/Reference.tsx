import SourceNotes from '../../SourceNotes'
import SendGuide from '../../SendGuide'
import { LocateLinks } from '../../LocateLinks'
import { locatePart } from './cockpit'
import { FavoriteFilter, useFavorites, FavoriteButton } from '../../FavoriteControls'
import { ReadingActions, ReadingDetails, ReadingMap, type ReadingView } from '../ReadingActions'
import { ClassroomFilter } from '../../ClassroomFilter'
import { classroomLabel, classroomNotes, type ClassroomLevel } from '../../classroom'
import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowUpRight, ChevronRight, RotateCcw, Search, TabletSmartphone } from 'lucide-react'
import { controls, findControls, normalize, zones, type Control, type Zone } from './index'

// 原创方位图。驾驶盘与机长外侧屏对齐，备用仪表夹在两块内侧屏之间。
function Locator({zone}:{zone:Zone}) {
  return <svg className="ac-locator" viewBox="0 0 300 176" role="img" aria-label={'737 MAX 8 座舱示意 · '+zones[zone].name}
    fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5">
    <path d="M7 107 18 55 58 22 109 12M191 12 242 22 282 55 293 107M27 60 58 31 76 59ZM64 29 117 22 125 58 83 59ZM273 60 242 31 224 59ZM236 29 183 22 175 58 217 59Z"/>
    <g className={zone==='overhead'?'active':''}>
      <path d="M108 4H192L177 48H123Z" fill="currentColor" fillOpacity=".1"/>
      <path d="M116 17H184M122 39H178M128 17 131 39M141 17 142 39M159 17 158 39M172 17 169 39"/>
    </g>
    <g className={zone==='glareshield'?'active':''}>
      <path d="M40 64H260L268 82H32Z" fill="currentColor" fillOpacity=".12"/>
      <path d="M87 67H213V79H87ZM68 68H82V78H68ZM218 68H232V78H218ZM98 71H114M123 71H135M144 71H160M169 71H183M192 71H204"/>
      {[106,129,152,176,198].map(x=><circle key={x} cx={x} cy="76" r="1.4"/>)}
    </g>
    <g className={zone==='displays'?'active':''}>
      {[43,91,165,213].map(x=><rect key={x} x={x} y="87" width="44" height="33" rx="2" fill="currentColor" fillOpacity=".1"/>)}
      <path d="M143 87H157V100H143ZM146 105H154V110H146ZM150 110V116"/>
    </g>
    <g className={zone==='pedestal'?'active':''}>
      <path d="M111 124H189L197 172H103Z" fill="currentColor" fillOpacity=".12"/>
      <path d="M117 128H137V141H115ZM163 128H183L185 141H163ZM143 129H157V140H143ZM138 147H162V152H138ZM146 152V162M154 152V162M131 145V162M169 145V162M113 166H187"/>
    </g>
    <g className={zone==='wheel'?'active':''} strokeWidth="3">
      <path d="M50 111 46 116 49 132 61 128H69L81 132 84 116 80 111M65 129V157"/>
      <path d="M215 111 211 116 214 132 226 128H234L246 132 249 116 245 111M230 129V157"/>
    </g>
    <g className={zone==='side'?'active':''}>
      <path d="M13 90 31 89 32 135 4 152ZM11 114 31 111M12 127 31 122" fill="currentColor" fillOpacity=".12"/>
      <circle cx="21" cy="102" r="4"/>
    </g>
    <path d="M287 90 269 89 268 135 296 152ZM289 114 269 111M288 127 269 122"/>
  </svg>
}

export function ControlReading({item,choose,cockpit,term}:{item:Control;term?:string;choose?:(id:string)=>void;cockpit?:ReadingView}) {
  const area=zones[item.zone]
  return <>
    <div className="ac-reading-head">
      <div><span>{area.name}</span><h2>{item.label}</h2><strong>{item.name}</strong></div>
      <ReadingMap><Locator zone={item.zone}/></ReadingMap>
    </div>
    <FavoriteButton aircraft="737" id={item.id}/>
    {choose&&<LocateLinks aircraft="737" id={item.id}/>}
    {choose&&<SendGuide aircraft="737" control={item.id}/>}
    {choose&&<ReadingActions aircraft="737" id={item.id} term={term} controls={controls} choose={choose} cockpit={cockpit}/>}
    <ReadingDetails compact={!!cockpit}>
      <p className="ac-readback" lang="en">{item.english}</p>
      <dl>
        <dt>从左座找</dt><dd>{area.view}。{item.position}</dd>
        <dt>网页课堂 · {classroomLabel(item.classroom)}</dt><dd>{item.classroomNote??classroomNotes[item.classroom]}</dd>
        <dt>资料用途 · {item.scope}</dt><dd>{item.note}</dd>
        <dt>地面供电课堂</dt><dd>{item.practice??'本题仅供查阅。'}</dd>
        {item.systems&&<><dt>地面系统</dt><dd>{item.systems}</dd></>}
        {item.engines&&<><dt>双发与关车</dt><dd>{item.engines}</dd></>}
        {item.avionics&&<><dt>航电输入</dt><dd>{item.avionics}</dd></>}
        {item.modes&&<><dt>MCP 与模式</dt><dd>{item.modes}</dd></>}
        {item.mechanism&&<><dt>认识座舱</dt><dd>{item.mechanism}</dd></>}
        <dt>游戏待核</dt><dd>{item.verify}</dd>
      </dl>
    </ReadingDetails>
    <SourceNotes aircraft="737" topic={item.id}/>
    <div className="ac-citations">
      <strong>737 MAX 8 · 原文定位</strong>
      <div>{item.sources.map(s=><a key={s.title} href={s.url} target="_blank" rel="noreferrer">{s.title}<ArrowUpRight/></a>)}</div>
    </div>
    {!choose&&<LocateLinks aircraft="737" id={item.id}/>}
  </>
}

type Tablet={item?:Control;related?:string[];choose:(item?:Control)=>void;onRead:(item?:Control)=>void}

export default function Reference({tablet}:{tablet?:Tablet}) {
  const favorites=useFavorites('737')
  const [only,setOnly]=useState(false)
  const [query,setQuery]=useState('')
  const [level,setLevel]=useState<ClassroomLevel>()
  const [zone,setZone]=useState<Zone>()
  const [local,setLocal]=useState<Control>()
  const search=useRef<HTMLInputElement>(null)
  const detail=useRef<HTMLElement>(null)
  const last=useRef<HTMLButtonElement>(null)
  const picked=tablet?tablet.item:local
  const choose=tablet?tablet.choose:setLocal
  const [segment,scope]=useState(false)
  const related=tablet?.related
  const results=findControls(query,zone,level).filter(item=>!only||favorites.has(item.id)).filter(c=>!related||!segment||related.includes(c.id))
  const active=picked ?? results[0]
  const onRead=tablet?.onRead

  // 宽屏会直接显示首项，窄屏只有展开后才显示卡片。分享与朗读跟随当前可见内容。
  useLayoutEffect(()=>{
    if (!onRead) return
    const update=()=>onRead(detail.current?.offsetWidth?active:undefined)
    update()
    window.addEventListener('resize',update)
    return ()=>window.removeEventListener('resize',update)
  },[onRead,active,picked])

  useLayoutEffect(()=>{
    if (picked) detail.current?.focus()
    else if (last.current) {
      last.current.focus()
      last.current=null
    }
  },[picked])

  function filter(text:string,area?:Zone) {
    last.current=null
    if (picked) choose(undefined)
    setQuery(text)
    setZone(area)
  }

  return <div className={'ac-wrap ac-reference max-reference'+(picked?' drilled':'')}>
    {!tablet && <a className="ac-more" href="#/hangar/737"><ArrowLeft/>返回机库</a>}
    <div className="ac-ref-heading">
      <h1>737 MAX 8 {tablet?'速查':'座舱面板索引'}</h1>
      <span>MSFS 2024 默认客运型 · Working Title 航电</span>
    </div>
    <p>按固定网页情景筛选。资料用途另列，游戏待核，不计分。</p>
    <div className="ac-ref-body">
      <div className="ac-ref-filter">
        <label><Search/><input ref={search} type="search" aria-label="搜索控件" autoComplete="off"
          value={query} onChange={e=>filter(e.target.value,zone)} placeholder="搜铭牌、外观或现象，如外电"/></label>
        <div className="ac-ref-zones" role="group" aria-label="按区域筛选">
          {related&&<button aria-pressed={segment} onClick={()=>{
            if(!segment && picked && !related.includes(picked.id)) filter(query,zone)
            scope(!segment)
          }}>本段</button>}
          <button aria-pressed={!zone&&!segment} onClick={()=>{scope(false);filter(query)}}>全部</button>
          {(Object.keys(zones) as Zone[]).map(key=><button key={key} aria-pressed={zone===key}
            onClick={()=>filter(query,key)}>{zones[key].name}</button>)}
        </div>
        <div className="row" style={{flexWrap:'wrap'}}>
          <ClassroomFilter value={level} change={next=>{filter(query,zone);setLevel(next)}}/>
          <FavoriteFilter active={only} change={active=>{filter(query,zone);setOnly(active)}}/>
          <span role="status">{results.length} 项</span>
          <button onClick={()=>{scope(false);setOnly(false);setLevel(undefined);filter('');search.current?.focus()}}><RotateCcw/>重置筛选</button>
        </div>
        <ul key={JSON.stringify([zone,query,level])} aria-label="面板条目">
          {results.map(item=><li key={item.id}>
            <button aria-current={active===item?'true':undefined} onClick={e=>{last.current=e.currentTarget;choose(item)}}>
              <span><strong>{item.label}</strong>{item.name}</span><small>{zones[item.zone].name} · {item.classroom}</small><ChevronRight/>
            </button>
          </li>)}
        </ul>
      </div>
      {active?<article className="ac-reading" ref={detail} tabIndex={-1} aria-label={active.name}
        onKeyDown={e=>{if (e.key==='Escape') choose(undefined)}}>
        <button className="ac-back-results" onClick={()=>choose(undefined)}><ArrowLeft/>返回结果</button>
        <ControlReading item={active} term={locatePart(active.id,normalize(query))?.node!==locatePart(active.id)?.node?normalize(query):undefined}
          choose={tablet?undefined:id=>choose(controls.find(c=>c.id===id))}/>
        {!tablet && <a className="ac-more" href={'/companion/#737/'+active.id} target="_blank" rel="noreferrer">
          <TabletSmartphone/>在平板页打开同一条目</a>}
      </article>:<div className="ac-ref-empty">
        <h2>没有匹配的控件</h2><p>可重置筛选，按六个区域浏览，或查下方 MAX 面板目录。</p>
      </div>}
    </div>
    <div className="ac-ref-links">
      <a href="https://www.aviationhunt.com/b737-max-cockpit-panels/" target="_blank" rel="noreferrer">AviationHunt · MAX 面板目录<ArrowUpRight/></a>
      <a href="https://www.flightsimulator.com/aircraft-manuals/" target="_blank" rel="noreferrer">微软 · 机型手册目录<ArrowUpRight/></a>
      <a href="https://flightchecklist.app/msfs/boeing-737-max/documents" target="_blank" rel="noreferrer">Flight Checklist · 第三方分段目录<ArrowUpRight/></a>
    </div>
    <p>中英文由课堂自编，原文需联网。公开清单将机体列为 Asobo，本机安装包署名待核。微软目录未见此默认客运型完整手册。更新页分别搜 Boeing 737 MAX 8、B737 和 Bleed Air Starters，并核对所属机型或 Aircraft 标题。</p>
    <p>FAA 资料仅核对设备名称。第三方面板和分段用于查漏，机内检查单请在本局 EFB 的 Aircraft 应用核对。</p>
  </div>
}
