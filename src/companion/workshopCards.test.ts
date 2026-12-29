import { expect, test } from 'vitest'
import { diagnosticGroups, diagnosticRoute, turnaroundHash } from '../courseRoutes'
import { comPair, diagnosticPanel, initialPanel, operateRadio } from '../panelState'
import { groundFlow } from '../turnaround'
import { figures } from './figures'
import { shareLink } from './sharing'
import { workshopCardIds, workshopCards, workshopLocation } from './workshopCards'

test('平板伴学',()=>{
  expect(workshopCardIds().length).toBe(9)
})

test('八道诊断和六段综合都能按铭牌速读，保留全部 51 步',()=>{
  const segments=workshopCards.flatMap(c=>c.segments)
  expect(segments).toHaveLength(14)
  expect(segments.flatMap(s=>s.steps)).toHaveLength(51)
  for (const s of segments) {
    for (const text of [s.compact,s.checklist]) {
      expect(text,s.target).toMatch(/[A-Z].* · /)
      expect(text,s.target).not.toMatch(/120\.825|29\.96|SIMB|300 FPM/)
    }
    expect(s.checklist.length,s.target).toBeLessThan(s.compact.length)
  }
})

test('三档分别保留启动时的连续动作和关车前的停转证据',()=>{
  const {segment:start}=workshopLocation('workshop/turnaround/start')!
  const {segment:park}=workshopLocation('workshop/turnaround/park')!
  for (const text of [start.action+start.observe,start.compact,start.checklist]) {
    expect(text).toMatch(/拉.*关泵.*START.*松.*推/)
    expect(text).toMatch(/RPM.*立即.*OIL PRES.*绿.*停/)
  }
  for (const text of [park.action+park.observe,park.compact,park.checklist])
    expect(text).toMatch(/0 RPM.*桨.*停.*关/)
})

test('八题同名，返回各自原题，整套依次对应六个现场',()=>{
  expect(new Set(workshopCardIds()).size).toBe(9)
  for (const {title,ids} of diagnosticGroups) {
    ids.forEach((id,i)=>{
      const card=workshopLocation('workshop/'+id)?.card
      expect(card?.title).toBe(title+' · '+(i?'B':'A'))
      expect(diagnosticRoute(card!.origin)).toBe(id)
      expect(card?.segments).toHaveLength(1)
    })
  }
  const full=workshopLocation('workshop/turnaround')!.card
  expect(full.origin).toBe(turnaroundHash)
  expect(full.segments.map(s=>s.title)).toEqual(groundFlow.map(s=>s.title))
  for (const [i,step] of groundFlow.entries())
    expect(workshopLocation('workshop/turnaround/'+step.id)?.segment).toBe(full.segments[i])
})

test('每步能查英文铭牌、位置、操作、依据、反馈、排查和对应定位图',()=>{
  for (const card of workshopCards) for (const s of card.segments) {
    expect(s.steps.length,card.id).toBeGreaterThan(1)
    for (const step of s.steps) {
      expect(step.mark).toMatch(/[A-Z]/)
      for (const value of [step.title,step.position,step.action,step.why,step.feedback,step.check])
        expect(value,card.id+' '+step.mark).toMatch(/[\u4e00-\u9fff]/)
      if (step.spot!=='pair') expect(figures[step.spot]).toBeDefined()
    }
  }
})

test('从指定航电段分享时只取公开定位，其他片段拒绝落到错误的卡',()=>{
  const location=workshopLocation('workshop/turnaround/setup')!
  expect(shareLink(new URL('https://a:b@example.org/private/?score=2#notes'),location.target))
    .toBe('https://example.org/companion/#workshop/turnaround/setup')
  for (const target of ['workshop/','workshop/unknown','workshop/com2-a/cold','workshop/__proto__',
    'workshop/turnaround/setup?score=2','workshop/turnaround/park/extra'])
    expect(workshopLocation(target)).toBeUndefined()
})

test('备用表沿用 ALTIMETER 铭牌，不能把读表误导成按 ALT 高度保持键',()=>{
  for (const id of ['setup','cross']) {
    const {segment}=workshopLocation('workshop/turnaround/'+id)!
    expect(segment.steps.find(step=>step.spot==='standbyAlt')?.mark).toContain('ALTIMETER')
  }
})

test.each(['com2-a','turnaround/setup'])('%s 交换前只在青框位于上排时切行，保留第一台',path=>{
  const {segment}=workshopLocation('workshop/'+path)!
  const swap=segment.steps.find(step=>step.mark==='COM ↔')!
  expect(swap.action).toMatch(/青框.*上排.*才按.*COM 小旋钮/)
  expect(swap.action).toMatch(/下排.*不.*按/)
  expect(swap.action).toMatch(/下排右栏.*目标.*短按.*↔/)
  let p=path==='com2-a'?diagnosticPanel('com2-a').state:initialPanel('powered')
  const com=(action:'push'|'inner'|'outer'|'swap')=>{
    p=operateRadio(p,{type:'COM',screen:'display',action,steps:1})
  }
  if (path==='turnaround/setup') {
    const tune=segment.steps[0]
    expect(tune.action).toMatch(/青框.*上排.*才按.*COM 小旋钮/)
    expect(tune.action).toMatch(/下排.*不.*按/)
    expect(p.com.selected).toBe(1)
    com('push')
    com('outer')
    com('inner')
  }
  expect(p.com.selected).toBe(2)
  expect(comPair(p)).toEqual([123450,120825])
  com('swap')
  expect(comPair(p,1)).toEqual([118300,121700])
  expect(comPair(p,2)).toEqual([120825,123450])
  expect(p.controls.Mic1).toBe(1)
})

test('综合伴学精确步骤复用原段标识，错误步号不选步，缺失段落不猜测',()=>{
  for (const card of workshopCards) for (const segment of card.segments) {
    const {target,steps}=segment
    for (const step of [1,steps.length])
      expect(workshopLocation(target+'/step/'+step)).toEqual({card,segment,target,step})
    for (const invalid of ['0','01','-1','1e0','2?extra',steps.length+1]) {
      const place=workshopLocation(target+'/step/'+invalid)
      expect(place?.segment).toBe(segment)
      expect(place?.step).toBeUndefined()
    }
  }
  for(const id of ['turnaround','turnaround/unknown','mfd-a/cold','__proto__'])
    expect(workshopLocation('workshop/'+id+'/step/2')).toBeUndefined()
})
