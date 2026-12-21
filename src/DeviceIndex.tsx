import { ChevronRight, Search, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { findDevices, type Device } from './guide'

export function DeviceIndex({select}:{select:(device:Device)=>void}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [query,setQuery] = useState('')
  const devices = findDevices(query)
  return <>
    <button className="text" onClick={()=>{
      setQuery('')
      dialog.current?.showModal()
      input.current?.focus()
    }}><Search/>查找控件</button>
    <dialog className="guide" ref={dialog} aria-label="查找控件">
      <div className="row">
        <h2>查找控件</h2>
        <button className="tool" onClick={()=>dialog.current?.close()} aria-label="关闭"><X/></button>
      </div>
      <label className="search"><Search/>
        <input type="search" value={query} ref={input} aria-label="设备名称、标识或图号"
          placeholder="中文名称、英文铭牌或图号" onChange={e=>setQuery(e.currentTarget.value)}/>
      </label>
      <div className="device-list" key={query}>
        {!devices.length && <p>没有匹配的设备</p>}
        {devices.map(d=>
          <button key={d.no+d.name} disabled={!d.view} title={d.view ? d.name : d.note} onClick={()=>{
            dialog.current?.close()
            select(d)
          }}>
            <span className="number">{d.no}</span><span>{d.name}<small>{d.mark}</small></span>
            {d.view ? <ChevronRight/> : <small>未安装</small>}
          </button>
        )}
      </div>
      <small>01–34 对应手册图 7-2　A 表示其他舱内设备</small>
    </dialog>
  </>
}
