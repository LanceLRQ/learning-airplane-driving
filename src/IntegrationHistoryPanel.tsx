import SendGuide from './SendGuide'
import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, ChevronRight } from 'lucide-react'
import { readWorkshop, workshopCards, workshopKey } from './companion/workshopCards'
import { clearHistory, countsIndependent, historyPrefix, readHistory, type Review } from './integrationHistory'
import { diagnosticHash, diagnosticVariant } from './courseRoutes'
import { groundFlow } from './turnaround'
import { timeLabel } from './timeLabel'

const title=(id:Review['id'])=>workshopCards.find(c=>c.id===id)!.title
function result({passed,kind}:Pick<Review,'passed'|'kind'>) {
  if (countsIndependent(kind)) return passed?'独立通过':'独立未通过'
  return (kind==='guided'?'带练':'补练')+(passed?'完成':'未完成')
}

export default function IntegrationHistory() {
  const [history,setHistory]=useState(readHistory)
  const [game,setGame]=useState(readWorkshop)
  const [warning,setWarning]=useState('')
  const confirm=useRef<HTMLDialogElement>(null)
  const [pending,setPending]=useState(history.sources)
  useLayoutEffect(()=>{
    function refresh(event:StorageEvent) {
      if (!event.key || event.key===workshopKey) setGame(readWorkshop())
      if (!event.key || event.key.startsWith(historyPrefix)) setHistory(readHistory())
    }
    window.addEventListener('storage',refresh)
    return ()=>window.removeEventListener('storage',refresh)
  },[])
  const independent=history.attempts.filter(a=>countsIndependent(a.kind))
  return <section className="ac-wrap ac-courses ac-history">
    <div className="ac-heading">
      <h1>综合练习记录</h1>
      <a href="#/courses/integrated" className="ac-ground"><ArrowLeft/>综合练习</a>
    </div>
    <h2>独立交卷 {independent.length} 次 · 通过 {independent.filter(a=>a.passed).length} 次</h2>
    <p className="ac-note">C172 · G1000　仅本机网页，带练和补练单独记录。</p>
    {history.warning && <p role="status" className="warn">{history.warning}</p>}
    {warning && <p role="status" className="warn">{warning}</p>}
    {history.attempts.map(a=><article key={a.key} className="ac-test">
      <strong>{title(a.id)}</strong>
      <time>{new Date(a.date).toLocaleString('zh-CN')} · {timeLabel(a.events.at(-1)!.at)}</time>
      <span>{result(a)}</span>
      <a className="ac-more" href={'#/cockpit/review/'+a.key}>回看现场<ChevronRight/></a>
    </article>)}
    {!!history.sources.size && <button className="text" onClick={()=>{
      setPending(history.sources)
      confirm.current?.showModal()
    }}>清除网页记录</button>}
    <h2>游戏伴学 · 自行核对 {game.progress.done.length} 段</h2>
    <p className="ac-note">未连接游戏。只显示本机勾选，不计网页成绩。</p>
    {game.warning && <p role="status" className="warn">{game.warning}</p>}
    {workshopCards.flatMap(c=>c.segments.filter(s=>game.progress.done.includes(s.target)).map(s=>
      <a key={s.target} className="ac-more" href={'/companion/#'+s.target}>{s.title}<ChevronRight/></a>))}
    <a className="ac-ground" href="/companion/#workshop">打开综合伴学<ChevronRight/></a>
    <dialog className="ac-popup" ref={confirm} aria-label="清除网页记录">
      <h2>清除综合练习的网页记录？</h2>
      <p>将删除本页的交卷记录和回看数据，含损坏记录。保留手动保存的现场、游戏自查和其他课程。</p>
      <div className="row">
        <button className="text" onClick={()=>confirm.current?.close()}>取消</button>
        <button className="primary" onClick={()=>{
          setWarning(clearHistory(pending))
          setHistory(readHistory())
          confirm.current?.close()
        }}>确认清除</button>
      </div>
    </dialog>
  </section>
}

export function IntegrationReview({principle,review,index,move,practice,retry}:{
  principle?:React.ReactNode
  review?:Review;index:number;move:(i:number)=>void;practice:()=>void;retry:()=>void
}) {
  const frame=review?.frames[index]
  const card=workshopCards.find(c=>c.id===review?.id)
  const complete=review?.passed && index===review.first
  const whole=complete && review.kind==='independent'
  const segment=frame && card?.segments[whole?0:frame.stage]
  const issue=review?.issues.find(item=>item===frame?.deviation)??review?.issues[0]
  const remaining=review?.issues.filter(item=>item!==issue)??[]
  return <aside className="study ground-exam integration-review" aria-label="综合练习复盘">
    <div className="caption row"><h1>综合练习复盘</h1></div>
    <div className="settings">
      {review && frame?<><h2>{title(review.id)}</h2>
        <p className={review.passed?'ok':'warn'}>{result(review)}{review.retryFrom && ' · 原题 '+diagnosticVariant(review.retryFrom)}</p>
        <div className="ground" aria-live="polite">
          <h3>{timeLabel(frame.at)} · {review.id==='turnaround'?groundFlow[frame.stage].title:'排查现场'}</h3>
          <p>{frame.text}</p>
          {frame.deviation && <p className={frame.recovered?'ok':'warn'}>{frame.recovered?'已纠正':'偏差'} · {frame.deviation}</p>}
        </div>
        {issue && issue!==frame.deviation && <p className="warn">交卷时仍需核对 · {issue}</p>}
        {remaining.length>0 && <details className="check-list">
          <summary>其余待改项 · {remaining.length}</summary>
          {remaining.map(issue=><p key={issue}>{issue}</p>)}
        </details>}
        {segment && <>
          <p>下一次核对 · {segment.observe}</p>
          <SendGuide primary={whole} aircraft="c172" chapter={segment.target} next={segment.id==='start'?'workshop/turnaround/running':undefined}/>
        </>}
        {principle}
        <div className="row ground-select">
          <label>回看时刻
            <select aria-label="回看时刻" value={index} onChange={e=>move(Number(e.currentTarget.value))}>
              {review.frames.map((f,i)=><option key={i} value={i}>
                {timeLabel(f.at)} · {f.recovered?'已纠正 · ':f.deviation?'偏差 · ':''}{f.text}
              </option>)}
            </select>
          </label>
        </div>
        <div className="segments">
          <button disabled={!index} onClick={()=>move(index-1)}>上一刻</button>
          <button onClick={()=>move(review.first)}>{review.issues.length?'回到偏差':'回到交卷'}</button>
          <button disabled={index===review.frames.length-1} onClick={()=>move(index+1)}>下一刻</button>
        </div>
        {frame.restart && review.id!=='turnaround' && <p>读回时机已过，请从原始机况补练。</p>}
        {review.id!=='turnaround' && <a className="practice-link" href={review.retryFrom
          ?diagnosticHash(review.retryFrom)+'/practice':diagnosticHash(review.id)+'/similar'}>练相近条件</a>}
        <p className="quiet">只读现场 · 游戏待核</p>
      </>:<p role="status">本机没有这份记录，可能已清除、损坏或存储不可用。</p>}
      <a className="practice-link" href="#/courses/history">综合练习记录</a>
    </div>
    {review && <div className="study-actions">
      <button className={complete && review.kind!=='independent'?'primary':'text'} onClick={retry}>原题重考</button>
      <button className={complete?'text':'primary'} onClick={practice}>{frame?.restart?review.id==='turnaround'?'从本段起点补练':'从起点补练':'从此处补练'}</button>
    </div>}
  </aside>
}
