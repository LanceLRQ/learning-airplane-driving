import { ArrowUpRight, Download } from 'lucide-react'
import { sourceFor, type SourceCheck } from './companion/sourceChecks'
import { sourceChecklistText } from './companion/sourceChecklist'
import { packLabels } from './companion/offlinePack'
import './sourceNotes.css'

export function ChecklistDownload({item}:{item:SourceCheck}) {
  const model=packLabels[item.aircraft]
  const description='人工填写 · '+item.title
  return <button type="button" aria-label="下载核对单" aria-description={model+' · '+description} onClick={()=>{
    const file=new Blob([sourceChecklistText(item)],{type:'text/plain;charset=utf-8'})
    const link=document.createElement('a')
    link.download=item.aircraft+'-'+item.id+'-核对单.txt'
    link.href=URL.createObjectURL(file)
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),1000)
  }}><Download size={16}/><span>下载核对单 · {model}<small>{description}</small></span></button>
}

export default function SourceNotes({aircraft,topic}:{aircraft:SourceCheck['aircraft'];topic:string}) {
  const item=sourceFor(aircraft,topic)
  if(!item) return null
  return <details key={aircraft+topic} className="source-notes">
    <summary>依据与差异 · {item.title}</summary>
    <p><strong>网页已验证</strong>{item.verified}</p>
    <p><strong>教学简化</strong>{item.scope}</p>
    <p><strong>课堂起点</strong>{item.lesson}</p>
    <strong>同版本游戏尚待核实</strong>
    <ol aria-label="本局核对单">{item.pending.map(question=><li key={question}>{question}</li>)}</ol>
    <small>游戏差异不计分。查看原文需联网。</small>
    <ChecklistDownload item={item}/>
    {item.sources.map(([kind,label,url])=><a key={url} href={url} target="_blank" rel="noreferrer">
      <span><strong>{kind}</strong>{label}</span><ArrowUpRight size={16}/>
    </a>)}
  </details>
}
