import { useEffect, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import Lookup from '../airliners/Lookup'
import { controls } from '../airliners/a320'
import Tools from './Tools'

const preferences='learning-airplane-driving:companion:a320:reading'
function read() {
  try {return localStorage.getItem(preferences)??''}
  catch {return ''}
}

export default function AirManual({id}:{id?:string}) {
  const item=controls.find(c=>c.id===id)
  const [night,setNight]=useState(()=>read().includes('night'))
  const [large,setLarge]=useState(()=>read().includes('large'))
  useEffect(()=>{
    try {localStorage.setItem(preferences,(night?'night':'')+(large?'large':''))}
    catch { /* 存储受限时保留当前阅读设置。 */ }
  },[night,large])
  return <div className={'companion air-handbook'+(night?' night':'')+(large?' large':'')}>
    <header><div className="wrap masthead">
      <a href="#"><ArrowLeft/>返回伴学</a>
      <button aria-pressed={large} onClick={()=>setLarge(!large)}>大字</button>
      <button aria-pressed={night} onClick={()=>setNight(!night)}>夜读</button>
      <Tools index={item?`a320/${item.id}`:'a320'} text={item?item.name+'。'+item.position+item.note:''}/>
    </div></header>
    <main className="wrap">
      <h1>A320neo 速查</h1>
      {id && !item && <p>没有这个条目，请在本机型内查找。</p>}
      <Lookup tablet picked={item?.id} choose={next=>{
        location.hash=next?'a320/'+next:'a320'
        window.scrollTo(0,0)
      }}/>
    </main>
  </div>
}
