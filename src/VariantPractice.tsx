import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowUpRight, BookOpen, CircleCheck, CircleX, RotateCcw, X } from 'lucide-react'
import type { KnowledgeQuestion } from './questions'
import { variants } from './variants'

export default function VariantPractice({original}:{original:KnowledgeQuestion}) {
  const modal=useRef<HTMLDialogElement>(null)
  const answers=useRef<HTMLDivElement>(null)
  const result=useRef<HTMLDivElement>(null)
  const [choice,choose]=useState<number>()
  const q=variants[original.id]

  useLayoutEffect(()=>{
    if (!modal.current?.open) return
    if (choice===undefined) answers.current?.querySelector('button')?.focus()
    else {
      result.current?.focus({preventScroll:true})
      result.current?.scrollIntoView({block:'nearest'})
    }
  },[choice])

  return <>
    <button className="variant-open" onClick={()=>{
      modal.current?.showModal()
      modal.current?.scrollTo(0,0)
    }}><BookOpen/>回顾原理，练一道同类题<ArrowUpRight/></button>
    <dialog className="ac-popup variant" aria-label="同类题自测" ref={modal} onClose={()=>choose(undefined)}>
      <div className="ac-heading">
        <h2>回顾原理</h2>
        <button aria-label="关闭同类题" onClick={()=>modal.current?.close()}><X/></button>
      </div>
      <p>{original.why}</p>
      <a href={'#/basics/'+original.chapter} target="_blank" rel="noreferrer">回看图解<ArrowUpRight/></a>
      <div className="quiz-kicker">同类题自测 · 不计分</div>
      <h3>{q.prompt}</h3>
      <div className="answers" ref={answers}>
        {q.choices.map((text,i)=>{
          const right=choice!==undefined && i===q.answer
          return <button key={text} disabled={choice!==undefined}
            className={right?'is-right':choice===i?'is-miss':''} onClick={()=>choose(i)}>
            <span aria-hidden="true">{'ABC'[i]}</span>{text}
            {right?<CircleCheck/>:i===choice?<CircleX/>:null}
          </button>
        })}
      </div>
      <div role="status" tabIndex={-1} ref={result}>
        {choice!==undefined && <p><strong>{choice===q.answer?'答对了':'再想一想'}</strong>{q.why}</p>}
      </div>
      <div className="quiz-footer">
        {choice!==undefined && <button onClick={()=>choose(undefined)}><RotateCcw/>再试一次</button>}
        <button className="ac-action" onClick={()=>modal.current?.close()}>回到原题</button>
      </div>
    </dialog>
  </>
}
