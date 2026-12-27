import { expect, test } from 'vitest'
import { findControls } from './index'
import { pickPart } from './cockpit'
import { initialSystems, operateSystems, systemLabels } from './systems'
import { systemAction, systemMotion, systemNodes } from './systemPanel'

test('全套地面系统动作均有真实键盘目标；拨杆、同侧灯窗、取样选择器和仪表不可互代',()=>{
  const controls=Object.keys(systemLabels).filter(id=>id!=='gpu'&&id!=='advance')
  expect(new Set(systemNodes)).toEqual(new Set(controls))
  for(const id of systemNodes) {
    expect(systemAction(id),id).toBe(id)
    expect(pickPart(id).item?.systems,id).toBeTruthy()
  }
  expect(systemAction('fuel-fwd-2LowText')).toBe('fuel-fwd-2Low')
  expect(systemAction('fuel-fwd-2Cap')).toBe('fuel-fwd-2')
  expect(systemAction('mfd-sysLegend')).toBe('mfd-sys')
  expect(systemAction('duct-rightLine')).toBe('duct-press')
  expect(systemAction('air-temp-needle')).toBe('air-temp')
  expect(systemAction('temp-sourceLine')).toBe('temp-source')
  for(const id of ['batLabel','grd-pwrLabel','gpu','advance','right-pfd','start-2Cap','mfd-eng']) expect(systemAction(id)).toBeUndefined()
})

test('机械位置从同一快照恢复，冷舱开盖、已受电、引气与组件档位可追溯',()=>{
  const initial=initialSystems('cold')
  expect(systemMotion(initial)).toMatchObject({'bat-guard':1,bat:1,'apu-bleed':0,isolation:1,'pack-1':0,'hyd-0':1,'hyd-1':0})
  const closed=operateSystems(initial,'bat-guard')
  expect(systemMotion(closed)).toMatchObject({'bat-guard':0,bat:0})
  const high=operateSystems(initialSystems('packs'),'pack-2','forward')
  expect(systemMotion(high)).toMatchObject({'apu-bleed':1,'pack-1':0,'pack-2':1,isolation:0,'temp-source':1})
  expect(systemMotion(operateSystems(high,'pack-1','back'))['pack-1']).toBe(-1)
})

test('实际引气、取样和液压读回卡由座舱与平板共用，分别给出可核实的栏目和机型边界',()=>{
  for(const [term,id] of [
    ['温度 取样','temp-source'],['air temp','air-temp'],['low oil pressure','apu-low'],
    ['隔离活门','isolation'],['HYD PRESS','hyd-display'],['FUEL QTY','fuel-qty'],['SYS','mfd'],['MFD SYS','mfd']
  ]) {
    const c=findControls(term).find(item=>item.id===id)
    expect.soft(c?.systems,term).toBeTruthy()
    expect.soft(c?.sources.length,term).toBeGreaterThan(0)
  }
})
