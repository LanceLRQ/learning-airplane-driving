import SourceNotes from '../SourceNotes'
import { LocateLinks } from '../LocateLinks'
import { useLayoutEffect, useRef, useState, type MouseEventHandler } from 'react'
import { ArrowLeft, Box, ChevronRight, Search, X } from 'lucide-react'
import { devicePractice, practiceGroups, practiceHash } from '../courseRoutes'
import { searchAtlas, type AtlasEntry } from './atlas'
import { FavoriteButton, FavoriteFilter, useFavorites } from '../FavoriteControls'
import { details, deviceId, devices } from '../devices'
import { ClassroomFilter } from '../ClassroomFilter'
import { classroomLabel, type ClassroomLevel } from '../classroom'
import type { verificationCases } from '../cockpitCoverage'
import Figure, { Inspection } from './Figure'

export default function ControlAtlas({initialQuery='',initialCard,check,switchTopic}:{
  initialQuery?:string
  initialCard?:string
  check?:ReturnType<typeof verificationCases>[number]
  switchTopic:MouseEventHandler<HTMLAnchorElement>
}) {
  const [level,setLevel]=useState<ClassroomLevel>()
  const [query,setQuery]=useState(check?.device ?? initialCard ?? initialQuery)
  const [picked,setPicked]=useState<AtlasEntry|undefined>(()=>initialCard?searchAtlas(initialCard)[0]:undefined)
  const search=useRef<HTMLInputElement>(null)
  const detail=useRef<HTMLElement>(null)
  const last=useRef<HTMLButtonElement>(null)
  const [only,setOnly]=useState(false)
  const favorites=useFavorites('c172')
  const matches=searchAtlas(query,level).filter(e=>!only || favorites.has(deviceId(e.device)))
  const selected=picked && matches.includes(picked)?picked:undefined
  const shown=selected ?? matches[0]
  const device=shown?.device
  const source=check && check.device===device?.name && Object.values(practiceGroups).flat().find(p=>p.scene===check.scene)
  const practice=source ? {href:practiceHash(source.scene),label:'带练 · '+source.title} : device && devicePractice(device.name)

  function filter(term:string) {
    last.current=null
    setQuery(term)
    setPicked(undefined)
  }
  useLayoutEffect(()=>{
    if (selected) detail.current?.focus({preventScroll:true})
    else if (picked) {setPicked(undefined);search.current?.focus()}
    else if (last.current) {
      last.current.focus({preventScroll:true})
      last.current=null
    }
  },[picked,selected])

  return <div className={'atlas'+(selected?' drilled':'')}>
    <div className="atlas-browse">
      <div className="atlas-search">
        <label><Search/>
          <input ref={search} aria-label="搜索控件" type="search" value={query} autoComplete="off"
            placeholder="搜名称、铭牌、外观、现象或图号" onChange={e=>filter(e.target.value)}/>
        </label>
        {query && <button aria-label="清空搜索" onClick={()=>{filter('');search.current?.focus()}}><X/></button>}
      </div>
      <div className="atlas-suggest">{['红色那个','油压','电瓶'].map(term=>
        <button key={term} aria-pressed={term===query} onClick={()=>filter(term)}>{term}</button>)}</div>
      <div className="atlas-scope">
        <ClassroomFilter includeUninstalled value={level} change={next=>{setLevel(next);setPicked(undefined)}}/>
        <a href="#coverage" onClick={switchTopic}>控件与游戏对照<ChevronRight/></a>
      </div>
      <div className="atlas-count">
        <FavoriteFilter active={only} change={next=>{setOnly(next);setPicked(undefined)}}/>
        <span role="status">{query.trim() || level || only?matches.length+' 个结果':devices.length+' 组设备 · '+details.length+' 个细项'}</span>
      </div>
      {!matches.length && <p className="muted">{only && !favorites.size?'还没有收藏的控件':'没有匹配的控件，试试其他关键词或课堂范围。'}</p>}
      <ul key={query+level+only} aria-label="控件列表">{matches.map(entry=>{
        const item=entry.device
        return <li key={item.no+item.name}>
          <button aria-label={item.name+' · '+item.mark+(item.view?'':' · 选装未安装')} aria-description={classroomLabel(entry.classroom)} aria-current={shown===entry?'true':undefined}
            onClick={e=>{last.current=e.currentTarget;setPicked(entry)}}>
            {entry.spot?<Figure spot={entry.spot}/>:<span className="atlas-number">{item.no}</span>}
            <span>{item.name}<small>{item.mark}{item.view && ' · '+classroomLabel(entry.classroom)}</small>{!item.view && <small>选装 · 未安装</small>}
              {query.trim() && entry.spot && <small className="atlas-hint">{entry.position}</small>}
            </span>
            <ChevronRight/>
          </button>
        </li>
      })}</ul>
    </div>
    {device && <article className="atlas-detail" ref={detail} tabIndex={-1} key={device.name} aria-label={device.name}>
      <button className="atlas-back" onClick={()=>setPicked(undefined)}><ArrowLeft/>返回结果</button>
      <div className="atlas-title">
        <span>{device.no}</span>
        <h2>{device.name}</h2>
        <strong>{device.mark}</strong>
        <FavoriteButton aircraft="c172" id={deviceId(device)}/>
      </div>
      {shown.spot && <Inspection spot={shown.spot}/>}
      <dl className="evidence">
        <dt>位置</dt><dd>{shown.position}</dd>
        <dt>{device.view?'用途':'选装'}</dt><dd>{shown.purpose}</dd>
        {shown.feedback && <><dt>反馈</dt><dd>{shown.feedback}</dd></>}
        <dt>网页课堂</dt><dd>{classroomLabel(shown.classroom)}{shown.level==='动态读数' && ' · 动态读数'}{shown.groundOnlyRecognition && ' · 地面仅辨认，自动驾驶短题按情景开放。'}{device.scope && ' · '+device.scope}</dd>
        <dt>位置依据</dt><dd>{device.no.startsWith('A')?'课堂补充项，原机位置待核。':
          <a target="_blank" rel="noreferrer" href="https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=228">
            C172S NAV III · 修订 2 · 图 7-2 设备组 {device.no}
          </a>}</dd>
      </dl>
      {device.view && <a className="atlas-locate" aria-label="在三维座舱定位" target="_blank" rel="noopener"
        href={'/#/cockpit/locate/'+encodeURIComponent(device.name)}><Box/>在三维座舱定位<small>电脑 · 新窗口</small></a>}
      <LocateLinks aircraft="c172" id={deviceId(device)}/>
      {practice && <a className="atlas-locate" href={'/'+practice.href} target="_blank" rel="noopener">{practice.label}</a>}
      <SourceNotes aircraft="c172" topic={deviceId(device)}/>
      <p className="atlas-caption">C172 · G1000 · 学院示例 · {shown.game} · 仅供 MSFS 2024 模拟学习</p>
    </article>}
  </div>
}
