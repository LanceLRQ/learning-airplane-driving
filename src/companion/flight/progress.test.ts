import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { readFlight, saveFlight, type FlightProgress } from './progress'

const storage=new Map<string,string>()
const key='learning-airplane-driving:companion:c172-g1000:flight:taxi:v1'
const start:FlightProgress={mode:'brief',issue:'',night:false}
const review:FlightProgress={mode:'review',issue:'brake-drag',night:true}
beforeEach(()=>{
  storage.clear()
  vi.stubGlobal('localStorage',{
    getItem:(key:string)=>storage.get(key) ?? null,
    setItem:(key:string,value:string)=>storage.set(key,value)
  })
})
afterEach(()=>vi.unstubAllGlobals())

test('每课独立保存进度、疑问和夜读，不写入冷舱或考核记录',()=>{
  expect(readFlight('taxi')).toEqual({progress:start,warning:''})
  expect(saveFlight('taxi',review,start)).toBe('')
  expect(readFlight('setup').progress).toEqual(start)
  const done:FlightProgress={...start,mode:'done'}
  expect(saveFlight('setup',done,start)).toBe('')
  expect(readFlight('taxi')).toEqual({progress:review,warning:''})
  expect(readFlight('setup').progress).toEqual(done)
  expect([...storage.keys()]).toEqual([key,'learning-airplane-driving:companion:c172-g1000:flight:setup:v1'])
})

test('坏档回到课前，允许下一次练习正常保存',()=>{
  const invalid=[{mode:'unknown'},{issue:1},{issue:'两个字'},{issue:'bad id'},{issue:'x'.repeat(80)},{night:0}]
  for (const raw of ['{','null',...invalid.map(data=>JSON.stringify({...review,...data}))]) {
    storage.set(key,raw)
    expect(readFlight('taxi'),raw).toEqual({progress:start,warning:expect.stringContaining('损坏')})
  }
  const {progress,warning}=readFlight('taxi')
  const practice:FlightProgress={...start,mode:'practice'}
  expect(saveFlight('taxi',practice,progress,warning)).toBe('')
  expect(readFlight('taxi')).toEqual({progress:practice,warning:''})
})

test('旧页不能覆盖其他页面的进度，即使随后回到相同状态',()=>{
  expect(saveFlight('taxi',review,start)).toBe('')
  const warning=saveFlight('taxi',review,start)
  expect(warning).toContain('其他页面')
  expect(saveFlight('taxi',start,review,warning)).toBe(warning)
  expect(readFlight('taxi').progress).toEqual(review)
  storage.delete(key)
  expect(saveFlight('taxi',start,review)).toContain('其他页面')
  expect(storage.has(key)).toBe(false)
})

test('拒绝读取或拒绝保存时提醒新进度仅本次有效',()=>{
  const denied=()=>{ throw new Error('拒绝访问') }
  vi.stubGlobal('localStorage',{getItem:denied,setItem:denied})
  const {progress,warning}=readFlight('taxi')
  expect(progress).toEqual(start)
  expect(warning).toContain('仅本次有效')
  vi.stubGlobal('localStorage',{getItem:()=>null,setItem:denied})
  expect(saveFlight('taxi',review,start)).toContain('仅本次有效')
})

test('综合飞行可留多个分段标记，修改其他标记也能触发旧页保护',()=>{
  const marks:FlightProgress={...review,issue:'takeoff',others:['taxi','setup']}
  expect(saveFlight('mission',marks,start)).toBe('')
  expect(readFlight('mission').progress).toEqual(marks)
  const latest={...marks,others:['briefing']}
  expect(saveFlight('mission',latest,marks)).toBe('')
  expect(saveFlight('mission',start,marks)).toContain('其他页面')
  expect(readFlight('mission').progress).toEqual(latest)
  expect(readFlight('taxi').progress).toEqual(start)
})

test('多段标记只属于综合飞行，非法、重复和跨课标识不能冒充已核对',()=>{
  const missionKey=key.replace(':taxi:',':mission:')
  const done:FlightProgress={...start,mode:'done',issue:'taxi',others:['takeoff']}
  storage.set(key,JSON.stringify(done))
  expect(readFlight('taxi').warning).toContain('损坏')
  for (const others of ['setup',null,[false],[''],['taxi'],['setup','setup'],['not valid']]) {
    storage.set(missionKey,JSON.stringify({...done,others}))
    expect(readFlight('mission')).toEqual({progress:start,warning:expect.stringContaining('损坏')})
  }
  storage.set(missionKey,JSON.stringify({...done,issue:''}))
  expect(readFlight('mission').warning).toContain('损坏')
})
