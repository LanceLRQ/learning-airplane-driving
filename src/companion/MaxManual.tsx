import { useEffect, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { controls, type Control } from '../airliners/737'
import Reference from '../airliners/737/Reference'
import Tools from './Tools'
import ManualTitle from './ManualTitle'
import '../academy.css'

const preferences='learning-airplane-driving:companion:737:reading'

export default function MaxManual({id}:{id?:string}) {
  const item=controls.find(c=>c.id===id)
  const [reading,setReading]=useState<Control>()
  const [initial]=useState(()=>{
    try {return localStorage.getItem(preferences)??''}
    catch {return ''}
  })
  const [large,setLarge]=useState(initial.includes('large'))
  const [night,setNight]=useState(initial.includes('night'))
  const settings=(large?' large':'')+(night?' night':'')
  useEffect(()=>{
    try {localStorage.setItem(preferences,settings)}
    catch { /* 存储受限时仅在本页生效。 */ }
  },[settings])
  return <div className={'companion max-manual'+settings}>
    <ManualTitle title={(reading?reading.label+' · ':'')+'737 MAX 8 速查'}/>
    <header><div className="wrap masthead">
      <a href="#"><ArrowLeft/>返回伴学</a>
      <button aria-pressed={large} onClick={()=>setLarge(!large)}>大字</button>
      <button aria-pressed={night} onClick={()=>setNight(!night)}>夜读</button>
      <Tools index={reading?`737/${reading.id}`:'737'} text={reading?reading.name+'。'+reading.position+reading.note:''}/>
    </div></header>
    <main>
      {id && !item && <p className="wrap">没有这个条目，请在本机型内查找。</p>}
      <Reference tablet={{item,onRead:setReading,choose:next=>{location.hash=next?'737/'+next.id:'737'}}}/>
    </main>
  </div>
}
