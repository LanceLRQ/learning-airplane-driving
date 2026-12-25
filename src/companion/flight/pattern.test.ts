import { expect, test } from 'vitest'
import { lessonGroups, lessons } from './lessons'
import { pattern, PatternPractice } from './pattern'
import { challenges, choices, legs } from './patternModel'

test('本场起落单独编号，旧任务的冷舱、综合飞行和选练跳转不跨组',()=>{
  const previous=lessonGroups.find(group=>group.title==='分段飞行任务')!
  expect(previous.items.map(item=>[item.id,item.number,item.next?.href])).toEqual([
    ['setup','01','#'],['taxi','03','#flight/briefing'],['briefing','04','#flight/takeoff'],
    ['takeoff','05','#flight/climb'],['climb','06','#flight/mission'],['mission','07',undefined],
    ['turns','选练',undefined]
  ])
  const local=lessonGroups.find(group=>group.title==='本场起落')!
  expect(local.items[0]).toMatchObject({id:'pattern',number:'01',title:'认跑道与起落航线'})
  expect(local.items[0].next?.href).toBe(local.items[1] && '#flight/'+local.items[1].id)
  expect(new Set(lessons.map(item=>item.id)).size).toBe(lessons.length)
})

test('按当前游戏条件核对方向和许可，逐段详解能定位航向和姿态，没看清也可补练',()=>{
  expect(pattern.Practice).toBe(PatternPractice)
  expect(pattern.before).toMatch(/KHQZ.*36.*左航线/)
  expect(pattern.cues).toHaveLength(3)
  expect(pattern.cues.every(cue=>cue.length<=16)).toBe(true)
  expect(pattern.steps.map(step=>step.spot)).toEqual(expect.arrayContaining(['hsi','attitude']))
  expect(pattern.issues.some(item=>item.symptom.includes('没看清'))).toBe(true)
  for (const leg of legs) {
    const step=pattern.steps.find(step=>step.title.includes(leg.name))!
    expect([step.action,step.where,step.why,step.check].every(Boolean)).toBe(true)
  }
})

test('北朝上，36 从南向北起飞，四次左转后从南对正',()=>{
  expect(legs.map(leg=>[leg.name,leg.heading,leg.side,leg.next])).toEqual([
    ['起飞边','北','正后方','向西'],['侧风边','西','左后方','向南'],['下风边','南','左侧','向东'],
    ['基线','东','左前方','向北'],['最后进近','北','正前方','向北']
  ])
  expect(legs.every(leg=>leg.runway==='36')).toBe(true)
  expect(legs[0].x).toBe(legs[4].x)
  expect(legs[0].y).toBeLessThan(legs[2].y)
  expect(legs[4].y).toBeGreaterThan(legs[2].y)
})

test('两端左航线的下风边换侧，视线仍朝左，每题三项都能独立选择',()=>{
  const [south,north]=challenges
  expect(south).toBe(legs[2])
  expect(south.position).toBe('西侧下风边')
  expect(south.x).toBeLessThan(legs[0].x)
  expect(north).toMatchObject({runway:'18',heading:'北',side:'左侧',position:'东侧下风边',next:'向西'})
  expect(north.x).toBeGreaterThan(legs[0].x)
  for (const leg of challenges) {
    expect(choices[0]).toContain(leg.position)
    expect(choices[1]).toContain(leg.side)
    expect(choices[2]).toContain(leg.next)
  }
})
