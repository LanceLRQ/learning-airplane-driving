import SendGuide from './SendGuide'
import { ArrowRight, ChevronDown, Crosshair, Keyboard, Pause, RotateCcw, Send, X } from 'lucide-react'
import { PanelControls } from './Controls'
import { Sample, SimilarPractice } from './Training'
import { format, items } from './catalog'
import { assessGround, tasks, type ExamRound } from './groundExam'
import { exams } from './groundProgress'
import type { useAircraft } from './session'
import { timeLabel } from './timeLabel'
import type { Study } from './useTraining'

type Props={
  principle?:React.ReactNode
  study:Study
  round:ExamRound
  aircraft:ReturnType<typeof useAircraft>
  ready:boolean
  group:number
  onGroup:(index:number)=>void
  locate:()=>void
  close:()=>void
}

export function GroundExam({principle,study,round,aircraft,ready,group,onGroup,locate,close}:Props) {
  const {paper,drill,result,answer}=round
  const {p,send,session}=aircraft
  const {startGround,chooseGround,request}=study
  const task=tasks[paper], name=exams[paper]
  const issue=result?.issues[0]?.target
  const reading=!drill || drill==='reading'
  const title=result?'地面复盘':drill?'单项补练':'地面考核'
  const trouble=drill && assessGround(round,p,session.elapsed()).issues[0]
  const disabled=!ready || aircraft.paused
  return <aside className="study ground-exam" aria-label={title}>
    <div className="caption row">
      <h1>{title}</h1>
      {!result && <>
        <button className="tool" aria-label="暂停考核" title="暂停" onClick={aircraft.pause}><Pause/></button>
        <button className="tool" aria-label="重置本题" title="重置本题" onClick={()=>request('retry')}><RotateCcw/></button>
      </>}
      <button className="tool" aria-label="收起侧栏" onClick={close}><X/></button>
    </div>
    <div className="settings" key={paper+(result?'review':drill ?? 'exam')}>
      {principle}
      {study.warning && <p className="warn" role="status">{study.warning}</p>}
      {study.log.warning && <p className="warn" role="status">{study.log.warning}</p>}
      <span className="eyebrow">{paper==='dual' || paper==='reserve'?'冷舱':'发动机运转'} · {paper==='dual' || paper==='stop'?'正常':'变化'}</span>
      <h2>{name}</h2>
      {result ? <>
        <div className="summary">
          <span className={result.issues.length?'warn':'ok'}>{result.issues.length?'未通过':'通过'}</span>
          <time>{timeLabel(result.duration)}</time>
        </div>
        {result.issues.map(({target,at,kind,detail},i)=><div className="finding" key={target}>
          <h3>{!i && '首次关键错误 · '}{kind}<time>{timeLabel(at)}</time></h3>
          <p>{detail}</p>
          <button className={i?'text':'primary'} disabled={disabled} onClick={()=>startGround(paper,target)}>
            只练{target==='reading'?'仪表判读':items[target].name}<ArrowRight/>
          </button>
        </div>)}
        {!result.issues.length && <SimilarPractice paper={paper}/>}
        <SendGuide aircraft="c172" chapter={{dual:'workshop/mfd-a',reserve:'2',stop:'workshop/turnaround/park',charge:'5'}[paper]}
          control={issue==='reading'?paper==='stop'?'rpm':'volts':issue}/>
        <div className="finding">
          <h3>取证与判断</h3>
          {answer.picks.map((pick,i)=><Sample key={i} pick={pick}/>)}
          <p>你的判断 · {answer.choice ?? '未作答'}{answer.stale?'（已过期）':''}</p>
          <p>目标机况 · {task.explanation}</p>
        </div>
      </> : <>
        {!drill && <p>{task.goal}</p>}
        {drill && <>
          <p>{drill==='reading'?task.explanation:
            '仅练'+items[drill].name+'。将 '+items[drill].mark+' 调至 '+format(drill,task.settings[drill]!)+'。'}</p>
          <button className="text" onClick={locate} disabled={disabled}><Crosshair/>{reading?'靠近仪表':'找位置'}</button>
          <p role="status" className={trouble?'quiet':'ok'}>{trouble ? trouble.detail : '补练完成'}</p>
        </>}
        {reading && <div className="evidence">
          <h3>{task.question}</h3>
          <div className="row sample-title">
            在三维屏幕点两处读数 · {answer.stale?0:answer.picks.length} / 2
            {!!answer.picks.length && <button className="text" onClick={()=>chooseGround()}>重选</button>}
          </div>
          <div aria-live="polite">
            {answer.stale?<p className="warn">机况已变化，请重新取证。</p>:
              answer.picks.map((pick,i)=><Sample key={i} pick={pick}/>)}
          </div>
          <div className="choices" role="group" aria-label="地面判读">
            {task.options.map(choice=><button key={choice} disabled={answer.stale || answer.picks.length!==2}
              aria-pressed={!answer.stale && answer.choice===choice} onClick={()=>chooseGround(choice)}><i/>{choice}</button>)}
          </div>
        </div>}
        <details className="check-list">
          <summary><Keyboard/>操纵面板<ChevronDown/></summary>
          <PanelControls p={p} send={send} group={group} onGroup={onGroup} disabled={disabled}/>
        </details>
      </>}
    </div>
    <div className="study-actions">
      <button className="text" onClick={()=>request('free')}>{result?'自由练习':drill?'退出补练':'退出考核'}</button>
      {drill ? <button className="primary" disabled={disabled} onClick={()=>startGround(paper)}>返回原题重考</button> :
        result ? <button className="text" disabled={disabled} onClick={()=>request('ground')}>重考或换题</button> :
          <button className="primary" disabled={disabled} onClick={()=>request('submit')}><Send/>提交考核</button>}
    </div>
  </aside>
}
