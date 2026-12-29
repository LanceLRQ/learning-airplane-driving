import { expect, test } from 'vitest'
import { findControls as airbus } from '../airliners/a320'
import { findControls as boeing } from '../airliners/737'
import { searchAtlas } from './atlas'
import { a320Guide } from './a320Guide'
import { maxGuide } from './maxGuide'
import { guidePhoto } from './guidePhotos'

test('由自动驾驶供电问题定位 C172 右片 BUS 2',()=>{
  expect(searchAtlas('自动驾驶供电').map(row=>row.device.name)).toContain('航电汇流条 2')
})

test('同一个交流来源问题可从顶板查到下屏，外电铭牌另指读灯位置',()=>{
  expect(airbus('交流来源','overhead').map(row=>row.id)).toContain('ext-pwr')
  expect(airbus('交流来源','center','可读').map(row=>row.id)).toContain('sd')
  expect(airbus('外电铭牌').map(row=>row.id)).toContain('ext-pwr')
})

test('737 可按外电供电问题分别找到顶板灯和机长显示',()=>{
  expect(boeing('外电供电','overhead','可读').map(row=>row.id)).toEqual(expect.arrayContaining(['ground-available','source-off','transfer-bus']))
  expect(boeing('外电供电','displays','可读').map(row=>row.id)).toContain('pfd')
})

test('空客上电 C 组的文字和图注让学员保留原有 APU 供电',()=>{
  const power=a320Guide.find(chapter=>chapter.id==='power')!
  expect(power.steps[2][1]).toMatch(/C 组.*保留.*APU/)
  expect(guidePhoto('a320','power',3,'ext-pwr')?.detail.caption).toMatch(/C 组.*铭牌.*AVAIL/)
})

test('空客地面能源 B 保持引气关闭，C 从已有的 APU 直接查供气',()=>{
  const {steps}=a320Guide.find(chapter=>chapter.id==='apu')!
  expect(steps[0][1]).toMatch(/C 组.*第 4 步/)
  expect(steps[2][1]).toMatch(/A 组先点读.*ELEC.*再退出外电/)
  expect(steps[3][1]).toMatch(/B 组.*保持关闭.*C 组.*APU BLEED/)
  expect(guidePhoto('a320','apu',1,'apu-master')?.detail.caption).toContain('已亮就保留')
  expect(guidePhoto('a320','apu',4,'apu-bleed')?.detail.caption).toMatch(/B 组.*保持关闭.*C 组/)
})

test('737 地面系统 B 单侧接入，图例中的两路来源不适用于这一组',()=>{
  const {steps}=maxGuide.find(chapter=>chapter.id==='apu')!
  expect(steps[1][1]).toMatch(/B 组只接左侧/)
  expect(steps[1][2]).toMatch(/右侧 SOURCE OFF 亮.*TRANSFER BUS OFF 灭/)
  const image=guidePhoto('737','apu',2,'apu-gen')!
  expect(image.detail.caption).toMatch(/B 组只接左侧/)
  expect(image.result.caption).toMatch(/A 组.*B 组.*右侧 SOURCE OFF 亮/)
})

test('737 只在缺引气的 D 组打开 APU BLEED',()=>{
  const {steps}=maxGuide.find(chapter=>chapter.id==='air')!
  expect(steps[0][1]).toMatch(/D 组.*ON.*C、E 组.*保留/)
  expect(guidePhoto('737','air',1,'apu-bleed')?.detail.caption).toContain('图示 D 组')
})
