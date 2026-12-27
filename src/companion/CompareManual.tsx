import { ArrowLeft } from 'lucide-react'
import Compare, { compareTask } from '../airliners/Compare'
import { useGuide } from './useGuide'
import ManualTitle from './ManualTitle'
import Tools from './Tools'
import '../academy.css'

export default function CompareManual({topic}:{topic:string}) {
  const {night,large,setNight,setLarge}=useGuide('compare',[],'')
  const {question,a320,max}=compareTask(topic)
  const text=question+' 空客 A320neo。'+a320.action+a320.evidence+' 波音 737 MAX 8。'+max.action+max.evidence
  return <div className={'companion max-manual'+(night?' night':'')+(large?' large':'')}>
    <ManualTitle title="空客与波音对照"/>
    <header><div className="wrap masthead">
      <a href="#"><ArrowLeft/>返回伴学</a>
      <button aria-pressed={large} onClick={()=>setLarge(!large)}>大字</button>
      <button aria-pressed={night} onClick={()=>setNight(!night)}>夜读</button>
      <Tools index={`compare/${topic}`} text={text}/>
    </div></header>
    <main><Compare tablet topic={topic}/></main>
  </div>
}
