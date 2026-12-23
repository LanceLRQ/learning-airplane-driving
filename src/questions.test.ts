import { expect, test } from 'vitest'
import { basics, chapters } from './basics'
import { questions } from './questions'

test('按课程顺序覆盖十章，每章三题，都能查到原理和资料来源',()=>{
  expect(chapters).toHaveLength(10)
  expect(questions.map(q=>q.chapter)).toEqual(chapters.flatMap(chapter=>[chapter,chapter,chapter]))
  for (const chapter of chapters) {
    const {points,source}=basics[chapter]
    expect(points.length).toBeGreaterThan(0)
    expect(source.name.trim()).toBeTruthy()
    expect(new URL(source.url).protocol).toBe('https:')
  }
})

test('每题有唯一题号、独立题干、三个不同选项和讲解',()=>{
  expect(new Set(questions.map(q=>q.id)).size).toBe(questions.length)
  expect(new Set(questions.map(q=>q.prompt.trim())).size).toBe(questions.length)
  for (const q of questions) {
    expect(q.id).toMatch(/^[a-z]+(?:-[a-z]+)*$/)
    expect(q.prompt.trim(),q.id).toBeTruthy()
    expect(q.prompt.length,q.id).toBeLessThanOrEqual(72)
    expect(q.choices,q.id).toHaveLength(3)
    expect(new Set(q.choices.map(choice=>choice.trim()).filter(Boolean)).size,q.id).toBe(3)
    expect([0,1,2],q.id).toContain(q.answer)
    expect(q.why.trim(),q.id).toBeTruthy()
  }
})

test('v1 存档中的题号、正确序号与正确选项保持对应',()=>{
  expect(Object.fromEntries(questions.map(q=>[q.id,[q.answer,q.choices[q.answer]]]))).toEqual({
    'wing-view':[1,'左翼的副翼'],
    'tail-surface':[2,'水平尾翼后缘的升降舵'],
    'wheel-brakes':[0,'前轮转向，两个主轮有刹车'],
    'level-balance':[2,'推力与阻力相等'],
    'wing-angle':[2,'迎角增大了 5°'],
    'stall-lift':[1,'升力减小，仍有部分升力'],
    'roll-input':[0,'向右转驾驶盘'],
    'pitch-response':[1,'后缘上翘，附加力向下'],
    'rudder-response':[0,'机尾向左，机头向右'],
    'attitude-descent':[1,'机头抬起，高度下降'],
    'altitude-target':[2,'还差 200 英尺'],
    'speed-reference':[2,'真空速 105 节'],
    'fuel-reading':[0,'有燃油流量，剩余量未知'],
    'power-stroke':[1,'做功，燃气推动活塞'],
    'mixture-control':[1,'红色 MIXTURE'],
    'battery-source':[2,'主电池在供电'],
    'battery-current':[0,'主电池从放电变为充电'],
    'standby-path':[1,'必要母线上的主屏'],
    'travel-time':[0,'30 分钟'],
    'vertical-rate':[2,'上升 300 英尺'],
    'field-elevation':[0,'约 1200 英尺'],
    'taxi-signs':[1,'在 A，右转通往 B'],
    'runway-hold':[0,'跑道等待位置'],
    'runway-pair':[2,'36R'],
    'wind-side':[2,'左侧风 12 节'],
    'cloud-base':[1,'离地 1500 英尺'],
    'weather-units':[0,'6 法定英里，30.12 英寸汞柱'],
    'radio-callsign':[0,'地面管制，3BA'],
    'radio-hold':[2,'整架飞机在 27 号跑道等待线外等候'],
    'radio-acknowledge':[1,'已完整收到上一段通话'],
  })
})
