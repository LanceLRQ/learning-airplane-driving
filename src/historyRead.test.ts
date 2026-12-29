import { afterEach, expect, test, vi } from 'vitest'
import { historyPrefix, readHistory } from './integrationHistory'
import * as turn from './turnaround'

afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals()})

test('综合卷摘要复用已验原文，重读保留独立副本，同键替换不能继承旧结果',()=>{
  const key=historyPrefix+'one'
  const data={id:'turnaround',kind:'independent',passed:false,date:1,events:[{at:0,input:{type:'submit'}}]}
  const entries={[key]:JSON.stringify(data)}
  vi.stubGlobal('localStorage',Object.assign(entries,{getItem:(k:string)=>entries[k]}))
  const start=vi.spyOn(turn,'beginTurnaround')
  const first=readHistory().attempts[0]
  expect(first.issues.length).toBeGreaterThan(0)
  first.issues.length=0
  first.events.length=0
  const next=readHistory().attempts[0]
  expect(next.events).toHaveLength(1)
  expect(next.issues.length).toBeGreaterThan(0)
  expect(start).toHaveBeenCalledTimes(1)
  entries[key]=JSON.stringify({...data,passed:true})
  expect(readHistory().warning).toContain('损坏')
  expect(start).toHaveBeenCalledTimes(2)
})
