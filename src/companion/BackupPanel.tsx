import { useRef, useState } from 'react'
import { graduationHash, graduationRoute } from '../graduation'
import { readAircraft } from '../homeStudy'
import { exportBackup, previewBackup, restoreBackup } from '../backup'

function message(error:unknown) {
  if(error instanceof DOMException) return '浏览器拒绝读取文件或本机存储，请检查权限。'
  if(error instanceof TypeError) return '校验所需的课堂内容加载失败，请联网后重试。'
  return error instanceof Error?error.message:'无法读取本机备份。'
}

export default function BackupPanel() {
  const input=useRef<HTMLInputElement>(null)
  const [plan,setPlan]=useState<Awaited<ReturnType<typeof previewBackup>>>()
  const [name,setName]=useState('')
  const [status,setStatus]=useState('')
  const [busy,setBusy]=useState(false)
  async function download() {
    setBusy(true)
    setStatus('正在核对本机记录…')
    try {
      const raw=await exportBackup()
      const url=URL.createObjectURL(new Blob([raw],{type:'application/json'}))
      const link=document.createElement('a')
      link.href=url
      link.download='左座课堂备份-'+new Date().toISOString().slice(0,10)+'.json'
      link.click()
      window.setTimeout(()=>URL.revokeObjectURL(url),1000)
      setStatus('备份文件已生成。')
    } catch(error) {setStatus(message(error))}
    finally {setBusy(false)}
  }
  async function choose(file:File) {
    setPlan(undefined)
    setBusy(true)
    setStatus('正在校验备份…')
    try {
      const next=await previewBackup(await file.text())
      setName(file.name)
      setPlan(next)
      setStatus('')
    } catch(error) {setStatus(message(error))}
    finally {setBusy(false)}
  }
  return <section className="local-backup" aria-label="本机备份与恢复">
    <h3>本机备份与恢复</h3>
    <p>备份三个机型的学习记录、阅读位置和偏好。离线图解需在目标设备下载。</p>
    <div className="backup-actions">
      <button type="button" disabled={busy} onClick={download}>导出备份</button>
      <button type="button" disabled={busy} onClick={()=>input.current?.click()}>选择备份文件</button>
      <input ref={input} hidden type="file" accept=".json,application/json" aria-label="备份文件" onChange={event=>{
        const file=event.currentTarget.files?.[0]
        event.currentTarget.value=''
        if(file) void choose(file)
      }}/>
    </div>
    {plan && <div className="backup-preview">
      <h4>恢复预览</h4>
      <p>{name} · {plan.entries.length} 项记录</p>
      <ul>{plan.groups.map(([group,count])=><li key={group}>{group} · {count} 项</li>)}</ul>
      <p>新增 {plan.added} 项，覆盖 {plan.replaced} 项，相同 {plan.entries.length-plan.added-plan.replaced} 项。文件外的记录会保留。</p>
      <p>确认恢复后将重新加载页面。</p>
      <div className="backup-actions">
        <button type="button" disabled={busy || !plan.added && !plan.replaced} onClick={()=>{
          try {
            restoreBackup(plan)
            const guide=/^#(a320|737)\/guide\//.exec(location.hash)
            if(guide) {
              const last=plan.entries.find(([key])=>key==='learning-airplane-driving:'+guide[1]+':companion:last')
              if(last) history.replaceState(history.state,'','#'+guide[1]+'/'+last[1])
            }
            if(graduationRoute(location.hash)) history.replaceState(history.state,'',graduationHash(readAircraft()))
            location.reload()
          }
          catch(error) {setPlan(undefined);setStatus(message(error))}
        }}>确认恢复</button>
        <button type="button" disabled={busy} onClick={()=>{setPlan(undefined);setStatus('已取消恢复。')}}>取消恢复</button>
      </div>
    </div>}
    <p role="status">{status}</p>
  </section>
}
