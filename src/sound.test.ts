import { expect, test } from 'vitest'
import { initial, advance, initialPanel, operateRadio, readings, setControl } from './panel'
import { contact, mechanical, soundState } from './sound'

test('实体开关与有档位的旋钮分开反馈，联锁的主开关只响一次', () => {
  expect(contact(initial,{...initial,Bat:1,Alt:1})).toBe('switch')
  expect(contact(initial,{...initial,Key:4})).toBe('switch')
  expect(contact(initial,{...initial,Flaps:1})).toBe('switch')
  expect(contact(initial,{...initial,Heading:359})).toBe('knob')
  expect(contact(initial,{...initial,COM:121725})).toBe('knob')
})

test('连续操作、未变档和批量恢复状态不产生开关声', () => {
  expect(contact(initial,{...initial,Throttle:.12,Pitch:.63})).toBeUndefined()
  expect(contact(initial,{...initial,Dim:.5})).toBeUndefined()
  expect(contact(initial,{...initial})).toBeUndefined()
  expect(contact(initial,{...initial,Bat:1,Bus1:1,Bus2:1,ParkBrake:1})).toBeUndefined()
})

test('按下与弹簧回位不同，普通退档不响回位声',()=>{
  expect(contact({...initial,Key:4},{...initial,Key:3})).toBe('spring')
  expect(contact({...initial,Standby:-1},initial)).toBe('spring')
  expect(contact({...initial,PttL:1},initial)).toBe('spring')
  expect(contact({...initial,Key:3},{...initial,Key:2})).toBe('switch')
  expect(contact({...initial,Standby:1},initial)).toBe('switch')
})

test('调台看实际选中的待用栏，双圈按输入格数响，换频和无电操作不转旋钮',()=>{
  const p=initialPanel('monitor')
  const turn={type:'COM',action:'inner',steps:-3,screen:'display'} as const
  const tuned=operateRadio(p,turn)
  expect(tuned.controls).toBe(p.controls)
  expect(mechanical(p,tuned,turn)).toEqual({kind:'knob',count:3})
  const swap={...turn,action:'swap'} as const
  expect(mechanical(tuned,operateRadio(tuned,swap),swap)?.kind).toBe('switch')
  const cold=initialPanel('cold')
  expect(mechanical(cold,operateRadio(cold,turn),turn)).toBeUndefined()
})

test('航向越过零只走实际短程，自动同步不补播几十格',()=>{
  const p=initialPanel('powered')
  const turn={type:'SET',id:'Heading',value:-2} as const
  const turned=setControl(p,turn)
  expect(mechanical(p,turned,turn)).toEqual({kind:'knob',count:2})
  expect(mechanical(turned,p,{type:'HDG'})?.kind).not.toBe('knob')
})

test('航电风扇分别随两条供电支路，开机自检和备用供电不替代风扇状态',()=>{
  const cold=initialPanel('cold')
  const off={...cold,controls:{...initial,Standby:1,Bus1:1,Bus2:1}}
  expect(soundState(off)).toMatchObject({frontFans:false,mfdFan:false,pump:false,starter:false,engine:0})
  const boot=setControl(off,{type:'SET',id:'Bat',value:1})
  expect(readings(boot).mfd).toBe('boot')
  expect(soundState(boot)).toMatchObject({frontFans:true,mfdFan:true})
  expect(soundState(initialPanel('mfd-off'))).toMatchObject({frontFans:true,mfdFan:false})
  expect(soundState(setControl(boot,{type:'SET',id:'Bus1',value:0}))).toMatchObject({frontFans:false,mfdFan:true})
})

test('泵声反映电泵负载，切断阀或混合比关闭时仍可有声而流量为零',()=>{
  const p=initialPanel('powered')
  const on=setControl(p,{type:'SET',id:'FuelPump',value:1})
  const rich=setControl(on,{type:'SET',id:'Mixture',value:1})
  const closed=setControl(rich,{type:'SET',id:'FuelShutoff',value:0})
  expect(readings(on).amps).toBeLessThan(readings(p).amps!)
  expect([on,rich,closed].map(p=>readings(p).flow)).toEqual([0,3.6,0])
  expect([on,rich,closed].map(p=>soundState(p).pump)).toEqual([true,true,true])
  expect(soundState(setControl(on,{type:'SET',id:'Bat',value:0})).pump).toBe(false)
  expect(soundState(initialPanel('shutdown')).pump).toBe(false)
})

test('带转中松匙或断电立即消除起动机，残余转速回落后不留发动机声',()=>{
  const held=advance(setControl(initialPanel('dry-start'),{type:'SET',id:'Key',value:4}),15)
  expect(soundState(held)).toMatchObject({starter:true,engine:0})
  expect(soundState(setControl(held,{type:'SET',id:'Bat',value:0})).starter).toBe(false)
  const released=setControl(held,{type:'SET',id:'Key',value:3})
  expect(released.engine).toBe('cranking')
  expect(soundState(released).starter).toBe(false)
  expect(soundState(advance(released,1)).engine).toBeGreaterThan(0)
  expect(soundState(advance(released,4))).toMatchObject({starter:false,engine:0})
})

test('短暂点火和稳定运转由机型决定，松匙后两种情形都不再有起动机声',()=>{
  const held=advance(setControl(initialPanel('primed-start'),{type:'SET',id:'Key',value:4}),18)
  expect(held.engine).toBe('firing')
  expect(soundState(held).starter).toBe(true)
  const released=setControl(held,{type:'SET',id:'Key',value:3})
  expect(soundState(released).starter).toBe(false)
  expect(soundState(released).engine).toBeGreaterThan(0)
  const stopped=advance(released,60)
  expect(soundState(stopped)).toMatchObject({starter:false,engine:0})
  const running=advance(setControl(released,{type:'SET',id:'Mixture',value:1}),60)
  expect(readings(running).steady).toBe(true)
  expect(soundState(running).engine).toBeGreaterThan(soundState(released).engine)
  expect(soundState(running).starter).toBe(false)
})
