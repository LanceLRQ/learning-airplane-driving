import { useLayoutEffect, useState, type ReactNode } from 'react'
import { Crosshair, X } from 'lucide-react'
import './principle.css'

type Node<T>={id:string;label:string;detail:string;state:'on'|'wait'|'off';target:T}
export type PrinciplePath<T>={question:string;nodes:Node<T>[];note:string}
type Sample={id:string;source?:string;nodes:Node<unknown>[];previous?:Node<unknown>[];expired?:boolean}

// 只保留本次打开期间的点读。定位、预测和观察都不向课堂发送动作。
export function usePrinciple<K extends string>() {
  const [topic,setTopic]=useState<K>()
  const [session,restart]=useState(0)
  const [sample,setSample]=useState<Sample>()
  return {
    topic,sample,session,
    open(value:K) { setTopic(value);setSample(undefined);restart(i=>i+1) },
    close() { setTopic(undefined);setSample(undefined) },
    expire() { setSample(last=>last && !last.expired?{...last,expired:true}:last) },
    read(path:PrinciplePath<unknown>,id:string,source?:string) {
      if (topic && path.nodes.some(n=>n.id===id))
        setSample(last=>({id,source,nodes:path.nodes,previous:last?.nodes}))
    }
  }
}

type Props<T>={
  guide:ReturnType<typeof usePrinciple<string>>
  path:PrinciplePath<T>
  focus:(target:T)=>void
  starts?:{label:string;select:()=>void}[]
  visible?:boolean
  children?:ReactNode
}

export function Principle<T>(props:Props<T>) {
  return <Trace key={props.guide.session} {...props}/>
}

function Trace<T>({guide,path,focus,starts,visible=true,children}:Props<T>) {
  const [initial]=useState(path.nodes)
  const {sample}=guide
  const current=path.nodes.find(n=>n.id===sample?.id)
  const last=sample?.nodes.find(n=>n.id===sample.id)
  const changed=(a:Node<unknown>,b?:Node<unknown>)=>b && (a.label!==b.label || a.state!==b.state || a.detail!==b.detail)
  // 失效标记随点读保存。查卡会卸载这个面板，回来后仍需在实物上复读。
  const stale=sample && (sample.expired || !current || !visible || changed(current,last))
  useLayoutEffect(()=>{if (stale && !sample.expired) guide.expire()},[stale,sample])
  const before=stale ? sample.nodes : sample?.previous ?? initial
  const prior=before.find(n=>n.id===current?.id)
  return <div role="region" className="principle" aria-label="工作原理">
    <div className="row">
      <h2>{path.question}</h2>
      <button className="tool" aria-label="收起原理" title="收起原理" onClick={guide.close}><X/></button>
    </div>
    {children}
    <details className="prediction">
      <summary>先猜一下</summary>
      <input aria-label="我的预测" autoComplete="off" placeholder="我预计仪表会显示…" maxLength={80}/>
    </details>
    <ol>
      {path.nodes.map(n=>{
        const diff=changed(n,before.find(b=>b.id===n.id))
        return <li key={n.id} data-state={n.state}>
          <button aria-label={'定位 '+n.label} aria-description={n.detail} onClick={()=>focus(n.target)}>
            <span><b>{n.label}</b>{diff && <em>有变化</em>}<span>{n.detail}</span></span>
            <Crosshair/>
          </button>
        </li>
      })}
    </ol>
    {current && last ? <div className="trace-read" role="status">
      <strong>{stale?'请重新点读':'实物点读'} · {current.label}</strong>
      <dl>
        <div><dt>刚才</dt><dd>{prior?.detail ?? '未读'}</dd></div>
        <div><dt>现在</dt><dd>{current.detail}</dd></div>
      </dl>
    </div> : <small>选节点定位，在座舱点读仪表。</small>}
    <p>{path.note}</p>
    {!!starts?.length && <select aria-label="切换固定起点" value="" onChange={e=>{
      const item=starts.find(s=>s.label===e.currentTarget.value)
      if (item && window.confirm('切换到「'+item.label+'」会离开当前练习并清除本轮点读。继续吗？')) item.select()
    }}>
      <option disabled value="">切换固定起点…</option>
      {starts.map(s=><option key={s.label}>{s.label}</option>)}
    </select>}
  </div>
}
