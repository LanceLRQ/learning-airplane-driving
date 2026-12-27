import { avionicsExams, type AvionicsLog, exams, radioExams, type GroundLog, type RadioLog } from './groundProgress'
import { coldPractice, paperPractice } from './courseRoutes'
import { timeLabel } from './timeLabel'

const papers={...exams,...radioExams,...avionicsExams}

export function ColdPractice({mistakes}:{mistakes:string[]}) {
  const link=coldPractice(mistakes)
  return link && <a className="practice-link" href={link.href}>{link.label}</a>
}

export function PaperPractice({paper,mistakes}:{paper:keyof typeof papers;mistakes?:string[]}) {
  const link=paperPractice(paper,mistakes)
  return <a className="practice-link" href={link.href}>{link.label}</a>
}

export function GroundHistory({log,name='地面'}:{log:GroundLog|RadioLog|AvionicsLog;name?:string}) {
  const {data,warning}=log
  return <>
    <h3>{name}考核 · {data.total} 次交卷 · {data.passed} 次通过</h3>
    {warning && <p role="status" className="warn">{warning}</p>}
    {data.attempts.map((item,i)=><div key={i} className="ac-test attempt">
      <strong>{papers[item.paper]} · {item.passed?'通过':'未通过'}</strong>
      <time>{new Date(item.date).toLocaleString('zh-CN',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})} · {timeLabel(item.duration)}</time>
      {!!item.mistakes.length && <p>{item.mistakes.join('、')}</p>}
      <PaperPractice paper={item.paper} mistakes={item.mistakes}/>
    </div>)}
  </>
}
