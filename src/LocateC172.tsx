import { useLayoutEffect, useEffect, useRef, useState } from 'react'
import { CockpitCanvas } from './CockpitCanvas'
import { AgXToneMapping, PCFShadowMap } from 'three'
import { Cabin } from './Cabin'
import { renderScale, useCockpitDisplay } from './CockpitDisplay'
import { Lighting } from './Lighting'
import { Seat, useSeat, viewNames } from './Seat'
import { beginHold, c172ExtraHit, c172Sample, finishHold } from './locateC172Extra'
import { advance, readings } from './panelState'
import { extraTargets } from './locateTraining'
import { controls } from './parts'
import { c172Hit } from './locateInputs'
import type { LocateSceneProps } from './LocateTrainingDeck'

const viewKeys=['home','power','display','mfd','engine','console','ignition'] as const
const noop=()=>{}
const inspectInput=controls(noop)
const knobs={}

export default function LocateC172({target,question,action,accept,locked}:LocateSceneProps) {
  const [p,setPanel]=useState(()=>c172Sample(target))
  const extra=extraTargets.c172.some(t=>t.id===target)
  const [previous,setPrevious]=useState(question)
  const [yoke,showYoke]=useState(true)
  const center=useRef<(()=>void)|null>(null),pin=useRef<HTMLDivElement>(null)
  const {quality,light,interrupted,watchViewport}=useCockpitDisplay(),night=light==='night'
  if(previous!==question) {
    setPrevious(question)
    setPanel(c172Sample(target))
  }
  const held=p.controls.Key===4 || p.controls.Standby===-1
  function cancel() { setPanel(c172Sample(target)) }
  const seat=useSeat(interrupted,held?cancel:undefined)
  const source=useRef<number|'keyboard'>('keyboard')
  const booting=target==='bus-2' && readings(p).mfd==='boot'
  useEffect(()=>{
    if(!booting) return
    const timer=window.setTimeout(()=>setPanel(panel=>advance(panel,24)),2400)
    return ()=>window.clearTimeout(timer)
  },[booting])
  useLayoutEffect(()=>{
    if(!held) return
    if(interrupted) {setPanel(c172Sample(target));return}
    function release() {
      const result=finishHold(target,p)
      setPanel(result.state)
      accept(result)
    }
    function onKey(e:KeyboardEvent) { if(source.current==='keyboard' && e.key==='Enter') release() }
    function onPointer(e:PointerEvent) { if(source.current===e.pointerId && e.button===0) release() }
    function escape(e:KeyboardEvent) {if(e.key==='Escape') cancel()}
    window.addEventListener('pointerup',onPointer)
    window.addEventListener('keydown',escape)
    window.addEventListener('keyup',onKey)
    window.addEventListener('blur',cancel)
    window.addEventListener('pointercancel',cancel)
    return ()=>{
      window.removeEventListener('pointerup',onPointer)
      window.removeEventListener('keydown',escape)
      window.removeEventListener('keyup',onKey)
      window.removeEventListener('blur',cancel)
      window.removeEventListener('pointercancel',cancel)
    }
  },[held,p,target,accept,interrupted])
  return <div className="viewport locate-c172">
    <section ref={watchViewport} aria-label="左座视区" {...seat.bind}
      onPointerDownCapture={e=>{
        seat.bind.onPointerDownCapture?.(e)
        if(!held && e.button===0) source.current=e.pointerId
      }}
      onKeyDown={e=>{
        if(e.key==='Enter' && !held && !e.repeat && e.target===e.currentTarget) {e.preventDefault();source.current='keyboard';center.current?.()}
    }}>
      <CockpitCanvas night={night} shadows="percentage" dpr={renderScale[quality].dpr} frameloop="demand"
        gl={{antialias:true,powerPreference:'high-performance'}} camera={{position:[0,0,0],near:.007,far:30,fov:58}}
        onCreated={({gl})=>{
          gl.toneMapping=AgXToneMapping
          gl.toneMappingExposure=1.12
          gl.shadowMap.type=PCFShadowMap
          gl.shadowMap.autoUpdate=false
        }} fallback={<div className="placeholder">需要启用 WebGL 2。</div>}>
        <Lighting night={night} p={p}/>
        <Seat pose={seat.pose}/>
        <Cabin p={p} night={night} yoke={yoke} knobs={knobs} look={seat.look}
          ready={noop} hover={noop} input={inspectInput} guiding={false} pin={pin} recorded={false}
          locked={locked||interrupted||held} center={center} inspect={device=>{
            const down=beginHold(target,p,device,action)
            if(down) {setPanel(down);return}
            const result=extra?c172ExtraHit(target,p,device,action):c172Hit(p,device,action,target)
            setPanel(result.state)
            accept(result)
          }}/>
      </CockpitCanvas>
      <span aria-hidden="true" className="air-aim"/>
      {held && <output className="locate-hold">{target==='key'?'起动机带转中':'TEST 绿灯亮'} · 松开回位</output>}
    </section>
    <footer><div className="tools">{viewKeys.map(id=><button className="text" key={id}
      aria-pressed={seat.view===id} onClick={()=>seat.focus(id)}>{viewNames[id]}</button>)}<button className="text" onClick={()=>showYoke(!yoke)}>{yoke?'隐藏驾驶盘':'显示驾驶盘'}</button></div></footer>
  </div>
}
