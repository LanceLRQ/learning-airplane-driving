import { useLayoutEffect } from 'react'
import { Principle, usePrinciple } from '../../Principle'
import type { View } from '../Cockpit'
import { resolvePart } from './cockpit'
import { isAvionics } from './avionics'
import { isModes } from './modes'
import type { ModeRound } from './modesLesson'
import type { ExamAction } from './exam'
import type { Systems } from './systems'
import { avionicsPath, flightPoint, modePath, type FlightTopic } from './flightPath'

const cards:Record<string,FlightTopic>={
  rmp:'radio',acp:'radio',mcdu:'route',nd:'route','f-pln':'route',lsk:'route',
  fcu:'track',hdg:'track',fma:'track',ap:'track',fd:'track',reference:'track','ap-disc':'track'
}

export function flightCard(id:string|undefined,enter:(topic:FlightTopic)=>void,deck?:'modes'|'avionics') {
  const topic=id && (id==='pfd' && deck==='modes'?'track':cards[id])
  if(!topic || deck==='modes' && topic!=='track' || deck==='avionics' && topic==='track') return
  return <button className="principle-entry" onClick={()=>enter(topic)}>看工作原理</button>
}

// 交卷现场使用整卷，回看操作只查该帧及之前的 HDG 操作。
export function headingAction(frames:(ModeRound['history'][number]|{action:ExamAction})[],end:number) {
  for(let i=end-1;i>=0;i--) {
    const f=frames[i],action='event' in f?f.event:f.action
    if('id' in action && action.id==='hdg') return action.action
  }
}

type Props={
  state:Systems
  enabled:boolean
  replay?:number
  initial?:FlightTopic
  suggested:FlightTopic
  focus:(view:View)=>void
  exitCard:()=>void
  stop?:()=>void
  motion?:ReturnType<typeof headingAction>
  views?:Record<string,View>
  starts?:{label:string;select:()=>void}[]
}

export function useFlightPrinciple({state,enabled,replay,initial,suggested,focus,exitCard,stop,motion,views,starts}:Props) {
  const guide=usePrinciple<FlightTopic>()
  useLayoutEffect(()=>{if(initial) guide.open(initial)},[initial])
  useLayoutEffect(()=>{
    if(!enabled) guide.close()
    else if(guide.topic) guide.open(guide.topic)
  },[enabled,replay])
  const topic=guide.topic
  const path=enabled && topic && (isModes(state)?modePath(state,motion):
    isAvionics(state) && topic!=='track' && avionicsPath(state,topic))
  function open(topic:FlightTopic) {
    stop?.()
    exitCard()
    guide.open(topic)
  }
  function card(id?:string) {
    return enabled && flightCard(id,open,isModes(state)?'modes':'avionics')
  }
  function read(id:string,uv?:{x:number;y:number}) {
    if(!path) return
    const point=flightPoint(path,id,uv)
    if(point) guide.read(path,point)
  }
  function confirmChange() {
    return !path || window.confirm('换题会离开当前练习并清除本轮点读。继续吗？')
  }
  const panel=enabled && (path?<Principle guide={guide} path={path} focus={id=>{
    stop?.()
    const view=views?.[id]??resolvePart(id)!.view
    focus(id==='fcu'?{...view,offset:[(469/1620-.5)*.270,0,0]}:{...view})
  }} starts={replay===undefined?starts?.map(item=>({label:item.label,select:()=>{
    item.select()
    guide.open(topic)
  }})):undefined}>
    {isAvionics(state) && <div className="row" role="group" aria-label="原理路径">
      <button aria-pressed={topic==='radio'} onClick={()=>open('radio')}>RMP 换频</button>
      <button aria-pressed={topic==='route'} onClick={()=>open('route')}>MCDU 与 ND</button>
    </div>}
  </Principle>:<button className="principle-entry" onClick={()=>open(suggested)}>看工作原理</button>)
  return {panel,card,read,close:guide.close,confirmChange}
}
