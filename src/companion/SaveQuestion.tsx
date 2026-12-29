import { useRef, useState } from 'react'
import { CircleHelp, X } from 'lucide-react'
import type { Aircraft } from '../homeStudy'
import type { Item } from './exchange'
import { packLabels } from './offlinePack'
import './saveQuestion.css'

type Props={aircraft:Aircraft;chapter:string;step?:number;title:string;steps:string[];manual?:boolean}
const issues=['find','read','state'] as const

export default function SaveQuestion({aircraft,chapter,step,title,steps,manual}:Props) {
  const dialog=useRef<HTMLDialogElement>(null)
  const [exchange,setExchange]=useState<typeof import('./exchange')>()
  const [item,setItem]=useState<Item>({chapter,step})
  const [saved,setSaved]=useState('')
  const [warning,warn]=useState('')

  async function open() {
    setItem({chapter,step})
    setSaved('')
    warn('')
    dialog.current!.showModal()
    if (!exchange) {
      try {setExchange(await import('./exchange'))}
      catch {warn('无法打开疑问记录，请联网后重试。')}
    }
  }

  function save() {
    if (!exchange) return
    try {
      const file=exchange.encode('questions',aircraft,[item])
      const plan=exchange.preview(file,'questions',aircraft)
      exchange.confirmImport(plan)
      setSaved(plan.duplicates?'本机已有这条疑问。':'疑问已保存到本机。')
      warn('')
    } catch(error) {warn(error instanceof Error?error.message:'疑问未保存。')}
  }

  return <>
    <button className={manual?'note':'outlined'} aria-haspopup="dialog" onClick={open}>
      <CircleHelp/>{manual?'手动记录疑问':'我卡住了'}
    </button>
    <dialog ref={dialog} aria-label="记录疑问" className="sheet save-question" onCancel={event=>event.stopPropagation()}>
      <div className="sheet-heading">
        <h2>记录疑问</h2>
        <button aria-label="关闭" onClick={()=>dialog.current?.close()}><X/></button>
      </div>
      <div className="sheet-body">
        <p>{packLabels[aircraft]} · {title}</p>
        {!exchange && !warning && <p role="status">正在打开…</p>}
        {exchange && <>
          <p role="status">{saved}</p>
          {saved && <a className="course-link" href={'#carry/'+aircraft}>查看清单与疑问</a>}
          <label>步骤
            <select className="photo-step" value={item.step??''} onChange={event=>{
              setItem({...item,step:event.target.selectedIndex||undefined})
              setSaved('')
            }}>
              <option value="">整段</option>
              {steps.map((name,i)=><option key={i} value={i+1}>第 {i+1} 步 · {name}</option>)}
            </select>
          </label>
          <label>现象
            <select className="photo-step" value={item.issue??''} onChange={event=>{
              setItem({...item,issue:issues[event.target.selectedIndex-1]})
              setSaved('')
            }}>
              <option value="">可不选</option>
              {issues.map(id=><option key={id} value={id}>{exchange.issueLabels[id]}</option>)}
            </select>
          </label>
        </>}
        {warning && <p role="alert">{warning}</p>}
        {exchange && <button className="primary" disabled={!!saved} onClick={save}>保存疑问</button>}
      </div>
    </dialog>
  </>
}
