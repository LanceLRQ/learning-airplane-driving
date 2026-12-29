import { expect, test } from 'vitest'
import { controls as airbus, findControls as findAirbus } from './a320'
import { controls as boeing, findControls as findBoeing } from './737'
import { locatePart as locateAirbus } from './a320/cockpit'
import { locatePart as locateBoeing } from './737/cockpit'
import { currentReading as airbusReading } from './a320/reading'
import { currentReading as boeingReading } from './737/reading'
import { initialPower as airbusPower } from './a320/power'
import { initialPower as boeingPower } from './737/power'
import { initialSystems as airbusSystems, systemPower as airbusSupply } from './a320/systems'
import { initialSystems as boeingSystems, systemPower as boeingSupply } from './737/systems'

test('从外观、用途与现象找控件，外电查到同机型的开关、灯态和显示',()=>{
  expect(findAirbus('外电').map(c=>c.id)).toEqual(expect.arrayContaining(['ext-pwr','sd','pfd']))
  expect(findAirbus('绿色可用灯')[0]?.id).toBe('ext-pwr')
  expect(findAirbus('黑屏','center').map(c=>c.id)).toContain('sd')
  expect(findAirbus('交流来源','center','可读').map(c=>c.id)).toContain('sd')
  expect(findAirbus('读速度').map(c=>c.id)).toContain('pfd')
  expect(findBoeing('外电').map(c=>c.id)).toEqual(expect.arrayContaining(['grd-pwr','ground-available','transfer-bus','source-off','meters','pfd']))
  expect(findBoeing('黑色护盖')[0]?.id).toBe('bat-guard')
  expect(findBoeing('蓝色可用灯')[0]?.id).toBe('ground-available')
  expect(findBoeing('双针表')[0]?.id).toBe('duct')
  expect(findBoeing('黑屏','displays','可读').map(c=>c.id)).toContain('pfd')
  expect(findBoeing('启动气源').map(c=>c.id)).toContain('engine-start')
  expect(findAirbus('外电')[0].id).toBe('ext-pwr')
  expect(findBoeing('外电')[0].id).toBe('grd-pwr')
  expect([airbus.length,boeing.length]).toEqual([116,109])
})

test('按读点、侧别找实物，不能把相邻按键或另一侧当成命中',()=>{
  expect(locateAirbus('ext-pwr','外电铭牌')?.view.node).toBe('external-read')
  expect(locateAirbus('bat-1','电压窗')?.view.node).toBe('voltage-1')
  expect(locateAirbus('bat-2','右电压窗')?.view.node).toBe('voltage-2')
  expect(locateAirbus('bat-1')?.view.node).toBe('bat-1')
  expect(locateBoeing('apu-gen','右APUGEN')?.node).toBe('apu-gen-2')
  expect(locateBoeing('transfer-bus','右TRANSFERBUSOFF')?.node).toBe('transfer-2')
  expect(locateBoeing('engine-start','ENGINESTART2')?.node).toBe('eng-start-2')
  expect(locateBoeing('start-levers','二号启动手柄')?.node).toBe('start-2')
})

test('空客外电可用与当前交流来源分开，下屏黑屏、自检或其他页时不读出后台来源',()=>{
  const power=airbusPower('apu')
  expect(airbusReading('ext-pwr',power)).toContain('AVAIL')
  expect(airbusReading('sd',power)).toContain('APU GEN')
  expect(airbusReading('sd',airbusPower('available'))).toContain('无显示')
  const system=airbusSystems('bleed')
  for(const selfTest of [false,true]) {
    const text=airbusReading('sd',airbusSupply(system),{...system,selfTest})
    expect(text).toContain(selfTest?'SELF TEST':'APU 页')
    expect(text).not.toContain('APU GEN')
  }
})

test('波音外电灯、读表、汇流条分别读回，护盖合上不能读背后的开关',()=>{
  const power=boeingPower('available')
  expect(boeingReading('ground-available',power)).toContain('蓝灯亮')
  expect(boeingReading('meters',power)).toContain('无显示')
  expect(boeingReading('transfer-bus',power)).toContain('不能判断')
  expect(boeingReading('pfd',power)).toContain('无显示')
  expect(boeingReading('bat',boeingPower('apu'))).toContain('护盖')
  const system=boeingSystems('bleed')
  system.apuGen[1]=false
  expect(boeingReading('source-off',boeingSupply(system),system)).toContain('左灭 · 右亮')
  expect(boeingReading('transfer-bus',boeingSupply(system),system)).toContain('左灭 · 右灭')
})

test('737 暂存行指向屏幕区域，明确搜索清除键才对准键帽',()=>{
  expect(locateBoeing('scratchpad','SCRATCHPAD')?.node).toBe('cdu')
  expect(locateBoeing('scratchpad','暂存行')?.node).toBe('cdu')
  expect(locateBoeing('scratchpad','CLR')?.node).toBe('cdu-clr')
  expect(locateBoeing('scratchpad','DEL')?.node).toBe('cdu-del')
})
