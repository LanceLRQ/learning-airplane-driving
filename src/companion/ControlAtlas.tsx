import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, Box, ChevronRight, Search, X } from 'lucide-react'
import { devicePractice } from '../courseRoutes'
import { searchAtlas, type AtlasEntry } from './atlas'
import { capability, details, devices } from '../devices'
import Figure, { Inspection } from './Figure'

export default function ControlAtlas({initialQuery=''}:{initialQuery?:string}) {
  const [query,setQuery]=useState(initialQuery)
  const [picked,setPicked]=useState<AtlasEntry>()
  const search=useRef<HTMLInputElement>(null)
  const detail=useRef<HTMLElement>(null)
  const last=useRef<HTMLButtonElement>(null)
  const matches=searchAtlas(query)
  const shown=picked ?? matches[0]
  const device=shown?.device
  const practice=device && devicePractice(device.name)

  function filter(term:string) {
    last.current=null
    setQuery(term)
    setPicked(undefined)
  }
  useLayoutEffect(()=>{
    if (picked) detail.current?.focus({preventScroll:true})
    else if (last.current) {
      last.current.focus({preventScroll:true})
      last.current=null
    }
  },[picked])

  return <div className={'atlas'+(picked?' drilled':'')}>
    <div className="atlas-browse">
      <div className="atlas-search">
        <label><Search/>
          <input ref={search} aria-label="搜索控件" type="search" value={query} autoComplete="off"
            placeholder="搜名字、英文铭牌或图号" onChange={e=>filter(e.target.value)}/>
        </label>
        {query && <button aria-label="清空搜索" onClick={()=>{filter('');search.current?.focus()}}><X/></button>}
      </div>
      <div className="atlas-suggest">{['红色那个','油压','电瓶'].map(term=>
        <button key={term} aria-pressed={term===query} onClick={()=>filter(term)}>{term}</button>)}</div>
      <div className="atlas-count" role="status">
        <span>C172 · G1000</span>{query.trim()?matches.length+' 个结果':devices.length+' 组设备 · '+details.length+' 个细项'}
      </div>
      {!matches.length && <p className="muted">没有匹配的控件，试试上面的常用说法。</p>}
      <ul key={query} aria-label="控件列表">{matches.map(entry=>{
        const item=entry.device
        return <li key={item.no+item.name}>
          <button aria-label={item.name+' · '+item.mark+(item.view?'':' · 选装未安装')} aria-current={shown===entry?'true':undefined}
            onClick={e=>{last.current=e.currentTarget;setPicked(entry)}}>
            {entry.spot?<Figure spot={entry.spot}/>:<span className="atlas-number">{item.no}</span>}
            <span>{item.name}<small>{item.mark}</small>{!item.view && <small>选装 · 未安装</small>}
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
      </div>
      {shown.spot && <Inspection spot={shown.spot}/>}
      <dl className="evidence">
        <dt>位置</dt><dd>{shown.position}</dd>
        <dt>{device.view?'用途':'选装'}</dt><dd>{shown.purpose}</dd>
        {shown.feedback && <><dt>反馈</dt><dd>{shown.feedback}</dd></>}
        <dt>三维课堂</dt><dd>{capability(device)}{device.scope && ' · '+device.scope}</dd>
      </dl>
      {device.view && <a className="atlas-locate" aria-label="在三维座舱定位" target="_blank" rel="noopener"
        href={'/#/cockpit/locate/'+encodeURIComponent(device.name)}><Box/>在三维座舱定位<small>电脑 · 新窗口</small></a>}
      {practice && <a className="atlas-locate" href={'/'+practice.href} target="_blank" rel="noopener">{practice.label}</a>}
      <p className="atlas-caption">学院示例 · 仅供 MSFS 2024 模拟学习</p>
    </article>}
  </div>
}
