import { expect, test } from 'vitest'
import { controls, findControls, manualPage, zones } from './index'

test('从六区定位，不混用其他机型的地面电源和自动驾驶面板',()=>{
  expect(findControls(' 地面 电源 ').some(x=>x.label==='EXT PWR')).toBe(true)
  expect(findControls('Ｅｘｔ p W R')[0].id).toBe('ext-pwr')
  expect(findControls('GPU')[0].zone).toBe('side')
  expect(findControls('地面电源','captain')).toEqual([])
  for (const name of ['GRD PWR','MCP','G1000','A32NX','A321LR']) expect(findControls(name)).toEqual([])
  expect(findControls('  ')).toEqual(controls)
  expect(Object.values(zones).map(z=>z.name)).toEqual(['机长侧','顶板','中央仪表','遮光板','中央台','侧台'])
  for (const [id,zone] of Object.entries(zones)) {
    const matches=findControls(zone.name)
    expect(matches.length).toBeGreaterThan(0)
    expect(matches.every(item=>item.zone===id)).toBe(true)
  }
})

test('APU 引气从启动图回到顶板，原站 PDF 页序和印刷页码分列',()=>{
  for (const term of ['apu blEed','APU 引气','气源','辅助动力装置引气']) {
    const item=findControls(term)[0]
    expect(item).toMatchObject({zone:'overhead',label:'APU BLEED'})
    expect(item.pages[0]).toBe(70)
    expect(zones[item.zone].page).toBe(21)
    expect(item.position).toContain('RAM AIR')
    expect(item.note).toContain('AVAIL')
  }
  expect(manualPage(70)).toEqual({pdf:70,printed:69,url:'https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=70'})
  expect(manualPage(21).printed).toBe(20)
})

test('同词分区，区分灯、惯导、主屏模式、两种调谐和导航显示',()=>{
  expect(findControls('NAV').map(x=>x.id)).toEqual(expect.arrayContaining(['nav-logo','adirs','fma','rad-nav','rmp','efis']))
  expect(findControls('NAV','overhead').map(x=>x.id).sort()).toEqual(['adirs','nav-logo'])
  expect(findControls('AVAIL').map(x=>x.id)).toEqual(expect.arrayContaining(['ext-pwr','apu-start','engine-avail']))
  expect(findControls('CLR','pedestal').map(x=>x.id)).toEqual(expect.arrayContaining(['mcdu-clr','xpdr','ecam']))
  expect(findControls('ELEC','pedestal')[0].id).toBe('ecam')
})

test('明确电源、泵、检查单和手册冲突的边界',()=>{
  expect(findControls('交流母线')[0].note).toContain('AC')
  expect(findControls('直流')[0].note).toContain('DC')
  expect(findControls('发动机泵')[0].label).toContain('PUMP')
  expect(findControls('中央油箱')[0].label).toContain('XFR')
  expect(findControls('游戏 EFB')[0].note).toContain('Aircraft')
  expect(findControls('机载平板')[0].id).toBe('efb')
  expect(findControls('MCDU')[0].zone).toBe('pedestal')
  expect(findControls('ALT')[0].pages).toEqual(expect.arrayContaining([36,94]))
  expect(findControls('V/S')[0].note).toContain('调平')
})

test('索引每条有唯一定位、读回、分级及有效页码',()=>{
  expect(new Set(controls.map(c=>c.id)).size).toBe(controls.length)
  expect(new Set(controls.map(c=>c.scope))).toEqual(new Set(['可操作','可读','仅辨认','未证实']))
  for (const item of controls) {
    expect(findControls(item.label,item.zone)).toContain(item)
    expect(item.english).toMatch(/[a-z]/)
    expect(item.note).toMatch(/[\u4e00-\u9fff]/)
    expect(item.pages.length).toBeGreaterThan(0)
    expect(item.pages.every(n=>Number.isInteger(n) && n>=2 && n<=125)).toBe(true)
  }
})

test('短缩写不混入其他词的片段，分开查供电、指引和自动驾驶',()=>{
  expect(findControls('AC').map(x=>x.id)).toEqual(['elec'])
  expect(findControls('DC').map(x=>x.id)).toEqual(['elec'])
  expect(findControls('FD').map(x=>x.id)).toEqual(['fd'])
  expect(findControls('AP').map(x=>x.id)).not.toContain('apu-master')
  expect(findControls('APU')[0].id).toBe('apu-master')
  expect(findControls('BAT 1')[0].id).toBe('bat-1')
  expect(findControls('引气')[0].id).toBe('apu-bleed')
  expect(findControls('BLEED')[0].id).toBe('apu-bleed')
})

test('关键地面面板与相邻护盖均可按局部名称查找',()=>{
  for (const term of ['GND CTL','OXYGEN','FIRE','WIPER','EVAC','ENG MAN START','CARGO SMOKE','F/CTL','PROBE/WINDOW HEAT']) {
    expect(findControls(term,'overhead').length).toBeGreaterThan(0)
  }
  for (const term of ['WXR','PWS','COCKPIT DOOR','GRAVITY GEAR','FLOOD','PARK BRK','FLAPS','LSK']) {
    expect(findControls(term,'pedestal').length).toBeGreaterThan(0)
  }
})

test('顶板呼叫、货舱烟雾和通风按自己的铭牌及中文标题显示',()=>{
  for (const [label,name,figure] of [
    ['CALLS','客舱呼叫','图 8'],
    ['CARGO SMOKE','货舱烟雾探测','图 25'],
    ['VENTILATION','通风','图 26']
  ]) {
    for (const query of [label.toLowerCase(),name]) {
      const matches=findControls(query)
      expect(matches).toHaveLength(1)
      expect(matches[0]).toMatchObject({label,name,zone:'overhead',scope:'仅辨认',pages:[21]})
      expect(matches[0].position).toContain(figure)
    }
  }
  expect(findControls('货舱烟雾')[0].label).toBe('CARGO SMOKE')
  expect(findControls('WIPER')[0].id).toBe('overhead-sides')
})

test('按读数窗名称能找到两张电瓶卡，外电卡提示本课的铭牌读回',()=>{
  for(const query of ['电压窗','电瓶电压']) expect(findControls(query).map(c=>c.id)).toEqual(['bat-1','bat-2'])
  expect(findControls('EXT PWR')[0].difference).toContain('上方铭牌')
})
