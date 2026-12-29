import { ArrowUpRight } from 'lucide-react'
import { sourceFor, type SourceCheck } from './companion/sourceChecks'
import './sourceNotes.css'

export default function SourceNotes({aircraft,topic}:{aircraft:SourceCheck['aircraft'];topic:string}) {
  const item=sourceFor(aircraft,topic)
  if(!item) return null
  return <details key={aircraft+topic} className="source-notes">
    <summary>依据与差异 · {item.title}</summary>
    <p><strong>网页已验证</strong>{item.verified}</p>
    <p><strong>教学简化</strong>{item.scope}</p>
    <p><strong>同版本游戏尚待核实</strong>{item.pending}</p>
    <small>游戏差异不计分。查看原文需联网。</small>
    {item.sources.map(([kind,label,url])=><a key={url} href={url} target="_blank" rel="noreferrer">
      <span><strong>{kind}</strong>{label}</span><ArrowUpRight size={16}/>
    </a>)}
  </details>
}
