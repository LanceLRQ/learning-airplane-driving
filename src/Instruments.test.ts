import { expect, test } from 'vitest'
import { createActor } from 'xstate'
import { instrumentData } from './Instruments'
import { panel } from './panel'

test('冷舱和自检没有残留读数，只有主屏可用时在主屏显示发动机仪表', () => {
  const a = createActor(panel, { input:'cold' }).start()
  const data = () => instrumentData(a.getSnapshot().context)
  expect(data()).toMatchObject({ pfd:'off', mfd:'off', eis:null })
  a.send({ type:'SET', id:'Standby', value:1 })
  expect(data()).toMatchObject({ pfd:'boot', mfd:'off', eis:null })
  a.send({ type:'TICK', ticks:40 })
  expect(data()).toMatchObject({
    pfd:'backup', mfd:'off', secondary:false,
    eis:{ rpm:0, oil:0, flow:0, mainVolts:null, essentialVolts:24.5, amps:null, standbyAmps:-3 }
  })
  a.send({ type:'SET', id:'Standby', value:0 })
  expect(data()).toMatchObject({ pfd:'off', mfd:'off', eis:null })
})

test('副屏自检结束后才接手 EIS，手动备份时两屏都显示姿态和 EIS', () => {
  const a = createActor(panel, { input:'powered' }).start()
  const data = () => instrumentData(a.getSnapshot().context)
  expect(data()).toMatchObject({ pfd:'primary', mfd:'map', secondary:true })
  a.send({ type:'SET', id:'Bus2', value:0 })
  expect(data()).toMatchObject({ pfd:'backup', mfd:'off', secondary:false })
  a.send({ type:'SET', id:'Bus2', value:1 })
  expect(data()).toMatchObject({ pfd:'backup', mfd:'boot' })
  a.send({ type:'TICK', ticks:40 })
  expect(data()).toMatchObject({ pfd:'primary', mfd:'map' })
  a.send({ type:'SET', id:'Backup', value:1 })
  expect(data()).toMatchObject({ pfd:'backup', mfd:'backup', secondary:true })
  a.send({ type:'SET', id:'Backup', value:0 })
  expect(data()).toMatchObject({ pfd:'primary', mfd:'map' })
})

test('带转与供油自持的转速、油压、油流和电流方向来自同一架飞机', () => {
  const a = createActor(panel, { input:'powered' }).start()
  const eis = () => instrumentData(a.getSnapshot().context).eis!
  a.send({ type:'SET', id:'Alt', value:1 })
  a.send({ type:'SET', id:'Key', value:4 })
  a.send({ type:'TICK', ticks:8 })
  expect(eis().rpm).toBeGreaterThan(0)
  expect(eis().amps).toBeLessThan(0)
  expect(eis().flow).toBe(0)
  a.send({ type:'SET', id:'Mixture', value:1 })
  a.send({ type:'SET', id:'Throttle', value:.1 })
  a.send({ type:'TICK', ticks:12 })
  a.send({ type:'RELEASE' })
  a.send({ type:'TICK', ticks:100 })
  expect(eis().rpm).toBeGreaterThan(700)
  expect(eis().oil).toBeGreaterThan(0)
  expect(eis().amps).toBeGreaterThan(0)
  expect(eis().flow).toBeGreaterThan(0)
  expect(eis().mainVolts).toBeGreaterThan(25)
})

test('旋钮控制待用频率、预选值与地图比例，自动背光在夜间降低', () => {
  const a = createActor(panel, { input:'powered' }).start()
  const p = a.getSnapshot().context
  const controls = {
    ...p.controls, NAV:10805, COM:123025, Heading:7, Course:91, Altitude:2500,
    Baro:3002, Range:5, DimAvionics:0
  }
  const day = instrumentData({ ...p, controls })
  expect(day).toMatchObject({
    nav:'108.05', com:'123.025', heading:'007°', course:'091°', altitude:2500, baro:'30.02', range:35
  })
  expect(instrumentData({ ...p, controls },true).brightness).toBeLessThan(day.brightness)
})

test('备用放电提示与主母线低压告警分开，黑屏和自检时没有判读提示',()=>{
  const a=createActor(panel,{input:'cold'}).start()
  const data=()=>instrumentData(a.getSnapshot().context)
  expect(data().alert).toBeNull()
  a.send({type:'SET',id:'Standby',value:1})
  expect(data().alert).toBeNull()
  a.send({type:'TICK',ticks:25})
  expect(data().alert).toBe('STBY BATT')
  a.send({type:'SET',id:'Bat',value:1})
  expect(data().alert).toBeNull()
  a.send({type:'SET',id:'Key',value:4})
  expect(data().alert).toBe('LOW VOLTS')
  a.send({type:'RELEASE'})
  expect(data().alert).toBeNull()
  a.send({type:'SET',id:'Standby',value:0})
  a.send({type:'SET',id:'Bat',value:0})
  expect(data().alert).toBeNull()
})
