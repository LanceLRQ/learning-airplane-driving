import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { chapters } from './basics'
import { questions } from './questions'
import { clearBook, deckFor, measure, readBook, recordChoice, studyKey } from './studyBook'

const q=questions[0], wrong=(q.answer+1)%3
const storage=new Map<string,string>()

beforeEach(()=>{
  storage.clear()
  vi.stubGlobal('localStorage',{
    getItem:(key:string)=>storage.get(key) ?? null,
    setItem:(key:string,value:string)=>storage.set(key,value),
    removeItem:(key:string)=>storage.delete(key)
  })
})
afterEach(()=>vi.unstubAllGlobals())

test('练习按题号统计最近一次，不累加熟练度；答对移出，答错再进入',()=>{
  let book=readBook()
  expect(deckFor(book,'mistakes')).toEqual([])
  book=recordChoice(book,q,wrong)
  expect(deckFor(readBook(),'mistakes')).toEqual([q])
  expect(measure(book)).toMatchObject({correct:0,answered:1,attempts:1})
  book=recordChoice(book,q,q.answer)
  book=recordChoice(book,q,q.answer)
  expect(measure(book)).toMatchObject({correct:1,answered:1,attempts:3})
  expect(measure(book,q.chapter).correct).toBe(1)
  expect(deckFor(book,'mistakes')).toEqual([])
  expect(deckFor(recordChoice(book,q,wrong),'mistakes')).toEqual([q])
})

test('每节三题，综合测验每章一题，优先错题，其余轮换未练题',()=>{
  let book=readBook()
  for (const c of chapters) expect(deckFor(book,c)).toHaveLength(3)
  const first=deckFor(book,'all')
  expect(first.map(item=>item.chapter)).toEqual(chapters)
  const seen=new Set<string>()
  for(let i=0;i<3;i++){
    for(const item of deckFor(book,'all')) {
      seen.add(item.id)
      book=recordChoice(book,item,item.answer)
    }
  }
  expect(seen.size).toBe(30)
  expect(measure(book).correct).toBe(30)
  book=recordChoice(book,q,wrong)
  expect(deckFor(book,'all')).toContain(q)
})

test('知识答题不写入驾驶数据，清除也仅影响自己',()=>{
  const old='learning-airplane-driving:c172-g1000:v1'
  storage.set(old,'原始记录')
  const book=recordChoice(readBook(),q,wrong)
  expect(readBook()).toEqual(book)
  expect(clearBook(book)).toEqual({answers:{},warning:''})
  expect(storage.has(studyKey)).toBe(false)
  expect(storage.get(old)).toBe('原始记录')
})

test.each(['null','[]','{','{"unknown":{}}','{"__proto__":{}}',
  JSON.stringify({[q.id]:{attempts:1,choice:3,at:1}}),
  JSON.stringify({[q.id]:{attempts:0,choice:1,at:1}}),
  JSON.stringify({[q.id]:{attempts:1,choice:1,at:1e17}})])('损坏记录保留原文，本页仍可答题 %s',raw=>{
  storage.set(studyKey,raw)
  const book=recordChoice(readBook(),q,wrong)
  expect(book.warning).toContain('损坏')
  expect(measure(book).answered).toBe(1)
  expect(storage.get(studyKey)).toBe(raw)
})

test('拒绝读、写或删除时，说明风险并保留本页结果',()=>{
  const fail=()=>{throw Error('无权限')}
  vi.stubGlobal('localStorage',{getItem:fail,removeItem:fail})
  expect(readBook().warning).toContain('不可用')
  vi.stubGlobal('localStorage',{getItem:()=>null,setItem:fail,removeItem:fail})
  const book=recordChoice(readBook(),q,q.answer)
  expect(book.warning).toContain('保存失败')
  expect(measure(book).correct).toBe(1)
  const keep=clearBook(book)
  expect(keep.warning).toContain('未能清除')
  expect(keep.answers).toEqual(book.answers)
})

test('旧页不能覆盖另一页新答案，也不能把已清除的历史写回',()=>{
  const empty=readBook()
  const recent=recordChoice(empty,q,q.answer)
  const stale=recordChoice(empty,q,wrong)
  expect(stale.warning).toContain('其他页面')
  expect(readBook()).toEqual(recent)
  clearBook(recent)
  expect(recordChoice(recent,questions[1],wrong).warning).toContain('其他页面')
  expect(storage.has(studyKey)).toBe(false)
})

test.each([[1,3],[Number.MAX_SAFE_INTEGER-1,q.answer]])('异常候选结果不覆盖可读记录（已答 %i 次，选项 %i）',(attempts,choice)=>{
  const raw=JSON.stringify({[q.id]:{choice:q.answer,attempts,at:1}})
  storage.set(studyKey,raw)
  const old=readBook()
  expect(old.warning).toBe('')
  const result=recordChoice(old,q,choice)
  expect(result.answers).toEqual(old.answers)
  expect(result.warning).toContain('未保存')
  expect(storage.get(studyKey)).toBe(raw)
})
