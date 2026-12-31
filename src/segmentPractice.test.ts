import { expect, test } from 'vitest'
import { createActor } from 'xstate'
import { capture, emptyChecks, invalidate, observe, type Answers, type Screen } from './assessment'
import { initialPanel, panel, readings, readyPrime, type Control } from './panel'
import { emptyProgress, segmentStart, type Progress } from './progress'
import { assessSegment, newSegment, observeSegment, pickSegment, segmentEvidence } from './segmentPractice'
import { recorder } from './session'

function progress():Progress {
  const p=initialPanel('dry-start')
  p.controls.Key=0
  return {...emptyProgress(),completed:4,starts:{4:{p,checks:{...emptyChecks,tested:true}}}}
}

function practice() {
  const point=segmentStart(progress(),4)!
  const session=recorder(createActor(panel,{input:'cold'}).start())
  const {send,state,step,release}=session
  session.reset('cold',point.p)
  let segment=newSegment(4), answers:Answers={}, checks=point.checks
  session.listen((_,before,after,input)=>{
    checks=observe(checks,before,after)
    answers=invalidate(answers,before,after)
    segment=observeSegment(segment,before,after,input)
  })
  const set=(id:Control,value=1)=>send({type:'SET',id,value})
  function pick(row:number,screen:Screen='display') {
    const sample=capture(state(),screen,row,session.elapsed())
    const next=pickSegment(segment,answers,'engine',state(),sample)
    answers=next.answers
    segment=next.segment
  }
  function prime(read=true) {
    set('FuelPump')
    set('Mixture')
    step(readyPrime)
    if (read) pick(281)
    set('Mixture',0)
    set('FuelPump',0)
  }
  function ignite() {
    set('Key',4)
    step(18)
  }
  function start() {
    ignite()
    release()
    set('Mixture')
    step(90)
  }
  function answer(choice='持续运转') {
    if (answers.engine) answers={engine:{...answers.engine,choice}}
  }
  return {set,state,send,step,release,pick,prime,ignite,start,answer,
    evidence:()=>segmentEvidence(segment),check:()=>assessSegment(segment,state(),checks,answers)}
}

test('第 4 课只从已学分段的兼容副本进入，保留原机况与检查记录',()=>{
  const data=progress(), point=data.starts[4]!
  point.p.controls.Dim=.33
  const start=segmentStart(data,4)!
  expect(start).toEqual(point)
  start.p.controls.Dim=.7
  start.checks.tested=false
  expect(point.p.controls.Dim).toBe(.33)
  expect(point.checks.tested).toBe(true)
  expect(segmentStart({...data,completed:3},4)).toBeUndefined()
  expect(segmentStart({...data,starts:{}},4)).toBeUndefined()
  for (const controls of [{PttL:1},{Key:4},{BrakeR:1},{Bus2:1},{Standby:0},{Beacon:0},{Bat:0},{FuelPump:1}]) {
    const p={...point.p,controls:{...point.p.controls,...controls}}
    expect(segmentStart({...data,starts:{4:{...point,p}}},4)).toBeUndefined()
  }
  for (const p of [initialPanel('cold'),initialPanel('shutdown'),{...point.p,pfdTicks:1},{...point.p,rpm:120}])
    expect(segmentStart({...data,starts:{4:{...point,p}}},4)).toBeUndefined()
  expect(segmentStart({...data,starts:{4:{...point,checks:emptyChecks}}},4)).toBeUndefined()
})

test('不用隐藏确认或第 5 课双屏，点错仪表、选错答案都能在核对前重选',()=>{
  const a=practice()
  a.prime()
  a.start()
  a.pick(366)
  a.answer()
  expect(a.check().findings.find(f=>f.topic)?.detail).toContain('仪表不对')
  a.pick(170)
  a.answer('仅带转')
  expect(a.check().findings.find(f=>f.topic)?.detail).toContain('结论与读数不符')
  a.answer()
  a.pick(281)
  expect(a.evidence().map(p=>p.value)).toEqual(['3.6 GPH','2.8 GPH'])
  expect(a.check().passed).toBe(true)
  expect(a.check().findings.every(f=>f.lesson===4)).toBe(true)
})

test('零流量、预注不足、黑屏或运转后的读数均不能代替本次有效预注点读',()=>{
  const a=practice()
  a.set('FuelPump')
  a.pick(281)
  a.set('Mixture')
  a.step(readyPrime-1)
  a.pick(281)
  a.step(1)
  a.pick(281,'mfd')
  a.set('Key',4)
  a.pick(281)
  a.release()
  a.set('FuelPump',0)
  a.pick(281)
  a.start()
  a.pick(281)
  a.pick(170)
  a.answer()
  expect(a.check().findings.filter(f=>!f.ok)).toMatchObject([{detail:expect.stringContaining('FFLOW')}])
})

test('点火后补开 BCN 不改写准备情况，停稳后重新预注并点火可纠正',()=>{
  const a=practice()
  a.set('Beacon',0)
  a.prime()
  a.start()
  a.set('Beacon')
  a.pick(170)
  a.answer()
  expect(a.check().findings.filter(f=>!f.ok)).toMatchObject([{detail:expect.stringContaining('BCN')}])
  a.set('Mixture',0)
  a.step(50)
  a.prime()
  a.start()
  expect(a.check().passed).toBe(false)
  a.pick(170)
  a.answer()
  expect(a.check().passed).toBe(true)
})

test('带转、短暂点火和余转均不算持续运转，预注用尽后下一次必须重新点读',()=>{
  const a=practice()
  a.ignite()
  a.pick(170)
  a.answer('仅带转')
  expect(a.state().engine).toBe('cranking')
  expect(a.check().passed).toBe(false)
  a.release()
  a.step(30)
  a.prime()
  a.ignite()
  a.release()
  a.pick(170)
  a.answer()
  expect(a.state().engine).toBe('firing')
  expect(a.check().passed).toBe(false)
  a.step(41)
  expect(a.state().engine).toBe('coasting')
  expect(a.check().passed).toBe(false)
  a.step(30)
  a.prime(false)
  a.start()
  a.pick(170)
  a.answer()
  expect(a.evidence()).toHaveLength(1)
  expect(a.check().findings.filter(f=>!f.ok)).toMatchObject([{detail:expect.stringContaining('FFLOW')}])
})

test('失焦回位后即使稳定也缺主动松匙证据，重按运转中的 START 不能补记',()=>{
  const a=practice()
  a.prime()
  a.ignite()
  a.send({type:'RELEASE',cause:'interruption'})
  a.set('Mixture')
  a.step(90)
  a.set('Key',4)
  a.release()
  a.pick(170)
  a.answer()
  expect(readings(a.state()).steady).toBe(true)
  expect(a.check().findings.filter(f=>!f.ok)).toMatchObject([{detail:expect.stringContaining('中断')}])
})

test('曾主动松匙也不能替代最后一次 START 的中断回位',()=>{
  const a=practice()
  a.prime()
  a.start()
  a.set('Key',4)
  a.send({type:'RELEASE',cause:'interruption'})
  a.pick(170)
  a.answer()
  expect(a.check().findings.filter(f=>!f.ok)).toMatchObject([{detail:expect.stringContaining('中断')}])
})

test('按住 START 的稳定转速、断电前的同值读数都需要松匙后重新点读',()=>{
  const a=practice()
  a.prime()
  a.ignite()
  a.set('Mixture')
  a.step(90)
  a.pick(170)
  a.answer()
  expect(a.check().passed).toBe(false)
  a.release()
  expect(a.check().passed).toBe(false)
  a.pick(170)
  a.answer()
  expect(a.check().passed).toBe(true)
  a.set('Standby',0)
  a.set('Bat',0)
  a.set('Alt')
  a.step(30)
  expect(a.check().findings.find(f=>f.topic)?.detail).toContain('过期')
})

test('继承的点火检查和当前机况不能替代本轮操作',()=>{
  const p=initialPanel('shutdown')
  const answer={picks:[capture(p,'mfd',170,0)],choice:'持续运转'}
  const result=assessSegment(newSegment(4),p,{tested:true,primed:true,startReady:true},{engine:answer})
  expect(result.findings.filter(f=>!f.ok).map(f=>f.title)).toEqual(['冷车预注','点火准备','松开钥匙'])
})
