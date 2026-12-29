import { useLayoutEffect } from 'react'
import { Principle, usePrinciple } from '../../Principle'
import type { View } from '../Cockpit'
import { isEngines } from './engines'
import { energyPath, energyPoint, energyTopics, energyView, type EnergyTopic } from './energyPath'
import { powerIndications, type PowerState } from './power'
import type { Systems } from './systems'

type Props={
  state:PowerState|Systems
  enabled:boolean
  replay?:number
  initial?:EnergyTopic
  suggested:EnergyTopic
  focus:(view:View)=>void
  exitCard:()=>void
  starts?:{label:string;select:()=>void;topic?:EnergyTopic}[]
  enter?:(topic:EnergyTopic)=>boolean
}

const cards:Record<string,EnergyTopic>={
  'ext-pwr':'power',elec:'power','bat-1':'power','bat-2':'power',gpu:'power','apu-gen':'power',generators:'power',pfd:'power',
  'apu-master':'start','apu-start':'start','apu-bleed':'start','eng-2':'start','eng-mode':'start','engine-avail':'start',ewd:'start',
  'fuel-pumps':'pumps','elec-pump-yellow':'pumps',hyd:'pumps'
}

export function useEnergyPrinciple({state,enabled,replay,initial,suggested,focus,exitCard,starts,enter}:Props) {
  const guide=usePrinciple<EnergyTopic>()
  useLayoutEffect(()=>{if(initial) guide.open(initial)},[initial])
  useLayoutEffect(()=>{
    if(!enabled) guide.close()
    else if(guide.topic) guide.open(guide.topic)
  },[enabled,replay])
  const path=enabled && guide.topic && energyPath(state,guide.topic)
  function entry(topic:EnergyTopic) {
    return <button className="principle-entry" onClick={()=>{
      if(enter && !enter(topic)) return
      exitCard()
      guide.open(topic)
    }}>看工作原理</button>
  }
  function card(id?:string) {
    if(!enabled || !id) return
    const topic=id==='sd'||id==='ecam'?suggested:cards[id]
    if(topic && (replay===undefined || 'page' in state || topic==='power')) return entry(topic)
  }
  // 上电课两种来源的 PFD 都停在 SELF TEST，换源后仍须重新点读。
  const supply='page' in state?undefined:powerIndications(state).source ?? undefined
  function read(id:string,uv?:{x:number;y:number}) {
    if(!path) return
    const point=energyPoint(state,id,uv)
    if(point) guide.read(path,point,point==='pfd'?supply:undefined)
  }
  const panel=enabled && (path?<Principle guide={guide} path={path}
    visible={guide.sample?.id!=='pfd' || guide.sample.source===supply} focus={id=>focus(energyView(id))}
    starts={replay===undefined?starts?.map(item=>({label:item.label,select:()=>{
      item.select()
      guide.open(item.topic??guide.topic!)
    }})):undefined}>
    {'page' in state && <>
      <div className="row" role="group" aria-label="原理路径">
        {(Object.keys(energyTopics) as EnergyTopic[]).map(topic=><button key={topic} aria-pressed={guide.topic===topic}
          onClick={()=>guide.open(topic)}>{energyTopics[topic]}</button>)}
      </div>
      {guide.topic==='start' && !isEngines(state) && <a href="#/cockpit/a320/learn/engines/air" target="_blank" rel="noopener">另开双发课堂 · 右发未带转</a>}
    </>}
  </Principle>:entry(suggested))
  return {panel,card,read,close:guide.close}
}
