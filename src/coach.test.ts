import { expect, test } from 'vitest'
import { initialPanel } from './panel'
import { details, explain } from './guide'
import { goalFor } from './lessons'
import { emptyChecks } from './assessment'
import { cue, fuelPath, knowledge } from './coach'

test('演示辨认和供电时只读，方向依据当前开关位置',()=>{
  const p=initialPanel('cold')
  const before=structuredClone(p)
  const first=goalFor(1,p,emptyChecks,[],{})
  expect(cue(first,p)?.gesture).toBe('tap')
  expect(knowledge(first.target!,p).mistake).toContain('黑屏')
  const testBattery=goalFor(3,p,emptyChecks,[],{})
  expect(cue(testBattery,p)?.gesture).toBe('hold')
  expect(p).toEqual(before)
  p.controls.Standby=-1
  expect(cue(goalFor(3,p,emptyChecks,[],{}),p)?.gesture).toBe('release')
  p.controls.Standby=0
  p.controls.ParkBrake=1
  p.controls.FuelSelector=-1
  expect(cue(goalFor(2,p,emptyChecks,['2-brake'],{}),p)?.gesture).toBe('right')
  p.controls.FuelSelector=1
  expect(cue(goalFor(2,p,emptyChecks,['2-brake'],{}),p)?.gesture).toBe('left')
})

test('供油卡区分选油位置、阀门、电泵、混合比和可见的仪表值',()=>{
  const p=initialPanel('cold')
  expect(fuelPath(p)).toMatchObject({tank:'BOTH',pump:false,flow:null})
  p.controls.FuelSelector=-1
  p.controls.FuelPump=1
  p.controls.Mixture=1
  expect(fuelPath(p)).toMatchObject({tank:'LEFT',pump:false,feed:true})
  p.controls.Bat=1
  expect(fuelPath(p)).toMatchObject({pump:true,flow:null})
  p.pfdTicks=30
  expect(fuelPath(p).flow).toBe(3.6)
  p.controls.FuelShutoff=0
  expect(fuelPath(p)).toMatchObject({feed:false,flow:0})
  p.controls.FuelShutoff=1
  p.controls.Mixture=0
  expect(fuelPath(p)).toMatchObject({pump:true,feed:false,flow:0})
  p.controls.FuelPump=0
  p.controls.Mixture=1
  p.engine='running'
  expect(fuelPath(p)).toMatchObject({pump:false,feed:true,flow:1.8})
  Object.assign(p.controls,{Bat:0,Standby:1,FuelPump:1,Throttle:.1})
  expect(fuelPath(p)).toMatchObject({power:'发动机运转，电泵无电',pump:false,feed:true,flow:2.8})
})

test('知识卡按当前屏幕取证，电流与母线电压不串列',()=>{
  const p=initialPanel('cold')
  const amps=details.find(d=>d.readout===680)!
  const volts=details.find(d=>d.readout===604)!
  expect(knowledge(amps,p).value).toBe('屏幕未通电')
  p.controls.Standby=1
  p.pfdTicks=30
  expect(knowledge(amps,p).value).toBe('M — / S -3 A')
  expect(knowledge(volts,p).value).toContain('M — / E 24.5 V')
  p.controls.Bat=1
  p.controls.Bus2=1
  p.mfdTicks=30
  expect(knowledge(amps,p).value).toBe('M -8 / S 0 A')
  expect(knowledge(explain('Bus1')!,p).value).toBe('OFF')
  expect(knowledge(explain('Bus2')!,p).value).toBe('ON')
})

test('冷舱核对同一备用开关，ARM 应单击，TEST 仅需松手',()=>{
  const p=initialPanel('cold')
  const marks=['2-both','2-valve','2-cutoff','2-buses']
  Object.assign(p.controls,{ParkBrake:1,Throttle:.1,Standby:1})
  const standby=()=>goalFor(2,p,emptyChecks,marks,{})
  expect(standby().id).toBe('2-standby-off')
  expect(cue(standby(),p)?.gesture).toBe('tap')
  p.controls.Standby=-1
  expect(cue(standby(),p)?.gesture).toBe('release')
})
