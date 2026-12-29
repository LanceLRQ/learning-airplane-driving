import { expect, test, vi } from 'vitest'
import { createExamLog } from './examLog'

test('重复读取只重判变更卷，规则变更、清空后恢复和跨机型必须重判',()=>{
  const replay=vi.fn((_id:string,actions:string[],legacy:boolean)=>({passed:!legacy&&actions[0]==='ok'}))
  const log=createExamLog('737',[{id:'ground-A'}],replay)
  const raw=JSON.stringify({id:'ground-A',actions:['ok'],date:1,kind:'solo',rules:2})
  const values=[raw,raw.replace('"date":1','"date":2')]
  const store={key:(i:number)=>log.examPrefix+i,get length(){return values.length},
    getItem:(key:string)=>values[Number(key.slice(log.examPrefix.length))]}
  const list=()=>log.loadExams(store)
  list().records[0].actions[0]='bad'
  expect(list().records[0].actions[0]).toBe('ok')
  expect(replay).toHaveBeenCalledTimes(2)
  values[0]=raw.replace(',"rules":2','')
  expect(list().records.map(r=>r.passed)).toEqual([true,false])
  expect(replay).toHaveBeenCalledTimes(3)
  values[0]='{'
  expect(list().warning).toContain('损坏')
  values.splice(0,2)
  expect(list().records).toHaveLength(0)
  values.push(raw)
  expect(list().records[0].passed).toBe(true)
  expect(replay).toHaveBeenCalledTimes(4)
  const airbus=createExamLog('a320',[{id:'ground-A'}],replay)
  airbus.loadExams({key:()=>airbus.examPrefix+'0',length:1,getItem:()=>raw})
  expect(replay).toHaveBeenCalledTimes(5)
})
