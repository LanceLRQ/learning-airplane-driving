import { expect, test } from 'vitest'
import { diagnosticGroups, diagnosticRoute, turnaroundHash } from '../courseRoutes'
import { comPair, diagnosticPanel, initialPanel, operateRadio } from '../panelState'
import { cards, radioPanel } from '../radioExam'
import { groundFlow } from '../turnaround'
import { figures } from './figures'
import { shareLink } from './sharing'
import { workshopCardIds, workshopCards, workshopLocation } from './workshopCards'

test('平板伴学',()=>{
  expect(workshopCardIds().length).toBe(11)
})

test('八道诊断、六段综合和通信两卷都能按铭牌速读，保留原 51 步',()=>{
  const segments=workshopCards.flatMap(c=>c.segments)
  expect(segments).toHaveLength(16)
  expect(segments.slice(0,14).flatMap(s=>s.steps)).toHaveLength(51)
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
    expect(text).toMatch(/无流量.*拉回关泵.*停/)
    expect(text).toMatch(/拉.*关泵.*START.*松.*推/)
    expect(text).toMatch(/RPM.*立即.*OIL PRES.*绿.*看不清.*停/)
  }
  for (const text of [park.action+park.observe,park.compact,park.checklist])
    expect(text).toMatch(/0 RPM.*桨.*停.*关/)
})

test('八题同名，返回各自原题，整套依次对应六个现场',()=>{
  expect(new Set(workshopCardIds()).size).toBe(11)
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

test.each([
  ['radio-a','comA','COM2','COM1','MIC 1','118.300','119.800'],
  ['radio-b','comB','COM1','COM2','MIC 2','123.450','121.850']
] as const)('%s 收听、保留、发话和松开按原卷独立读回', (key,paper,rx,tx,mic,original,standby)=>{
  const {radio,mic:talk}=cards[paper]
  const start=radioPanel(paper)
  expect([rx,tx,mic]).toEqual(['COM'+radio,'COM'+talk,'MIC '+talk])
  expect(comPair(start,talk)[0]).toBe(Number(original)*1000)
  expect(comPair(start,radio)[1]).toBe(Number(standby)*1000)
  expect(comPair(radioPanel(paper,'ptt'),radio)[0]).toBe(120825)
  const chapter='workshop/'+key
  const {segment,card}=workshopLocation(chapter)!
  expect(card.origin).toBe('#/cockpit/c172/exam/'+paper)
  expect(segment.title).toContain('保留 '+tx+' 发话，用 '+rx+' 加听')
  for(const text of [segment.action+segment.observe,segment.compact,segment.checklist]) {
    expect(text).toContain(mic)
    expect(text).toContain(rx)
    expect(text).toContain('发话台不符就停')
    expect(text).toContain('目标已现用就跳过换频')
    expect(text).toContain('整卷需换频')
    expect(text).toMatch(/按住 PTT.*TX.*松开.*TX 消失/)
  }
  const [tune,swap,listen,press,release]=segment.steps
  expect(tune.action).toContain(standby)
  expect(tune.action).toContain(original)
  expect(tune.feedback).toContain('120.825')
  expect(swap.feedback).toContain(rx+' 现用 120.825')
  expect(swap.feedback).toContain(original)
  expect(listen.action).toContain(mic)
  expect(listen.feedback).toMatch(/RX.*静音/)
  expect(press.feedback).toContain(tx+' TX')
  expect(release.feedback).toContain('TX 消失')
  expect(release.check).toContain('失焦')
  for(let step=1;step<=5;step++) expect(workshopLocation(chapter+'/step/'+step)).toEqual({card,segment,target:chapter,step})
})
