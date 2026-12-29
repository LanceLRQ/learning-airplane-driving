import { expect, test } from 'vitest'
import { createActor } from 'xstate'
import { panel, diagnosticPanel } from './panel'
import { recorder } from './session'
import { beginTurnaround, decodeTurnaround } from './turnaround'
import { countsIndependent, beginDiagnostic, reviewAttempt, decodeAttempt, drillTurn } from './integrationHistory'

test('回看与补练',()=>{
  expect(countsIndependent('guided')).toBe(false)
})

test('只有网页独立交卷计入独立成绩，未知类型也不算',()=>{
  expect(countsIndependent('independent')).toBe(true)
  for (const kind of ['drill','game','passed','constructor','']) expect(countsIndependent(kind)).toBe(false)
})

function question() {
  const session=recorder(createActor(panel,{input:'powered'}).start())
  const {start,state}=diagnosticPanel('com2-b')
  session.reset(start,state)
  const run=beginDiagnostic(session,'com2-b')
  const listen=(value:number)=>session.send({type:'SET',id:'Listen2',value})
  const read=()=>{run.act({type:'read',screen:'display',row:3});run.act({type:'identify',target:'Listen2'})}
  return {run,session,read,listen}
}

test('排查误改监听后恢复、实读通过。回看仍能区分初查、偏差和纠正，切到带练不动机况',()=>{
  const {run,session,read,listen}=question()
  listen(1)
  session.step(13)
  listen(0)
  read()
  listen(1)
  read()
  const before=session.state()
  const review=reviewAttempt('com2-b',run.events)
  expect(review.passed).toBe(true)
  expect(review.kind).toBe('independent')
  expect(review.issues).toEqual([])
  expect(review.frames.find(f=>f.recovered)?.p.controls.Listen2).toBe(1)
  expect(review.frames.at(-1)?.text).toContain('亮')
  expect(review.frames.find(f=>f.text.includes('灭'))?.p.controls.Listen2).toBe(0)
  run.act({type:'guide'})
  expect(session.state()).toBe(before)
  expect(reviewAttempt('com2-b',run.events)).toMatchObject({kind:'guided',passed:true})
})

test('改对后又误改以仍然有效的偏差为准。补练从该处恢复，不能算独立',()=>{
  const {run,session,read,listen}=question()
  listen(1);listen(0);read();listen(1);read()
  session.step(32)
  listen(0)
  session.step(6)
  const review=reviewAttempt('com2-b',run.events)
  expect(review.passed).toBe(false)
  expect(review.frames[review.first]).toMatchObject({at:32,p:{controls:{Listen2:0}}})
  const again=question()
  again.run.practice(review.events.slice(0,review.first+1))
  expect(again.session.state().controls.Listen2).toBe(0)
  again.listen(1);again.read()
  expect(reviewAttempt('com2-b',again.run.events)).toMatchObject({kind:'drill',passed:true})
})

test('地面错项快照和恢复证据分开，补练可回到本段和原视角，不复制交卷',()=>{
  const session=recorder(createActor(panel,{input:'cold'}).start())
  const run=beginTurnaround(session,undefined,undefined,()=>({view:'console',yoke:false}))
  run.act({type:'next'})
  session.step(24)
  session.send({type:'SET',id:'ParkBrake',value:1})
  run.act({type:'next'})
  const saved=decodeTurnaround(JSON.stringify(run.snapshot()))!
  expect(saved.flow.stage).toBe(1)
  const restored=beginTurnaround(recorder(createActor(panel,{input:'cold'}).start()),saved)
  restored.act({type:'submit'})
  const review=reviewAttempt('turnaround',restored.snapshot().events)
  expect(review.frames[0]).toMatchObject({recovered:true,camera:{view:'console',yoke:false}})
  expect(review.issues.join()).not.toContain('停车刹车')
  expect(review.issues.join()).toContain('预注')
  const segment=drillTurn(review,review.first)
  expect(segment.flow).toMatchObject({stage:1,drill:true,guided:true})
  expect(segment.flow.result).toBeUndefined()
  expect(segment.p.controls.ParkBrake).toBe(1)
  expect(decodeTurnaround(JSON.stringify(segment))).toEqual(segment)
})

test('成绩按机型重算，时间逆序、伪造类型、错字段和非法机位均不可恢复',()=>{
  const {run,read,listen,session}=question()
  run.act({type:'guide'})
  read();session.step(10);listen(1);read()
  run.act({type:'submit'})
  const data={id:'com2-b',events:run.events,kind:'guided',passed:true,date:100}
  expect(decodeAttempt(JSON.stringify(data))).toMatchObject({kind:'guided',passed:true})
  const events=run.events
  for (const wrong of [{kind:'independent'},{id:'old'},{passed:false},{date:-1},{events:null},
    {events:[...events.slice(0,-1),{at:0,input:{type:'submit'}}]},
    {events:[{at:0,input:{type:'RESTORE',state:{}}},...events]},
    {events:[{at:0,input:{type:'AFCS',key:'invalid',screen:'display'}},...events]},
    {events:[{...events[0],camera:{view:'wrong',yoke:true}},...events.slice(1)]}
  ]) expect(decodeAttempt(JSON.stringify({...data,...wrong}))).toBeUndefined()
})

test('COM2 A 误换上排，首次偏差停在交换时刻，换回后不能再报 COM1 出错',()=>{
  const session=recorder(createActor(panel,{input:'powered'}).start())
  const {start,state}=diagnosticPanel('com2-a')
  session.reset(start,state)
  const run=beginDiagnostic(session,'com2-a')
  const press=(action:'push'|'swap')=>session.send({type:'COM',screen:'display',steps:1,action})
  run.act({type:'read',screen:'display',row:4})
  run.act({type:'identify',target:'Listen2'})
  press('push')
  session.step(5);press('swap')
  const failed=reviewAttempt('com2-a',run.events)
  expect(failed.frames[failed.first]).toMatchObject({at:5,p:{com:{active1:121700}}})
  expect(failed.issues.join()).toContain('COM1')
  press('swap');press('push');press('swap')
  for (const row of [3,13]) run.act({type:'read',screen:'display',row})
  const fixed=reviewAttempt('com2-a',run.events)
  expect(fixed.frames[3].recovered).toBe(true)
  expect(fixed.passed).toBe(true)
  expect(fixed.issues).toEqual([])
})

test('排查记录必须真正交卷，补练完成前重取读回',()=>{
  const {run,read,listen}=question()
  read();listen(1);read()
  const data={id:'com2-b',events:run.events,kind:'independent',passed:true,date:100}
  expect(decodeAttempt(JSON.stringify(data))).toBeUndefined()
  run.act({type:'submit'})
  const review=decodeAttempt(JSON.stringify(data))!
  expect(review.passed).toBe(true)
  const again=question()
  again.run.practice(review.events)
  expect(again.run.round.after).toEqual([])
  expect(reviewAttempt('com2-b',again.run.events).passed).toBe(false)
  again.read()
  expect(reviewAttempt('com2-b',again.run.events)).toMatchObject({kind:'drill',passed:true})
})

test('调谐切行与正常 VS 调节都不是操作错误',()=>{
  const {run,session,read}=question()
  read()
  session.send({type:'COM',screen:'display',steps:1,action:'push'})
  run.act({type:'submit'})
  const result=reviewAttempt('com2-b',run.events)
  expect(result.frames[result.first].text).toBe('交卷')
  const altitude=reviewAttempt('altitude-a',[
    ...[16,32,33].map(row=>({at:0,input:{type:'read' as const,row,screen:'display' as const}})),
    {at:5,input:{type:'AFCS',screen:'display',key:'VS'}},
    {at:6,input:{type:'AFCS',screen:'display',key:'NOSE +'}},
    {at:7,input:{type:'submit'}}
  ])
  expect(altitude.frames[altitude.first].at).toBe(7)
})

test.each(['altitude-a','altitude-b','route-a','route-b'] as const)('%s 初查后断开 AP，复盘定位断开时刻，接通即标已纠正但仍需完成复读',id=>{
  const rows=id.startsWith('route')?[20,18,30]:id==='altitude-a'?[16,32,33]:[16,32]
  const events=[
    ...rows.map(row=>({at:0,input:{type:'read' as const,row,screen:'display' as const}})),
    {at:5,input:{type:'DISC' as const}}
  ]
  const submit={at:9,input:{type:'submit' as const}}
  const failed=reviewAttempt(id,[...events,submit])
  expect(failed.frames[failed.first]).toMatchObject({at:5,p:{afcs:{ap:false}}})
  const reconnected=reviewAttempt(id,[
    ...events,{at:7,input:{type:'AFCS',screen:'display',key:'AP'}},submit
  ])
  expect(reconnected.frames[failed.first].recovered).toBe(true)
  expect(reconnected.frames[reconnected.first].at).toBe(9)
  expect(reconnected.passed).toBe(false)
})

test('右屏 B 错过自检后，回看保留错过时刻，补练重新给出可取证的自检起点',()=>{
  const session=recorder(createActor(panel,{input:'powered'}).start())
  const {state,start}=diagnosticPanel('mfd-b')
  session.reset(start,state)
  const run=beginDiagnostic(session,'mfd-b')
  session.step(100)
  run.act({type:'submit'})
  const review=reviewAttempt('mfd-b',run.events)
  expect(review.issues.join()).toContain('错过自检')
  expect(review.frames[review.first].restart).toBe(true)
  expect(review.frames[review.first].at).toBe(100)
})

test('冷舱检查偏差仍可追溯到实际操作，首次未解决的问题不能被后来更改取代',()=>{
  const session=recorder(createActor(panel,{input:'cold'}).start())
  const run=beginTurnaround(session)
  session.send({type:'SET',id:'ParkBrake',value:1})
  session.step(8)
  session.send({type:'SET',id:'Bat',value:1})
  session.step(5)
  session.send({type:'SET',id:'ParkBrake',value:0})
  session.step(3)
  run.act({type:'submit'})
  const review=reviewAttempt('turnaround',run.snapshot().events)
  expect(review.frames[review.first].at).toBe(8)
})

test('旧档未保存机位时，以点读的表位作为回看和补练的共同视角',()=>{
  const review=reviewAttempt('turnaround',[
    {at:1,input:{type:'read',screen:'display',row:17}},
    {at:2,input:{type:'read',screen:'mfd',row:604}},
    {at:3,input:{type:'submit'}}
  ])
  expect(review.frames[0].camera?.view).toBe('altimeter')
  expect(review.frames[1].camera?.view).toBe('mfd')
})

test('相近补练只接受同类另一组作为来源，不改变原有试卷资格',()=>{
  const {run}=question()
  run.practice([])
  run.act({type:'submit'})
  const data={id:'com2-b',events:run.events,kind:'drill',passed:false,date:100}
  const read=(retryFrom?:string)=>decodeAttempt(JSON.stringify({...data,retryFrom}))
  expect(read()).toMatchObject({kind:'drill'})
  expect(read('com2-a')).toMatchObject({kind:'drill',retryFrom:'com2-a'})
  expect(read('com2-b')).toBeUndefined()
  expect(read('mfd-a')).toBeUndefined()
})
