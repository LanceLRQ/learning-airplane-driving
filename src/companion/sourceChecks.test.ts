import { expect, test } from 'vitest'
import { verificationCases } from '../cockpitCoverage'
import { segments } from './course'
import { gameChecks } from './GameCheck'
import { sourceChecks, sourceFor } from './sourceChecks'
import { sourceChecklistText } from './sourceChecklist'

test('三机各四项，按机型和主题区分同名控件，每项分开列出网页反馈、教学范围和待核点',()=>{
  expect(sourceChecks.map(c=>c.aircraft+'/'+c.id)).toEqual([
    'c172/mfd-off','c172/com2','c172/leg','c172/disconnect',
    'a320/power','a320/apu','a320/radio','a320/code',
    '737/power','737/start','737/transfer','737/radio'
  ])
  for(const item of sourceChecks) {
    for(const field of [item.title,item.verified,item.scope,item.lesson,...item.pending]) expect(field.trim()).toBeTruthy()
    expect(item.pending.length).toBeGreaterThan(1)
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
    ['737','power','grd-pwr'],['737','start','engine-start'],['737','post','gen'],['737','transfer','source-off'],['737','radio','acp']
  ] as const) {
    const record=sourceFor(plane,section)
    expect(record?.aircraft).toBe(plane)
    expect(sourceFor(plane,control)).toBe(record)
  }
  for(const section of ['apu','post','turn']) expect(sourceFor('737',section)).toBe(sourceFor('737','gen'))
  expect(sourceFor('a320','apu')).not.toBe(sourceFor('737','apu'))
  expect(sourceFor('a320','grd-pwr')).toBeUndefined()
  expect(sourceFor('737','ext-pwr')).toBeUndefined()
})

test('核对单区分换频和加听，供电短练从只选右侧开始',()=>{
  const radio=sourceFor('a320','acp')!
  expect(radio.lesson).toMatch(/交换频率 B 组.*短练.*VHF 2/)
  expect(radio.scope).toMatch(/VHF 1.*三档音量.*试音文字/)
  expect(sourceFor('737','transfer')?.lesson).toMatch(/B 组.*只选左.*短练.*只选右/)
})

test('通信调谐、加听和发话用同一组资料，断路器只对照实际负载',()=>{
  for(const id of ['COM','COMVolume','07','Mic1','Mic2','Listen1','Listen2','14','PttL','PttR'])
    expect(sourceFor('c172',id)).toBe(sourceFor('c172','05:COM ↔'))
  expect(sourceFor('c172','breaker-3-6')).toBe(sourceFor('c172','Bus2'))
  expect(sourceFor('c172','breaker-3-5')).toBeUndefined()
})

test('核对单沿用当前条目的课程、每个问题和全部原文，保留本局记录空栏',()=>{
  for(const item of [...sourceChecks,sourceFor('c172','cold')!]) {
    const text=sourceChecklistText(item)
    expect(text).toContain('游戏核对状态：未实测')
    expect(text).toContain(item.lesson)
    for(const [index,question] of item.pending.entries()) expect(text).toContain((index+1)+'. '+question)
    for(const [kind,label,url] of item.sources) expect(text).toContain(kind+' · '+label+'\n'+url)
    for(const field of ['完整游戏构建号','机型包版本','环境条件','英文控件标识','即时反馈','稳定后反馈',
      '实际所见','推断','不确定因素','证据使用授权','同起点能否复现','已验证范围与结论']) {
      expect(text).toContain('\n'+field+'：\n')
    }
  }
})

test('冷舱附表随五段伴学排列，共用冷启动与双屏供电依据，独立于三机十二项',()=>{
  const cold=sourceFor('c172','cold')!
  expect(cold.pending.map(line=>line.split('。')[0])).toEqual(segments.map(segment=>segment.name))
  expect(sourceChecks).not.toContain(cold)
  expect(sourceFor('a320','cold')).toBeUndefined()
  expect(sourceFor('737','cold')).toBeUndefined()
  const urls=cold.sources.map(source=>source[2])
  const start=gameChecks.find(item=>item.aircraft==='c172' && item.chapters.includes('3'))!
  for(const [,url] of start.sources) expect(urls).toContain(url)
  const power=sourceFor('c172','mfd-off')!
  expect(urls).toContain(power.sources.find(([,label])=>label.includes('图 7-7'))![2])
})
