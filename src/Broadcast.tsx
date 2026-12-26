import { useEffect, useRef, useState } from 'react'

export function Broadcast({source,volume,enabled,session}:{source:number;volume:number;enabled:boolean;session:string}) {
  const player=useRef<HTMLAudioElement>(null)
  const foreground=useRef(true)
  useEffect(()=>{
    function blur() {
      foreground.current=false
      player.current?.pause()
    }
    function focus() { foreground.current=true }
    window.addEventListener('blur',blur)
    window.addEventListener('focus',focus)
    return ()=>{
      window.removeEventListener('blur',blur)
      window.removeEventListener('focus',focus)
    }
  },[])
  const [failed,setFailed]=useState(false)
  const [repeat,setRepeat]=useState(0)
  useEffect(()=>{
    if (player.current) player.current.volume=volume
  },[volume])
  useEffect(()=>{
    const audio=player.current
    if (!audio || !enabled || !foreground.current || document.hidden) return
    let stopped=false
    setFailed(false)
    audio.currentTime=0
    void audio.play().catch(()=>{if (!stopped && foreground.current) setFailed(true)})
    return ()=>{
      stopped=true
      audio.pause()
    }
  },[enabled,repeat,source,!!volume,session])
  if (!volume) return null
  return <div className="broadcast">
    <audio ref={player} src="/c172/classroom.mp3" preload="none"/>
    <div className="row">
      <span>COM{source} RX · 课堂示例</span>
      {!enabled?<span>网页静音</span>:<>
        {failed && <span>播放失败</span>}
        <button onClick={()=>setRepeat(n=>n+1)}>重听</button>
      </>}
    </div>
    <div role="status">课堂天气，信息 B。微风，能见度良好。</div>
  </div>
}
