import { communicationGuide } from './courseRoutes'
import SendGuide from './SendGuide'
import { ArrowRight, ChevronDown, Keyboard, Pause, RotateCcw, Send, X } from 'lucide-react'
import { PanelControls } from './Controls'
import { Sample, SimilarPractice } from './Training'
import { assessRadio, cards, radioGoal, targets, type RadioRound } from './radioExam'
import { radioExams } from './groundProgress'
import { mhz, navMHz, navPair, readings } from './panel'
import type { useAircraft } from './session'
import { timeLabel } from './timeLabel'
import type { Study } from './useTraining'

type Props={
  principle?:React.ReactNode
  study:Study
  round:RadioRound
  aircraft:ReturnType<typeof useAircraft>
  ready:boolean
  group:number
  onGroup:(index:number)=>void
  close:()=>void
}

export function RadioExam({principle,study,round,aircraft,ready,group,onGroup,close}:Props) {
  const {paper,drill,result,pick,choice,tx}=round
  const {p,send,session}=aircraft
  const {startRadio,request,radioLog}=study
  const card=cards[paper],r=readings(p)
  const title=result?'无线电复盘':drill?'单项补练':'无线电考核'
  const disabled=!ready || aircraft.paused
  const trouble=drill && assessRadio(round,p,session.elapsed()).issues.find(f=>f.target===drill)
  const drillHelp={
    com:'青框不在目标行时才按 COM 小旋钮。调好右栏待用，再短按双箭头。另一台保持原现用。',
    ptt:'天气台已调好。音频板左列 MIC 选发话台，右列 COM 加听另一台。按住驾驶盘 PTT 再松开。',
    nav:'按 NAV 小旋钮选行。左栏待用调好后，短按双箭头换到右栏。',
    station:'已调好频率。选音频板对应的 NAV，再按左上 VOL/ID。点右栏现用，核对旁边的台标。',
    code:'按左屏下沿第 8 键 XPDR，再按 Code。按 0 至 7 输入四位，等白色代码更新。',
    mode:'按左屏下沿第 8 键 XPDR，再选对应模式。STBY 待机，ON 开机，ALT 加报高度。',
    read:'代码与模式已就绪。点左屏右下角白色 XPDR 一栏。'
  }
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
      {radioLog.warning && <p className="warn" role="status">{radioLog.warning}</p>}
      <h2>{radioExams[paper]} 组</h2>
      <p>{radioGoal(paper)}</p>
      {drill && <>
        <h3>只练{targets[drill]}</h3>
        <p>{drillHelp[drill]}</p>
        <p role="status" className={trouble?'quiet':'ok'}>{trouble?trouble.detail:'补练完成'}</p>
      </>}
      {result && <>
        <div className="summary">
          <span className={result.issues.length?'warn':'ok'}>{result.issues.length?'未通过':'通过'}</span>
          <time>{timeLabel(result.duration)}</time>
        </div>
        {result.issues.map(({target,at,detail},i)=><div className="finding" key={target}>
          <h3>{!i && '先核对 · '}{targets[target]}<time>{timeLabel(at)}</time></h3>
          <p>{detail}</p>
          <button className={i?'text':'primary'} disabled={disabled} onClick={()=>startRadio(paper,target)}>补练{targets[target]}<ArrowRight/></button>
        </div>)}
        {!result.issues.length && card.kind!=='com' && <SimilarPractice paper={paper}/>}
        <SendGuide primary={!result.issues.length && card.kind==='com'} aircraft="c172" {...communicationGuide(paper,result.issues[0]?.target)}/>
        <div className="finding">
          <h3>交卷读数</h3>
          <p>{!r.xpdr?'双屏未就绪':card.kind==='com'?
            'COM1 '+mhz(p.com.active1)+' · COM2 '+mhz(p.com.active2)+' · MIC '+r.audio.mic:
            card.kind==='nav'?'NAV'+card.radio+' '+navMHz(navPair(p,card.radio)[0])+' · '+((card.radio===1?r.nav1:r.nav2).station || '无台标'):
            'XPDR '+p.xpdr.code+' '+p.xpdr.mode}</p>
        </div>
      </>}
      {card.kind==='com'?<p role="status">{tx?'COM'+tx.radio+' TX · '+timeLabel(tx.at)+(tx.released===undefined?' 发话中':' 至 '+timeLabel(tx.released)+' 已松开'):
        r.audio.tx?'COM'+r.audio.tx+' TX':'未记录当前发话'}</p>:
        <div className="evidence">
          <div aria-live="polite">{pick?<Sample pick={pick}/>:<p className="quiet">未记录当前读数</p>}</div>
          {card.kind==='nav' && (result?<p>你的判断 · {choice ?? '未作答'}</p>:
            <div className="choices" role="group" aria-label="台标判断">
              {['LAB','EDU','无台标'].map(name=><button key={name} disabled={!pick} aria-pressed={choice===name}
                onClick={()=>study.setRadio({...round,choice:name})}><i/>{name}</button>)}
            </div>)}
        </div>}
      {!result && <details className="check-list">
        <summary><Keyboard/>操纵面板<ChevronDown/></summary>
        <PanelControls p={p} send={send} group={group} onGroup={onGroup} disabled={disabled} exam/>
      </details>}
    </div>
    <div className="study-actions">
      <button className="text" onClick={()=>request('free')}>{result?'自由练习':drill?'退出补练':'退出考核'}</button>
      {drill ? <button className="primary" disabled={disabled} onClick={()=>startRadio(paper)}>返回原题重考</button> :
        result ? <button className="text" disabled={disabled} onClick={()=>request('radio')}>重考或换题</button> :
          <button className="primary" disabled={disabled} onClick={()=>request('submit')}><Send/>提交考核</button>}
    </div>
  </aside>
}
