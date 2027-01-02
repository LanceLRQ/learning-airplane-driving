import { useEffect, useReducer, useRef, useState } from 'react'
import { ArrowLeft, ArrowUpRight, ChevronDown, X } from 'lucide-react'
import { aircraftNames, type Aircraft } from './homeStudy'
import { readMistakeBook } from './mistakeBook'
import { readFavorites } from './favorites'
import { ImportFile, ExportFile } from './companion/ExchangeFiles'
import { issueLabels, storageKey } from './companion/exchange'
import { returnPractice } from './returnPractice'
import { practiceStarts } from './practiceStarts'
import { companionPicks, pickGroups, pickItems, type CompanionPick } from './companionPicks'
import { chaptersFor, positionLink } from './companion/positions'
import './companionList.css'

function PracticeStarts({starts,position}:{
  starts:NonNullable<ReturnType<typeof practiceStarts>>
  position:ReturnType<typeof positionLink>
}) {
  const [index,select]=useState<number>()
  const choice=index===undefined?undefined:starts.choices[index]
  return <div className="practice-starts">
    <fieldset>
      <legend>{starts.prompt}</legend>
      <div>{starts.choices.map(({label},i)=><label key={label}>
        <input type="radio" name="practice-start" checked={index===i} onChange={()=>select(i)}/>{label}
      </label>)}</div>
    </fieldset>
    <div aria-live="polite">
      {choice && <>
        <b>{choice.group && '网页固定样本 '+choice.group+' · '}{choice.title}</b>
        {choice.href && <p>{starts.setup}</p>}
        <p>{choice.detail}</p>
      </>}
    </div>
    <p>以下链接在新标签页打开。{choice?.href && starts.bookmark && <>各标签页共用书签，{starts.bookmark}</>}
      {choice?.href && starts.shortPractice && '短练不改续学书签，关闭标签页回到这条疑问。'}</p>
    <div className="question-actions">
      {choice?.href && <a className="start-lesson" href={choice.href} target="_blank" rel="noopener">
        {starts.shortPractice?'开始短练':starts.originalGroup && starts.originalGroup!==choice.group?'换个起点练':'开始带练'}<ArrowUpRight/>
      </a>}
      <a href={position.href} target="_blank" rel="noopener">{position.level==='步骤'?'回原步':'回原段'}<ArrowUpRight/></a>
    </div>
  </div>
}

export default function CompanionList({aircraft}:{aircraft:Aircraft}) {
  const [options,setOptions]=useState<CompanionPick[]>()
  const [warnings,warn]=useState<string[]>([])
  const [ids,select]=useState<string[]>([])
  const [expanded,expand]=useState<string>()
  const heading=useRef<HTMLHeadingElement>(null)
  const [revision,refresh]=useReducer(n=>n+1,0)
  useEffect(()=>{
    const origin=history.state?.companionQuestion
    if(origin) (document.getElementById('question:'+origin)??heading.current)?.focus()
    // 只刷新已导入的条目，保留待确认的文件预览和冲突检查。
    function sync(event:StorageEvent) {
      if(!event.key || event.key===storageKey('questions',aircraft)) refresh()
    }
    window.addEventListener('storage',sync)
    return ()=>window.removeEventListener('storage',sync)
  },[aircraft])
  useEffect(()=>{
    if(expanded && !document.getElementById('question:'+expanded)) {
      expand(undefined)
      if(document.activeElement===document.body) heading.current?.focus()
    }
  },[expanded,revision])
  useEffect(()=>{
    let active=true
    readMistakeBook(aircraft).then(({items,warnings})=>{
      if(!active) return
      setOptions(companionPicks(aircraft,items,readFavorites(aircraft)))
      warn(warnings)
    },()=>warn(['未能读取错题，请刷新后重试。']))
    return ()=>{active=false}
  },[aircraft])
  const selected=options?.filter(o=>ids.includes(o.id))??[]
  const groups=pickGroups(aircraft,selected)
  const chapters=chaptersFor(aircraft)
  const remove=(id:string)=>select(ids.filter(key=>key!==id))
  return <div className="ac-wrap ac-courses personal-list">
    <a className="ac-more" href="#/"><ArrowLeft/>学习首页</a>
    <div className="ac-heading">
      <h1>个人伴学清单</h1>
      <select aria-label="机型" value={aircraft} onChange={e=>{location.hash='/courses/companion/'+e.currentTarget.value}}>
        {Object.entries(aircraftNames).map(([id,name])=><option key={id} value={id}>{name}</option>)}
      </select>
      <a className="ac-more" href={'#/courses/mistakes/'+aircraft}>座舱操作错题本<ArrowUpRight/></a>
    </div>
    {warnings.map(text=><p role="alert" key={text}>{text}</p>)}
    <section className="list-return">
      <h2 ref={heading} tabIndex={-1}>从游戏带回的疑问</h2>
      <ImportFile kind="questions" aircraft={aircraft}>{items=>items.map(item=>{
        const {href,label,note}=returnPractice(aircraft,item)
        const position=positionLink({aircraft,...item})
        const key=[aircraft,item.chapter,item.step,item.issue].join(':')
        const starts=practiceStarts(aircraft,item)
        const fixed=starts?.choices.find(c=>c.href===href)
        const open=expanded===key
        return <div key={key} className="returned-question">
          <div>{item.issue && <strong>{issueLabels[item.issue]}</strong>}{position.path}
            {starts && fixed?<p>原带练固定起点 {fixed.group} · VHF 2 {fixed.label}。{starts.bookmark}</p>:note && <p>{note}</p>}
          </div>
          <div className="question-actions">
            <a id={'question:'+key} href={href} onClick={event=>{
              if(!event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey && event.button===0)
                history.replaceState({...history.state,companionQuestion:key},'')
            }}>{label}<ArrowUpRight/></a>
            {starts && <button aria-expanded={open} onClick={()=>expand(open?undefined:key)}>{starts.button??'对照起点'}<ChevronDown/></button>}
          </div>
          {starts && open && <PracticeStarts starts={starts} position={position}/>}
        </div>
      })}</ImportFile>
    </section>
    <div className="list-columns">
      <div>
        {!options && !warnings.length && <p role="status">正在读取本机记录…</p>}
        {options && !options.length && <p>当前机型还没有待补练的错项或收藏。可以先在座舱里收藏要练的控件。</p>}
        {(['错项','收藏'] as const).map(source=>{
          const items=options?.filter(o=>o.source===source)
          return items?.length?<section key={source}>
            <h2>{source==='错项'?'未解决错项':'收藏控件'} <small>{items.length}</small></h2>
            {items.map(({id,title,reason,item,href})=><div className="list-option" key={id}>
              <label>
                {item && <input type="checkbox" checked={ids.includes(id)} onChange={e=>e.target.checked?select([...ids,id]):remove(id)}/>}
                <span>{title}{reason && <small>{reason}</small>}{!item && <small>暂未对应到伴学段落</small>}</span>
              </label>
              {href && <a href={href} target="_blank" rel="noopener" aria-label={'查看 '+title}>查看<ArrowUpRight/></a>}
            </div>)}
          </section>:null
        })}
      </div>
      <section className="list-preview" aria-label="清单预览">
        <h2>清单预览 <small aria-live="polite">已选 {selected.length} 项</small></h2>
        <p>{groups.length?'各组分别核对起点，浅色标注的配套段落已补齐。':'勾选要带去游戏练习的项目，清单会按课程顺序补齐连续操作。'}</p>
        <ExportFile kind="checklist" aircraft={aircraft} items={pickItems(aircraft,selected)}/>
        {groups.map(group=><div key={group.chapters[0].chapter} className="list-group">
          <h3>{group.title}</h3>
          {group.chapters.map(({chapter,picks})=>{
            const entry=chapters.find(c=>c.id===chapter)!
            return <div key={chapter}>
              <a href={positionLink({aircraft,chapter}).href} target="_blank" rel="noopener">
                {entry.title}<ArrowUpRight/>{!picks.length && <small>配套段落</small>}
              </a>
              {picks.map(({id,title,item})=><div key={id} className="list-detail">
                <span>{title}{item?.step && <a href={positionLink({aircraft,...item}).href} target="_blank" rel="noopener">
                  第 {item.step} 步 · {entry.steps[item.step-1]}<ArrowUpRight/>
                </a>}</span>
                <button aria-label={'移除 '+title} onClick={()=>remove(id)}><X/></button>
              </div>)}
            </div>
          })}
        </div>)}
      </section>
    </div>
  </div>
}
