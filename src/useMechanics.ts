import { useLayoutEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { mechanics } from './mechanics'

export function useMechanics(step:number|undefined,walk=false,initial?:object) {
  const {gl,invalidate}=useThree()
  const drive=useMemo(()=>mechanics(invalidate),[invalidate])
  const reduce=useMemo(()=>matchMedia('(prefers-reduced-motion: reduce)'),[])
  // 冷舱中软键可独立回弹。未录入操作时重新开始仍会换一份初始控件。
  useLayoutEffect(()=>{
    if(initial) drive.frame(0,true)
  },[drive,initial])
  useLayoutEffect(()=>{
    const active=drive.active()
    drive.begin(step,reduce.matches,walk)
    if(active && !drive.active()) {
      gl.shadowMap.needsUpdate=true
      invalidate()
    }
  })
  useFrame((_,dt)=>{
    if(!drive.active()) return
    gl.shadowMap.needsUpdate=true
    // 按需渲染，空闲后首帧的间隔可能长于整个行程。
    if(drive.frame(Math.min(40,dt*1000),reduce.matches)) invalidate()
  },-1)
  return drive.move
}
