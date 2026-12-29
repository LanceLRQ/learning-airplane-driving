import { expect, test } from 'vitest'
import { createActor } from 'xstate'
import { panel, type Command, type Control } from './panel'
import {
  assess, capture, emptyChecks, invalidate, observe, questions, topics,
  type Answers, type Screen
} from './assessment'

function aircraft() {
  const actor = createActor(panel,{input:'cold'}).start()
  const state = () => actor.getSnapshot().context
  let checks = emptyChecks, answers:Answers = {}, at = 0
  function send(input:Command) {
    const before = state()
    actor.send(input)
    if (input.type === 'TICK') at += input.ticks
    checks = observe(checks,before,state())
    answers = invalidate(answers,before,state())
  }
  const set = (id:Control,value:number) => send({type:'SET',id,value})
  const tick = (ticks:number) => send({type:'TICK',ticks})
  const release = () => send({type:'RELEASE'})
  const pick = (row:number,screen:Screen='mfd') => capture(state(),screen,row,at)
  function prepare() {
    set('Standby',-1)
    release()
    set('Standby',1)
    set('Beacon',1)
    set('ParkBrake',1)
    set('Alt',1)
    set('Throttle',.1)
    set('Mixture',1)
    tick(30)
  }
  function prime() {
    set('FuelPump',1)
    tick(6)
    set('FuelPump',0)
    set('Mixture',0)
  }
  function start() {
    set('Key',4)
    for (let i=0;i<18;i++) tick(1)
    release()
    set('Mixture',1)
    tick(100)
    set('Bus1',1)
    set('Bus2',1)
    tick(30)
  }
  function stop() {
    set('Mixture',0)
    tick(40)
    set('Bus1',0)
    set('Bus2',0)
    set('Mixture',1)
  }
  function answer(screen:Screen='mfd') {
    answers = {
      engine:{picks:[pick(170,screen)],choice:'持续运转'},
      oil:{picks:[pick(366,screen)],choice:'压力在绿色区'},
      power:{picks:[pick(680,screen),pick(604,screen)],choice:'发电机供电，主电池充电'}
    }
    return answers
  }
  return {
    state,set,tick,pick,prepare,prime,start,stop,answer,
    checks:()=>checks, answers:()=>answers,
    submit:(a=answers)=>assess(state(),checks,a)
  }
}

function running() {
  const a = aircraft()
  a.prepare()
  a.prime()
  a.start()
  a.answer()
  return a
}

test('黑屏、自检和非表区没有读数，通电后零转速也不能通过',()=>{
  const a = aircraft()
  expect(assess(a.state(),emptyChecks,{}).passed).toBe(false)
  expect(a.pick(170,'display').value).not.toContain('0 RPM')
  a.set('Standby',1)
  expect(a.pick(170,'display').value).toContain('自检')
  a.tick(30)
  expect(a.pick(170,'display')).toMatchObject({at:30,label:'RPM',value:'0 RPM'})
  expect(a.pick(366,'display').value).toContain('0 PSI')
  expect(a.pick(366,'display').value).toContain('红色')
  expect(a.pick(604,'display').value).toBe('M — / E 24.5 V')
  expect(a.pick(680,'display').value).toMatch(/—.*-3/)
  expect(a.pick(0,'display')).toMatchObject({row:0,value:'位置已记录'})
  expect(a.pick(170).value).not.toContain('0 RPM')
  expect(a.submit(a.answer('display')).passed).toBe(false)
})

test('点亮的地图和姿态区只记录位置，交卷后才指出所选仪表不对',()=>{
  const a = running()
  for (const pick of [a.pick(0),a.pick(170,'display')]) {
    expect(pick).toMatchObject({row:0,value:'位置已记录'})
    const result = a.submit({engine:{picks:[pick],choice:'持续运转'}})
    expect(result.findings.at(-3)?.detail).toContain('所选仪表不对')
  }
  expect(a.pick(170)).toMatchObject({row:170,value:'850 RPM'})
})

test('备用电池单独放电时可以读对三项，未启动仍不能通过',()=>{
  const a = aircraft()
  a.set('Standby',1)
  a.tick(30)
  const result = a.submit({
    engine:{picks:[a.pick(170,'display')],choice:'未运转'},
    oil:{picks:[a.pick(366,'display')],choice:'压力未建立'},
    power:{picks:[a.pick(604,'display'),a.pick(680,'display')],choice:'电池供电'}
  })
  expect(result.passed).toBe(false)
  expect(result.findings.slice(-3).map(f=>f.ok)).toEqual([true,true,true])
})

test('认出黑屏读数不可用时复盘肯定观察，但仍要重新取得启动后的证据',()=>{
  const a=aircraft()
  const result=a.submit({engine:{picks:[a.pick(0,'display')],choice:'读数不可用'}})
  expect(result.passed).toBe(false)
  expect(result.findings.at(-3)).toMatchObject({ok:false,topic:'engine'})
  expect(result.findings.at(-3)!.detail).toContain('正确识别')
  expect(result.findings.at(-3)!.detail).not.toContain('仪表不对')
  expect(result.findings.find(f=>f.title==='发电状态')!.detail).toContain('不可见')
})

test('复盘只用交卷时能看到的证据讲解结果，黑屏不猜读数',()=>{
  const a = aircraft()
  const reasons = () => a.submit().findings.slice(-3).map(f=>f.explanation)
  for (const detail of reasons()) expect(detail).toContain('不可用')
  expect(reasons().join('')).not.toMatch(/0 RPM|0 PSI|电池供电/)
  a.set('Standby',1)
  a.tick(30)
  expect(reasons()[0]).toMatch(/0 RPM.*未运转/)
  expect(reasons()[1]).toMatch(/0 PSI.*压力未建立/)
  expect(reasons()[2]).toMatch(/24\.5.*-3.*放电/)
  a.prepare()
  a.prime()
  a.start()
  expect(reasons()[0]).toMatch(/850 RPM.*持续运转/)
  expect(reasons()[1]).toMatch(/66 PSI.*绿色区/)
  expect(reasons()[2]).toMatch(/28.1.*\+4.*充电/)
})

test('停机时调油门、混合比和磁电机未改变读数，已选表位继续有效',()=>{
  const a = aircraft()
  a.prepare()
  const previous = a.answer('display')
  a.set('Throttle',.2)
  a.set('Mixture',0)
  a.set('Key',3)
  expect(a.answers()).toBe(previous)
})

test('仅带转会有转速和低压提示，持续按住 START 即使稳定也不能通过',()=>{
  const a = aircraft()
  a.prepare()
  a.set('Key',4)
  a.tick(8)
  expect(a.pick(170,'display').value).toBe('210 RPM')
  expect(a.pick(604,'display').value).toMatch(/21.7.*21.7.*红色/)
  expect(a.checks().startReady).toBe(false)
  expect(a.submit(a.answer('display')).passed).toBe(false)
  const b = running()
  b.set('Key',4)
  b.tick(50)
  expect(b.submit(b.answer()).passed).toBe(false)
})

test('完整启动后采集屏幕舍入值，电气先点电流也能通过，三个判读排在最后',()=>{
  const a = running()
  expect(a.checks()).toEqual({tested:true,primed:true,startReady:true})
  expect(a.pick(170).value).toBe('850 RPM')
  expect(a.pick(281).value).toBe('2.8 GPH')
  expect(a.pick(366).value).toBe('66 PSI')
  expect(a.pick(604).value).toMatch(/28.1.*28.1/)
  expect(a.pick(680).value).toMatch(/\+4.*0/)
  const result = a.submit()
  expect(result.passed).toBe(true)
  expect(result.findings.filter(f=>f.topic)).toHaveLength(3)
  expect(result.findings.slice(-3).map(f=>f.topic)).toEqual(['engine','oil','power'])
  for (const topic of topics) {
    expect(questions[topic].options).toContain(a.answers()[topic]!.choice)
    expect(questions[topic].options).toContain('读数不可用')
  }
})

test('无预注也能靠持续供油点火，练习仍要求停机时完成预注',()=>{
  const a = aircraft()
  a.prepare()
  a.start()
  expect(a.state().engine).toBe('running')
  a.set('FuelPump',1)
  a.tick(30)
  a.set('FuelPump',0)
  expect(a.checks().primed).toBe(false)
  expect(a.submit(a.answer()).passed).toBe(false)
  const b = aircraft()
  b.prepare()
  b.set('FuelPump',1)
  b.tick(5)
  expect(b.checks().primed).toBe(false)
  b.tick(1)
  expect(b.checks().primed).toBe(true)
})

test('停机预注在进入带转的同一拍达标，点火后仍保留预注记录',()=>{
  const a = aircraft()
  a.prepare()
  a.set('FuelPump',1)
  a.tick(5)
  expect(a.checks().primed).toBe(false)
  a.set('Key',4)
  a.tick(1)
  expect(a.state()).toMatchObject({engine:'cranking',prime:6})
  a.set('FuelPump',0)
  a.set('Mixture',0)
  a.start()
  expect(a.checks()).toMatchObject({primed:true,startReady:true})
  expect(a.submit(a.answer()).passed).toBe(true)
})

test('准备不足时运转后补开信标和重拨 START 无效，停机后完整重试可恢复',()=>{
  const a = aircraft()
  a.prepare()
  a.prime()
  a.set('Beacon',0)
  a.start()
  a.set('Beacon',1)
  a.set('Bus1',0)
  a.set('Bus2',0)
  a.start()
  expect(a.checks().startReady).toBe(false)
  expect(a.submit(a.answer()).passed).toBe(false)
  a.stop()
  a.prime()
  a.start()
  expect(a.submit(a.answer()).passed).toBe(true)
})

test('前一次点火已消耗预注，完全停机再启动不能借用上一次的准备',()=>{
  const a = running()
  a.stop()
  a.start()
  expect(a.checks().primed).toBe(true)
  const failed = a.submit(a.answer())
  expect(failed.passed).toBe(false)
  expect(failed.findings.filter(f=>!f.ok).map(f=>f.detail).join('')).toContain('预注')
  a.stop()
  a.prime()
  a.start()
  expect(a.submit(a.answer()).passed).toBe(true)
})

test('必要检查和当前状态独立于答案，误操作后仍需恢复正确位置',()=>{
  const a = running()
  expect(a.submit().passed).toBe(true)
  expect(assess(a.state(),{...a.checks(),tested:false},a.answers()).passed).toBe(false)
  for (const id of ['ParkBrake','FuelSelector','FuelShutoff','Beacon','Standby','Bat','Alt',
    'Bus1','Bus2','FuelPump','Mixture','Key'] as const) {
    const b = running()
    b.set(id,id==='Key' ? 2 : 1-b.state().controls[id])
    expect(b.submit(b.answer()).passed,id).toBe(false)
  }
  a.set('Beacon',0)
  const issues = a.submit().findings.filter(f=>!f.ok)
  expect(issues).toHaveLength(1)
  expect(issues[0].detail).toContain('BCN')
  expect(issues[0].detail).not.toContain('MASTER')
})

test('错表、非表区、伪造屏幕或值、重复选电流及漏答都不能代替仪表证据',()=>{
  const a = running()
  const {engine,power} = a.answers()
  const rpm = engine!.picks[0]
  for (const pick of [a.pick(281),a.pick(0),a.pick(170,'display'),
    {...rpm,screen:'display' as const},{...rpm,value:'900 RPM'},{...rpm,label:'OIL PRES'}]) {
    const result = a.submit({...a.answers(),engine:{...engine,picks:[pick]}})
    expect(result.passed).toBe(false)
    expect(result.findings.at(-3)?.detail).toContain('RPM')
  }
  for (const picks of [[a.pick(680)],[a.pick(680),a.pick(680)],[a.pick(604),a.pick(281)]])
    expect(a.submit({...a.answers(),power:{...power,picks}}).passed).toBe(false)
  for (const choice of [undefined,'压力未建立','读数不可用']) {
    const result = a.submit({...a.answers(),oil:{picks:[a.pick(366)],choice}})
    expect(result.findings.filter(f=>!f.ok).map(f=>f.topic)).toEqual(['oil'])
    expect(result.passed).toBe(false)
  }
})

test('ALT 变化只影响电气，恢复供电仍需重选，未答完的证据也会过期',()=>{
  const a = running()
  const original = a.answers(), checks = a.checks()
  a.set('Taxi',1)
  a.tick(5)
  expect(a.checks()).toBe(checks)
  expect(a.answers()).toBe(original)
  const before = a.state()
  a.set('Alt',0)
  const next = invalidate({power:{picks:[original.power!.picks[0]]}},before,a.state())
  expect(next.power!.stale).toBe(true)
  a.set('Alt',1)
  expect(original.power!.stale).toBeUndefined()
  expect(a.answers().engine).toBe(original.engine)
  expect(a.answers().oil).toBe(original.oil)
  expect(a.answers().power!.stale).toBe(true)
  expect(a.submit().passed).toBe(false)
  expect(a.submit().findings.at(-1)!.detail).toContain('过期')
})

test('断电再上电和主副屏迁移不能沿用旧表位，双备份可在任一屏选择',()=>{
  const a = running()
  a.set('Bat',0)
  a.set('Alt',1)
  a.tick(30)
  for (const topic of topics) expect(a.answers()[topic]!.stale).toBe(true)
  a.set('Bus2',0)
  a.answer('display')
  a.set('Bus2',1)
  expect(a.answers().engine!.stale).toBeUndefined()
  a.tick(30)
  expect(a.answers().engine!.stale).toBe(true)
  a.set('Backup',1)
  expect(a.submit(a.answer('display')).passed).toBe(true)
  a.set('Backup',0)
  expect(a.submit().passed).toBe(false)
  expect(a.submit(a.answer()).passed).toBe(true)
})

test('切断点火或供油即便下一拍前改回，也需重新确认相关证据',()=>{
  for (const id of ['Key','Mixture','FuelShutoff'] as const) {
    const a = running()
    const previous = a.state().controls[id]
    a.set(id,0)
    expect(a.submit().passed).toBe(false)
    a.set(id,previous)
    for (const topic of topics) expect(a.answers()[topic]!.stale,id).toBe(true)
  }
})

test('数显相同时仍需跟踪原始转速和稳定状态，油压值变化时更新其证据',()=>{
  const a = running()
  a.set('Throttle',.101)
  a.tick(1)
  expect(a.pick(170).value).toBe('850 RPM')
  expect(a.answers().engine!.stale).toBe(true)
  expect(a.answers().oil!.stale).toBeUndefined()
  a.set('Throttle',.2)
  a.tick(20)
  expect(a.answers().oil!.stale).toBe(true)
  const rpm = a.pick(170).value
  a.answer()
  a.tick(40)
  expect(a.pick(170).value).toBe(rpm)
  expect(a.answers().engine!.stale).toBe(true)
  expect(a.answers().oil!.stale).toBeUndefined()
})

test('充电读数不变也要重核已断开的航电路径，其他有效证据保留',()=>{
  const a=running()
  a.set('Bus1',0)
  a.set('Bus1',1)
  expect(a.answers().power?.stale).toBe(true)
  expect(a.answers().engine?.stale).toBeUndefined()
  expect(a.answers().oil?.stale).toBeUndefined()
  expect(a.submit().passed).toBe(false)
})

test('发动机仍转但两屏全黑，自检期间也不能以隐藏 RPM 证明持续运转',()=>{
  const a=aircraft()
  a.prepare();a.prime();a.start()
  const running=()=>a.submit().findings.find(f=>f.title==='持续运转')
  expect(running()?.ok).toBe(true)
  a.set('Standby',0);a.set('Bat',0)
  expect(a.state().engine).toBe('running')
  expect(running()?.ok).toBe(false)
  a.set('Bat',1)
  expect(running()?.ok).toBe(false)
  a.tick(30)
  expect(running()?.ok).toBe(true)
})
