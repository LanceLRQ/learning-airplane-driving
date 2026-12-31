import { useState } from 'react'
import { ArrowRight, ChevronDown, History, Keyboard, ListChecks, Pause, RotateCcw, Send, X } from 'lucide-react'
import { PanelControls, PilotControls } from './Controls'
import { SimilarPractice, Timeline } from './Training'
import { navigationTopics } from './companion/topics'
import { assessAvionics, avionicsGoal, cards, isNavigationCard, targets, type AvionicsRound } from './avionicsExam'
import { pilotPowerStep } from './autopilotGround'
import { PracticeGuide } from './GroundPractice'
import { PaperPractice } from './GroundHistory'
import { avionicsExams } from './groundProgress'
import type { useAircraft } from './session'
import { timeLabel } from './timeLabel'
import type { Study } from './useTraining'

type Props={
  principle?:React.ReactNode
  study:Study
  round:AvionicsRound
  aircraft:ReturnType<typeof useAircraft>
  ready:boolean
  group:number
  onGroup:(index:number)=>void
  close:()=>void
}

function Review({study,round,aircraft,ready}:Props) {
  const {frame,setFrame,startAvionics}=study
  const {result,moments,paper}=round
  const [timeline,setTimeline]=useState(!!frame || aircraft.playing)
  if (!result) return null
  const {issues,passed,duration}=result
  const final=issues.find(f=>!moments.includes(f.moment))?.moment
  return <>
    <div className="summary">
      <span className={issues.length?'warn':'ok'}>{issues.length?'未通过':'通过'}</span>
      <time>{timeLabel(duration)}</time>
    </div>
    {!issues.length && <SimilarPractice paper={paper}/>}
    <div className="segments report-tabs">
      <button aria-pressed={!timeline} onClick={()=>{
        if (aircraft.playing) aircraft.replay()
        setFrame(undefined)
        setTimeline(false)
      }}><ListChecks/>检查结果</button>
      <button aria-pressed={timeline} onClick={()=>setTimeline(true)}><History/>时间线</button>
    </div>
    {timeline?<Timeline study={study} aircraft={aircraft} ready={ready} events={final?[...moments,final]:moments}/>:<>
      {issues.map(({target,moment,detail},i)=><div className="finding" key={target}>
        <h3>{!i && '先核对 · '}{targets[target]}<time>{timeLabel(moment.at)}</time></h3>
        <p>{moment.title} · {moment.detail}</p>
        <p>{detail}</p>
        <button className={!i && moment!==final?'primary':'text'} disabled={!ready} onClick={()=>{setFrame(moment);setTimeline(true)}}>回看{targets[target]}</button>
        <button className={!i && moment===final?'primary':'text'} disabled={!ready} onClick={()=>startAvionics(paper,target)}>补练{targets[target]}<ArrowRight/></button>
      </div>)}
      {passed?.map(({target,moment,deviation,correction,detail})=><div className="finding" key={target}>
        <h3>{targets[target]} · {correction?'已纠正':'已核对'}<time>{timeLabel(moment.at)}</time></h3>
        <p>{moment.title} · {moment.detail}</p>
        {moment.snapshot.afcs && <p>{detail}</p>}
        {deviation && <button aria-label={'纠正前'+targets[target]} className="text" disabled={!ready} onClick={()=>{setFrame(deviation);setTimeline(true)}}>纠正前 · {timeLabel(deviation.at)}</button>}
        {correction && correction!==moment && <button aria-label={'回看纠正'+targets[target]} className="text" disabled={!ready} onClick={()=>{setFrame(correction);setTimeline(true)}}>回看纠正 · {timeLabel(correction.at)}</button>}
        <button className="text" disabled={!ready} onClick={()=>{setFrame(moment);setTimeline(true)}}>回看{targets[target]}</button>
      </div>)}
      {!passed && moments.some(m=>m.pick) && <div className="finding">
        <h3>本轮读数</h3>
        {moments.map((m,i)=>m.pick && <p key={i}>{m.title} · {m.detail}</p>)}
      </div>}
    </>}
  </>
}

export function AvionicsExam(props:Props) {
  const {principle,study,round,aircraft,ready,group,onGroup,close}=props
  const {paper,drill,result,moments}=round
  const {request,avionicsLog,startAvionics}=study
  const disabled=!ready || aircraft.paused
  const title=result?'航电复盘':drill?'单项补练':'航电考核'
  const issue=drill && assessAvionics(round,aircraft.p,aircraft.session.elapsed()).issues[0]
  const picks=moments.filter(m=>m.pick)
  const latest=picks.at(-1)
  const blocked=aircraft.p.afcs && pilotPowerStep(aircraft.p)
  const card=cards[paper],kind=card.kind
  const reference=isNavigationCard(card)?navigationTopics[card.kind]:undefined
  return <aside className="study ground-exam" aria-label={title}>
    <div className="caption row">
      <h1>{title}</h1>
      {!result && <>
        <button className="tool" aria-label="暂停考核" onClick={aircraft.pause}><Pause/></button>
        <button className="tool" aria-label="重置本题" onClick={()=>request('retry')}><RotateCcw/></button>
      </>}
      <button className="tool" aria-label="收起侧栏" onClick={close}><X/></button>
    </div>
    <div className="settings" key={paper+(result?'review':drill ?? 'exam')}>
      {principle}
      {avionicsLog.warning && <p className="warn" role="status">{avionicsLog.warning}</p>}
      <h2>{avionicsExams[paper]} 组</h2>
      {!(reference && drill) && <p>{avionicsGoal(paper)}</p>}
      {result && <Review {...props}/>}
      {reference && (result || drill) && <div className="study-links">
        <a href={'/companion/#g1000/'+kind} target="_blank" rel="noopener">{reference.lesson}</a>
        {kind==='direct' && <a href="/companion/#g1000/waypoint" target="_blank" rel="noopener">输入航点</a>}
        <a href={'/companion/#atlas/'+kind} target="_blank" rel="noopener">控件图鉴</a>
      </div>}
      {result && <PracticeGuide scene={card.scene} issue={result.issues[0]?.target}/>}
      {!!result?.issues.length && <PaperPractice paper={paper}/>}
      {!result && <>
        {blocked && <p role="status">{blocked.help}</p>}
        {drill && <>
          <h3>只练{targets[drill]} · 不计成绩</h3>
          <p className={issue?'quiet':'ok'} role="status">{blocked?'暂停取证':issue?issue.detail:'补练完成'}</p>
        </>}
        <p className="quiet" aria-live="polite">{latest?'已点选 '+picks.length+' 次 · '+timeLabel(latest.at):'点选仪表，或用准星对准后按 Enter。'}</p>
        {aircraft.p.afcs && <PilotControls p={aircraft.p} send={aircraft.send} disabled={disabled} start={card.scene}/>}
        <details className="check-list">
          <summary><Keyboard/>操纵面板<ChevronDown/></summary>
          <PanelControls p={aircraft.p} send={aircraft.send} group={group} onGroup={onGroup} disabled={disabled} exam blind/>
        </details>
      </>}
    </div>
    <div className="study-actions">
      <button className="text" onClick={()=>request('free')}>{result?'自由练习':drill?'退出补练':'退出考核'}</button>
      {drill?<button className="primary" disabled={disabled} onClick={()=>startAvionics(paper)}>返回原题重考</button>:
        result?<button className="text" disabled={disabled} onClick={()=>request('avionics')}>重考或换题</button>:
          <button className="primary" disabled={disabled || !!blocked} onClick={()=>request('submit')}><Send/>提交考核</button>}
    </div>
  </aside>
}
