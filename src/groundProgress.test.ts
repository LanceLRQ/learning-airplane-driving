import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { readGroundLog, updateGroundLog, readRadioLog, updateRadioLog } from './groundProgress'
import { emptyProgress, readProgress, writeProgress } from './progress'

const stored=new Map<string,string>()
const key='learning-airplane-driving:c172-ground:v1'
const mark={paper:'reserve',date:100,duration:42,passed:false,mistakes:['操作错误 · FLAPS']} as const
const save=(log=readGroundLog())=>updateGroundLog(log,{...mark,mistakes:[...mark.mistakes]})

beforeEach(()=>{
  stored.clear()
  vi.stubGlobal('localStorage',{
    getItem:(k:string)=>stored.get(k) ?? null,
    setItem:(k:string,value:string)=>stored.set(k,value),
    removeItem:(k:string)=>stored.delete(k)
  })
})
afterEach(()=>vi.unstubAllGlobals())

test('地面成绩独立保留最近十次，兼容原成绩、偏好和其它站内记录',()=>{
  const old={...emptyProgress(),night:true,sound:true,total:1,passed:1,
    attempts:[{date:100,duration:32,passed:true,mistakes:[]}]}
  expect(writeProgress(old)).toBe('')
  stored.set('other','keep')
  for (let i=0;i<12;i++) save()
  expect(readGroundLog().data).toMatchObject({total:12,passed:0})
  expect(readGroundLog().data.attempts).toHaveLength(10)
  updateGroundLog(readGroundLog())
  expect(readGroundLog().data.total).toBe(0)
  expect(readProgress().data).toEqual(old)
  expect(stored.get('other')).toBe('keep')
})

test('其它标签页已写入或清除，本页只更新内存',()=>{
  const stale=readGroundLog()
  const first=save()
  expect(save(stale).warning).toContain('另一页')
  expect(readGroundLog()).toEqual(first)
  updateGroundLog(first)
  expect(save(first).warning).toContain('另一页')
  expect(stored.has(key)).toBe(false)
})

test('坏数据和异常存储不覆盖原文，仍能连续交卷',()=>{
  for (const raw of ['{','null',JSON.stringify({total:1,passed:0,attempts:[{...mark,paper:'bad'}]})]) {
    stored.set(key,raw)
    const log=save()
    expect(log.warning).toContain('损坏')
    expect(save(log).data.total).toBe(2)
    expect(stored.get(key)).toBe(raw)
  }
  stored.clear()
  vi.spyOn(localStorage,'setItem').mockImplementation(()=>{throw Error()})
  expect(save().warning).toContain('保存失败')
  vi.spyOn(localStorage,'getItem').mockImplementation(()=>{throw Error()})
  expect(save().warning).toContain('无法读取')
})

test('损坏时临时交卷后仍可主动清除，但不能删除另一页刚替换的记录',()=>{
  stored.set(key,'bad')
  const local=save()
  stored.set(key,'new')
  expect(updateGroundLog(local).warning).toContain('另一页')
  expect(stored.get(key)).toBe('new')
  expect(updateGroundLog(save()).warning).toBe('')
  expect(stored.has(key)).toBe(false)
})

test('无线电历史与地面考核分开保存、校验和清除，拒存仍能继续交卷',()=>{
  const radioKey='learning-airplane-driving:c172-radio:v1'
  const answer={...mark,paper:'xpdrB' as const,mistakes:['主屏读回']}
  const ground=save()
  const exam=updateRadioLog(readRadioLog(),answer)
  expect(readRadioLog()).toEqual(exam)
  expect(exam.data.attempts).toEqual([answer])
  updateRadioLog(exam)
  expect(readRadioLog().data.total).toBe(0)
  expect(readGroundLog()).toEqual(ground)
  const raw=JSON.stringify(ground.data)
  stored.set(radioKey,raw)
  const temp=updateRadioLog(readRadioLog(),answer)
  expect(temp.warning).toContain('无线电考核记录损坏')
  expect(stored.get(radioKey)).toBe(raw)
  updateRadioLog(temp)
  vi.spyOn(localStorage,'setItem').mockImplementation(()=>{throw Error()})
  const rejected=updateRadioLog(readRadioLog(),answer)
  expect(rejected.warning).toContain('无线电成绩仅本次有效')
  expect(updateRadioLog(rejected,answer).data.total).toBe(2)
  expect(readGroundLog()).toEqual(ground)
})
