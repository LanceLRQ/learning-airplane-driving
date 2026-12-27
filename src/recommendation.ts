import { basics, chapters } from './basics'
import { courseStatus, lessonByFinding, lessonTitles, recommended, type Lesson } from './courses'
import { reviewLesson, segments } from './companion/course'
import { pendingIndex, type Session } from './companion/session'
import { issueTopic } from './companion/topics'
import type { Progress } from './progress'
import { deckFor, measure, type StudyBook } from './studyBook'

export function suggestPractice(data:Progress,book:StudyBook,session:Session,place:'path'|'recap') {
  function course(lesson:Lesson,reason:string) {
    const verb=courseStatus(data,lesson)==='locked'?'预览':'回看'
    return {reason,href:'/#/courses/'+lesson,label:verb+'第 '+lesson+' 课 · '+lessonTitles[lesson]}
  }

  const recap=place==='recap'
  const index=pendingIndex(session)
  const segment=segments[index]
  const issue=segment?.issues.find(item=>item.id===session.marks[index].issueId)
  if (issue) {
    const lesson=reviewLesson(segment,issue.id)
    if (issue.id==='rpm-drop') return course(lesson,'你记下了「松手后转速回零」。先分清起动机带转和发动机自行运转。')
    const reason=issue.id==='variant'?'先回选机页核对默认 172 Skyhawk (G1000)，再对照座舱。':
      recap?issue.explain:'上次伴学，你记下了「'+issue.symptom+'」。'
    const topic=issueTopic(issue.id)
    if (topic) return {reason,href:(recap?'':'/companion/')+topic.hash,label:topic.label}
    return course(lesson,reason)
  }

  const attempt=data.attempts[0]
  const finding=attempt && !attempt.passed && attempt.mistakes.find(title=>lessonByFinding.has(title))
  const missed=deckFor(book,'mistakes')
  const first=missed[0]
  if (finding && (!first || attempt.date>=book.answers[first.id].at))
    return course(lessonByFinding.get(finding)!,'最近一次独立考核还需复习「'+finding+'」。')
  if (first) return {
    href:'/#/quiz/mistakes',label:'复习 '+missed.length+' 道错题',
    reason:'最近的错题来自「'+basics[first.chapter].title+'」。可以先回顾原理，再做一道同类题。'
  }

  if (recap && segment) return course(segment.lesson,'「'+segment.name+'」还没核对，可以先看看这段在座舱里的操作。')
  const next=chapters.find(c=>{const stats=measure(book,c);return stats.correct<stats.total})
  if (next) return {
    href:'/#/basics/'+next,label:'学习'+basics[next].title,
    reason:next==='structure'?'从飞机外形开始，先分清机翼和尾翼。':'按基础课顺序，下一节待练的是「'+basics[next].title+'」。'
  }
  const target=recommended(data)
  return {
    href:'/#/courses/'+target,
    label:target==='exam'?'进入独立考核':data.completed?'继续带练 · 第 '+target+' 课':'开始座舱带练',
    reason:target==='exam'?'座舱五课都已完成，试着关掉提示独立启动。':'基础题都已答对，回到驾驶位练习「'+lessonTitles[target]+'」。'
  }
}
