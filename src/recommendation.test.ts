import { expect, test } from 'vitest'
import { assess, emptyChecks } from './assessment'
import { changeSession, freshSession } from './companion/session'
import { initialPanel } from './panelState'
import { addAttempt, emptyProgress } from './progress'
import { questions } from './questions'
import { suggestPractice } from './recommendation'

const data=emptyProgress()
const book={answers:{},warning:''}
const session=freshSession()
const failed=addAttempt(data,{date:30,passed:false,duration:40,mistakes:['旧检查项','供油与点火','滑油压力']})
const passed=addAttempt(failed,{date:50,passed:true,duration:90,mistakes:[]})
const missed={...book,answers:{'wing-view':{choice:0,attempts:1,at:20}}}

test('默认从基础开始，五段自核不能代替答题、带练或考核',()=>{
  const first=suggestPractice(data,book,session,'path')
  expect(first).toMatchObject({label:'学习飞机结构',href:'/#/basics/structure'})
  expect(first.reason).toContain('飞机')
  const done=session.marks.reduce(s=>changeSession(s,{type:'done'}),session)
  expect(suggestPractice(data,book,done,'path')).toEqual(first)
  expect(suggestPractice(data,book,done,'recap')).toEqual(first)
  expect(suggestPractice(data,book,session,'recap')).toMatchObject({href:'/#/courses/2'})
  expect(suggestPractice(data,book,session,'recap').label).toContain('预览')
})

test('伴学主动存疑优先，已通过的考核、未复练的题各自保留，撤销后回到原路线',()=>{
  const third=changeSession(session,{type:'jump',index:2})
  const marked=changeSession(third,{type:'remember',issueId:'rpm-drop'})
  const before=structuredClone({passed,marked,missed})
  for(const place of ['path','recap'] as const) {
    const result=suggestPractice(passed,missed,marked,place)
    expect(result.href).toBe('/#/courses/4')
    expect(result.reason).toContain('转速回零')
    const restored=changeSession(marked,{type:'undo'})
    expect(suggestPractice(passed,missed,restored,place).href).toBe('/#/quiz/mistakes')
  }
  expect({passed,marked,missed}).toEqual(before)
})

test('不同困惑指向合适的专题，普通稍后核对不视为答错',()=>{
  const later=changeSession(session,{type:'later'})
  expect(suggestPractice(data,book,later,'path')).toEqual(suggestPractice(data,book,session,'path'))
  for (const [index,issueId,hash] of [
    [0,'red','atlas/red'],[1,'dark','systems'],[2,'crank','systems/engine'],[4,'moved','g1000']
  ] as const) {
    const marked=changeSession({...later,index},{type:'remember',issueId})
    expect(suggestPractice(failed,missed,marked,'path').href).toBe('/companion/#'+hash)
    expect(suggestPractice(failed,missed,marked,'recap').href).toBe('#'+hash)
  }
})

test('较新的明确错项排在前面，最新考核通过后不再追推历史失败项目',()=>{
  expect(suggestPractice(failed,missed,session,'path')).toMatchObject({href:'/#/courses/4'})
  expect(suggestPractice(failed,missed,session,'path').reason).toContain('供油与点火')
  const recent={...book,answers:{...missed.answers,'tail-surface':{choice:1,attempts:2,at:40}}}
  expect(suggestPractice(failed,recent,session,'recap')).toMatchObject({href:'/#/quiz/mistakes',label:'复习 2 道错题'})
  expect(suggestPractice(passed,book,session,'path').href).toBe('/#/basics/structure')
  const unknown=addAttempt(data,{date:60,passed:false,duration:10,mistakes:['旧检查项']})
  expect(suggestPractice(unknown,book,session,'path')).toEqual(suggestPractice(data,book,session,'path'))
})

test('考核的每个正式检查项都能回到该项复盘指定的课程',()=>{
  const {findings}=assess(initialPanel('cold'),emptyChecks,{})
  expect(findings).toHaveLength(13)
  for (const {lesson,title} of findings) {
    const record=addAttempt(data,{date:50,passed:false,duration:30,mistakes:[title]})
    expect(suggestPractice(record,book,session,'path').href,title).toBe('/#/courses/'+lesson)
  }
})

test('完成知识题后接续带练，带练结束指向考核',()=>{
  const answers=Object.fromEntries(questions.map(q=>[q.id,{choice:q.answer,attempts:1,at:10}]))
  const complete={answers,warning:''}
  expect(suggestPractice(data,complete,session,'path').href).toBe('/#/courses/1')
  expect(suggestPractice({...data,completed:5},complete,session,'path').href).toBe('/#/courses/exam')
})
