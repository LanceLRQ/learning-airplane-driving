import SourceNotes from '../SourceNotes'
import { QuickRead, StepOverview, useReadingMode } from './ReadingMode'
import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, ChevronRight, Eye, ListOrdered, Maximize2, Monitor, Moon, Search, Sun, X } from 'lucide-react'
import GameCheck from './GameCheck'
import SaveQuestion from './SaveQuestion'
import Figure, { Inspection } from './Figure'
import { c172Photo } from './c172Photos'
import Tools from './Tools'
import { workshopCards, workshopLocation, workshopKey as key, readWorkshop, type Progress, type RecordState } from './workshopCards'

type Place=NonNullable<ReturnType<typeof workshopLocation>>
type Step=Place['segment']['steps'][number]
let temporary:RecordState|undefined

function Evidence({step}:{step:Step}) {
  return <dl className="evidence">
    <dt>位置</dt><dd>{step.position}</dd>
    <dt>操作</dt><dd>{step.action}</dd>
    <dt>原理</dt><dd>{step.why}</dd>
    <dt>反馈</dt><dd>{step.feedback}</dd>
    <dt>排查</dt><dd>{step.check}</dd>
  </dl>
}

function Reader({place,done,save}:{place:Place;done:string[];save:(done:string[])=>void}) {
  const {card,segment,target}=place
  const {steps}=segment
  const selected=place.step?steps[place.step-1]:undefined
  const visual=selected??steps[0]
  const index=card.segments.indexOf(segment)
  const full=card.segments.length>1
  const checked=done.includes(target)
  const count=card.segments.filter(s=>done.includes(s.target)).length
  const {mode,picker,notice}=useReadingMode()
  const [expanded,expand]=useState(!!place.step)
  const row=useRef<HTMLLIElement>(null)
  const [help,show]=useState<{title:string;step:Step}>()
  const dialog=useRef<HTMLDialogElement>(null)
  const restart=useRef<HTMLDialogElement>(null)
  const toggle=useRef<HTMLButtonElement>(null)
  const list=useRef<HTMLHeadingElement>(null)
  useLayoutEffect(()=>{
    if (!help) return
    const panel=dialog.current!
    if (!panel.open) panel.showModal()
    panel.scrollTop=0
  },[help])
  useLayoutEffect(()=>{
    if (!expanded) return
    if (row.current) {
      row.current.focus({preventScroll:true})
      row.current.scrollIntoView({block:'start'})
      return
    }
    list.current?.focus({preventScroll:true})
    list.current?.scrollIntoView({block:'start'})
  },[expanded])

  function confirm() {
    save([...done,target])
    const next=card.segments.slice(index+1).find(s=>!done.includes(s.target))
    if (next) location.hash=next.target
    else {
      expand(false)
      window.scrollTo(0,0)
    }
  }

  return <>
    <div className="ws-progress">
      {full?<select aria-label="切换段落" value={segment.id}
        onChange={event=>location.hash=card.segments[event.target.selectedIndex].target}>
        {card.segments.map((s,i)=><option key={s.id} value={s.id}>
          {i+1} · {s.title}{done.includes(s.target)?'　已核对':''}
        </option>)}
      </select>:<span>哪里卡住了</span>}
      <span aria-live="polite">已核对 {count} / {card.segments.length}</span>
    </div>
    <section className="lesson" aria-label="本段概览">
      <div className="visual">
        <button className="expand" aria-label="放大示例图" onClick={()=>show({title:'找不到',step:visual})}>
          <Figure {...visual}/><span><Maximize2/></span>
        </button>
        <div className="ws-help">
          <span>{place.step?'第 '+place.step+' 步':'网页示意'}</span>
          <button onClick={()=>show({title:'没看清',step:selected??steps.at(-1)!})}><Eye/>没看清</button>
          <button onClick={()=>show({title:'找不到',step:visual})}><Search/>找不到</button>
        </div>
      </div>
      <div className="guide">
        <div className="reading-title"><div><div className="kicker">{full?card.title:'C172 · G1000'}</div>
          <h1>{segment.title}</h1></div>{picker}</div>
        {notice}
        {segment.replace && <p className="ws-replace"><strong>本局替换</strong> {segment.replace}</p>}
        {mode==='新手'?<>
          <div className="cue"><Monitor/><div><span>在游戏里</span><p>{segment.action}</p></div></div>
          <div className="cue"><Eye/><div><span>看反馈</span><p>{segment.observe}</p></div></div>
        </>:<QuickRead mode={mode} segment={segment}/>}
        <div className="guide-actions">
          <button className="outlined" ref={toggle} aria-expanded={expanded} aria-label={(expanded?'收起':'展开')+'详细步骤'}
            onClick={()=>expand(!expanded)}><ListOrdered/>{expanded?'收起':'展开'}详细步骤<small>{steps.length}</small></button>
          <SaveQuestion aircraft="c172" chapter={target} step={place.step}
            title={segment.title} steps={steps.map(step=>step.title)}/>
        </div>
      </div>
    </section>
    {expanded && <section className="steps">
      <div className="step-heading">
        <h2 ref={list} tabIndex={-1}>{selected?segment.title:'本段 '+steps.length+' 步'}</h2>
        <button onClick={()=>{expand(false);toggle.current?.focus({preventScroll:true});window.scrollTo(0,0)}}>回概览</button>
      </div>
      <ol aria-label="本段操作步骤">
        {steps.map((step,i)=><li key={step.title} ref={place.step===i+1?row:undefined} tabIndex={-1}>
          {step===selected && <StepOverview mode={mode} segment={segment}/>}
          <span className="step-number">{String(i+1).padStart(2,'0')}</span>
          <button className="thumbnail" aria-label={'放大定位图，'+step.title+'，操作与反馈'}
            onClick={()=>show({title:'定位图',step})}><Figure {...step}/><span><Maximize2/></span><small>操作与反馈</small></button>
          <h3>{step.title}<strong>{step.mark}</strong></h3>
          <Evidence step={step}/>
        </li>)}
      </ol>
    </section>}
    <footer>
      <a href={'/'+card.origin} title="三维座舱需联网"><ArrowLeft/>返回原课</a>
      <div className="actions">
        {checked?<button className="outlined" onClick={()=>save(done.filter(id=>id!==target))}>撤销本段核对</button>:
          <button className="primary" onClick={confirm}>这段已核对<Check/></button>}
      </div>
    </footer>
    <GameCheck aircraft="c172" chapter={target}/>
    <SourceNotes aircraft="c172" topic={target}/>
    <div className="ws-note">
      <span>读数以本局为准。<br/>MSFS 2024 · 游戏待核，自查不计分。</span>
      {full && count>0 && <button onClick={()=>restart.current?.showModal()}>重新开始</button>}
    </div>
    <dialog className="sheet wide" ref={dialog} aria-label={help?.title} onClose={event=>{
      // 上一次的 close 事件可能在下一次求助打开后才送达。
      if (!event.currentTarget.open) show(undefined)
    }}>
      {help && <>
        <div className="sheet-heading"><h2>{help.title} · 第 {steps.indexOf(help.step)+1} 步</h2>
          <button aria-label="关闭" onClick={()=>dialog.current?.close()}><X/></button></div>
        <div className="sheet-body">
          <select aria-label="查找步骤" value={help.step.title} onChange={event=>show({...help,step:steps[event.target.selectedIndex]})}>
            {steps.map(step=><option key={step.title}>{step.title}</option>)}
          </select>
          <Inspection key={help.step.title} {...help.step} feedback={help.title==='没看清'}
            guide={c172Photo(target,steps.indexOf(help.step),help.step.spot)}/>
          <p className="muted">定位图只看位置，数值以本局为准。</p>
          <Evidence step={help.step}/>
          <button className="note" onClick={()=>dialog.current?.close()}>回到本段</button>
        </div>
      </>}
    </dialog>
    <dialog className="sheet" aria-label="重新开始" ref={restart}>
      <div className="sheet-heading"><h2>重新开始这张卡？</h2></div>
      <div className="sheet-body">
        <p>只清除这六段的自查标记，保留其他任务和课堂记录。</p>
        <div className="actions">
          <button className="outlined" onClick={()=>restart.current?.close()}>取消</button>
          <button className="primary" onClick={()=>{
            restart.current?.close()
            save(done.filter(id=>!card.segments.some(s=>s.target===id)))
            location.hash=card.segments[0].target
          }}>确认重来</button>
        </div>
      </div>
    </dialog>
  </>
}

export default function Workshop({path}:{path:string}) {
  const [record,setRecord]=useState(()=>temporary??readWorkshop())
  const {night,large,done}=record.progress
  const place=workshopLocation(path)
  const segment=place?.segment
  const full=workshopCards.find(c=>c.id==='turnaround')!
  const pending=full.segments.filter(s=>!done.includes(s.target))
  const narration=segment?[segment.title,segment.replace,...segment.steps.map(s=>s.mark+'，'+s.action),segment.observe].join('。'):''
  useLayoutEffect(()=>{
    const title=document.title
    document.title=(segment?.title??'综合伴学')+' · 左座课堂'
    if (!place?.step) window.scrollTo(0,0)
    return ()=>{document.title=title}
  },[segment,place?.step])
  function save(change:Partial<Progress>) {
    const progress={...record.progress,...change}
    let {raw,warning}=record
    if (!warning) {
      try {
        if (localStorage.getItem(key)!==raw) warning='其他页面已更新。本页更改仅本次有效，刷新可读取最新记录。'
        else {
          raw=JSON.stringify(progress)
          localStorage.setItem(key,raw)
        }
      } catch { warning='保存失败，综合伴学记录仅本次有效。' }
    }
    const next={progress,raw,warning}
    temporary=warning?next:undefined
    setRecord(next)
  }
  return <div className={'companion workshop'+(night?' night':'')+(large?' large':'')}>
    <header><div className="wrap masthead">
      <a href={place?'#workshop':'#'}><ArrowLeft/>{place?'综合伴学':'冷舱启动'}</a>
      <div className="settings">
        <button aria-pressed={large} onClick={()=>save({large:!large})}>大字</button>
        <button aria-label="夜读" aria-pressed={night} onClick={()=>save({night:!night})}>
          {night?<Sun/>:<Moon/>}<span>夜读</span>
        </button>
        <Tools topic={place?.target} index={place?.step?`${place.target}/step/${place.step}`:place?.target??'workshop'} text={narration}
          path={place && 'C172 → 综合伴学 → '+place.segment.title+(place.step?' → 第 '+place.step+' 步':'')}/>
      </div>
    </div></header>
    <main className="wrap">
      {record.warning && <p className="warning" role="status">{record.warning}</p>}
      {place?<Reader key={path} place={place} done={done} save={done=>save({done})}/>:
        <div className="ws-directory">
          <div className="kicker">MSFS 2024　·　C172 G1000</div>
          <h1>综合伴学</h1>
          {path!=='workshop' && <p className="warning" role="status">找不到这张任务卡，请重新选择。</p>}
          <p>回到游戏按段自查。未连接游戏，不计入课堂成绩。</p>
          <nav aria-label="综合伴学任务">
            <a className="ws-full" href={'#'+(pending[0]??full.segments[0]).target} aria-label={full.title}>
              <Figure spot="cold"/>
              <span>{full.title}<small>{pending.length===full.segments.length?'六段 · 冷舱到关车':
                pending.length?'继续 · '+pending[0].title:'已核对六段'}</small></span>
              {pending.length?<ArrowRight/>:<Check/>}
            </a>
            <h2>哪里卡住了</h2>
            {workshopCards.filter(c=>c!==full).map(card=>{
              const first=card.segments[0]
              const checked=done.includes(first.target)
              return <a key={card.id} href={'#'+first.target} aria-label={card.title}
                aria-description={checked?'已核对':'未核对'}>
                {card.title}{checked?<Check/>:<ChevronRight/>}
              </a>
            })}
          </nav>
        </div>}
    </main>
  </div>
}
