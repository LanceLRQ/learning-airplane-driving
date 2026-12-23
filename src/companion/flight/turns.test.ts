import { expect, test } from 'vitest'
import { turns, TurnPractice } from './turns'
import { initialTurn, turnInput, turnView } from './turnsModel'

test('基础机动从稳定平飞开始，提供座舱定位和可复盘的异常现象',()=>{
  expect(turns.id).toBe('turns')
  expect(turns.title).toBe('基础机动')
  expect(turns.Practice).toBe(TurnPractice)
  expect(turns.steps.length).toBeGreaterThanOrEqual(4)
  expect(turns.steps.map(step=>step.spot)).toEqual(expect.arrayContaining(['attitude','hsi','height','ias','throttle']))
  expect(turns.issues.length).toBeGreaterThanOrEqual(3)
  expect(turns.cues.every(cue=>cue.length<=16)).toBe(true)
})

test.each([
  ['右','左','350°','005°','010°',1],
  ['左','右','010°','355°','350°',-1]
] as const)('跨北向%s转，先建立坡度，再看航向变化，接近目标就改平', (side,other,start,near,target,sign)=>{
  const initial=side==='右'?initialTurn:turnInput(initialTurn,'换情景')
  expect(turnView(initial)).toMatchObject({heading:start,selected:target,bank:0})
  const wrong=turnInput(initial,'向'+other+'滚转')
  expect(wrong.feedback).toContain('跨过正北')
  expect(turnView(wrong)).toMatchObject({heading:start,bank:0})
  const entry=turnInput(wrong,'向'+side+'滚转')
  expect(turnView(entry)).toMatchObject({heading:start,selected:target,bank:sign*10})
  expect(turnInput(entry,'改平机翼').feedback).toContain('过早')
  const close=turnInput(entry,'保持坡度')
  expect(turnView(close)).toMatchObject({heading:near,selected:target,bank:sign*10})
  expect(turnInput(close,'保持坡度').feedback).toContain('转过头')
  const done=turnInput(close,'改平机翼')
  expect(turnView(done)).toMatchObject({heading:target,selected:target,bank:0})
  expect(done.feedback).toContain('航向稳定')
  expect(turnInput(done,'再练一次')).toEqual(initial)
  expect(turnInput(close,'复位')).toEqual(initialTurn)
})

test('三组高度读数终点一样，依前后变化判读升降，换题清除反馈',()=>{
  let state=turnInput(initialTurn,'高度')
  for (const answer of ['正在下降','正在爬升','高度不变']) {
    const {heights,choices}=turnView(state)
    expect(heights[2]).toBe(3500)
    const trend=answer==='正在下降'?-1:answer==='正在爬升'?1:0
    expect(Math.sign(heights[1]-heights[0])).toBe(trend)
    expect(Math.sign(heights[2]-heights[1])).toBe(trend)
    expect(choices).toContain(answer)
    for (const choice of choices) {
      const result=turnInput(state,choice)
      expect(result.feedback.includes('判断正确')).toBe(choice===answer)
    }
    state=turnInput(turnInput(state,answer),'换情景')
    expect(state.feedback).toBe('')
  }
  expect(state).toEqual(turnInput(initialTurn,'高度'))
  expect(turnInput(state,'复位')).toEqual(initialTurn)
})
