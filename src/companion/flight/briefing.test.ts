import { expect, test } from 'vitest'
import { briefing, DeparturePractice } from './briefing'
import { departureInput, initialDeparture } from './briefingModel'

test('简报可查配平、襟翼、油路与试车位置，区分来风和许可',()=>{
  expect(briefing.id).toBe('briefing')
  expect(briefing.title).toBe('起飞前简报')
  expect(briefing.Practice).toBe(DeparturePractice)
  expect(briefing.steps.length).toBeGreaterThanOrEqual(4)
  expect(briefing.steps.map(step=>step.spot)).toEqual(expect.arrayContaining(['trim','flaps','selector','mfd','throttle']))
  expect(briefing.issues.length).toBeGreaterThanOrEqual(3)
  expect(briefing.cues.join('')).toContain('许可')
})

test('风从东来，27 自东向西是顺风，换 09 自西向东才迎风',()=>{
  expect(initialDeparture).toMatchObject({wind:'090',runway:null})
  const wrong=departureInput(initialDeparture,'27')
  expect(wrong.feedback).toMatch(/东端向西.*顺风/)
  const right=departureInput(wrong,'09')
  expect(right).toMatchObject({wind:'090',runway:'09'})
  expect(right.feedback).toMatch(/西端向东.*逆风.*许可/)
})

test('风从西来时答案相反，切换风向清空旧判断，复位回到第一题',()=>{
  const west=departureInput(departureInput(initialDeparture,'09'),'switch')
  expect(west).toMatchObject({wind:'270',runway:null})
  expect(west.feedback).not.toContain('顺风')
  expect(departureInput(west,'09').feedback).toMatch(/西端向东.*顺风/)
  const right=departureInput(west,'27')
  expect(right.feedback).toMatch(/东端向西.*逆风.*许可/)
  expect(departureInput(right,'switch')).toEqual(initialDeparture)
  expect(departureInput(right,'reset')).toEqual(initialDeparture)
})
