import { useLayoutEffect } from 'react'
import { Principle, usePrinciple } from '../../Principle'
import type { View } from '../Cockpit'
import type { Avionics } from './avionics'
import type { Modes } from './modes'
import { avionicsView } from './avionicsPanel'
import { modeView } from './modePanel'
import { avionicsPath, type AvionicsTopic } from './avionicsPrinciple'

const topics={radio:'通信',route:'有效航段',nav:'LNAV 跟随',cmd:'接通与断开'}
const input=['radio','route'] as const
const modes=['nav','cmd'] as const
export const avionicsCards:Record<string,AvionicsTopic>={
  rtp:'radio',acp:'radio',cdu:'route',legs:'route',rte:'route',lsk:'route',scratchpad:'route',exec:'route',erase:'route',nd:'route',
  mcp:'nav',heading:'nav','hdg-sel':'nav',lnav:'nav',fma:'nav',cmd:'cmd',fd:'cmd','ap-disc':'cmd','at-arm':'cmd',
  'at-disc':'cmd','disconnect-lights':'cmd'
}

type Props={
  state?:Avionics|Modes;start:string;frame?:number;initial?:AvionicsTopic
  lookup:boolean;card?:string;exitCard:()=>void;focus:(view:View)=>void
  starts?:{id:string;label:string;select:()=>void}[]
}

export function useAvionicsPrinciple({state,start,frame,initial,lookup,card,exitCard,focus,starts}:Props) {
  const guide=usePrinciple<AvionicsTopic>()
  const tuning=state&&'page' in state
  const options:readonly AvionicsTopic[]=tuning?input:modes
  function subject(id:string) {
    if(tuning) return id==='A'||id==='B'||id==='plan'?'route':'radio'
    return id==='manual'||id==='ap'||id==='bar'||id==='at'||id==='speed'?'cmd':'nav'
  }
  useLayoutEffect(()=>{if(initial) guide.open(initial)},[])
  useLayoutEffect(()=>{
    if(!state||lookup) guide.close()
    else if(guide.topic) guide.open(guide.topic)
  },[!!state,lookup,frame])
  const topic=lookup?card&&(!tuning&&card==='nd'?'nav':avionicsCards[card]):subject(start)
  const path=state&&guide.topic&&avionicsPath(state,guide.topic)
  const panel=state&&(path?
    <Principle guide={guide} path={path} focus={id=>{
      const view=tuning?avionicsView(id):modeView(id)
      // 机长内屏宽 307 mm，地图中心在整屏中心左侧约 76 mm。
      focus(id==='nd'?{...view,offset:[-.076,0,0]}:view)
    }}
      starts={frame===undefined?starts?.map(({id,label,select})=>({label,select:()=>{
        select()
        guide.open(subject(id))
      }})):undefined}>
      <div role="group" aria-label="原理主题">
        {options.map(t=><button key={t} aria-pressed={guide.topic===t} onClick={()=>guide.open(t)}>{topics[t]}</button>)}
      </div>
    </Principle>:
    topic&&options.includes(topic)&&<button className="principle-entry" onClick={()=>{
      if(lookup) exitCard()
      guide.open(topic)
    }}>看工作原理</button>)
  function read(id:string,step?:string,u?:number) {
    if(!path||frame!==undefined) return
    // 与 instruments.ts 的机长内屏裁切一致。右侧发动机区不提供航段读数。
    if(id==='nd'&&(u===undefined||u>=515/1024)) return
    // 旋钮、开关和告警灯还可执行动作，只有显式点读才记录。
    if(step!=='read'&&['audio-1','heading','fd','at-arm','reset-0','reset-1'].includes(id)) return
    if(path.nodes.some(n=>n.id===id&&n.readable)) guide.read(path,id)
  }
  return {panel,read,close:guide.close,open:!!path}
}
