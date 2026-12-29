import { useRef, useState, type ReactNode } from 'react'
import { Download, FileUp } from 'lucide-react'
import type { Aircraft } from '../homeStudy'
import { confirmImport, encode, issueLabels, preview, readItems, type Item, type Kind, type Preview } from './exchange'
import { positionLink } from './positions'
import { packLabels } from './offlinePack'
import './exchangeFiles.css'

const names={checklist:'伴学清单',questions:'练习疑问'}
type Props={aircraft:Aircraft;kind:Kind}

export function ExportFile({aircraft,kind,items}:Props & {items:Item[]}) {
  function download() {
    const file=new Blob([encode(kind,aircraft,items)],{type:'application/json'})
    const link=document.createElement('a')
    link.download=aircraft+'-'+names[kind]+'.json'
    link.href=URL.createObjectURL(file)
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),1000)
  }
  return <button className="exchange-action" disabled={!items.length} onClick={download}>
    <Download/>导出{names[kind]}
  </button>
}

export function LocalItems({kind,aircraft,children}:{children:(items:Item[])=>ReactNode} & Props) {
  let items
  try {items=readItems(kind,aircraft)}
  catch(error) {return <p role="alert">{(error as Error).message}</p>}
  return children(items)
}

export function ImportFile({aircraft,kind,children}:Props & {children:(items:Item[])=>ReactNode}) {
  const input=useRef<HTMLInputElement>(null)
  const [busy,setBusy]=useState(false)
  const [plan,show]=useState<Preview>()
  const [message,say]=useState('')
  async function load(file:File) {
    say('')
    show(undefined)
    setBusy(true)
    try {show(preview(await file.text(),kind,aircraft))}
    catch(error) {say((error as Error).message)}
    setBusy(false)
  }
  function save(plan:Preview) {
    try {
      confirmImport(plan)
      say('已新增 '+plan.added.length+' 项。')
    } catch(error) {say((error as Error).message)}
    show(undefined)
  }
  return <div className="exchange-inbox">
    <input type="file" hidden aria-label={names[kind]+'文件'} ref={input} accept=".json,application/json"
      onChange={e=>{
        const file=e.currentTarget.files?.[0]
        e.currentTarget.value=''
        if(file) void load(file)
      }}/>
    <button className="exchange-action" disabled={busy} onClick={()=>input.current!.click()}><FileUp/>导入{names[kind]}</button>
    {plan && <section aria-label="导入预览" className="exchange-preview">
      <h3>{packLabels[aircraft]} · {names[kind]}</h3>
      <p>新增 {plan.added.length} 项 · 重复 {plan.duplicates} 项 · 跳过 {plan.skipped.length} 项</p>
      {plan.skipped.length>0 && <p>文件第 {plan.skipped.join('、')} 项在当前课表中找不到。</p>}
      {!!plan.added.length && <ul>{plan.added.map((item,i)=><li key={i}>
        {positionLink({aircraft,...item}).path}{item.issue && ' · '+issueLabels[item.issue]}
      </li>)}</ul>}
      <div>
        <button onClick={()=>show(undefined)}>取消导入</button>
        <button disabled={!plan.added.length} onClick={()=>save(plan)}>确认导入</button>
      </div>
    </section>}
    {message && <p role="status">{message}</p>}
    <LocalItems aircraft={aircraft} kind={kind}>{children}</LocalItems>
  </div>
}
