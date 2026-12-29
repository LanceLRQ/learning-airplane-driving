import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { useCockpitDisplay } from './CockpitDisplay'

export function useHeadTurn() {
  const {turn}=useCockpitDisplay()
  const [media]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)'))
  const [reduced,reduce]=useState(media.matches)
  const smooth=turn==='auto' && !reduced
  const frame=useRef(0)
  const stop=useCallback(()=>{
    cancelAnimationFrame(frame.current)
    frame.current=0
  },[])
  useLayoutEffect(()=>{
    const changed=()=>reduce(media.matches)
    media.addEventListener('change',changed)
    return ()=>media.removeEventListener('change',changed)
  },[media])
  useLayoutEffect(()=>stop,[smooth,stop])

  // 大部分位移直接跟手，最后至多 10 像素在 90 ms 内减速到位。新输入以原终点为基准。
  const glide=useCallback((distance:number,apply:(t:number)=>void)=>{
    stop()
    if(!smooth || !distance) return apply(1)
    const tail=Math.min(.24,10/distance)
    const start=performance.now()
    function step(now:number) {
      const left=Math.max(0,1-Math.max(0,now-start)/90)
      apply(1-tail*left*left)
      frame.current=left?requestAnimationFrame(step):0
    }
    step(start)
  },[smooth,stop])
  return {smooth,stop,glide}
}
