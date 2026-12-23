import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { readSession, type Session } from './companion/session'
import { readProgress, type Progress } from './progress'
import { suggestPractice } from './recommendation'
import { readBook, type StudyBook } from './studyBook'

type Source={data:Progress;book:StudyBook}|{session:Session}

export default function NextPractice(source:Source) {
  // 只在打开路线或小结时读另一侧的存档，当前页未持久化的进度以传入值为准。
  const [saved]=useState(()=>'session' in source ?
    {...source,data:readProgress().data,book:readBook()}:{...source,session:readSession().session})
  const [skipped,skip]=useState(false)
  if (skipped) return null

  const {session,data,book}={...saved,...source}
  const recap='session' in source
  const {reason,href,label}=suggestPractice(data,book,session,recap?'recap':'path')
  return <div className="next-practice" role="region" aria-label="下一步建议">
    <p>{reason}</p>
    <div>
      <a className={recap?'course-link':'ac-action'} href={href} aria-label={'下一步，'+label}>
        {label}<ArrowRight/>
      </a>
      <button onClick={()=>skip(true)}>跳过建议</button>
    </div>
  </div>
}
