import { beforeEach, expect, test, vi } from 'vitest'
import { beginGraduation, readGraduation, recordGraduation } from './graduation'

beforeEach(()=>{
  const data=new Map<string,string>()
  vi.stubGlobal('localStorage',{getItem:(key:string)=>data.get(key)??null,setItem:(key:string,value:string)=>data.set(key,value)})
})

test('分项只认开始后同机型同原题的独立交卷，三段通过后换卷重考',()=>{
  recordGraduation('a320','ground-A','solo',true)
  beginGraduation('a320')
  recordGraduation('737','ground-A','solo',true)
  recordGraduation('a320','ground-B','solo',true)
  recordGraduation('a320','ground-A','guided',true)
  recordGraduation('a320','ground-A','retry',true)
  expect(readGraduation('a320').passed).toBe(0)
  recordGraduation('a320','ground-A','solo',false,'尚未读回')
  expect(readGraduation('a320').sections[0].result?.detail).toBe('尚未读回')
  for(const id of ['ground-A','avionics-A','modes-A']) recordGraduation('a320',id,'solo',true)
  expect(readGraduation('a320').complete).toBe(true)
  beginGraduation('a320')
  expect(readGraduation('a320')).toMatchObject({passed:0,variant:'B',complete:false})
  expect(readGraduation('737').started).toBeUndefined()
})

test('C172 冷舱、航电、关车和综合均须交卷，通过项保留到整套重考',()=>{
  beginGraduation('c172')
  for(const id of ['cold','cdiA','stop','turnaround']) recordGraduation('c172',id,'independent',true)
  recordGraduation('c172','turnaround','independent',false,'另一次练习')
  expect(readGraduation('c172')).toMatchObject({passed:4,complete:true})
  beginGraduation('c172')
  expect(readGraduation('c172').sections.map(s=>s.paper)).toEqual(['cold','cdiB','stop','turnaround'])
})

test('损坏或拒存时可打开或在当前页面重做，刷新提示表明限制',()=>{
  localStorage.setItem('learning-airplane-driving:graduation:v1:737','{}')
  expect(readGraduation('737').warning).toContain('损坏')
  vi.stubGlobal('localStorage',{getItem(){throw Error()},setItem(){throw Error()}})
  beginGraduation('737')
  recordGraduation('737','modes-A','solo',true)
  expect(readGraduation('737')).toMatchObject({passed:1,warning:expect.stringContaining('刷新')})
})

test('综合卷只接收真实交卷事件，单独回放空序列、带练或恢复补练不能生成毕业回执',async()=>{
  const {submitAttempt}=await import('./integrationHistory')
  beginGraduation('c172')
  submitAttempt('turnaround',[])
  expect(readGraduation('c172').sections.at(-1)?.result).toBeUndefined()
  submitAttempt('turnaround',[{at:0,input:{type:'guide'}},{at:0,input:{type:'submit'}}])
  expect(readGraduation('c172').sections.at(-1)?.result).toBeUndefined()
  submitAttempt('turnaround',[{at:0,input:{type:'submit'}}])
  expect(readGraduation('c172').sections.at(-1)?.result).toMatchObject({passed:false})
})
