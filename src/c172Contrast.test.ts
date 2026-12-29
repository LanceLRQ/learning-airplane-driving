import { createActor } from 'xstate'
import { expect, test } from 'vitest'
import { beginContrast, contrastPanel } from './c172Contrast'
import { contrastRoute, type C172Contrast } from './courseRoutes'
import { examPanel } from './groundExam'
import { panel, initialPanel, readings, type Control } from './panel'
import { recorder } from './session'

function exercise(key:C172Contrast['key'],side:C172Contrast['side']) {
  const session=recorder(createActor(panel,{input:'cold'}).start())
  const {start,state}=contrastPanel({key,side})
  session.reset(start,state)
  const run=beginContrast(session,{key,side})
  const set=(id:Control,value:number)=>session.send({type:'SET',id,value})
  const check=()=>{
    if (key==='start') {
      run.point('Bat');run.point(170);run.point('FuelSelector');run.point('FuelShutoff');run.point('Mixture')
    } else {
      run.point(170);run.point(366)
    }
  }
  const crank=(ticks=18)=>{
    set('Key',4)
    session.step(ticks)
    session.release()
  }
  return {...session,run,set,check,crank}
}

test('只接受四组的明确起点，启动失电按 MASTER 联锁保留备用供电，充电两组只差 ALT',()=>{
  for(const key of ['mfd','start','rpm','charge']) for(const side of ['a','b'])
    expect(contrastRoute('#/cockpit/contrast/'+key+'/'+side)).toEqual({key,side})
  for(const hash of ['charge','start/a/x','mfd/c','com2/a']) expect(contrastRoute('#/cockpit/contrast/'+hash)).toBeUndefined()
  const off=exercise('start','a').state(), dry=initialPanel('dry-start')
  expect(off).toEqual({...dry,controls:{...dry.controls,Bat:0,Alt:0}})
  expect(readings(off)).toMatchObject({mainVolts:null,rpm:0,pfd:'on'})
  expect(exercise('start','b').state()).toEqual(dry)
  expect(exercise('rpm','a').state()).toEqual(dry)
  expect(exercise('rpm','b').state()).toEqual(initialPanel('primed-start'))
  const charge=exercise('charge','a').state()
  expect(charge).toEqual(examPanel('charge','Alt'))
  expect(exercise('charge','b').state()).toEqual({...charge,controls:{...charge.controls,Alt:1}})
})

test.each(['a','b'] as const)('右屏 %s 必须亲手取证，自检期间不得复读',side=>{
  const {run,step,set}=exercise('mfd',side)
  run.point(side==='a'?0:37,'mfd')
  run.point('Bus2')
  if(side==='a') {run.point('Bat');set('Bus2',1)}
  run.point(604,'mfd')
  expect(run.step().done).toBeFalsy()
  step(30)
  run.point(604)
  expect(run.step().done).toBeFalsy()
  run.point(604,'mfd')
  expect(run.step().done).toBe(true)
  set('Bus2',0)
  expect(run.step().done).toBeFalsy()
})

test.each(['a','b'] as const)('充电 %s 核对主电池，错屏、重复取样和失效证据不能过关',side=>{
  const {run,set}=exercise('charge',side)
  run.point('Alt');run.point(604);run.point(680,'mfd')
  set('Alt',1)
  run.point(604,'mfd');run.point(604,'mfd')
  expect(run.step().done).toBeFalsy()
  set('Alt',side==='a'?0:1)
  run.point('Alt');run.point(604,'mfd');run.point(680,'mfd')
  set('Alt',1)
  run.point(604,'mfd');run.point(680,'mfd')
  expect(run.step().done).toBe(true)
  set('Bat',0)
  run.point(604);run.point(680)
  expect(run.step().done).toBeFalsy()
})

for (const [key,side] of [['start','a'],['start','b'],['rpm','a'],['rpm','b']] as const)
  test(key+' '+side+' 先查实际机况，再比较松匙前后，亲手复读稳定转速、流量与绿区油压',()=>{
    const {run,check,crank,set,step,state}=exercise(key,side)
    check()
    if(key!=='rpm' || side==='a') {
      crank()
      step(12)
      run.point(170);run.point(366)
      expect(run.samples()).toContainEqual(expect.stringContaining(key==='start' && side==='a'?'0 RPM':'210 RPM'))
      expect(run.step().done).toBeFalsy()
      set('Alt',1);set('Key',0);set('FuelPump',1);set('Mixture',1)
      step(10)
      run.point(281)
      set('Mixture',0);set('FuelPump',0);set('Key',3)
    }
    crank()
    expect(run.samples()).toContainEqual(expect.stringContaining('760 RPM'))
    set('Mixture',1)
    run.point(366)
    expect(run.step().done).toBeFalsy()
    step(100)
    run.point(170);run.point(281)
    expect(run.step().done).toBeFalsy()
    run.point(366)
    expect(run.step().done).toBe(true)
    expect(state().engine).toBe('running')
    expect(run.samples()).toContainEqual(expect.stringContaining('66 PSI'))
    set('Mixture',0)
    expect(run.step().done).toBeFalsy()
  })

test('松匙前推红杆或短暂点着后未推杆，均不能用当前读数证明已按题意自持',()=>{
  for(const early of [false,true]) {
    const {run,check,set,step,release}=exercise('rpm','b')
    check()
    set('Key',4)
    step(16)
    if(early) set('Mixture',1)
    release()
    step(120)
    run.point(170);run.point(281);run.point(366)
    expect(run.step().done).toBeFalsy()
  }
})

test('先改电源、提前预注或错过自检，均不能补填起点读数',()=>{
  const a=exercise('start','a')
  a.set('Alt',1);a.check();a.crank();a.step(15)
  expect(a.run.samples()).toEqual([])
  const b=exercise('rpm','a')
  b.check();b.set('FuelPump',1);b.set('Mixture',1);b.step(10)
  b.set('Mixture',0);b.set('FuelPump',0);b.check()
  expect(b.run.samples()).toEqual([])
  const m=exercise('mfd','b')
  m.step(40);m.run.point(37,'mfd')
  expect(m.run.step().title).toContain('错过自检')
})

test('改变负载后不能拼接充电初查，松匙后断电也必须重新取证',()=>{
  const a=exercise('charge','a')
  a.run.point('Alt');a.run.point(680,'mfd')
  a.set('Taxi',0)
  expect(a.run.samples()).toEqual([])
  const b=exercise('rpm','a')
  b.check();b.crank();b.step(20);b.run.point(170)
  b.set('Standby',0);b.set('Bat',0)
  b.set('Alt',1);b.set('Standby',1);b.step(30)
  b.run.point(366)
  expect(b.run.step().title).toContain('松匙后复读')
})

test('不能用中断回位或未核实的预注代替松手和供油取证',()=>{
  const a=exercise('rpm','b')
  a.check();a.set('Key',4);a.step(20);a.send({type:'RELEASE',cause:'interruption'})
  expect(a.run.step().title).toBe('重新开始')
  const b=exercise('start','b')
  b.check();b.crank();b.step(20);b.run.point(170);b.run.point(366)
  b.set('Key',0);b.set('FuelPump',1);b.set('Mixture',1);b.step(10)
  b.set('Mixture',0);b.set('FuelPump',0)
  expect(b.run.step().title).toContain('核对预注流量')
})

test.each(['a','b'] as const)('充电 %s 不能在慢车状态用低转速放电替换初始条件',side=>{
  const a=exercise('charge',side)
  a.set('Throttle',0);a.step(80)
  expect(readings(a.state())).toMatchObject({steady:true,charging:false})
  a.run.point('Alt');a.run.point(604,'mfd');a.run.point(680,'mfd')
  expect(a.run.step().title).toBe('起点已改变')
  expect(a.run.samples()).toEqual([])
})
