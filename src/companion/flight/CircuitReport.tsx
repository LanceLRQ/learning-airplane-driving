import { changeResult, circuitStatus, reasons, results, shutdowns, type CircuitProgress } from './circuitModel'

function Options<T extends string>({title,labels,value,select}:{
  title:string;labels:Record<T,string>;value:T|'';select:(value:T|'')=>void
}) {
  return <div className="fl-circuit-options" role="group" aria-label={title}>
    <h3>{title}</h3>
    {(Object.keys(labels) as T[]).map(id=>
      <button key={id} aria-pressed={value===id} onClick={()=>select(value===id?'':id)}>{labels[id]}</button>)}
  </div>
}

export default function CircuitReport({record,edit}:{record:CircuitProgress;edit?:(next:CircuitProgress)=>void}) {
  const {result,reason,shutdown}=record
  const go=result==='goaround'||result==='again'
  const landed=result==='direct'||result==='again'
  if (!edit) return <div className="fl-circuit-summary">
    <h2>{circuitStatus(record)}</h2>
    {landed && <p>{results[result]}</p>}
    {go && <p>{reason?reasons[reason]:'复飞依据未核对'}</p>}
    {landed && shutdown && <p>{shutdowns[shutdown]}</p>}
    {result==='goaround' && <p>复飞练习已记录。下次先核对塔台要求，再练重新加入。</p>}
    {(!result||result==='interrupted'||result==='unclear') && <p>只保留你确认的内容。回到游戏后，先核对飞机位置和状态。</p>}
  </div>
  return <div className="fl-circuit-report">
    <h2>这一趟飞到了哪里？</h2>
    <p>从冷舱出发，飞完航线并回位关车才算整圈。没确认的可以留空。</p>
    <Options title="本趟结果" labels={results} value={result} select={value=>edit(changeResult(record,value))}/>
    {go && <Options title="复飞的主要依据" labels={reasons} value={reason} select={reason=>edit({...record,reason})}/>}
    {landed && <Options title="回位与关车" labels={shutdowns} value={shutdown} select={shutdown=>edit({...record,shutdown})}/>}
  </div>
}
