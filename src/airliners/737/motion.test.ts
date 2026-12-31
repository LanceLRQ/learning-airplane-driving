import { expect,test } from 'vitest'
import { move } from './motion'

test('转旋钮、按键与读窗分离，启动选择器不联动启动手柄和另一台发动机',()=>{
  const first=move({},'eng-start-1','back')
  expect(first.state).toEqual({'eng-start-1':-1})
  expect(first.message).toContain('GRD')
  expect(move(first.state,'eng-start-1','forward').message).toContain('OFF')
  const second=move(first.state,'start-2','forward')
  expect(second.message).toContain('IDLE')
  expect(second.state).toEqual({'eng-start-1':-1,'start-2':1})
  expect(move(second.state,'start-2','back').message).toContain('CUTOFF')
  expect(move(second.state,'speedWindow','forward').state).toEqual(second.state)
  expect(move(second.state,'hdg-sel','back').state).toEqual(second.state)
  expect(move(second.state,'heading','back').state).toMatchObject({heading:-1})
  expect(move(second.state,'hdg-sel').pulse).toBe('hdg-sel')
})

test('右发选择器到 GRD 后再退保留原状态，反向转动和重复按键仍有动作',()=>{
  const grd=move({},'eng-start-2','back').state
  const stop=move(grd,'eng-start-2','back')
  expect(stop.message).toBe('已到限位 · GRD')
  expect(stop.state).toBe(grd)
  expect(stop.pulse).toBeUndefined()
  const off=move(grd,'eng-start-2','forward')
  expect(off.state).toEqual({'eng-start-2':0})
  const first=move(off.state,'hdg-sel')
  expect(move(first.state,'hdg-sel').pulse).toBe('hdg-sel')
})

test('盖下拨杆只在抬盖后可动，双轮同步，瞬时选择回弹',()=>{
  expect(move({},'bus-switch').state).toEqual({})
  const open=move({},'bus-transfer')
  expect(open.state).toEqual({'bus-transfer':1})
  expect(move(open.state,'bus-switch').state['bus-switch']).toBe(1)
  expect(move({},'apu-gen-2').pulse).toBe('apu-gen-2')
  expect(move({},'apu-gen-2').state).toEqual({})
  expect(move(move({},'trim').state,'right-trim','back').state.trim).toBe(0)
  expect(move({},'right-exec').pulse).toBe('right-exec')
})

test('限位不能越过配平刻度，非按键的状态灯不下压，合上护盖时回到受保护档位',()=>{
  let state={}
  for(let i=0;i<40;i++) state=move(state,'trim').state
  expect(move(state,'trim').message).toContain('限位')
  for(const node of ['headingWindow','rtp-active','exec-light','gen-off-2','fuel-fwd-2Low'])
    expect(move({},node,'press').pulse).toBeUndefined()
  const closed=move({'bus-transfer':1,'bus-switch':1},'bus-transfer')
  expect(closed.state).toEqual({'bus-transfer':0,'bus-switch':0})
  expect(move(closed.state,'bus-transfer','back').state).toBe(closed.state)
})

test('按动发射选择、导航键、指引选择和机构，独立灯与窗口不能当键按',()=>{
  for(const node of ['nav-1','right-nav-CLR','mic-7','right-rtp-1','right-wxr','right-ptt','irs-key-1'])
    expect.soft(move({},node).pulse,node).toBe(node)
  for(const node of ['nav-act','right-nav-stby','mic-on-2','right-rtp-on-2','right-rtp-active','irs-1-0'])
    expect.soft(move({},node).pulse,node).toBeUndefined()
  expect(move({},'disengage').message).toContain('放下')
})

test('预选窗读回区分同名左右旋钮，向左跨过零位时绕回，配平始终落在模型刻度内',()=>{
  const course=move({},'course','back')
  expect.soft(course.message).toContain('359')
  expect.soft(move(course.state,'right-course').message).toContain('001')
  expect.soft(move({},'altitude').message).toContain('10100')
  expect.soft(move({},'speed','back').message).toContain('99')
  expect.soft(move({},'vs','back').message).toContain('-100')
  expect.soft(move({trim:-6},'right-trim','back').state.trim).toBe(-6)
  expect.soft(move({trim:9},'trim').state.trim).toBe(9)
})
