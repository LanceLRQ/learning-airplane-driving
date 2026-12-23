import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { changeSession, freshSession, readSession, saveSession, sessionKey } from './session'

const storage=new Map<string,string>()
beforeEach(()=>{
  storage.clear()
  vi.stubGlobal('localStorage',{
    getItem:(key:string)=>storage.get(key) ?? null,
    setItem:(key:string,value:string)=>storage.set(key,value)
  })
})
afterEach(()=>vi.unstubAllGlobals())

test('新一轮从冷舱首图开始，五次核对后进入小结',()=>{
  let s=freshSession()
  expect(s.night).toBe(false)
  expect(s.marks.map(m=>m.state)).toEqual(['todo','todo','todo','todo','todo'])
  for (let i=0;i<5;i++) {
    expect(s).toMatchObject({index:i,view:0,screen:'guide'})
    s=changeSession(s,{type:'done'})
  }
  expect(s.screen).toBe('summary')
  expect(s.marks.map(m=>m.state)).toEqual(['done','done','done','done','done'])
})

test('看图和跳段不打勾，记疑问停在原图，稍后核对保留疑问并切到下一段首图',()=>{
  const start=freshSession()
  const viewed=changeSession(start,{type:'view',index:1})
  expect(viewed).toEqual({...start,view:1})
  let s=changeSession(viewed,{type:'jump',index:2})
  expect(s).toEqual({...start,index:2})
  s=changeSession(s,{type:'view',index:2})
  const noted=changeSession(s,{type:'remember',issueId:'flow'})
  expect(noted).toMatchObject({screen:'guide',index:2,view:2})
  expect(noted.marks[2]).toEqual({state:'later',issueId:'flow'})
  expect(s.marks[2]).toEqual({state:'todo'})
  const next=changeSession(noted,{type:'later'})
  expect(next).toMatchObject({screen:'guide',index:3,view:0})
  expect(next.marks).toEqual([{state:'todo'},{state:'todo'},{state:'later',issueId:'flow'},{state:'todo'},{state:'todo'}])
})

test('提前小结后可连续换段，补练核对和稍后核对都直接回小结',()=>{
  let s=changeSession(freshSession(),{type:'summary'})
  expect(s.screen).toBe('summary')
  s=changeSession(s,{type:'jump',index:1})
  expect(s.screen).toBe('review')
  s=changeSession(s,{type:'jump',index:2})
  expect(s).toMatchObject({screen:'review',index:2})
  const later=changeSession(s,{type:'later'})
  expect(later.screen).toBe('summary')
  expect(later.marks[2]).toEqual({state:'later'})
  const done=changeSession(s,{type:'done'})
  expect(done.screen).toBe('summary')
  expect(done.marks[2]).toEqual({state:'done'})
})

test('核对和撤销清除本段疑问，撤销不推进',()=>{
  let s=changeSession(freshSession(),{type:'done'})
  s=changeSession(s,{type:'remember',issueId:'lamp'})
  s=changeSession(s,{type:'remember',issueId:'dark'})
  expect(s.marks[1]).toEqual({state:'later',issueId:'dark'})
  expect(changeSession(s,{type:'done'}).marks[1]).toEqual({state:'done'})
  const undo=changeSession(s,{type:'undo'})
  expect(undo.index).toBe(1)
  expect(undo.marks.slice(0,2)).toEqual([{state:'done'},{state:'todo'}])
})

test('末段选择稍后核对也到小结，重开仅保留夜读偏好',()=>{
  let s=changeSession(freshSession(),{type:'night'})
  s=changeSession(s,{type:'jump',index:4})
  s=changeSession(s,{type:'remember',issueId:'mfd'})
  s=changeSession(s,{type:'later'})
  expect(s.screen).toBe('summary')
  s=changeSession(s,{type:'reset'})
  expect(s).toEqual({...freshSession(),night:true})
  expect(changeSession(s,{type:'night'}).night).toBe(false)
})

test('同设备恢复复核段、图、疑问和夜读，重开不影响课堂和知识记录',()=>{
  const classroom='learning-airplane-driving:c172-g1000:v1', knowledge='learning-airplane-driving:knowledge:v1'
  storage.set(classroom,'课堂')
  storage.set(knowledge,'知识')
  expect(readSession()).toEqual({session:freshSession(),warning:''})
  let s=changeSession(freshSession(),{type:'done'})
  s=changeSession(s,{type:'summary'})
  s=changeSession(s,{type:'jump',index:3})
  s=changeSession(s,{type:'view',index:1})
  s=changeSession(s,{type:'remember',issueId:'low-oil'})
  s=changeSession(s,{type:'night'})
  expect(saveSession(s,freshSession())).toBe('')
  expect(readSession()).toEqual({session:s,warning:''})
  expect(saveSession(changeSession(s,{type:'reset'}),s)).toBe('')
  expect(readSession().session).toEqual({...freshSession(),night:true})
  expect(storage.get(classroom)).toBe('课堂')
  expect(storage.get(knowledge)).toBe('知识')
})

test('只恢复约定字段，忽略额外数据',()=>{
  const s={...freshSession(),night:true}
  storage.set(sessionKey,JSON.stringify({...s,extra:true,marks:s.marks.map(m=>({...m,other:1}))}))
  expect(readSession()).toEqual({session:s,warning:''})
})

test('拒绝损坏数据、越界位置、错误状态和不属于本段的疑问',()=>{
  const s=freshSession()
  const invalid=[{index:-1},{index:5},{index:0.5},{view:-1},{view:1.5},{index:3,view:2},
    {night:'false'},{screen:'other'},{marks:[]},{marks:{}},
    ...[null,{state:'other'},{state:'done',issueId:'brake'},{state:'later',issueId:'lamp'}]
      .map(mark=>({marks:[mark,...s.marks.slice(1)]}))]
  for (const raw of ['{','null',...invalid.map(data=>JSON.stringify({...s,...data}))]) {
    storage.set(sessionKey,raw)
    expect(readSession(),raw).toEqual({session:s,warning:expect.stringContaining('损坏')})
  }
  const next=changeSession(s,{type:'done'})
  expect(saveSession(next,s)).toBe('')
  expect(readSession().session).toEqual(next)
})

test('其他页面清档后，旧页即使回到相同进度也只在内存中核对',()=>{
  const start=freshSession()
  const done=changeSession(start,{type:'done'})
  expect(saveSession(done,start)).toBe('')
  storage.delete(sessionKey)
  const warning=saveSession(start,done)
  expect(warning).toContain('其他页面')
  expect(saveSession(done,start,warning)).toBe(warning)
  expect(storage.has(sessionKey)).toBe(false)
})

test('拒绝读写时仍能开始和核对，告知进度仅本次有效',()=>{
  const denied=()=>{ throw new Error('无权限') }
  vi.stubGlobal('localStorage',{getItem:denied,setItem:denied})
  const {session,warning}=readSession()
  expect(warning).toContain('仅本次有效')
  const next=changeSession(session,{type:'done'})
  expect(saveSession(next,session)).toContain('仅本次有效')
  expect(next.marks[0]).toEqual({state:'done'})
})
