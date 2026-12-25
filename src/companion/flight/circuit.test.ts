import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { circuit } from './circuit'
import { changeResult, circuitStatus, initialCircuit, type CircuitProgress } from './circuitModel'
import { lessonGroups } from './lessons'
import { readFlight, readLesson, saveFlight, type FlightProgress } from './progress'

const key='learning-airplane-driving:companion:c172-g1000:flight:circuit:v1'
const missionKey=key.replace(':circuit:',':mission:')
const storage=new Map<string,string>()
const start:FlightProgress={mode:'brief',issue:'',night:false,circuit:initialCircuit}
const again:CircuitProgress={result:'again',reason:'ordered',shutdown:'yes'}
const review:FlightProgress={mode:'review',issue:'parking',others:['taxi','startup'],night:true,circuit:again}

beforeEach(()=>{
  storage.clear()
  vi.stubGlobal('localStorage',{
    getItem:(id:string)=>storage.get(id)??null,
    setItem:(id:string,value:string)=>storage.set(id,value)
  })
})
afterEach(()=>vi.unstubAllGlobals())

test('本场第六课可从关车接入，既有综合飞行仍然独立',()=>{
  const group=lessonGroups.find(group=>group.title==='本场起落')!
  expect(group.items[4].next).toEqual({title:'完整飞一圈',href:'#flight/circuit'})
  expect(group.items[5]).toMatchObject({id:'circuit',number:'06',next:undefined})
  expect(circuit.before).toMatch(/KHQZ.*36.*左航线/)
  expect(circuit.cues).toHaveLength(3)
  expect(circuit.cues.every(cue=>cue.length<=16)).toBe(true)
  expect(circuit.steps.every(step=>step.action && step.where && step.why && step.check)).toBe(true)
  const steps=circuit.steps.map(step=>step.title).join()
  expect(steps).toMatch(/冷舱.*滑行.*起飞.*侧风边.*下风边.*基线.*最后进近.*复飞.*再.*拉平.*滑跑.*脱离.*滑回.*关车/)
  expect(steps).not.toContain('平飞')
  expect(circuit.issues.map(issue=>issue.id)).toEqual(['setup','startup','taxi','briefing','takeoff','climb',
    'pattern','final','goaround','landing','parking'])
})

test('空白、中断、复飞和着陆均不推断关车，只有主动确认才算全程',()=>{
  const go=changeResult(again,'goaround')
  expect(go).toEqual({result:'goaround',reason:'ordered',shutdown:''})
  expect(changeResult(go,'again')).toEqual({...again,shutdown:''})
  expect(changeResult(again,'direct')).toEqual({...initialCircuit,result:'direct'})
  for (const result of ['','interrupted','unclear','goaround','direct','again'] as const) {
    expect(circuitStatus(changeResult(initialCircuit,result))).not.toMatch(/整圈完成/)
  }
  for (const result of ['direct','again'] as const) {
    const landed=changeResult(initialCircuit,result)
    expect(circuitStatus({...landed,shutdown:'no'})).not.toMatch(/整圈完成/)
    expect(circuitStatus({...landed,shutdown:'unclear'})).not.toMatch(/整圈完成/)
    expect(circuitStatus({...landed,shutdown:'yes'})).toBe('整圈完成')
  }
})

test('多段与复飞依据可以同时恢复，只改依据、结果或关车也能保护另一页记录',()=>{
  for (const field of [{result:'goaround',shutdown:''},{reason:'conflict'},{shutdown:'no'}] as const) {
    storage.clear()
    expect(saveFlight('circuit',review,start)).toBe('')
    expect(readLesson(circuit).progress).toEqual(review)
    const changed={...review,circuit:{...again,...field}}
    expect(saveFlight('circuit',changed,review)).toBe('')
    expect(saveFlight('circuit',start,review)).toContain('其他页面')
    expect(readFlight('circuit').progress).toEqual(changed)
  }
  expect([...storage.keys()]).toEqual([key])
})

test('两项综合任务的存档无法互换，损坏、矛盾及未知疑问不会被当作全程完成',()=>{
  storage.set(missionKey,JSON.stringify({...review,issue:'taxi',others:['setup']}))
  expect(readFlight('mission').warning).toContain('损坏')
  for (const value of [null,undefined,{},'direct',{...again,result:'unknown'},{...again,reason:'unsafe'},
    {...again,shutdown:true},{...again,result:'direct'},{...again,result:'goaround'}]) {
    storage.set(key,JSON.stringify({...review,mode:'done',issue:'taxi',others:['setup'],circuit:value}))
    expect(readFlight('circuit')).toEqual({progress:start,warning:expect.stringContaining('损坏')})
  }
  storage.set(key,JSON.stringify({...review,others:['unknown']}))
  const bad=readLesson(circuit)
  expect(bad.warning).toContain('损坏')
  expect(bad.progress).toEqual({...start,night:true})
  expect(saveFlight('circuit',review,bad.base,bad.warning)).toBe('')
  expect(readLesson(circuit).progress).toEqual(review)
})

test('拒绝读写时保留本轮，不能覆盖旧存档',()=>{
  const blocked=()=>{throw new Error('拒绝访问')}
  vi.stubGlobal('localStorage',{getItem:blocked,setItem:blocked})
  expect(readLesson(circuit)).toMatchObject({progress:start,warning:expect.stringContaining('仅本次有效')})
  vi.stubGlobal('localStorage',{getItem:()=>null,setItem:blocked})
  expect(saveFlight('circuit',review,start)).toContain('仅本次有效')
})
