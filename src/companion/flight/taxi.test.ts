import { expect, test } from 'vitest'
import { taxi } from './taxi'
import { initialTaxi, taxiInput } from './taxiModel'

test('滑行课分别定位脚蹬、脚尖刹车和驻车柄，能按现象回看',()=>{
  expect(taxi.id).toBe('taxi')
  expect(taxi.title).toBe('地面滑行')
  expect(taxi.steps.length).toBeGreaterThanOrEqual(4)
  expect(taxi.steps.map(step=>step.spot)).toEqual(expect.arrayContaining(['heel','toe','brake']))
  expect(taxi.issues.length).toBeGreaterThanOrEqual(3)
  expect(taxi.issues.map(issue=>issue.id)).toEqual(expect.arrayContaining(['no-turn','brake-drag','weave']))
})

test('机头偏左时左舵使偏差增大，回中不能自动对正，右舵过量会偏右',()=>{
  const left=taxiInput(initialTaxi,'left')
  expect(left.heading).toBeLessThan(initialTaxi.heading)
  expect(taxiInput(left,'center')).toMatchObject({heading:left.heading,nearLine:false})
  const straight=taxiInput(initialTaxi,'right')
  expect(straight).toMatchObject({heading:0,nearLine:false})
  const right=taxiInput(straight,'right')
  expect(right.heading).toBeGreaterThan(0)
  expect(taxiInput(right,'left').heading).toBe(0)
})

test('对正后回中才沿线前进，等待线前继续踩舵不能代替制动，停稳可复位',()=>{
  const approach=taxiInput(taxiInput(initialTaxi,'right'),'center')
  expect(approach).toMatchObject({nearLine:true,stopped:false})
  expect(taxiInput(approach,'left')).toMatchObject({nearLine:true,stopped:false,feedback:expect.stringContaining('刹车')})
  const hold=taxiInput(approach,'brake')
  expect(hold).toMatchObject({nearLine:true,stopped:true,feedback:expect.stringContaining('许可')})
  expect(taxiInput(hold,'right')).toEqual(hold)
  expect(taxiInput(hold,'reset')).toEqual(initialTaxi)
})

test('也能在纠偏前停下，双轮制动不会替学员对正或移到等待线',()=>{
  const stop=taxiInput(initialTaxi,'brake')
  expect(stop).toMatchObject({heading:initialTaxi.heading,nearLine:false,stopped:true})
  expect(taxiInput(stop,'reset')).toEqual(initialTaxi)
})

test('图示偏转已到尽头时，同向输入不再声称偏差增大',()=>{
  const straight=taxiInput(initialTaxi,'right')
  for (const direction of ['left','right'] as const) {
    const limit=taxiInput(taxiInput(straight,direction),direction)
    const repeated=taxiInput(limit,direction)
    expect(repeated.heading).toBe(limit.heading)
    expect(repeated.feedback).toContain('最大偏转')
    expect(repeated.feedback).toContain(direction==='left'?'右舵':'左舵')
  }
})
