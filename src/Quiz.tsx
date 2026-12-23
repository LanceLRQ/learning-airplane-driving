import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, BookOpen, Check, CircleCheck, CircleX, RotateCcw } from 'lucide-react'
import { basics, chapters } from './basics'
import { deckFor, recordChoice, type Practice, type StudyBook } from './studyBook'
import VariantPractice from './VariantPractice'

type Props={scope:Practice;book:StudyBook;setBook:(book:StudyBook)=>void}

function roundFor(book:StudyBook,scope:Practice) {
  return deckFor(book,scope).map(q=>{
    const order=[0,1,2]
    // 保存题库的选项序号，显示时重新排列，避免按位置记答案。
    for (let i=order.length-1;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1))
      const old=order[i]
      order[i]=order[j]
      order[j]=old
    }
    return {q,order}
  })
}

export function Quiz({scope,book,setBook}:Props) {
  const [round,setRound]=useState(()=>roundFor(book,scope))
  const [picks,savePicks]=useState<number[]>([])
  const [i,jump]=useState(0)
  const [choice,select]=useState<number>()
  const current=round[i]
  const score=round.filter(({q},n)=>picks[n]===q.answer).length
  const size=round.length
  const answered=picks.length>i
  const topic=scope==='all'||scope==='mistakes'?undefined:scope
  const title=topic?basics[topic].title+' · 随堂练习':scope==='mistakes'?'错题复练':'综合测验'
  const next=topic && chapters[chapters.indexOf(topic)+1]
  const heading=useRef<HTMLHeadingElement>(null)
  const forward=useRef<HTMLButtonElement>(null)
  useLayoutEffect(()=>{
    if (answered) forward.current?.focus()
    else {
      heading.current?.focus({preventScroll:true})
      window.scrollTo(0,0)
    }
  },[i,answered,round])

  function submit() {
    if (choice===undefined || answered) return
    setBook(recordChoice(book,current.q,choice))
    savePicks([...picks,choice])
  }
  function retry(what:Practice) {
    setRound(roundFor(book,what))
    savePicks([])
    jump(0)
    select(undefined)
  }

  return <div className="quiz-page">
    <div className="quiz-wrap">
      <div className="quiz-bar">
        <a href="#/path"><ArrowLeft/>返回学习路线</a>
        <span>{title}</span>
      </div>
      {current?<div className="quiz-sheet">
        <div className="row">
          <span className="quiz-kicker">{basics[current.q.chapter].title}</span>
          <span>第 {i+1} / {size} 题</span>
        </div>
        <div className="quiz-progress" aria-hidden="true">
          {round.map(({q},n)=><i key={q.id} className={n<picks.length?
            picks[n]===q.answer?'book-ok':'book-retry':n===i?'quiz-current':''}/>)}
        </div>
        <h1 ref={heading} tabIndex={-1} id="prompt">{current.q.prompt}</h1>
        {scope==='mistakes' && !answered && <VariantPractice key={current.q.id} original={current.q}/>}
        <form onSubmit={e=>{e.preventDefault();submit()}}>
          <div role="radiogroup" aria-labelledby="prompt" className="answers">
            {current.order.map((value,k)=>{
              const right=value===current.q.answer
              const selected=value===choice
              const state=answered?right?'is-right':selected?'is-miss':'':selected?'is-choice':''
              return <label key={value} className={state}>
                <input type="radio" name="answer" disabled={answered} checked={selected}
                  onChange={()=>select(value)} aria-label={current.q.choices[value]}/>
                <span>{'ABC'[k]}</span><b>{current.q.choices[value]}</b>
                {answered && right ? <em><CircleCheck/>正确答案</em>:
                  answered && selected ? <em><CircleX/>你的答案</em>:selected?<Check/>:null}
              </label>
            })}
          </div>
          {!answered && <div className="quiz-footer">
            <span>{book.warning?'本页新答案仅本次有效':'每题提交后保存作答'}</span>
            <button type="submit" className="ac-action" disabled={choice===undefined}>提交答案<ArrowRight/></button>
          </div>}
        </form>
        {answered && <>
          <div className="quiz-review" role="status">
            <h2>{choice===current.q.answer?'回答正确':'已加入错题'}</h2>
            <p>{current.q.why}</p>
          </div>
          <div className="quiz-footer">
            <a href={'#/basics/'+current.q.chapter} target="_blank" rel="noreferrer" aria-label="在新标签页回看图解"><BookOpen/>回看图解</a>
            <button ref={forward} className="ac-action" onClick={()=>{select(undefined);jump(i+1)}}>
              {i===size-1?'查看结果':'下一题'}<ArrowRight/>
            </button>
          </div>
        </>}
      </div>:<div className="quiz-sheet quiz-result">
        <span className="quiz-kicker">{size?'本轮结果':'错题复练'}</span>
        <h1 ref={heading} tabIndex={-1}>{size?'答对 '+score+' / '+size+' 题':'暂无待复习的题目'}</h1>
        {size>0 && <>
          {round.map(({q},n)=><details className="answer-review" key={q.id}>
            <summary>
              {picks[n]===q.answer?<CircleCheck className="book-ok" aria-label="答对"/>:
                <CircleX className="book-retry" aria-label="答错"/>}
              {q.prompt}
            </summary>
            <div>
              <p>你的答案 · {q.choices[picks[n]]}</p>
              {picks[n]!==q.answer && <p>正确答案 · {q.choices[q.answer]}</p>}
              <p>{q.why}</p><a href={'#/basics/'+q.chapter}>回看{basics[q.chapter].title}<ArrowRight/></a>
            </div>
          </details>)}
        </>}
        <div className="quiz-result-links">
          {score<size && (scope==='mistakes'?
            <button className="ac-action" onClick={()=>retry('mistakes')}><RotateCcw/>重练错题</button>:
            <a href="#/quiz/mistakes" className="ac-action">复练全部错题<ArrowRight/></a>)}
          {size>0 && scope!=='mistakes' && <button className="ac-outline" onClick={()=>retry(scope)}><RotateCcw/>再练一次</button>}
          {next && <a href={'#/basics/'+next} className={score<size?'ac-outline':'ac-action'}>下一课 · {basics[next].title}<ArrowRight/></a>}
          {!next && <a className={score<size?'ac-outline':'ac-action'} href={topic?'#/courses':'#/path'}>{topic?'进入座舱课程':'查看学习路线'}<ArrowRight/></a>}
        </div>
      </div>}
    </div>
  </div>
}
