import { expect, test } from 'vitest'
import { verificationCases } from '../cockpitCoverage'
import { gameChecks } from './GameCheck'
import { sourceChecks, sourceFor } from './sourceChecks'

test('三机各四项，按机型和主题区分同名控件，每项分开列出网页反馈、教学范围和待核点',()=>{
  expect(sourceChecks.map(c=>c.aircraft+'/'+c.id)).toEqual([
    'c172/mfd-off','c172/com2','c172/leg','c172/disconnect',
    'a320/power','a320/apu','a320/radio','a320/code',
    '737/power','737/start','737/transfer','737/radio'
  ])
  for(const item of sourceChecks) {
    for(const field of [item.title,item.verified,item.scope,item.pending]) expect(field.trim()).toBeTruthy()
    expect(item.sources.length).toBeGreaterThan(0)
    for(const [kind,label,url] of item.sources) {
      expect(new URL(url).protocol).toBe('https:')
      if(url.includes('.pdf')) {
        expect(url).toMatch(/\.pdf#page=\d+$/)
        expect(label).toContain('PDF '+url.split('#page=')[1])
        expect(label).toMatch(/印刷/)
        expect(kind).not.toBe('游戏公开资料核实')
      }
      if(kind==='游戏公开资料核实') expect(label).toContain('2024')
    }
  }
})

test('与已有 C172 对照和客机伴学交叉核对，区分默认机说明、旧版手册和第三方图解',()=>{
  for(const check of verificationCases().filter(c=>c.kind==='网页成功')) {
    const item=sourceChecks.find(c=>c.aircraft==='c172'&&c.id===check.scene)!
    expect(item.sources.map(s=>s[2])).toContain(check.source.url)
  }
  for(const check of gameChecks.filter(c=>!c.chapters.includes('3'))) {
    const item=sourceFor(check.aircraft,check.chapters[0])!
    for(const [,url] of check.sources) expect(item.sources.map(s=>s[2])).toContain(url)
  }
  const acp=sourceChecks.find(c=>c.aircraft==='a320'&&c.id==='radio')!
  expect(acp.sources).toContainEqual(['游戏公开资料核实',expect.stringContaining('蓝'),expect.stringContaining('/24063-')])
  expect(acp.sources).toContainEqual(['官方手册依据',expect.stringContaining('白'),expect.stringContaining('pdf#page=40')])
  const vhf=sourceChecks.find(c=>c.aircraft==='737'&&c.id==='radio')!
  expect(vhf.sources).toContainEqual(['辅助资料',expect.stringContaining('第三方'),expect.stringContaining('aviationhunt.com')])
})

test('相同铭牌按机型查依据，伴学和控件卡指向同一份解释',()=>{
  for (const [plane,section,control] of [
    ['c172','workshop/mfd-b','Bus2'],['c172','workshop/com2-a','05:COM ↔'],
    ['c172','workshop/radio-a','05:COM ↔'],['c172','workshop/radio-b','05:COM ↔'],
    ['c172','leg','05:MENU'],['c172','disconnect','A4:AP DISC'],
    ['a320','power','ext-pwr'],['a320','apu','apu-bleed'],['a320','radio','acp'],['a320','code','xpdr'],
    ['737','power','grd-pwr'],['737','start','engine-start'],['737','post','gen'],['737','radio','acp']
  ] as const) {
    const record=sourceFor(plane,section)
    expect(record?.aircraft).toBe(plane)
    expect(sourceFor(plane,control)).toBe(record)
  }
  expect(sourceFor('737','apu')).toBe(sourceFor('737','post'))
  expect(sourceFor('a320','apu')).not.toBe(sourceFor('737','apu'))
  expect(sourceFor('a320','grd-pwr')).toBeUndefined()
  expect(sourceFor('737','ext-pwr')).toBeUndefined()
})

test('通信调谐、加听和发话用同一组资料，断路器只对照实际负载',()=>{
  for(const id of ['COM','COMVolume','07','Mic1','Mic2','Listen1','Listen2','14','PttL','PttR'])
    expect(sourceFor('c172',id)).toBe(sourceFor('c172','05:COM ↔'))
  expect(sourceFor('c172','breaker-3-6')).toBe(sourceFor('c172','Bus2'))
  expect(sourceFor('c172','breaker-3-5')).toBeUndefined()
})
