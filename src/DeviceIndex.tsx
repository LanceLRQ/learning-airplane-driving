import { Search, X } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'
import type { Afcs } from './autopilot'
import { FavoriteFilter, useFavorites } from './FavoriteControls'
import { capability, deviceId, findDevices, type Device } from './devices'

export function DeviceIndex({select,selected,afcs}:{afcs:Afcs|null;selected:boolean;select:(device:Device)=>void}) {
  const trigger = useRef<HTMLButtonElement>(null)
  const fromIndex = useRef(false)
  useLayoutEffect(()=>{
    if (!selected && fromIndex.current) {
      fromIndex.current=false
      if (document.activeElement===document.body) trigger.current?.focus()
    }
  },[selected])
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [query,setQuery] = useState('')
  const [only,setOnly] = useState(false)
  const favorites = useFavorites('c172')
  const devices = findDevices(query).filter(d=>!only || favorites.has(deviceId(d)))
  return <>
    <button ref={trigger} className="text" onClick={()=>{
      setQuery('')
      setOnly(false)
      dialog.current?.showModal()
      input.current?.focus()
    }}><Search/>查找控件</button>
    <dialog className="guide" ref={dialog} aria-label="查找控件">
      <div className="row">
        <h2>查找控件</h2>
        <FavoriteFilter active={only} change={setOnly}/>
        <button className="tool" onClick={()=>dialog.current?.close()} aria-label="关闭"><X/></button>
      </div>
      <label className="search"><Search/>
        <input type="search" value={query} ref={input} aria-label="设备名称、标识或图号"
          placeholder="中文、英文、外观、现象或图号" onChange={e=>setQuery(e.currentTarget.value)}/>
      </label>
      <div className="device-list" key={query+only}>
        {!devices.length && <p>{only && !favorites.size?'还没有收藏的控件':'没有匹配的设备'}</p>}
        {devices.map(d=>
          <button key={d.no+d.name} disabled={!d.view} title={d.view ? d.name : d.note} onClick={()=>{
            dialog.current?.close()
            fromIndex.current=true
            select(d)
          }}>
            <span className="number">{d.no}</span><span>{d.name}<small>{d.mark}</small></span>
            <small>{d.view ? capability(d,afcs) : '选装 · 未安装'}</small>
          </button>
        )}
      </div>
      <small>C172S NAV III · G1000　01–34 对应图 7-2，A 为补充项</small>
    </dialog>
  </>
}
