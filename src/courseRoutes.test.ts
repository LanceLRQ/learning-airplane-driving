import { expect, test } from 'vitest'
import { cards } from './avionicsExam'
import { findDevices } from './devices'
import { groundScenes } from './ground'
import { practiceRoute, practiceGroups, paperPractice, drillRoute, devicePractice } from './courseRoutes'

test('找到下一课',()=>{
  expect(practiceRoute('#/cockpit/practice/hold-alt')).toBe('hold-alt')
})

test('情景书签只接受现有起点，旧定位和错误地址不能启动带练',()=>{
  for (const scene of ['mfd-off','com2-alt','map-start','leg-alt','disconnect']) {
    expect(practiceRoute('#/cockpit/practice/'+scene)).toBe(scene)
  }
  for (const hash of ['#/cockpit/locate/hold','#/cockpit/practice/hold/a','#/cockpit/practice/',
    '#/cockpit/practice/__proto__','#/cockpit/practice/nav-alt','#/cockpit/practice/hold?answer=1']) {
    expect(practiceRoute(hash)).toBeUndefined()
  }
})

test('航电与自动驾驶的历史和复盘定位实际试卷对应的情景',()=>{
  for (const [paper,card] of Object.entries(cards)) {
    expect(practiceRoute(paperPractice(paper as keyof typeof cards).href)).toBe(card.scene)
  }
})

test('图鉴指向可查的装机件，区分 NAV 模式、灯光和电台',()=>{
  const entries=Object.values(practiceGroups).flat()
  const names=findDevices('').filter(device=>device.view).map(device=>device.name)
  for (const entry of entries) for (const name of [...entry.devices,...entry.alternateDevices ?? []]) expect(names).toContain(name)
  for (const [name,scene] of [['导航模式','track'],['航行灯','lights'],['导航换频','nav'],['自动驾驶断开键','disconnect']]) {
    expect(entries.find(entry=>entry.devices.includes(name))?.scene).toBe(scene)
  }
})

test('地面和无线电错项只进入原题允许的补练，预置条件不跨题',()=>{
  expect(drillRoute(paperPractice('charge',['操作错误 · ALT']).href)).toMatchObject({paper:'charge',target:'Alt'})
  expect(drillRoute(paperPractice('xpdrB',['应答机模式']).href)).toMatchObject({paper:'xpdrB',target:'mode'})
  expect(drillRoute('#/cockpit/drill/charge/Mixture')).toBeUndefined()
  expect(drillRoute('#/cockpit/drill/xpdrB/nav')).toBeUndefined()
  expect(drillRoute('#/cockpit/drill/toString/reading')).toBeUndefined()
})

test('旧座舱下拉菜单仍可选右屏启动与飞行计划 B 组，且不混入自动驾驶',()=>{
  expect(groundScenes['map-start']).toBe('右屏启动')
  expect(groundScenes['fpl-alt']).toContain('B 组')
  expect(groundScenes).not.toHaveProperty('pilot')
})

test.each([
  ['选油器','shutdown'],
  ['燃油切断阀','fuel-cut'],
  ['电动燃油泵','dry-start']
])('图鉴的%s直达实际操作该控件的练习', (name,scene)=>{
  expect(devicePractice(name)?.href).toBe('#/cockpit/practice/'+scene)
})

test('旧错项都无法识别时明确只做普通再练，认识的错项仍优先',()=>{
  const old=paperPractice('xpdrB',['旧版判读标题'])
  expect(old.label).toContain('普通再练')
  expect(old.href).toBe(paperPractice('xpdrB').href)
  expect(paperPractice('charge',['旧版判读标题']).label).toContain('普通再练')
  expect(paperPractice('xpdrB',['旧版判读标题','应答机模式'])).toEqual({
    href:'#/cockpit/drill/xpdrB/mode',label:'补练 · 应答机 · B'
  })
})
