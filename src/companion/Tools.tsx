import { useEffect, useRef, useState } from 'react'
import { Copy, SlidersHorizontal, Square, Sun, Volume2, X } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { createNarrator, type NarrationState } from '../narration'
import { shareLink, type ShareTarget } from './sharing'
import './tools.css'

const ready='本任务可离线阅读'
const failed='离线准备失败，请联网阅读'
const lightStatus={
  idle:'', unsupported:'当前环境不支持常亮', pending:'正在开启常亮…', on:'已开启常亮',
  off:'常亮已关闭', denied:'无法开启常亮，请检查系统设置'
}

async function prepareOffline():Promise<ServiceWorkerRegistration|string> {
  if (!import.meta.env.PROD || !window.isSecureContext || !navigator.serviceWorker) {
    return '当前环境仅支持在线阅读'
  }
  const registration=await navigator.serviceWorker.register('/companion/sw.js',{scope:'/companion/'})
  const worker=registration.active ?? registration.installing ?? registration.waiting
  if (!worker) return failed
  return new Promise(resolve=>{
    const check=()=>{
      if (worker.state!=='activated' && worker.state!=='redundant') return
      worker.removeEventListener('statechange',check)
      resolve(worker.state==='activated'?registration:failed)
    }
    worker.addEventListener('statechange',check)
    check()
  })
}

export default function Tools({index,text}:{index:ShareTarget;text:string}):React.JSX.Element {
  const dialog=useRef<HTMLDialogElement>(null)
  const installation=useRef<Promise<ServiceWorkerRegistration|string>>(null)
  const [offline,setOffline]=useState('')
  const [copy,setCopy]=useState('')
  const link=shareLink(new URL(location.href),index)
  const destination=typeof index==='number'?'第 '+(index+1)+' 段':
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
      window.removeEventListener('pagehide',stop)
      document.removeEventListener('visibilitychange',onVisibility)
      lock.current?.release()
    }
  },[narrator])

  async function openTools() {
    setCopy('')
    setOffline('正在检查离线内容…')
    const panel=dialog.current!
    panel.showModal()
    const registration=await installation.current
    if (!panel.open) return
    if (!registration || typeof registration==='string') return setOffline(registration || failed)
    const worker=registration.active
    if (!worker || worker!==navigator.serviceWorker.controller) return setOffline(failed)
    const {port1,port2}=new MessageChannel()
    const timeout=window.setTimeout(()=>finish(false),3000)
    function disconnect() {
      window.clearTimeout(timeout)
      port1.close()
      panel.removeEventListener('close',disconnect)
    }
    panel.addEventListener('close',disconnect)
    function finish(complete:boolean) {
      disconnect()
      setOffline(complete && worker===navigator.serviceWorker.controller?ready:failed)
    }
    port1.onmessage=event=>finish(event.data===true)
    port1.onmessageerror=()=>finish(false)
    try {
      worker.postMessage('check-companion',[port2])
    } catch {
      finish(false)
    }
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
    <dialog className="companion-tools" ref={dialog} aria-labelledby="tools-title">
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
        <p className={offline===ready?'tools-ready':''}>{offline}</p>
      </div>
      <h3>在另一台设备打开</h3>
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
