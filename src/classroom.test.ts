import { expect, test } from 'vitest'
import { controls as airbus, findControls as findAirbus } from './airliners/a320'
import { controls as boeing, findControls as findBoeing } from './airliners/737'
import { locatePart as locateAirbus, operations, rest } from './airliners/a320/cockpit'
import { keyLabels } from './airliners/a320/avionicsInput'
import { locatePart as locateBoeing } from './airliners/737/cockpit'
import { avionicsAction, avionicsLocation } from './airliners/737/avionicsPanel'
import { move } from './airliners/737/motion'
import { systemAction } from './airliners/737/systemPanel'
import { searchAtlas } from './companion/atlas'
import { devicePractice } from './courseRoutes'

test('同搜 ACP，空客左侧短练可加听，原换频课和波音接收钮仍各用自己的操作',()=>{
  const left=locateAirbus('ACP')!
  expect(findAirbus('音频控制面板','pedestal','有限演示').map(c=>c.id)).toEqual(['acp'])
  expect(left.classroom).toBe('有限演示')
  expect(left.classroomNote).toMatch(/试按发射键.*短练.*VHF 2.*接收.*三档音量.*试音文字/)
  expect(left.difference).toMatch(/蓝灯.*白灯.*未实测/)
  const transmitter=left.view.node!
  expect(operations(transmitter,rest)).toContain('press')
  expect(keyLabels[transmitter]).toBeUndefined()
  expect(locateAirbus('副驾驶 ACP')).toMatchObject({classroom:'仅辨认',view:{node:'right-acp-vhf1'}})

  const card=findBoeing('ACP')[0]
  expect(card.classroom).toBe('有限演示')
  const receiver=avionicsLocation(card.id,'ACP')!.node!
  expect(avionicsAction(receiver)).toBe('audio-1')
  expect(avionicsAction('right-'+receiver)).toBeUndefined()
})

test('空客机长操作、机构键程、显示与副驾镜像各自可查，手册用途保留',()=>{
  expect(findAirbus('RMP','pedestal','可操作').map(c=>c.id)).toEqual(['rmp'])
  const right=airbus.filter(c=>c.mirrorOf)
  expect(right).toHaveLength(23)
  expect(right.every(c=>c.classroom==='仅辨认')).toBe(true)
  expect(right.find(c=>c.id==='right-rmp')?.scope).toBe('可操作')
  expect(locateAirbus('right-rmp')?.view.node).toBe('right-rmp')
  expect(operations('right-rmp-inner',rest)).toEqual([])
  expect(operations('gen-1',rest)).toContain('press')
  for (const id of ['generators','dir','baro','idg']) {
    expect(findAirbus('',undefined,'仅行程').some(c=>c.id===id),id).toBe(true)
    expect(findAirbus('',undefined,'可操作').some(c=>c.id===id),id).toBe(false)
  }
  expect(findAirbus('FMA',undefined,'可读')[0]?.id).toBe('fma')
  expect(findAirbus('',undefined,'未证实').map(c=>c.id).sort()).toEqual(['checklists','man-start'])
})

test('波音来源灯在地面系统 B 组和短练中起始侧别相反，基础供电课不分侧',()=>{
  const card=findBoeing('供电来源指示')[0]
  expect(findBoeing('SOURCE OFF')[0]).toBe(card)
  expect(card.practice).toContain('两路同时')
  expect(card.systems).toMatch(/B 组.*只选左.*右.*SOURCE OFF.*亮/)
  expect(card.classroomNote).toMatch(/短练.*只选右.*左.*SOURCE OFF.*亮.*TRANSFER BUS OFF.*灭/)
})

test('塞斯纳短练保留备用表与预选，原校表课仍需调整两表',()=>{
  const standby=searchAtlas('备用高度表')[0]
  const options=searchAtlas('主屏选项')[0]
  expect(searchAtlas('ALTIMETER')[0]).toBe(standby)
  expect(searchAtlas('PFD Opt')[0]).toBe(options)
  expect(standby.device.scope).toMatch(/校表.*两表.*短练.*29\.86.*NEG.*−20 ft/)
  expect(options.device.scope).toMatch(/短练.*29\.86.*3500 ft/)
})

test('波音按实际能力区分拨杆、电表、对准、未证实与课内供电',()=>{
  const reduced=findBoeing('',undefined,'有限演示').map(c=>c.id)
  for(const id of ['irs','standby-power','bus-transfer','meters','nav','vnav']) expect(reduced).toContain(id)
  expect(findBoeing('备用电源',undefined,'可操作')).toEqual([])
  expect(findBoeing('地面电源','overhead','可操作')[0]?.id).toBe('grd-pwr')
  expect(findBoeing('备用电源',undefined,'仅行程')[0]).toMatchObject({id:'standby-power',scope:'可操作'})
  expect(findBoeing('',undefined,'可读').map(c=>c.id)).toContain('meters')
  expect(findBoeing('',undefined,'仅辨认').map(c=>c.id)).toContain('pos-init')
  expect(findBoeing('',undefined,'未证实').map(c=>c.id).sort()).toEqual(['checklists','tablet','tiller'])
  expect(locateBoeing('tiller')).toBeDefined()
  expect(locateBoeing('tablet')).toBeUndefined()
  expect(move({},'irs-mode-1').message).toBe('ALIGN')
  expect(systemAction('irs-mode-1')).toBeUndefined()
  expect(systemAction('standby-switch')).toBeUndefined()
  expect(systemAction('grd-pwr')).toBe('grd-pwr')
  for (const rows of [airbus,boeing]) expect(rows.every(c=>c.classroom)).toBe(true)
})

test('塞斯纳网页筛选兼容图号、动态读数和旧分级，不把已知未装或游戏待核列为未证实',()=>{
  expect(searchAtlas('图03','可读')[0]?.device.name).toBe('测试指示灯')
  expect(searchAtlas('油压','可读')[0]?.device.name).toBe('滑油压力')
  expect(searchAtlas('油压','可操作')).toEqual([])
  expect(searchAtlas('暖风','有限演示')[0]?.level).toBe('仅行程')
  expect(searchAtlas('ADF','未证实')).toEqual([])
  expect(searchAtlas('待核','未证实')).toEqual([])
  expect(searchAtlas('动态读数')).toEqual(searchAtlas('','可读'))
})

test('塞斯纳从 BUS 2 找到右屏供电带练，未装的 ADF 不提供定位和带练',()=>{
  const bus=searchAtlas('BUS 2')[0].device
  expect(bus.node).toBe('Bus2')
  expect(devicePractice(bus.name)?.href).toBe('#/cockpit/practice/mfd-off')
  const adf=searchAtlas('ADF','未装')[0].device
  expect(adf.view).toBeUndefined()
  expect(devicePractice(adf.name)).toBeUndefined()
})

test('课堂操作提示和三维目标一致，副驾镜像不承诺机长侧能输入',()=>{
  expect(airbus.find(c=>c.id==='gpu')?.classroomNote).toContain('侧栏')
  expect(airbus.filter(c=>c.mirrorOf).every(c=>!c.classroomNote?.includes('独立输入练习'))).toBe(true)
  expect(locateBoeing('perf')?.node).toBe('cdu-n1')
})
