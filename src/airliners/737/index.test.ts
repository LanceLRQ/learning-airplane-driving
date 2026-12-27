import { expect, test } from 'vitest'
import { controls, findControls, zones } from './index'
import { shareLink } from '../../companion/sharing'

test('地面电源优先找到顶板瞬时拨杆，不能混入其他机型',()=>{
  expect(findControls(' 地面 电源 ').some(x=>x.label==='GRD PWR')).toBe(true)
  for (const query of ['地面 电源','GPU',' 外电 ','外接电源','ＧＲＤ p Wr','Ground Power']) {
    expect(findControls(query)[0]).toMatchObject({label:'GRD PWR',zone:'overhead',scope:'可操作'})
  }
  expect(findControls('地面电源','side')).toEqual([])
  for (const query of ['EXT PWR','MCDU','FCU','ECAM','G1000','PMDG','iFly','737-800']) expect(findControls(query)).toEqual([])
  const light=findControls('GRD POWER AVAILABLE')[0]
  expect(light.scope).toBe('可读')
  expect(light.note).toContain('可用')
  const power=findControls('GRD PWR')[0]
  expect(power.note).toContain('回中')
  expect(power.sources).toContainEqual(expect.objectContaining({url:'https://www.boeing.com/content/dam/boeing/boeingdotcom/commercial/mmel/737_MAX_FAA_MMEL_R7a_20261112.pdf#page=166',title:expect.stringContaining('2.24-41-01.1')}))
  expect(power.sources.some(s=>s.title.includes('02 Electrical Power-Up'))).toBe(true)
})

test('同名项按区域查找，区分方向、气源、显示和操纵',()=>{
  expect(findControls('NAV','overhead').map(x=>x.label)).toEqual(expect.arrayContaining(['POSITION','IRS L / R']))
  expect(findControls('NAV','pedestal')[0].name).toContain('导航电台')
  expect(findControls('NAV','glareshield')[0].label).toBe('LNAV')
  expect(findControls('IDENT').map(x=>x.id)).toEqual(expect.arrayContaining(['ident','xpdr']))
  expect(findControls('AP').map(x=>x.label)).not.toContain('APU')
  expect(findControls('FD')[0].label).toBe('F/D')
  for (const term of ['引气','APU 引气','aPu bleed']) expect(findControls(term)[0].label).toBe('APU BLEED')
  expect(findControls('APU GEN')[0].sources.some(s=>s.url.endsWith('#page=160'))).toBe(true)
  expect(findControls('APU BLEED')[0].sources.some(s=>s.url.endsWith('#page=445'))).toBe(true)
  expect(findControls('ENG START','overhead')[0].name).toContain('选择器')
  expect(findControls('ENG START','pedestal')[0].name).toContain('手柄')
  expect(findControls('N2')[0].zone).toBe('displays')
  for (const term of ['N1','N2']) expect(findControls(term,'overhead')).toEqual([])
  expect(findControls('N1','pedestal')[0].label).toContain('N1 LIMIT')
  expect(findControls('AP DISC','wheel')[0].sources.some(s=>s.url.endsWith('#page=97'))).toBe(true)
  expect(findControls('A/T 断开')[0].zone).toBe('pedestal')
})

test('四屏和系统可交叉追溯，终端与游戏检查单有独立证据',()=>{
  expect(findControls('四块主显示')[0].sources.some(s=>s.url.endsWith('#page=302'))).toBe(true)
  for (const [zone,names] of Object.entries({
    displays:['PFD','ND','FMA','N1','EGT','燃油流量','PFD/MFD','断开指示'],
    overhead:['BAT','STANDBY POWER','AC','APU','GEN 1','BUS TRANSFER','SOURCE OFF','TRANSFER BUS OFF','DUCT PRESS','L PACK','ISOLATION VALVE','FUEL PUMPS','HYD PUMPS','IGN L','TAXI','DUAL BLEED','FASTEN BELTS'],
    glareshield:['MCP','EFIS','HDG SEL','ALT HLD','V/S','IAS/MACH','A/T ARM','VNAV','LVL CHG','CMD A','DISENGAGE'],
    pedestal:['CDU','FMC','RTE','LEGS','LSK','EXEC','ERASE','ACT','MOD','CUTOFF','PARKING BRAKE','TRIM','RTP','ACP','XPDR'],
    wheel:['驾驶盘','PTT','脚蹬','电动配平'],side:['前轮转向','机载平板','游戏 EFB','阅读灯']
  })) {
    for (const name of names) expect(findControls(name).map(x=>x.zone),name).toContain(zone)
  }
  expect(findControls('前轮转向')[0].sources.some(s=>s.url.endsWith('#page=329'))).toBe(true)
  expect(findControls('游戏 EFB')[0].note).toContain('Aircraft')
  expect(findControls('机载平板')[0].scope).toBe('未证实')
  expect(findControls('EXEC')[0].note).toContain('ACT')
  expect(findControls('FMA')[0].note).toContain('横向')
  expect(shareLink(new URL('https://example.org/personal?score=3'),'737/grd-pwr')).toBe('https://example.org/companion/#737/grd-pwr')
})

test('六区卡片都有唯一定位、读回、操作边界和可手查的原站位置',()=>{
  expect(findControls('  ')).toEqual(controls)
  expect(Object.values(zones).map(z=>z.name)).toEqual(['主显示','遮光板','顶板','中央台','操纵盘','侧板'])
  for (const [zone,{name}] of Object.entries(zones)) {
    const results=findControls(name)
    expect(results.length).toBeGreaterThan(0)
    expect(results.every(item=>item.zone===zone)).toBe(true)
  }
  expect(new Set(controls.map(x=>x.id)).size).toBe(controls.length)
  expect(new Set(controls.map(x=>x.scope))).toEqual(new Set(['可操作','可读','仅辨认','未证实']))
  for (const item of controls) {
    expect(findControls(item.label,item.zone)).toContain(item)
    expect(item.english).toMatch(/[a-z]/)
    for (const field of [item.note,item.position,item.verify]) expect(field,item.id).toMatch(/[\u4e00-\u9fff]/)
    expect(item.sources.length,item.id).toBeGreaterThan(0)
    for (const source of item.sources) {
      expect(new URL(source.url).protocol).toBe('https:')
      expect(source.title,item.id).toBeTruthy()
      if (source.url.includes('.pdf')) {
        expect(source.title).toContain('PDF '+source.url.split('#page=')[1]+' · 印刷 ')
        if (source.url.includes('MMEL')) expect(source.title).toMatch(/印刷 2\.\d+-\d+-\d+\.\d+$/)
        else if (source.url.includes('nsrr.faa.gov')) expect(source.title).toContain('SFDPS 2.1.4 · beaconCode_04a · PDF 26 · 印刷 26')
        else expect(source.title).toContain('AD 2020-24-02 · PDF 25 · 印刷 25')
      }
    }
  }
})
