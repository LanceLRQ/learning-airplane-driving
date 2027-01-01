import { pilotSubjects } from './autopilotExam'
import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowRight, Check, ChevronRight, LockKeyhole, X } from 'lucide-react'
import { exams, type Paper } from './groundProgress'
import { ColdPractice, GroundHistory } from './GroundHistory'
import { avionicsGoal, cards as avionicsCards, subjects as avionicsSubjects, type AvionicsPaper } from './avionicsExam'
import { cards, subjects, radioGoal, type RadioPaper } from './radioExam'
import { tasks } from './groundExam'
import { lessonTitles, type Lesson } from './lessons'
import { timeLabel } from './timeline'
import type { Study } from './useTraining'

function useDialog() {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(()=>{
    const node = ref.current
    if (!node) return
    node.showModal()
    return ()=>node.close()
  },[])
  return ref
}

export function GuideButton({guided,open,disabled,toggle}:{
  guided:boolean;open:boolean;disabled:boolean;toggle:()=>void
}) {
  const dialog=useRef<HTMLDialogElement>(null)
  return <>
    <button disabled={disabled} aria-expanded={open} onClick={()=>guided?toggle():dialog.current?.showModal()}>
      {open?'关闭提示':guided?'显示提示':'打开带练'}
    </button>
    <dialog className="decision" ref={dialog} aria-label="转为带练">
      <h2>转为带练？</h2>
      <p>保留当前操作和读数。本轮不计独立成绩，关闭提示也不会恢复独立资格。</p>
      <div className="row">
        <button className="text" onClick={()=>dialog.current?.close()}>取消</button>
        <button className="primary" disabled={disabled} onClick={()=>{dialog.current?.close();toggle()}}>转为带练</button>
      </div>
    </dialog>
  </>
}

export function Confirm({study,ready,unsavedReview}:{study:Study;ready:boolean;unsavedReview:boolean}) {
  const {pending,run,round,radio,avionics,confirm,cancel} = study
  const [task,setTask]=useState<AvionicsPaper>(avionics?.paper ?? 'freqA')
  const [card,setCard]=useState<RadioPaper>(radio?.paper ?? 'comA')
  const [paper,setPaper]=useState<Paper>(round?.paper ?? 'dual')
  const ref = useDialog()
  if (!pending) return null
  const warning=unsavedReview && <p className="warn">{study.switchWarning}</p>
  if (pending==='avionics') {
    const kind=avionicsCards[task].kind
    const variant=task.endsWith('A')?'A':'B'
    return <dialog ref={ref} aria-label="选择航电考核" onCancel={cancel} className="decision">
      <span className="eyebrow">C172 · 无提示</span>
      <h2>航电考核</h2>
      <div className="choices avionics-choices" role="group" aria-label="航电题目">
        {(['freq','alt','cdi','eis','direct','fpl','leg','proc'] as const).map(k=><button key={k} aria-pressed={k===kind} onClick={()=>setTask(`${k}${variant}`)}>
          <i/>{avionicsSubjects[k]}
        </button>)}
      </div>
      <p className="quiet">自动驾驶 · 固定短情景</p>
      <div className="choices avionics-choices" role="group" aria-label="自动驾驶题目">
        {(['pilot','hold','track','disconnect'] as const).map(k=><button key={k} aria-pressed={k===kind} onClick={()=>setTask(`${k}${variant}`)}>
          <i/>{pilotSubjects[k]}
        </button>)}
      </div>
      <div className="segments subjects" role="group" aria-label="考核起点">
        {(['A','B'] as const).map(v=><button key={v} aria-pressed={v===variant} onClick={()=>setTask(`${kind}${v}`)}>{v} 组</button>)}
      </div>
      <p>{avionicsGoal(task)}</p>
      <p className="quiet">仅评网页课堂。开始后清空当前操作，未交卷的考核不记成绩。</p>
      {warning}
      <div className="row">
        <button className="text" onClick={cancel}>取消</button>
        <button className="primary" disabled={!ready} onClick={()=>study.startAvionics(task)}>开始航电考核<ArrowRight/></button>
      </div>
    </dialog>
  }
  if (pending==='radio') {
    const kind=cards[card].kind
    const variant=card.endsWith('A')?'A':'B'
    return <dialog ref={ref} aria-label="选择无线电考核" onCancel={cancel} className="decision">
      <span className="eyebrow">双屏就绪 · 无提示</span>
      <h2>无线电考核</h2>
      <div className="choices" role="group" aria-label="无线电题目">
        {(['com','nav','xpdr'] as const).map(k=><button key={k} aria-pressed={k===kind} onClick={()=>setCard(`${k}${variant}`)}>
          <i/>{subjects[k]}
        </button>)}
      </div>
      <div className="segments subjects" role="group" aria-label="考核起点">
        {(['A','B'] as const).map(v=><button key={v} aria-pressed={v===variant} onClick={()=>setCard(`${kind}${v}`)}>{v} 组</button>)}
      </div>
      <p>{radioGoal(card)}</p>
      <p className="quiet">仅评课堂操作。开始后清空当前操作，未交卷的考核不记成绩。</p>
      {warning}
      <div className="row">
        <button className="text" onClick={cancel}>取消</button>
        <button className="primary" disabled={!ready} onClick={()=>study.startRadio(card)}>开始无线电考核<ArrowRight/></button>
      </div>
    </dialog>
  }
  const cold=paper==='dual' || paper==='reserve'
  const variant=paper==='reserve' || paper==='charge'
  if (pending==='ground') return <dialog ref={ref} aria-label="选择地面考核" onCancel={cancel} className="decision">
    <span className="eyebrow">C172 · 无提示</span>
    <h2>地面考核</h2>
    <div className="segments subjects" role="group" aria-label="考核起点">
      <button aria-pressed={cold} onClick={()=>setPaper(variant?'reserve':'dual')}>冷舱</button>
      <button aria-pressed={!cold} onClick={()=>setPaper(variant?'charge':'stop')}>发动机运转</button>
    </div>
    <div className="choices" role="group" aria-label="考核题目">
      {(cold?['dual','reserve'] as const:['stop','charge'] as const).map((key,i)=>
        <button key={key} aria-pressed={key===paper} onClick={()=>setPaper(key)}>
          <i/>{i?'变化':'正常'} · {exams[key]}
        </button>)}
    </div>
    <p>{tasks[paper].goal}</p>
    <p className="quiet">在三维屏幕取两处读数并判断。仅评网页情景，开始后清空当前操作。</p>
    {warning}
    <div className="row">
      <button className="text" onClick={cancel}>取消</button>
      <button className="primary" disabled={!ready} onClick={()=>study.startGround(paper)}>开始地面考核<ArrowRight/></button>
    </div>
  </dialog>
  const leave = study.switchWarning || (avionics?.drill || radio?.drill || round?.drill ? '退出后会清空本轮补练，已交卷的成绩保留。' :
    avionics && !avionics.result || radio && !radio.result || round && !round.result || run?.lesson==='exam' ? '本轮尚未提交，退出后不记成绩。' : '当前操作将清空，已完成的小课和成绩会保留。')
  const [title,note,action] = pending==='submit'
    ? ['提交本次考核？','交卷后将按当前机况和已选证据判定，未作答的项目会列入复盘。','确认交卷']
    : pending==='help'
    ? ['转为带练？','保留当前机况和读数。本轮会标为「已求助」，重来后可再独立尝试。','从现场求助']
    : pending==='retest' ? ['从原题起点重考？',leave,'确认重考']
    : pending==='reviewPractice' ? ['开始补练？',leave,'确认补练']
    : pending==='retry' && run?.segment
    ? ['本段再来？','恢复本段起点，清空本轮操作、读数和求助标记。','重新开始']
    : pending==='clear'
    ? ['清除学习记录？','此浏览器里的 C172 小课进度、独立考核记录和偏好都会删除，当前练习也将结束。地面考核、无线电考核、航电考核与航空基础答题记录会保留。','确认清除']
    : pending==='exam'
    ? ['独立考核','从冷舱完成启动，再在仪表上取证，分别判断发动机、滑油压力和供电。交卷后查看结果。','开始考核']
    : pending==='inspect' ? ['切换到认识座舱？',leave+'点选控件只会显示说明。','进入辨认']
    : pending==='free' ? ['返回自由练习？',leave,'返回自由练习']
    : pending==='retry' && (round || radio || avionics) ? ['重置本题？','恢复本题的固定起点，清空本轮操作和作答。','确认重置']
    : pending==='retry' ? ['重练本课？',leave,'开始练习']
    : ['开始第 '+pending+' 课？',leave,'开始练习']
  return <dialog ref={ref} aria-label={title} onCancel={cancel} className="decision">
    <span className="eyebrow">C172 · G1000</span>
    <h2>{title}</h2><p>{note}</p>
    {pending==='exam' && <>
      <p className="quiet">仅评本网页模型，未校准特定游戏版本。当前未保存的操作会清空。</p>
      {warning}
    </>}
    <div className="row">
      <button className="text" onClick={cancel}>{pending==='submit' ? '继续作答' : '取消'}</button>
      <button className="primary" disabled={!ready && pending!=='clear'} onClick={confirm}>{action}<ArrowRight/></button>
    </div>
  </dialog>
}

export function Records({study,ready,close}:{study:Study;ready:boolean;close:()=>void}) {
  const ref = useDialog()
  const {data,request,warning,run} = study
  const choose = (choice:Lesson|'exam'|'clear')=>{
    close()
    if (run?.lesson!==choice || run.result || run.exercise) request(choice)
  }
  return <dialog className="records" ref={ref} onCancel={close} aria-label="学习记录">
    <div className="row">
      <h2>学习记录</h2><button className="tool" onClick={close} aria-label="关闭"><X/></button>
    </div>
    <div className="stat-line">
      <strong>{data.completed} / 5</strong> 小课完成
      <span>{data.total} 次考核 · {data.passed} 次通过</span>
    </div>
    {warning && <p role="status" className="warn">{warning}</p>}
    <div className="lesson-list">
      {([1,2,3,4,5] as const).map(n=>{
        const locked = n>data.completed+1
        return <button disabled={!ready || locked} key={n} onClick={()=>choose(n)}>
          <span className="number">0{n}</span>{lessonTitles[n]}
          {locked ? <LockKeyhole aria-label="尚未解锁"/> :
            n<=data.completed ? <Check aria-label="已完成"/> : <span>继续学习<ChevronRight/></span>}
        </button>
      })}
      <button disabled={!ready} onClick={()=>choose('exam')}>
        <span className="number">06</span>无提示复练<span>独立考核<ChevronRight/></span>
      </button>
    </div>
    <h3>最近考核</h3>
    {!data.attempts.length && <p className="quiet">交卷后，这里会保留最近十次的结果和错项。</p>}
    {data.attempts.map((item,i)=><div key={i} className="attempt">
      <div className="row">
        <strong className={item.passed ? 'ok' : 'warn'}>{item.passed ? '通过' : '未通过'}</strong>
        <time>{new Date(item.date).toLocaleString('zh-CN',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})} · {timeLabel(item.duration)}</time>
      </div>
      {item.mistakes.length>0 && <small>重练 · {item.mistakes.join('、')}</small>}
      <ColdPractice mistakes={item.mistakes}/>
    </div>)}
    <GroundHistory log={study.log}/>
    {(study.log.data.total>0 || study.log.warning) && <button className="text" onClick={study.clearGround}>清除地面考核记录</button>}
    <GroundHistory log={study.radioLog} name="无线电"/>
    {(study.radioLog.data.total>0 || study.radioLog.warning) && <button className="text" onClick={study.clearRadio}>清除无线电考核记录</button>}
    <GroundHistory log={study.avionicsLog} name="航电"/>
    {(study.avionicsLog.data.total>0 || study.avionicsLog.warning) && <button className="text" onClick={study.clearAvionics}>清除航电考核记录</button>}
    <div className="row archive">
      <span>{warning ? '新记录仅本次有效' : '仅保存在当前浏览器'}</span>
      <button className="text" onClick={()=>choose('clear')}>清除记录</button>
    </div>
  </dialog>
}
