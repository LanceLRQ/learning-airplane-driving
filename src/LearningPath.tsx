import { graduationHash, graduationRoute } from './graduation'
import GraduationPage from './GraduationPage'
import { useRef, useState } from 'react'
import { ArrowRight, BookOpen, ChevronRight, CircleCheck, ClipboardCheck, ListChecks, RotateCcw, TabletSmartphone, Trash2 } from 'lucide-react'
import { basics, chapters } from './basics'
import { lessons, lessonTitles, recommended } from './courses'
import { questions } from './questions'
import { clearBook, measure, routePractice, type StudyBook } from './studyBook'
import { Quiz } from './Quiz'
import NextPractice from './NextPractice'
import AbilityMapPanel from './AbilityMapPanel'
import type { CurrentC172 } from './abilityMap'
import { aircraftNames, readAircraft, selectAircraft, type Aircraft } from './homeStudy'
import './learningPath.css'

type Props=CurrentC172 & {hash:string;book:StudyBook;setBook:(book:StudyBook)=>void}

function Mastery({book}:{book:StudyBook}) {
  const {total,correct,answered,attempts,wrong}=measure(book)
  return <div className="mastery">
    <h2>知识熟练度</h2>
    <svg viewBox="0 0 320 177" role="img" aria-label={total+' 题中最近答对 '+correct+' 题，待复习 '+wrong+' 题'}>
      <path d="M50 145A110 110 0 0 1 270 145" fill="none" stroke="#303b48" strokeWidth="17" pathLength="100"/>
      {Array.from({length:total},(_,i)=><g key={i} transform={'rotate('+(i+.5)*180/total+' 160 145)'}>
        <path d="M41 145H59" strokeWidth="8" stroke={i<correct?'#6cd5b3':i<answered?'#ffc16b':'#435163'}/>
        <path d={i%5===0?'M24 145H34':'M30 145H34'} stroke="#9eabba"/>
      </g>)}
      <g textAnchor="middle">
        <text x="160" y="117" fill="#f4f7fb" fontSize="41" fontWeight="550">{Math.round(100*correct/total)}%</text>
        <text x="160" y="144" fill="#bdc8d6" fontSize="15">最近答对 {correct} / {total} 题</text>
      </g>
    </svg>
    <dl className="mastery-totals">
      <div><dt>累计作答</dt><dd>{attempts} 次</dd></div>
      <div><dt>未练习</dt><dd>{total-answered} 题</dd></div>
      <div><dt>待复习</dt><dd>{wrong} 题</dd></div>
    </dl>
    <p>每题只计最近一次答案，未练习的题目计入总数。</p>
    <a className="ac-action" href="#/quiz/all"><ClipboardCheck/>综合测验 · {chapters.length} 题</a>
    {wrong>0 && <a className="ac-outline" href="#/quiz/mistakes"><RotateCcw/>错题复练 · {wrong} 题</a>}
  </div>
}

function BookHistory({book,setBook}:Pick<Props,'book'|'setBook'>) {
  const modal=useRef<HTMLDialogElement>(null)
  const history=questions.filter(q=>book.answers[q.id]).sort((a,b)=>book.answers[b.id].at-book.answers[a.id].at)
  return <div className="book-history">
    <div className="row">
      <h2>答题记录</h2>
      {(history.length>0 || book.warning) && <button onClick={()=>modal.current?.showModal()}><Trash2/>清除知识记录</button>}
    </div>
    {!history.length && <p>提交第一题后，这里会保留每道题最近一次的回答。</p>}
    <div className="book-list">{history.map(q=>{
      const item=book.answers[q.id], correct=item.choice===q.answer
      return <details key={q.id}>
        <summary>
          <span className={correct?'book-ok':'book-retry'}>{correct?'答对':'待复习'}</span>
          <span>{basics[q.chapter].title}<small>{q.prompt}</small></span><ChevronRight/>
        </summary>
        <div>
          <p>{q.prompt}</p>
          <p>你的答案 · {q.choices[item.choice]}</p>
          {!correct && <p>正确答案 · {q.choices[q.answer]}</p>}
          <p>{q.why}</p>
          <time>{new Date(item.at).toLocaleString('zh-CN')} · 累计 {item.attempts} 次</time>
          <a href={'#/basics/'+q.chapter}>回看图解<ArrowRight/></a>
        </div>
      </details>
    })}</div>
    <dialog className="ac-popup" aria-label="清除知识记录" ref={modal}>
      <h2>清除知识记录？</h2>
      <p>此浏览器内的基础课答题记录、熟练度和错题将全部清除。C172 座舱课程、考核记录和偏好会保留。</p>
      <div className="ac-actions">
        <button className="ac-outline" onClick={()=>modal.current?.close()}>取消</button>
        <button className="ac-action" onClick={()=>{setBook(clearBook(book));modal.current?.close()}}>确认清除</button>
      </div>
    </dialog>
  </div>
}

export default function LearningPath({hash,data,book,setBook,...logs}:Props) {
  const [aircraft,setAircraft]=useState(readAircraft)
  const graduate=graduationRoute(hash)
  if(graduate) return <GraduationPage aircraft={graduate} data={data} book={book} {...logs}/>
  const scope=routePractice(hash)
  if (scope) return <Quiz scope={scope} book={book} setBook={setBook}/>
  const current=recommended(data)
  const topics=chapters.map(c=>({c,...measure(book,c)}))
  const remaining=topics.filter(topic=>topic.correct<topic.total)
  return <div className="learning-page">
    <div className="route-hero">
      <img src={aircraft==='c172'?'/academy/night-close.webp':'/academy/'+aircraft+'.webp'} alt=""/>
      <div className="ac-wrap">
        <h1>学习路线</h1>
        <fieldset className="ac-aircraft-switch" aria-label="学习机型">
          {(['c172','a320','737'] as const).map(id=><label key={id}>
            <input type="radio" name="path-aircraft" checked={aircraft===id} onChange={()=>{selectAircraft(id);setAircraft(id)}}/>
            {aircraftNames[id]}
          </label>)}
        </fieldset>
        <a className="grad-entry" href={graduationHash(aircraft)}>复习与毕业考核<ChevronRight/></a>
        {aircraft==='c172'?<NextPractice data={data} book={book}/>:
          <a className="ac-outline" href={'/companion/#'+aircraft}><TabletSmartphone/>{aircraftNames[aircraft]} 游戏伴学</a>}
      </div>
    </div>
    <AbilityMapPanel key={aircraft} aircraft={aircraft} data={data} {...logs}/>
    <div className="ac-wrap route-columns">
      <div className="route-stages">
        <div className="route-stage">
          <span className="stage-number">01</span>
          <div className="row"><h2>航空基础</h2><span>掌握 {topics.length-remaining.length} / {chapters.length} 节</span></div>
          <div className="chapter-list">
            {topics.map((m,i)=>{
              const c=m.c,name=basics[c].title
              return <div className="route-chapter" key={c}>
                <a href={'#/basics/'+c} aria-label={'学习'+name}>
                  <span>{String(i+1).padStart(2,'0')}</span>{name}
                </a>
                <a href={'#/quiz/'+c} aria-label={'练习'+name+'，答对 '+m.correct+' / '+m.total+' 题'}>
                  <span className="chapter-meter" aria-hidden="true">
                    {Array.from({length:m.total},(_,j)=><i className={j<m.correct?'book-ok':j<m.answered?'book-retry':''} key={j}/>)}
                  </span>
                  {m.correct===m.total?<CircleCheck/>:m.answered?'再练':'练习'}<ChevronRight/>
                </a>
              </div>
            })}
          </div>
        </div>
        {aircraft==='c172' && <><div className="route-stage">
          <span className="stage-number">02</span>
          <div className="row"><h2>C172 座舱带练</h2><span>完成 {data.completed} / {lessons.length} 课</span></div>
          <a className="route-destination" href={'#/courses/'+(current==='exam'?5:current)}>
            <BookOpen/>
            <span>{current==='exam'?'已完成五课，可回顾启动后检查':lessonTitles[current]}</span>
            <span>课程中心</span><ChevronRight/>
          </a>
          <a className="route-destination" href="/companion/" aria-label="游戏伴学">
            <TabletSmartphone/><span>游戏伴学</span><span>在 MSFS 2024 中练习</span><ChevronRight/>
          </a>
          <a className="route-destination" href="/companion/#flight" aria-label="飞行任务">
            <ListChecks/><span>飞行任务</span><span>分段练习与本场起落</span><ChevronRight/>
          </a>
        </div>
        <div className="route-stage">
          <span className="stage-number">03</span>
          <div className="row"><h2>独立考核</h2><span>通过 {data.passed} / {data.total} 次</span></div>
          <a className="route-destination" href="#/courses/exam">
            <ListChecks/><span>冷舱启动与仪表判读</span><span>考核说明</span><ChevronRight/>
          </a>
        </div></>}
      </div>
      <div className="route-records">
        <Mastery book={book}/>
        <BookHistory book={book} setBook={setBook}/>
      </div>
    </div>
  </div>
}
