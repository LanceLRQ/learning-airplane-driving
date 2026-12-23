import { expect, test } from 'vitest'
import { questions } from './questions'
import { variants } from './variants'

test('30 道原题各有一道同章变式，题号、题干独立，不能只换选项顺序',()=>{
  expect(questions).toHaveLength(30)
  expect(Object.keys(variants).sort()).toEqual(questions.map(q=>q.id).sort())
  const all=[...questions,...Object.values(variants)]
  expect(new Set(all.map(q=>q.id)).size).toBe(all.length)
  expect(new Set(all.map(q=>q.prompt.trim())).size).toBe(all.length)
  for (const original of questions) {
    const q=variants[original.id]
    expect(q.id).toMatch(/^[a-z]+(?:-[a-z]+)*$/)
    expect(q.chapter,q.id).toBe(original.chapter)
    expect(q.prompt.trim(),q.id).toBeTruthy()
    expect(q.prompt.length,q.id).toBeLessThanOrEqual(72)
    expect(new Set(q.choices),q.id).not.toEqual(new Set(original.choices))
    expect(q.why.trim(),q.id).toBeTruthy()
    expect(q.why,q.id).not.toBe(original.why)
  }
})

test('每道变式有三个不同选项，答案序号指向唯一的预期选项',()=>{
  for (const q of Object.values(variants)) {
    expect(q.choices,q.id).toHaveLength(3)
    expect(new Set(q.choices.map(c=>c.trim()).filter(Boolean)).size,q.id).toBe(3)
  }
  expect(Object.fromEntries(questions.map(({id})=>{
    const q=variants[id]
    return [id,q.choices[q.answer]]
  }))).toEqual({
    'wing-view':'右翼的襟翼',
    'tail-surface':'水平尾翼的后缘',
    'wheel-brakes':'右主轮内侧',
    'level-balance':'升力和重力等长，方向相反',
    'wing-angle':'迎角减小了 4°',
    'stall-lift':'可能，失速后仍可保留部分升力',
    'roll-input':'左副翼上翘，飞机向左滚转',
    'pitch-response':'升降舵下偏，机尾受向上的附加力',
    'rudder-response':'左脚蹬，机尾向右摆',
    'attitude-descent':'机头抬起，VSI 为负值',
    'altitude-target':'当前比目标高 400 英尺',
    'speed-reference':'GS，82 节',
    'fuel-reading':'能看出剩余油量，流量未知',
    'power-stroke':'第二段，燃气膨胀推动活塞',
    'mixture-control':'THROTTLE、MIXTURE',
    'battery-source':'发动机静止，主电池仍在供电',
    'battery-current':'备用电池从充电变成放电',
    'standby-path':'备用电池经必要母线给主屏供电',
    'travel-time':'20 海里',
    'vertical-rate':'1800 英尺',
    'field-elevation':'约 305 米',
    'taxi-signs':'黑底黄字 B，黄底黑字 A 配左箭头',
    'runway-hold':'横向两实两虚黄线，红底白字跑道号',
    'runway-pair':'27L',
    'wind-side':'右侧风 8 节',
    'cloud-base':'海拔 2800 英尺',
    'weather-units':'4SM 和 A2985',
    'radio-callsign':'塔台，3AB',
    'radio-hold':'不符合，机头也要留在 36 号跑道等待线外',
    'radio-acknowledge':'已理解要求并会照做',
  })
})
