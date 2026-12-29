import { createActor } from 'xstate'
import { expect, test } from 'vitest'
import { powerLesson, powerComplete, initialPower, operatePower, powerIndications, type PowerAction, type Touch } from './power'

test('顶板上电样件和首批速查',()=>{
  expect(initialPower('available').externalInUse).toBe(false)
})

test('电瓶独立，左右电压有读数、外电可用和主交流显示受电分开',()=>{
  const cold=initialPower('available')
  const right=operatePower(cold,'bat-2')
  expect(right).toMatchObject({bat1:false,bat2:true})
  expect(powerIndications(right)).toMatchObject({external:'AVAIL',source:null,pfd:null,sd:null})
  expect(powerIndications(operatePower(right,'bat-1')).source).toBeNull()
  expect(operatePower(right,'bat-2')).toEqual(cold)
})

test('外接电源无须经过强制电瓶顺序，选用、解除和供电显示一致',()=>{
  const cold=initialPower('available')
  const fed=operatePower(cold,'ext-pwr')
  expect(fed).toMatchObject({externalInUse:true,bat1:false,bat2:false})
  expect(powerIndications(fed)).toMatchObject({external:'ON',source:'EXT PWR',pfd:'SELF TEST',sd:'ELEC'})
  expect(operatePower(fed,'ext-pwr')).toEqual(cold)
  const orders:PowerAction[][]=[['bat-2','bat-1','ext-pwr'],['ext-pwr','bat-1','bat-2']]
  expect(orders[0].reduce(operatePower,cold)).toEqual(orders[1].reduce(operatePower,cold))
})

test('无外电反复按键无效，模拟取得 GPU 后仍须亲自选用，撤去后不能自动恢复选用',()=>{
  const missing=initialPower('absent')
  expect(powerIndications(missing).external).toBeNull()
  expect(operatePower(missing,'ext-pwr')).toEqual(missing)
  const ready=operatePower(missing,'gpu')
  expect(ready).toEqual(initialPower('available'))
  const disconnected=operatePower(operatePower(ready,'ext-pwr'),'gpu')
  expect(disconnected).toEqual(missing)
  expect(operatePower(disconnected,'gpu').externalInUse).toBe(false)
})

test('已有 APU 供电时绿灯可与亮屏并存，取消外电后显示仍受电',()=>{
  const apu=initialPower('apu')
  expect(powerIndications(apu)).toEqual({external:'AVAIL',source:'APU GEN',pfd:'SELF TEST',sd:'ELEC'})
  const external=operatePower(apu,'ext-pwr')
  expect(powerIndications(external).source).toBe('EXT PWR')
  expect(operatePower(external,'ext-pwr')).toEqual(apu)
  expect(powerIndications(operatePower(external,'gpu')).source).toBe('APU GEN')
})


test('先猜、黑屏点读或只看亮屏都不能通过。解除外电后须按新状态重读',()=>{
  const actor=createActor(powerLesson,{input:'available'}).start()
  const act=(id:Touch)=>actor.send({type:'touch',id})
  const done=()=>powerComplete(actor.getSnapshot().context)
  const answer=()=>actor.send({type:'answer',choice:'ON · EXT PWR'})
  act('pfd');act('sd');answer()
  for (const id of ['bat-2','ext-pwr','bat-1','pfd'] as const) act(id)
  answer()
  expect(done()).toBe(false)
  act('sd')
  expect(done()).toBe(false)
  actor.send({type:'answer',choice:'AVAIL · EXT PWR'})
  expect(done()).toBe(false)
  act('voltage-1');act('voltage-2');act('external-read');answer()
  expect(done()).toBe(true)
  act('ext-pwr');act('ext-pwr');answer()
  expect(done()).toBe(false)
  actor.stop()
})

test('APU 对照须亲自观察顶板和两处显示，无须反复拨键',()=>{
  const actor=createActor(powerLesson,{input:'apu'}).start()
  actor.send({type:'touch',id:'pfd'})
  actor.send({type:'touch',id:'sd'})
  actor.send({type:'answer',choice:'AVAIL · APU GEN'})
  expect(powerComplete(actor.getSnapshot().context)).toBe(false)
  actor.send({type:'touch',id:'voltage-1'})
  actor.send({type:'touch',id:'voltage-1'})
  actor.send({type:'touch',id:'external-read'})
  actor.send({type:'answer',choice:'AVAIL · APU GEN'})
  expect(powerComplete(actor.getSnapshot().context)).toBe(false)
  actor.send({type:'touch',id:'voltage-2'})
  expect(actor.getSnapshot().context.state).toEqual(initialPower('apu'))
  actor.send({type:'answer',choice:'AVAIL · APU GEN'})
  expect(powerComplete(actor.getSnapshot().context)).toBe(true)
  actor.stop()
})
