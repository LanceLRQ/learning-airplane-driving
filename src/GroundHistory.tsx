import { exams, radioExams, type GroundLog, type RadioLog } from './groundProgress'
import { timeLabel } from './timeLabel'

const papers={...exams,...radioExams}

export function GroundHistory({log,radio=false}:{log:GroundLog|RadioLog;radio?:boolean}) {
  const {data,warning}=log
  return <>
    <h3>{radio?'无线电':'地面'}考核 · {data.total} 次交卷 · {data.passed} 次通过</h3>
    {warning && <p role="status" className="warn">{warning}</p>}
    {data.attempts.map((item,i)=><div key={i} className="ac-test attempt">
      <strong>{papers[item.paper]} · {item.passed?'通过':'未通过'}</strong>
      <time>{new Date(item.date).toLocaleString('zh-CN',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})} · {timeLabel(item.duration)}</time>
      {!!item.mistakes.length && <p>{item.mistakes.join('、')}</p>}
    </div>)}
  </>
}
