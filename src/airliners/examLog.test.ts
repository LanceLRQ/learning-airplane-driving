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

test('只有同类补练能携带相近题来源，旧卷或来源无效仍按原卷读取',()=>{
  const log=createExamLog('a320',[{id:'modes-A'},{id:'modes-B'},{id:'ground-A'}],()=>({passed:false}))
  const values=[undefined,'modes-B','ground-A','modes-C','modes-A','modes-B'].map((retryFrom,i)=>
    JSON.stringify({id:'modes-A',date:i+1,actions:[],kind:i===5?'solo':'retry',retryFrom}))
  const {records,warning}=log.loadExams({length:values.length,key:i=>log.examPrefix+i,
    getItem:key=>values[Number(key.slice(log.examPrefix.length))]})
  expect(warning).toBe('')
  expect(records.map(r=>r.retryFrom)).toEqual([undefined,undefined,undefined,undefined,'modes-B',undefined])
})
