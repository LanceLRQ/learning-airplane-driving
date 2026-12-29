import './companion/backup.css'
import { useState } from 'react'
import type BackupPanel from './companion/BackupPanel'

export default function BackupLauncher() {
  const [Panel,setPanel]=useState<typeof BackupPanel>()
  const [loading,setLoading]=useState(false)
  const [warning,setWarning]=useState('')
  async function open() {
    setLoading(true)
    setWarning('')
    try { const module=await import('./companion/BackupPanel');setPanel(()=>module.default) }
    catch {setWarning('备份工具加载失败，请联网后重试。')}
    finally {setLoading(false)}
  }
  return Panel?<Panel/>:<div className="backup-launch">
    <button type="button" disabled={loading} onClick={open}>{loading?'正在打开备份工具…':'本机备份与恢复'}</button>
    {warning && <p role="alert">{warning}</p>}
  </div>
}
