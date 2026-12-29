import { chapters, type Chapter } from './basics'
import { storageUnavailable } from './progress'
import { questions, type KnowledgeQuestion } from './questions'

export const studyKey='learning-airplane-driving:knowledge:v1'
export type Practice=Chapter|'all'|'mistakes'
type Result={choice:number;attempts:number;at:number}
export type StudyBook={answers:Record<string,Result>;warning:string}
const known=new Set(questions.map(q=>q.id))

export function validAnswers(data:unknown):data is StudyBook['answers'] {
  if (!data || typeof data!=='object' || Array.isArray(data)) return false
  return Object.entries(data).every(([id,item])=>known.has(id) && item && typeof item==='object' &&
    Object.keys(item).length===3 && [0,1,2].includes(item.choice) &&
    Number.isSafeInteger(item.attempts) && item.attempts>0 && item.attempts<Number.MAX_SAFE_INTEGER &&
    Number.isSafeInteger(item.at) && item.at>=0 && item.at<=8.64e15)
}

export function readBook():StudyBook {
  let raw
  try {
    raw=localStorage.getItem(studyKey)
    const answers:unknown=raw===null?{}:JSON.parse(raw)
    if (validAnswers(answers)) return {answers,warning:''}
  } catch {
    if (raw===undefined) return {answers:{},warning:storageUnavailable}
  }
  return {answers:{},warning:'知识记录损坏，已保留原记录，新答案仅本次有效。'}
}

export function recordChoice(book:StudyBook,q:KnowledgeQuestion,choice:number):StudyBook {
  const result={choice,at:Date.now(),attempts:(book.answers[q.id]?.attempts ?? 0)+1}
  const answers={...book.answers,[q.id]:result}
  if (!validAnswers(answers)) return {...book,warning:'本题记录异常，未保存，原记录已保留。本页后续答案仅本次有效。'}
  if (book.warning) return {answers,warning:book.warning}
  // 另一个标签页可能已作答或清档。不能以过期的整本记录覆盖它。
  const old=readBook()
  if (old.warning) return {answers,warning:old.warning}
  if (JSON.stringify(old.answers)!==JSON.stringify(book.answers))
    return {answers,warning:'其他页面已更改知识记录。本页新答案仅本次有效，刷新可读取最新存档。'}
  try {
    localStorage.setItem(studyKey,JSON.stringify(answers))
    return {answers,warning:''}
  } catch {
    return {answers,warning:'知识记录保存失败，本页新答案仅本次有效。'}
  }
}

export function clearBook(book:StudyBook):StudyBook {
  try {
    localStorage.removeItem(studyKey)
    return {answers:{},warning:''}
  } catch {
    return {...book,warning:'知识记录未能清除，原记录已保留。本页新答案仅本次有效。'}
  }
}

export function measure(book:StudyBook,chapter?:Chapter) {
  const bank=chapter?questions.filter(q=>q.chapter===chapter):questions
  let answered=0,correct=0,attempts=0
  for(const q of bank) {
    const item=book.answers[q.id]
    if (!item) continue
    answered++
    attempts+=item.attempts
    if (item.choice===q.answer) correct++
  }
  return {total:bank.length,answered,correct,attempts,wrong:answered-correct}
}

export function deckFor(book:StudyBook,scope:Practice):KnowledgeQuestion[] {
  const {answers}=book
  const missed=(q:KnowledgeQuestion)=>!!answers[q.id] && answers[q.id].choice!==q.answer
  if (scope==='mistakes') return questions.filter(missed).sort((a,b)=>answers[b.id].at-answers[a.id].at)
  if (scope!=='all') return questions.filter(q=>q.chapter===scope)
  // 综合测验每章一题。先选错题，再选练习最少或最久没练的题。
  return chapters.map(chapter=>questions.filter(q=>q.chapter===chapter).sort((a,b)=>
    Number(missed(b))-Number(missed(a)) ||
    (answers[a.id]?.attempts ?? 0)-(answers[b.id]?.attempts ?? 0) ||
    (answers[a.id]?.at ?? 0)-(answers[b.id]?.at ?? 0))[0])
}

export function routePractice(hash:string):Practice|undefined {
  if (!hash.startsWith('#/quiz/')) return
  const id=hash.slice(7)
  return id==='all' || id==='mistakes'?id:chapters.find(chapter=>chapter===id)
}
