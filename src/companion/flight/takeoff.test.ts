import { expect, test } from 'vitest'
import { takeoff, TakeoffPractice } from './takeoff'
import { initialTakeoff, takeoffInput } from './takeoffModel'

test('第一次起飞从等待位置读完详解，按游戏许可和检查单连续练到初始爬升',()=>{
  expect(takeoff.id).toBe('takeoff')
  expect(takeoff.title).toBe('第一次起飞')
  expect(takeoff.Practice).toBe(TakeoffPractice)
  expect(takeoff.before).toMatch(/塔台.*等待位置.*操作详解.*检查单.*许可.*初始爬升.*暂停/)
  expect(takeoff.steps.length).toBeGreaterThanOrEqual(4)
  expect(takeoff.steps.map(step=>step.spot)).toEqual(expect.arrayContaining(['throttle','heel','mfd','ias','attitude']))
  expect(takeoff.issues.length).toBeGreaterThanOrEqual(3)
})

test('方向修正看实际偏转，换情景后重新判断，不能一直踩同一边',()=>{
  expect(initialTakeoff.scene).toMatchObject({phase:'滑跑',heading:'偏左',speed:'增加'})
  const wrong=takeoffInput(initialTakeoff,'轻踩左舵')
  expect(wrong.feedback).toContain('偏得更远')
  const right=takeoffInput(wrong,'轻踩右舵')
  expect(right.feedback).toContain('判断正确')
  const switched=takeoffInput(right,'换情景')
  expect(switched.scene.heading).toBe('偏右')
  expect(switched.feedback).toBe('')
  expect(takeoffInput(switched,'轻踩右舵').feedback).toContain('偏得更远')
  expect(takeoffInput(switched,'轻踩左舵').feedback).toContain('判断正确')
})

test('机头对正、空速增加，但未到清单抬轮参考时不能提前拉起',()=>{
  const straight=takeoffInput(takeoffInput(initialTakeoff,'换情景'),'换情景')
  expect(straight.scene).toMatchObject({heading:'对正',speed:'增加'})
  expect(takeoffInput(straight,'马上抬头').feedback).toContain('参考')
  expect(takeoffInput(straight,'保持滑跑').feedback).toContain('判断正确')
  expect(takeoffInput(straight,'换情景')).toEqual(initialTakeoff)
})

test('相同的抬头姿态，靠外界和高度趋势判断是否已离地爬升',()=>{
  const rotation=takeoffInput(initialTakeoff,'抬头')
  expect(rotation.scene.height).toBe('不变')
  expect(takeoffInput(rotation,'已在爬升').feedback).toContain('高度')
  expect(takeoffInput(rotation,'还不能确认爬升').feedback).toContain('判断正确')
  const off=takeoffInput(rotation,'换情景')
  expect(off.scene).toMatchObject({pitch:rotation.scene.pitch,height:'上升'})
  expect(takeoffInput(off,'已在爬升').feedback).toContain('判断正确')
})

test('动力正常，爬升中姿态偏高且空速持续下降时调整拉力，能复位',()=>{
  const climb=takeoffInput(initialTakeoff,'爬升')
  expect(climb.scene).toMatchObject({height:'上升',speed:'稳定'})
  const steady=takeoffInput(climb,'保持姿态')
  expect(steady.feedback).toContain('判断正确')
  const steep=takeoffInput(steady,'换情景')
  expect(steep.scene.pitch).toBeGreaterThan(climb.scene.pitch)
  expect(steep.scene.speed).toBe('下降')
  expect(takeoffInput(steep,'保持姿态').feedback).toContain('空速')
  const eased=takeoffInput(steep,'略松拉力')
  expect(eased.feedback).toContain('判断正确')
  expect(takeoffInput(eased,'复位')).toEqual(initialTakeoff)
})
