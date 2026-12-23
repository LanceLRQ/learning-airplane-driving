import { expect, test } from 'vitest'
import { mission, MissionPractice } from './mission'
import { initialMission, missionInput, missionStages } from './missionModel'

test('从停机位练到稳定平飞，暂停后按主线六段回顾',()=>{
  expect(mission.id).toBe('mission')
  expect(mission.title).toBe('综合飞行')
  expect(mission.Practice).toBe(MissionPractice)
  expect(mission.before).toMatch(/塔台.*停机位.*平飞.*暂停/)
  expect(mission.cues).toHaveLength(3)
  expect(mission.steps.length).toBeGreaterThanOrEqual(6)
  expect(mission.steps.map(step=>step.spot)).toEqual(expect.arrayContaining(['heel','ias','height','trim']))
  expect(mission.issues.map(issue=>issue.id)).toEqual(['setup','startup','taxi','briefing','takeoff','climb'])
  expect(missionStages.map(stage=>stage.label)).toEqual(['设备','冷舱','滑行','简报','起飞','平飞'])
})

test.each([
  ['设备','盘面向右转','检查反向设置','盘面向左转','再试回中'],
  ['冷舱','转速回零','未持续运转','转速稳定，油压正常','已持续运转'],
  ['滑行','直线停稳','确认净空再走','刹车时向左偏','停稳后查刹车'],
  ['简报','只获滑行许可','在线前等待','获准进入等待','进入跑道等待'],
  ['起飞','转速突然回落','暂停游戏排查','发动机指示正常','轻拉驾驶盘'],
  ['平飞','高度稳定，升降率近零','暂停复盘','高度增加，升降率为正','继续改平']
])('%s段可试错，条件改变后要重新判断，复位回到设备段',(label,first,firstAnswer,second,secondAnswer)=>{
  const start=missionInput(initialMission,label)
  expect(start.scene.observation).toBe(first)
  expect(start.stage.choices).toEqual(expect.arrayContaining([firstAnswer,secondAnswer]))
  const retry=missionInput(start,secondAnswer)
  expect(retry.feedback).toContain('再选一次')
  const corrected=missionInput(retry,firstAnswer)
  expect(corrected.feedback).toContain('判断正确')
  const changed=missionInput(corrected,'换情景')
  expect(changed.scene.observation).toBe(second)
  expect(changed.feedback).toBe('')
  expect(missionInput(changed,firstAnswer).feedback).toContain('再选一次')
  const done=missionInput(changed,secondAnswer)
  expect(done.feedback).toContain('判断正确')
  expect(missionInput(done,'换情景')).toEqual(start)
  expect(missionInput(done,'复位')).toEqual(initialMission)
})

test('进入等待与获准起飞要分开判断，跳到下一段清空反馈',()=>{
  const hold=missionInput(initialMission,'简报')
  expect(missionInput(hold,'进入跑道等待').feedback).toContain('未获准进入')
  const cleared=missionInput(missionInput(hold,'换情景'),'进入跑道等待')
  expect(cleared.feedback).toContain('起飞许可')
  expect(missionInput(cleared,'平飞').feedback).toBe('')
})
