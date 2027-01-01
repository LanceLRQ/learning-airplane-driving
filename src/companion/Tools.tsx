import BackupLauncher from '../BackupLauncher'
import { ChecklistDownload } from '../SourceNotes'
import { sourceFor } from './sourceChecks'
import { useEffect, useRef, useState } from 'react'
import { Copy, SlidersHorizontal, Square, Sun, Volume2, X } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { createNarrator, type NarrationState } from '../narration'
import { shareLink, type ShareTarget } from './sharing'
import { failed, initialPack, prepareOffline, ready } from './offlineClient'
import { isPack, packLabels, type OfflinePack } from './offlinePack'
import './tools.css'

const lightStatus={
  idle:'', unsupported:'当前环境不支持常亮', pending:'正在开启常亮…', on:'已开启常亮',
  off:'常亮已关闭', denied:'无法开启常亮，请检查系统设置'
}

export default function Tools({index,text,path,topic}:{index:ShareTarget;text:string;path?:string;topic?:string}):React.JSX.Element {
  const dialog=useRef<HTMLDialogElement>(null)
  const installation=useRef<Promise<ServiceWorkerRegistration|string>>(null)
  const [offline,setOffline]=useState('')
  const [pack,setPack]=useState<OfflinePack>('all')
  const [counts,setCounts]=useState<{done:number;total:number}|null>(null)
  const disconnect=useRef<()=>void>(()=>{})
  const currentPack:OfflinePack=typeof index==='string' && index.startsWith('a320')?'a320':
    typeof index==='string' && index.startsWith('737')?'737':
    typeof index==='string' && index.startsWith('compare/')?initialPack():'c172'
  const aircraft=currentPack==='all'?'c172':currentPack
  const item=topic && sourceFor(aircraft,topic)
  const direction='清单带去游戏 · 疑问带回电脑'
  const [copy,setCopy]=useState('')
  const link=shareLink(new URL(location.href),index)
  const destination=typeof index==='number'?'第 '+(index+1)+' 段':
    /^\d+\/\d+$/.test(index)?'C172 伴学步骤':
    index.startsWith('compare/')?'空客与波音对照':
    index.startsWith('a320/guide/')?'A320neo 伴学步骤':
    index.startsWith('a320')?'A320neo 速查':
    index.startsWith('737/guide/')?'737 MAX 8 伴学步骤':
    index.startsWith('737')?'737 MAX 8 速查':
    index.startsWith('workshop')?'综合伴学':'飞行任务'
  const [speech,setSpeech]=useState<NarrationState>('idle')
  const [narrator]=useState(()=>createNarrator(window,setSpeech))
  const reading=speech==='speaking' || speech==='preparing'
  const lock=useRef<WakeLockSentinel>(null)
  const [light,setLight]=useState<keyof typeof lightStatus>(navigator.wakeLock?'idle':'unsupported')

  useEffect(()=>()=>narrator.stop(),[narrator,text,index])
  useEffect(()=>{
    function installProgress(event:MessageEvent) {
      if (event.data?.type==='companion-install' && dialog.current?.open && !navigator.serviceWorker.controller) {
        setOffline('正在准备离线内容…')
        setCounts(event.data)
      }
    }
    navigator.serviceWorker?.addEventListener('message',installProgress)
    installation.current=prepareOffline().catch(()=>failed)
    function stop() {
      narrator.stop()
      lock.current?.release()
    }
    function onVisibility() {
      if (document.hidden) stop()
    }
    window.addEventListener('pagehide',stop)
    document.addEventListener('visibilitychange',onVisibility)
    return ()=>{
      disconnect.current()
      navigator.serviceWorker?.removeEventListener('message',installProgress)
      window.removeEventListener('pagehide',stop)
      document.removeEventListener('visibilitychange',onVisibility)
      lock.current?.release()
    }
  },[narrator])

  async function checkPack(selected:OfflinePack,repair=false) {
    disconnect.current()
    setPack(selected)
    setCounts(null)
    setOffline(repair?'正在准备离线内容…':'正在检查离线内容…')
    let cancelled=false
    disconnect.current=()=>{cancelled=true}
    if (repair) installation.current=prepareOffline().catch(()=>failed)
    const registration=await installation.current
    if (cancelled || !dialog.current?.open) return
    if (!registration || typeof registration==='string') return setOffline(registration || failed)
    const worker=registration.active
    if (!worker || worker!==navigator.serviceWorker.controller) return setOffline(failed)
    const {port1,port2}=new MessageChannel()
    let timeout:number
    function armTimeout() {
      window.clearTimeout(timeout)
      timeout=window.setTimeout(()=>finish(failed),repair?90000:3000)
    }
    disconnect.current=()=>{
      window.clearTimeout(timeout)
      port1.close()
    }
    function finish(message:string) {
      disconnect.current()
      setOffline(message)
    }
    port1.onmessage=({data})=>{
      if (!data || worker!==navigator.serviceWorker.controller) return finish(failed)
      setCounts(data)
      if (data.type==='progress') return armTimeout()
      if (data.done===data.total) return finish(selected==='all'||selected===currentPack?ready:packLabels[selected]+' 图解可离线阅读')
      finish(selected!=='all' && !data.pictures?packLabels[selected]+' 图解尚未下载':failed)
    }
    port1.onmessageerror=()=>finish(failed)
    armTimeout()
    try { worker.postMessage({action:repair?'repair':'check',pack:selected},[port2]) }
    catch { finish(failed) }
  }

  function openTools() {
    setCopy('')
    dialog.current!.showModal()
    void checkPack(initialPack()==='all'?'all':currentPack)
  }

  async function toggleLight() {
    if (lock.current) return lock.current.release()
    setLight('pending')
    try {
      const sentinel=await navigator.wakeLock.request('screen')
      if (sentinel.released || document.hidden || !dialog.current) {
        setLight('off')
        return sentinel.release()
      }
      lock.current=sentinel
      setLight('on')
      sentinel.addEventListener('release',()=>{
        lock.current=null
        setLight('off')
      },{once:true})
    } catch {
      setLight('denied')
    }
  }

  return <>
    <dialog className="companion-tools" ref={dialog} aria-labelledby="tools-title" onClose={()=>disconnect.current()}>
      <div className="tools-title">
        <h2 id="tools-title">伴学工具</h2>
        <button aria-label="关闭" onClick={()=>dialog.current?.close()}><X/></button>
      </div>
      <div className="tools-row">
        <button disabled={!text} onClick={()=>reading?narrator.stop():narrator.play(text)}>
          {reading?<><Square/>停止朗读</>:<><Volume2/>朗读本段</>}
        </button>
        <button aria-pressed={light==='on'} disabled={light==='unsupported' || light==='pending'} onClick={toggleLight}>
          <Sun/>保持常亮
        </button>
      </div>
      <div role="status">
        {speech==='unavailable' && <p>本机中文语音不可用</p>}
        {speech==='preparing' && <p>正在准备朗读…</p>}
        {light!=='idle' && <p>{lightStatus[light]}</p>}
      </div>
      <div className="tools-row">
        <button aria-label="清单与疑问" aria-description={packLabels[aircraft]+' · '+direction}
          onClick={()=>{location.hash='carry/'+aircraft}}>
          <span>清单与疑问 · {packLabels[aircraft]}<small>{direction}</small></span>
        </button>
      </div>
      {item && <div className="tools-row"><ChecklistDownload item={item}/></div>}
      <BackupLauncher/>
      <h3>离线阅读</h3>
      {offline!=='当前环境仅支持在线阅读' && <div className="tools-row tools-packs">
        <select aria-label="离线内容" value={pack} onChange={event=>{
          if (isPack(event.target.value)) void checkPack(event.target.value)
        }}>
          {(['all','c172','a320','737'] as const).map(id=><option key={id} value={id}>{packLabels[id]}</option>)}
        </select>
        {(offline===failed || offline.includes('尚未下载')) &&
          <button onClick={()=>void checkPack(pack,true)}>下载或修复</button>}
      </div>}
      <p role="status" className={offline===ready?'tools-ready':''}>{offline}</p>
      {counts && <div className="tools-progress">
        <progress aria-label="离线文件" max={counts.total} value={counts.done}/>
        <span>{counts.done} / {counts.total} 个文件</span>
      </div>}
      {window.isSecureContext && navigator.serviceWorker &&
        <a className="tools-pack-link" href="/companion/?offline=choose">按机型打开伴学</a>}
      <h3>在另一台设备打开</h3>
      {path && <p>{path}</p>}
      {link ? <div className="tools-share">
        <QRCodeSVG className="tools-qr" value={link} marginSize={4} role="img" title="本段链接二维码"/>
        <div>
          <p>扫码打开{destination}，进度各自保存。</p>
          <a href={link}>{link}</a>
          <button onClick={async()=>{
            try {
              await navigator.clipboard.writeText(link)
              setCopy('已复制')
            } catch { setCopy('请手动复制上方链接') }
          }}><Copy/>复制链接</button>
          <p role="status">{copy}</p>
        </div>
      </div> : <p>当前是本机地址，其他设备无法扫码访问。请用另一台设备也能访问的网址打开伴学。</p>}
    </dialog>
    <button className="tools-open" aria-label="伴学工具" aria-haspopup="dialog" title="伴学工具"
      onClick={openTools}>
      {reading?<Volume2/>:<SlidersHorizontal/>}
    </button>
  </>
}
