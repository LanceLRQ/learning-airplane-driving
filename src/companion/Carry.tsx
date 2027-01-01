import { useState } from 'react'
import { ArrowLeft, ChevronRight } from 'lucide-react'
import type { Aircraft } from '../homeStudy'
import { packLabels } from './offlinePack'
import { chaptersFor, positionLink } from './positions'
import { pickGroups } from './pickGroups'
import { issueLabels, type Item } from './exchange'
import { ExportFile, ImportFile, LocalItems } from './ExchangeFiles'
import ManualTitle from './ManualTitle'
import './carry.css'

function Checklist({aircraft,items}:{aircraft:Aircraft;items:Item[]}) {
  const chapters=chaptersFor(aircraft)
  const groups=pickGroups(aircraft,items.map(item=>({item})))
  if(!groups.length) return <p>从电脑的「个人伴学清单」导出文件，再在这里选取。</p>
  return <>
    <p>各组分别核对起点。点击段名查看整段操作，按所选步骤查找疑点。</p>
    {groups.map(({title,chapters:group})=><div key={group[0].chapter} className="carry-group">
      <h3>{title}</h3>
      {group.map(({chapter,picks})=>{
        const entry=chapters.find(c=>c.id===chapter)!
        return <div key={chapter}>
          <a href={positionLink({aircraft,chapter}).href}><span>{entry.title}</span>{entry.steps.length} 步<ChevronRight/></a>
          {picks.map(({item},i)=>item.step?
            <a className="carry-step" key={i} href={positionLink({aircraft,...item}).href}>
              第 {item.step} 步 · {entry.steps[item.step-1]}{item.issue && ' · '+issueLabels[item.issue]}
            </a>:item.issue && <small key={i}>{issueLabels[item.issue]}</small>)}
        </div>
      })}
    </div>)}
  </>
}

export default function Carry({aircraft}:{aircraft:Aircraft}) {
  const [night,darken]=useState(false)
  const [large,resize]=useState(false)
  const [selected,select]=useState<string[]>([])
  return <div className={'companion carry'+(night?' night':'')+(large?' large':'')}>
    <ManualTitle title={packLabels[aircraft]+' 清单与疑问'}/>
    <header><div className="wrap">
      <a href={aircraft==='c172'?'#':'#'+aircraft}><ArrowLeft/>返回伴学</a>
      <button aria-pressed={large} onClick={()=>resize(!large)}>大字</button>
      <button aria-pressed={night} onClick={()=>darken(!night)}>夜读</button>
    </div></header>
    <main className="wrap">
      <div className="carry-title">
        <h1>清单与疑问</h1>
        <select aria-label="机型" value={aircraft} onChange={e=>{location.hash='carry/'+e.target.value}}>
          {(['c172','a320','737'] as const).map(id=><option key={id} value={id}>{packLabels[id]}</option>)}
        </select>
      </div>
      <div className="carry-sections">
        <section>
          <h2>带去游戏的伴学清单</h2>
          <ImportFile kind="checklist" aircraft={aircraft}>{items=><Checklist aircraft={aircraft} items={items}/>}</ImportFile>
        </section>
        <section>
          <h2>带回电脑的练习疑问</h2>
          <LocalItems kind="questions" aircraft={aircraft}>{items=><>
            <p>{items.length?'勾选本次疑问，导出后回电脑的「个人伴学清单」导入。':'在段落中点「我卡住了」，把疑问记在这台设备上。'}</p>
            {items.map(item=>{
              const key=JSON.stringify(item)
              return <label key={key}>
                <input type="checkbox" checked={selected.includes(key)}
                  onChange={e=>select(e.target.checked?[...selected,key]:selected.filter(id=>id!==key))}/>
                <span>{item.issue && <strong>{issueLabels[item.issue]}</strong>}{positionLink({aircraft,...item}).path}</span>
              </label>
            })}
            <ExportFile kind="questions" aircraft={aircraft} items={items.filter(i=>selected.includes(JSON.stringify(i)))}/>
          </>}</LocalItems>
        </section>
      </div>
    </main>
  </div>
}
