import { expect, test } from 'vitest'
import { createActor } from 'xstate'
import { instrumentData } from './Instruments'
import { groundRead, groundStep, groundTransition, type GroundRound } from './ground'
import { panel, type Ground } from './panel'
import { recorder } from './session'

function practice(scene:Ground='com2') {
  const actor=createActor(panel,{input:'powered'}).start()
  const s=recorder(actor)
  const p=()=>actor.getSnapshot().context
  let round:GroundRound={scene,picks:[]}
  s.reset(scene)
  s.listen((_,before,after)=>{round=groundTransition(round,before,after)})
  const com=(action:'push'|'swap'|'inner'|'outer',steps=1,screen:'display'|'mfd'='display')=>
    s.send({type:'COM',action,steps,screen})
  return {...s,p,com,goal:()=>groundStep(round,p()),round:()=>round,
    read:(row:number)=>{round=groundRead(round,p(),'display',row,s.elapsed())}}
}

test('COM1 可短按两次还原，青框移到 COM2 后两屏调谐同一台，发话台不变',()=>{
  const s=practice()
  const data=()=>instrumentData(s.p())
  expect(data()).toMatchObject({comActive:'118.300',com:'121.700',com2Active:'123.450',com2:'119.800',tuning:1,mic:1})
  s.com('swap')
  expect(data()).toMatchObject({comActive:'121.700',com:'118.300'})
  s.com('swap',1,'mfd')
  s.com('push')
  expect(data()).toMatchObject({comActive:'118.300',com:'121.700',com2Active:'123.450',com2:'119.800',tuning:2,mic:1})
  s.com('outer')
  s.step(5)
  s.com('inner',1,'mfd')
  expect(data()).toMatchObject({com2Active:'123.450',com2:'120.825'})
  s.com('swap')
  const {controls,com}=s.p()
  const com1=[com.active1,controls.COM], com2=[com.active2,com.standby2]
  expect(com1).toEqual([118300,121700])
  expect(com2).toEqual([120825,123450])
  const end=s.p()
  s.replay()
  s.step(4)
  expect(data()).toMatchObject({com2:'120.800',tuning:2})
  s.step(5)
  expect(s.p()).toEqual(end)
})

test('内圈 25 kHz 独立回绕，外圈只改 MHz',()=>{
  const s=practice()
  s.com('outer',-3)
  s.com('inner',12)
  expect(s.p().controls.COM).toBe(118000)
  s.com('outer',-1)
  s.com('inner',-1)
  expect(s.p().controls.COM).toBe(136975)
  s.com('outer',1)
  expect(s.p().controls.COM).toBe(118975)
  s.com('inner',2)
  expect(s.p().controls.COM).toBe(118025)
})

test('BUS 2 断电及自检时不冒用右屏，也不暗改第二台，复电后可继续',()=>{
  const s=practice()
  s.com('push')
  s.send({type:'SET',id:'Bus2',value:0})
  expect(instrumentData(s.p())).toMatchObject({com2:'',com2Active:'',tuning:null})
  for (const value of [0,1]) {
    s.send({type:'SET',id:'Bus2',value})
    s.step(23)
    s.com('inner')
    s.com('swap')
    s.send({type:'SET',id:'COM',value:123000})
    s.com('push',1,'mfd')
    expect(s.p().com).toMatchObject({selected:2,active2:123450,standby2:119800})
    s.com('push')
    s.com('outer',1,'mfd')
    expect(s.p().controls.COM).toBe(121700)
    s.com('push')
  }
  s.step(1)
  s.com('inner')
  expect(instrumentData(s.p())).toMatchObject({com2:'119.825',tuning:2})
  s.reset('cold')
  s.com('push')
  s.com('swap')
  s.send({type:'SET',id:'COM',value:118000})
  expect(s.recorded()).toBe(false)
  expect(s.p().controls.COM).toBe(121700)
})

test('调错第一台能修正，待用正确还要交换并读回两栏，断电后须重读',()=>{
  const s=practice()
  s.com('outer')
  expect(s.goal().title).toContain('COM1')
  s.com('outer',-1)
  s.com('push')
  s.com('outer')
  s.com('inner')
  expect(s.goal().target?.mark).toBe('COM ↔')
  s.com('swap')
  s.read(4)
  expect(s.round().picks).toHaveLength(0)
  s.read(3)
  s.read(4)
  expect(s.round().picks.map(p=>p.value)).toEqual(['120.825','123.450'])
  expect(s.goal().title).toContain('完成')
  s.send({type:'SET',id:'Bus2',value:0})
  expect(s.goal().target?.mark).toBe('BUS 2')
  s.send({type:'SET',id:'Bus2',value:1})
  expect(s.goal().title).toContain('自检')
  s.step(24)
  expect(s.round().picks).toHaveLength(0)
  expect(s.goal().row).toBe(3)
})

test('单台要先交换再还原，两组初值都能练',()=>{
  for (const scene of ['com1','com1-alt'] as const) {
    const s=practice(scene)
    expect(s.goal().target?.mark).toBe('COM ↔')
    expect(s.p().controls.COM).toBe(scene==='com1'?121700:120600)
    s.com('swap')
    expect(s.goal().title).toContain('换回')
    s.com('swap')
    s.read(1)
    s.read(2)
    expect(s.goal().title).toContain('完成')
  }
})

test.each(['com1','com1-alt'] as const)('单台 %s 误调后用旋钮恢复交换状态，仍须换回才能读数',scene=>{
  const s=practice(scene)
  const {active1}=s.p().com, standby=s.p().controls.COM
  s.com('inner')
  s.com('swap')
  s.send({type:'SET',id:'COM',value:standby})
  s.com('swap')
  s.send({type:'SET',id:'COM',value:active1})
  s.read(1)
  s.read(2)
  expect(s.round().picks).toHaveLength(0)
  expect(s.goal().title).toContain('换回')
  s.com('swap')
  s.read(1)
  s.read(2)
  expect(s.goal().title).toContain('完成')
  expect([s.p().com.active1,s.p().controls.COM]).toEqual([active1,standby])
})
