import { expect, test } from 'vitest'
import { goaround, GoAroundPractice } from './goaround'
import { scenarios } from './goaroundModel'
import { lessonGroups } from './lessons'

test('本场第三课接在最后进近之后，复飞可独立完成',()=>{
  const local=lessonGroups.find(group=>group.title==='本场起落')!
  expect(local.items[1].next).toEqual({title:'继续进近还是复飞',href:'#flight/goaround'})
  expect(local.items[2]).toMatchObject({id:'goaround',number:'03',Practice:GoAroundPractice})
  expect(goaround.before).toMatch(/KHQZ.*36.*左航线/)
  expect(goaround.cues).toHaveLength(3)
  expect(goaround.cues.every(cue=>cue.length<=16)).toBe(true)
  expect(goaround.question).toContain('复飞也能完成本课')
  expect(goaround.issues.some(issue=>issue.symptom.includes('没看清'))).toBe(true)
  expect(goaround.issues.every(issue=>issue.explain && issue.next)).toBe(true)
})

test('保持视景只换塔台指令就要改变决定，有许可仍须辨认冲突和严重失稳',()=>{
  const [clear,ordered,occupied,unstable,incomplete]=scenarios
  expect(ordered.view).toBe(clear.view)
  expect(clear.tower).toContain('Cleared to land')
  expect(ordered.tower).toContain('Go around')
  expect(occupied.tower).toBe(clear.tower)
  expect(unstable.tower).toBe(clear.tower)
  expect(incomplete.view).toBe(clear.view)
  expect(scenarios.map(s=>[s.decision,s.reason])).toEqual([
    ['可继续进近','条件均满足'],['应复飞','收到复飞指令'],['应复飞','跑道有冲突'],
    ['应复飞','进近已失稳'],['资料不足','缺少许可信息']
  ])
  expect(unstable.why).toMatch(/复飞/)
  expect(incomplete.why).toMatch(/读题.*复飞/)
})

test('按机型示例核对动力、控向、首次和后续减襟翼、实际爬升与重新加入',()=>{
  expect(goaround.steps.every(step=>step.action && step.where && step.why && step.check)).toBe(true)
  expect(goaround.steps.map(step=>step.spot)).toEqual(expect.arrayContaining(['throttle','heel','flaps','ias','vsi','trim','hsi']))
  const text=goaround.steps.map(s=>[s.action,s.where,s.why,s.check].join('')).join('')
  expect(text).toMatch(/全油门.*GA.*RPM.*满襟翼.*部分收.*指针.*越障.*UP/)
  expect(text).toMatch(/空速.*升降率.*当前高度.*侧风边.*下风边.*新.*许可/)
  expect(text).not.toMatch(/\d+\s*(KIAS|°)/)
})
