import { expect, test } from 'vitest'
import { createActor } from 'xstate'
import { panel, readings, type Control, type Command } from './panel'

function aircraft(input: 'cold' | 'powered' = 'cold') {
  const actor = createActor(panel, { input }).start()
  const state = () => actor.getSnapshot().context
  return {
    state, read: () => readings(state()), send: actor.send,
    set: (id: Control, value: number) => actor.send({ type: 'SET', id, value }),
    tick: (ticks: number) => actor.send({ type: 'TICK', ticks })
  }
}

test('冷舱与通电观察的初态分开，ALT 联动 BAT，分断电池会释放发电机开关', () => {
  const a = aircraft()
  expect(a.read().pfd).toBe('off')
  expect(a.read().rpm).toBeNull()
  a.set('Alt',1)
  expect(a.state().controls.Bat).toBe(1)
  expect(a.read().pfd).toBe('boot')
  a.tick(40)
  expect(a.read().rpm).toBe(0)
  expect(a.read().charging).toBe(false)
  a.set('Bat',0)
  expect(a.state().controls.Alt).toBe(0)
  expect(a.read().rpm).toBeNull()
  a.send({ type:'RESET', input:'powered' })
  expect(a.read().pfd).toBe('on')
  expect(a.read().mfd).toBe('on')
})

test('备用测试为瞬时，ARM 单独给必要汇流条供电，BUS 2 控制副屏', () => {
  const a = aircraft()
  a.set('Standby',-1)
  expect(a.read().testLamp).toBe(true)
  a.send({type:'RELEASE'})
  expect(a.state().controls.Standby).toBe(0)
  expect(a.read().testLamp).toBe(false)
  a.set('Standby',1)
  a.set('Bus2',1)
  a.tick(40)
  expect(a.read().pfd).toBe('on')
  expect(a.read().mfd).toBe('off')
  a.set('Bat',1)
  a.tick(40)
  expect(a.read().mfd).toBe('on')
  a.set('Bat',0)
  expect(a.read().mfd).toBe('off')
  expect(a.read().pfd).toBe('on')
})

test('开关、备用仪表、中央台和航电独立调光，航电零档为自动亮度', () => {
  const a = aircraft('powered')
  a.set('DimAvionics',0)
  a.set('Dim',-.4)
  a.set('DimPedestal',5)
  expect(a.read().avionics).toBeGreaterThan(0)
  expect(readings(a.state(),true).avionics).toBeLessThan(a.read().avionics)
  expect(a.read().flood).toBe(0)
  expect(a.read().pedestal).toBe(1)
  a.set('Bat',0)
  expect(a.read().pedestal).toBe(0)
  expect(a.read().avionics).toBe(0)
  expect(a.state().controls.DimPedestal).toBe(1)
})

test('计时只有在供电时推动襟翼，机械档位与实际位置可不同', () => {
  const a = aircraft()
  a.set('Flaps',9)
  a.tick(10)
  expect(a.state().controls.Flaps).toBe(3)
  expect(a.state().flapAngle).toBe(0)
  a.set('Bat',1)
  a.tick(10)
  expect(a.state().flapAngle).toBeGreaterThan(0)
  expect(a.state().flapAngle).toBeLessThan(30)
  a.tick(120)
  expect(a.state().flapAngle).toBe(30)
})

test('电源或燃油不具备条件时能纠错，短时带转不能伪造自持和充电', () => {
  const a = aircraft()
  a.set('Key',4)
  a.tick(60)
  expect(a.state().rpm).toBe(0)
  a.send({type:'RELEASE'})
  expect(a.state().controls.Key).toBe(3)
  a.set('Alt',1)
  a.set('Throttle',.1)
  a.set('FuelShutoff',0)
  a.set('Mixture',1)
  a.set('Key',4)
  a.tick(30)
  expect(a.state().engine).toBe('cranking')
  expect(a.read().charging).toBe(false)
  a.send({type:'RELEASE'})
  a.tick(50)
  expect(a.read().rpm).toBe(0)
  a.set('FuelShutoff',1)
  a.set('FuelPump',1)
  a.tick(20)
  expect(a.read().flow).toBeGreaterThan(0)
  a.set('FuelPump',0)
  a.set('Mixture',0)
  a.set('Key',4)
  a.tick(18)
  a.send({type:'RELEASE'})
  a.set('Mixture',1)
  a.tick(100)
  expect(a.state().engine).toBe('running')
  expect(a.read().charging).toBe(true)
  expect(a.read().oil).toBeGreaterThan(0)
  a.set('Alt',0)
  expect(a.read().charging).toBe(false)
  expect(a.state().engine).toBe('running')
  a.set('Mixture',0)
  a.tick(60)
  expect(a.state().engine).toBe('stopped')
  expect(a.read().rpm).toBe(0)
})

test('改变油门或切断供油时同一拍就撤销稳定状态，不能沿用旧转速和油压存档',()=>{
  const a = aircraft('powered')
  a.set('Throttle',.1)
  a.set('Mixture',1)
  a.set('Key',4)
  a.tick(18)
  a.send({type:'RELEASE'})
  a.tick(100)
  const steady = a.state()
  expect(a.read().steady).toBe(true)
  expect(readings({...steady,oil:2}).steady).toBe(false)
  expect(readings({...steady,rpm:680}).steady).toBe(false)
  a.set('Throttle',.16)
  expect(a.read().steady).toBe(false)
  a.set('Throttle',.1)
  expect(a.read().steady).toBe(false)
  a.tick(45)
  expect(a.read().steady).toBe(true)
  a.set('Mixture',0)
  expect(a.read().steady).toBe(false)
})

test('相同操作与经过时间在不同时钟粒度下有相同终态，释放不复位锁定件', () => {
  const a = aircraft(), b = aircraft()
  const actions: Command[] = [
    { type:'SET', id:'Bat',value:1 }, { type:'SET',id:'ParkBrake',value:1 },
    { type:'SET',id:'Throttle',value:.1 }, { type:'SET',id:'Mixture',value:1 },
    { type:'SET',id:'Key',value:4 }, { type:'TICK', ticks:36 },
    { type:'RELEASE' }, { type:'TICK', ticks:74 }
  ]
  for (const action of actions) {
    a.send(action)
    if (action.type==='TICK') for(let i=0;i<action.ticks;i++) b.tick(1)
    else b.send(action)
  }
  expect(a.state()).toEqual(b.state())
  expect(b.state().controls.ParkBrake).toBe(1)
  expect(b.state().controls.Key).toBe(3)
})
