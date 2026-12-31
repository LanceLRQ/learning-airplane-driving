import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { ArrowLeft, Box, ChevronRight, RotateCcw } from 'lucide-react'
import { observationHash } from './courseRoutes'
import { lessonByFinding } from './courses'
import { aircraftNames, type Aircraft } from './homeStudy'
import { mistakeCategories, readMistakeBook, type Mistake, type MistakeCategory } from './mistakeBook'
import { rememberPracticeOrigin, takePracticeOrigin } from './practiceOrigin'
import { segmentStart, type Progress } from './progress'
import { timeLabel } from './timeLabel'
import './mistakeBook.css'

export default function MistakeBookPage({aircraft,data}:{aircraft:Aircraft;data:Progress}) {
  const [category,setCategory]=useState<MistakeCategory|''>('')
  const [resolved,setResolved]=useState(false)
  const [book,setBook]=useState<Awaited<ReturnType<typeof readMistakeBook>> & {focus?:string}>()
  const card=useRef<HTMLElement>(null)
  useEffect(()=>{card.current?.focus()},[book])
  useEffect(()=>{
    let revision=0
    let origin=takePracticeOrigin()
    function read() {
      const current=++revision
      readMistakeBook(aircraft).then(result=>{
        if(current!==revision) return
        if(!origin || aircraft!=='c172') return setBook(result)
        const {id,date,category,resolved}=origin
        origin=undefined
        const item=result.items.find(row=>row.id===id && row.date===date)
        setCategory(category)
        setResolved(item?.resolved??resolved)
        if(!item) result.warnings.push('原错项已更新或移除，无法定位。')
        setBook({...result,focus:item?.id})
      },()=>{
        if(current===revision) setBook({items:[],warnings:['未能加载本机错题记录，请刷新重试。']})
      })
    }
    read()
    window.addEventListener('storage',read)
    return ()=>{revision++;window.removeEventListener('storage',read)}
  },[aircraft])
  function remember(event:MouseEvent<HTMLAnchorElement>,item:Mistake) {
    if(!event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey && event.button===0)
      rememberPracticeOrigin(event.currentTarget.hash,item,category)
  }
  function practice(item:Mistake) {
    if(aircraft!=='c172') return
    const lesson=item.paper==='cold'?lessonByFinding.get(item.title):undefined
    const topic=item.paper==='com2-a'||item.paper==='com2-b'?'com2':item.paper==='mfd-a'||item.paper==='mfd-b'?'mfd':undefined
    const href=topic?observationHash(topic):(lesson===3 || lesson===4 || lesson===5) && segmentStart(data,lesson)?'#/cockpit/segment/'+lesson:undefined
    if(!href) return
    return <a href={href} onClick={event=>remember(event,item)}>{topic?'不看组别练':'只看任务，再练一段'}<ChevronRight/></a>
  }
  const filtered=book?.items.filter(item=>!category||item.category===category)
  const rows=filtered?.filter(item=>item.resolved===resolved)
  return <section className="ac-wrap ac-courses mistake-book">
    <a className="ac-more mistake-back" href="#/"><ArrowLeft/>学习首页</a>
    <div className="ac-heading"><h1>座舱操作错题本</h1>
      <a className="ac-more" href={'#/courses/companion/'+aircraft}>个人伴学清单<ChevronRight/></a>
      <p className="ac-note">来自本机独立考卷和控件定位训练。独立通过同卷或同一定位目标后移入已解决。</p>
    </div>
    <div className="mistake-filters">
      <label>机型<select value={aircraft} onChange={e=>{location.hash='/courses/mistakes/'+e.target.value}}>
        {(['c172','a320','737'] as const).map(id=><option value={id} key={id}>{aircraftNames[id]}</option>)}
      </select></label>
      <label>错误类型<select value={category} onChange={e=>setCategory(e.target.value as MistakeCategory|'')}>
        <option value="">全部类型</option>
        {mistakeCategories.map(name=><option key={name}>{name}</option>)}
      </select></label>
    </div>
    <div className="mistake-tabs" role="group" aria-label="错项状态">
      {[false,true].map(value=><button key={String(value)} aria-pressed={resolved===value} onClick={()=>setResolved(value)}>
        {value?'已解决':'待复习'}{filtered?' · '+filtered.filter(item=>item.resolved===value).length:''}
      </button>)}
    </div>
    {book?.warnings.map(text=><p key={text} role="status" className="warn">{text}</p>)}
    {!book?<p role="status">正在读取考卷…</p>:rows?.length?rows.map(item=><article className="mistake-card" key={item.id}
      ref={item.id===book.focus?card:null} tabIndex={-1}>
      <div className="mistake-meta"><strong>{item.category}</strong><span>{item.paperTitle}</span>
        <span>出现 {item.count} 次</span></div>
      <h2>{item.title}</h2>
      <p>{item.reason}</p>
      <p className="mistake-principle">{item.principle??'现有记录无法还原具体原理，可重做原题核对。'}</p>
      <div className="mistake-record">
        <time dateTime={new Date(item.date).toISOString()}>最近出错 · {new Date(item.date).toLocaleString('zh-CN')}</time>
        {item.resolvedAt!==undefined&&<time>独立通过 · {new Date(item.resolvedAt).toLocaleString('zh-CN')}</time>}
        {item.source==='location'?<span>定位练习记录</span>:item.reviewHref?<a href={item.reviewHref}>原题记录<ChevronRight/></a>:
          <details><summary>原题记录</summary><p>{item.paperTitle} · 未通过 · 用时 {timeLabel(item.duration??0)}</p>
            <p>{item.summary?.join('、')||'未记录具体错项'}。原卷仅保存成绩摘要。</p></details>}
      </div>
      <div className="mistake-links">
        {item.locateHref?<a href={item.locateHref}><Box/>{item.locateLabel??'三维定位'}</a>:<span>缺少三维位置证据</span>}
        {item.practiceHref?<a href={item.practiceHref} onClick={aircraft==='c172' && item.paper==='cold'?event=>remember(event,item):undefined}>
          {item.practiceLabel??'针对补练'}<ChevronRight/></a>:<span>缺少对应补练</span>}
        {practice(item)}
        <a href={item.retryHref}><RotateCcw/>原题无提示重做</a>
      </div>
    </article>):<p role="status" className="mistake-empty">{category?'当前筛选下没有错项。':
      resolved?'这架飞机还没有已解决的错项。':book.items.length?'这架飞机的错项都已解决。':'这架飞机还没有可列出的独立考核错项。'}</p>}
  </section>
}
