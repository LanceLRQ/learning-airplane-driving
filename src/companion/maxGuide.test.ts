import { expect, test } from 'vitest'
import { controls } from '../airliners/737'
import { maxGuide, guideLocation } from './maxGuide'
import { shareLink } from './sharing'

test('各段都可定位到同机型实物、英文和原文，覆盖地面、故障恢复、航电、模式和收尾',()=>{
  const controlsUsed=new Set<string>()
  for(const segment of maxGuide) {
    expect(segment.steps.length,segment.title).toBeGreaterThan(1)
    for(const [index,[id,operation,feedback,principle,recovery]] of segment.steps.entries()) {
      const control=controls.find(c=>c.id===id)
      expect(control?.english,id).toBeTruthy()
      expect(control?.sources[0].url,id).toContain('https://')
      expect([operation,feedback,principle,recovery].every(Boolean),id).toBe(true)
      const path='guide/'+segment.id+'/'+(index+1)+'/'+id
      expect(guideLocation(path)).toMatchObject({chapter:{id:segment.id},step:index+1,item:id})
      controlsUsed.add(id)
    }
  }
  expect([...controlsUsed]).toEqual(expect.arrayContaining(['checklists','grd-pwr','transfer-bus','apu','apu-gen','apu-bleed','isolation',
    'duct','packs','fuel','hyd','engine-start','start-levers','engine','mfd','gen','parking-brake','bat','rte','legs','erase','exec',
    'rtp','acp','xpdr','heading','fd','lnav','vs','at-arm','cmd','disengage','ap-disc','at-disc','disconnect-lights']))
})

test('旧条目、无效段落及空客链接不能误开波音步骤。分享只发本段定位',()=>{
  expect(guideLocation('guide/power')?.step).toBe(1)
  for(const p of ['grd-pwr','guide/plan/0','guide/plan/100','guide/missing','guide/plan/1/ext-pwr'])
    expect(guideLocation(p)).toBeUndefined()
  expect(shareLink(new URL('https://user:test@example.org/?score=7#old'),'737/guide/plan/2')).toBe('https://example.org/companion/#737/guide/plan/2')
})

test('本段速查同时提供操作件和读回所需的指示器',()=>{
  for(const [chapter,...targets] of [
    ['power','bat-guard','meters','source-off','pfd'],['air','duct','air-temp'],['start','start-valve','mfd'],
    ['recover','engine','start-levers'],['post','mfd','hyd'],['plan','nd','lsk','cdu'],['nav','pfd','nd','fma'],
    ['at','fma','cmd'],['ap','fma','fd'],['vertical','fma','pfd']
  ]) expect(guideLocation('guide/'+chapter)?.related,chapter).toEqual(expect.arrayContaining(targets))
  for(const chapter of maxGuide) {
    for(const id of guideLocation('guide/'+chapter.id)!.related) expect(controls.find(c=>c.id===id),id).toBeDefined()
  }
})

test('两档摘要覆盖 20 段 55 步，保留双发启动条件和关键反馈',()=>{
  expect(maxGuide).toHaveLength(20)
  expect(maxGuide.flatMap(item=>item.steps)).toHaveLength(55)
  for(const {id,compact,checklist} of maxGuide) {
    for(const summary of [compact,checklist]) {
      expect(summary,id).toMatch(/[A-Z]{2}/)
      expect(summary,id).toContain(' · ')
    }
    expect(checklist.length,id).toBeLessThan(compact.length)
  }
  for(const field of ['compact','checklist'] as const) {
    const start=maxGuide.find(item=>item.id==='start')![field]
    expect(start).toMatch(/GRD.*MOTORING.*IDLE.*稳定.*另一侧/)
    for(const cue of ['管压','CUTOFF','OIL PRESS']) expect(start).toContain(cue)
    expect(maxGuide.find(item=>item.id==='radio')![field]).toMatch(/灯灭才.*音量/)
  }
})

test('先根据当前灯窗和仪表辨认情景，简版无需记住网页组号',()=>{
  const power=maxGuide.find(item=>item.id==='power')!
  expect(power.goal).toMatch(/GRD POWER AVAILABLE.*PFD/)
  const apu=maxGuide.find(item=>item.id==='apu')!
  expect(apu.goal).toMatch(/APU GEN OFF BUS.*SOURCE OFF/)
  for(const {compact,checklist} of [power,apu]){
    expect(compact+checklist).not.toMatch(/[A-E](?:、[A-E])? 组/)
  }
})
