import { expect, test } from 'vitest'
import { climb, ClimbPractice } from './climb'
import { initialTrim, trimInput, trimView } from './climbModel'

test('从初始爬升到平飞，能找到读数、油门和配平轮，能按五种现象复盘',()=>{
  expect(climb.id).toBe('climb')
  expect(climb.title).toBe('爬升与平飞')
  expect(climb.Practice).toBe(ClimbPractice)
  expect(climb.steps.length).toBeGreaterThanOrEqual(4)
  expect(climb.steps.map(step=>step.spot)).toEqual(expect.arrayContaining(['hsi','ias','attitude','height','vsi','throttle','trim']))
  expect(climb.issues.map(issue=>issue.id)).toEqual(['nose-up','nose-down','oscillation','speed-loss','release'])
  expect(climb.issues.find(issue=>issue.id==='release')?.next).toContain('回中')
})

const level={pitch:'稳定',speed:'稳定',height:'稳定',vsi:'近零'}
const rising={pitch:'上仰',speed:'下降',height:'上升',vsi:'为正'}
const falling={pitch:'下俯',speed:'增加',height:'下降',vsi:'为负'}

test('前推稳住时松手会抬头，先稳住才能调配平，向前转逐步卸力',()=>{
  expect(trimView(initialTrim)).toMatchObject({...level,force:'持续前推'})
  const released=trimInput(initialTrim,'模拟松手')
  expect(trimView(released)).toMatchObject({...rising,effort:0})
  expect(trimInput(released,'向前转')).toEqual(released)
  const held=trimInput(released,'重新稳住')
  const lighter=trimInput(held,'向前转')
  expect(lighter.feedback).toContain('向前推的力减轻')
  expect(trimView(lighter)).toMatchObject({...level,force:'轻轻前推'})
  expect(trimView(trimInput(lighter,'模拟松手'))).toMatchObject(rising)
  const balanced=trimInput(lighter,'向前转')
  expect(balanced.feedback).toContain('无需持续用力')
  expect(trimView(balanced)).toMatchObject({...level,effort:0})
  expect(trimView(trimInput(balanced,'模拟松手'))).toMatchObject(level)
})

test('后拉稳住时松手会低头，向前转更费力，向后转才能卸力',()=>{
  const pull=trimInput(initialTrim,'起初后拉')
  expect(trimView(pull)).toMatchObject({...level,force:'持续后拉'})
  expect(trimView(trimInput(pull,'模拟松手'))).toMatchObject(falling)
  const wrong=trimInput(pull,'向前转')
  expect(wrong.feedback).toContain('更费力')
  expect(wrong.feedback).toContain('反向转配平轮')
  expect(Math.abs(trimView(wrong).effort)).toBeGreaterThan(Math.abs(trimView(pull).effort))
  expect(trimView(wrong)).toMatchObject(level)
  const lighter=trimInput(pull,'向后转')
  expect(lighter.feedback).toContain('向后拉的力减轻')
  const balanced=trimInput(lighter,'向后转')
  expect(trimView(balanced).effort).toBe(0)
  expect(trimView(trimInput(balanced,'模拟松手'))).toMatchObject(level)
})

test('反向和过量都有反馈，过量后所需力反向，换情景或复位清除旧操作',()=>{
  expect(trimInput(initialTrim,'向后转').feedback).toMatch(/更费力.*反向转配平轮/)
  const balanced=trimInput(trimInput(initialTrim,'向前转'),'向前转')
  const over=trimInput(balanced,'向前转')
  expect(over.feedback).toContain('转过头')
  expect(trimView(over)).toMatchObject({...level,force:'轻轻后拉'})
  expect(trimView(trimInput(over,'模拟松手'))).toMatchObject(falling)
  expect(trimView(trimInput(over,'向后转')).effort).toBe(0)
  const changed=trimInput(trimInput(over,'模拟松手'),'起初后拉')
  expect(changed).toEqual(trimInput(initialTrim,'起初后拉'))
  expect(trimInput(changed,'复位')).toEqual(initialTrim)
})
