import { useLayoutEffect } from 'react'
import { Principle, usePrinciple } from '../../Principle'
import type { View } from '../Cockpit'
import { aimAt } from './cockpit'
import { groundPath, groundPoint, type GroundState, type GroundTopic } from './groundPrinciple'

export const fixedGroundStarts={
  right:'双发与关车 · 2 号未转',packs:'地面系统 · 右侧空调',pumps:'地面系统 · 油量与泵压',generator:'地面系统 · 气电交接'
}
export type GroundSample=keyof typeof fixedGroundStarts
const topics={power:'供电',air:'气源与启动',pumps:'燃油与液压'}
const cards={
  power:['bat','bat-guard','grd-pwr','ground-available','meters','apu','apu-gen','apu-off-bus','source-off','transfer-bus','gen','pfd'],
  air:['apu-bleed','eng-bleed','isolation','packs','duct','air-temp','temp-source','engine-start','start-levers','engine','start-valve'],
  pumps:['fuel','center-fuel','fuel-qty','hyd','hyd-display','mfd']
}
type Props={
  state?:GroundState;start?:string;frame?:number;initial?:boolean
  enter?:(topic:GroundTopic)=>boolean
  lookup:boolean;card?:string;exitCard:()=>void;focus:(view:View)=>void
  starts?:{id:string;label:string;select:()=>void}[]
}

export function useGroundPrinciple({state,start,frame,initial,enter,lookup,card,exitCard,focus,starts}:Props) {
  const guide=usePrinciple<GroundTopic>()
  const options=Object.keys(topics) as GroundTopic[]
  const systems=state&&'apu' in state
  function subject(id?:string) {
    if(id==='pumps') return 'pumps'
    if(id==='bleed'||id==='packs'||state&&'eng' in state) return 'air'
    return 'power'
  }
  useLayoutEffect(()=>{if(initial) guide.open(subject(start))},[])
  useLayoutEffect(()=>{
    if(!state||lookup) guide.close()
    else if(guide.topic) guide.open(guide.topic)
  },[!!state,lookup,frame])
  const path=state&&guide.topic&&groundPath(state,guide.topic,start==='packs')
  const topic=lookup?card&&options.find(t=>cards[t].includes(card)):subject(start)
  const panel=state&&(path?
    <Principle guide={guide} path={path} focus={({id,area})=>{
      const view=aimAt(id)
      if(area) {
        // 仅将原理准星移到 307 × 230 mm 内屏对应区域的中心。
        const [left,top,right,bottom]=area
        view.offset=[((left+right)/2/1024-.5)*.307,(.5-(top+bottom)/2/768)*.230,0]
      }
      focus(view)
    }}
      visible={guide.sample?.source===path.source}
      starts={frame===undefined?starts?.map(({id,label,select})=>({label,select:()=>{
        select()
        guide.open(subject(id))
      }})):undefined}>
      {systems&&<div className="air-motion" role="group" aria-label="原理主题">
        {options.map(t=><button key={t} aria-pressed={t===guide.topic} onClick={()=>guide.open(t)}>{topics[t]}</button>)}
      </div>}
    </Principle>:
    topic&&(systems||topic==='power'||frame===undefined)&&<button className="principle-entry" onClick={()=>{
      if(lookup&&enter&&frame===undefined&&!enter(topic)) return
      if(lookup) exitCard()
      guide.open(topic)
    }}>看工作原理</button>)
  function read(id:string,uv?:{x:number;y:number}) {
    if(path&&frame===undefined&&groundPoint(path,id,uv)) guide.read(path,id,path.source)
  }
  return {panel,read,close:guide.close}
}
