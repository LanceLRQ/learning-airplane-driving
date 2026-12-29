import { expect, test } from 'vitest'
import { controls } from '../airliners/a320'
import { a320Guide, guideLocation, guideControls } from './a320Guide'
import { shareLink } from './sharing'

test('伴学贯穿六区、能源、双发、航电、模式及关车，每一步绑定本机型同源中英文资料',()=>{
  expect(a320Guide.map(item=>item.id)).toEqual(['seat','power','apu','services','prepare','start','after','init','plan','radio','code','heading','profile','level','speed','handover','parking','secure'])
  for(const chapter of a320Guide) {
    expect(chapter.steps.length).toBeGreaterThanOrEqual(2)
    for(const [id,step,read,why,fix] of chapter.steps) {
      const item=controls.find(c=>c.id===id)
      expect(item?.pages.length,id).toBeGreaterThan(0)
      expect(item?.english,id).toBeTruthy()
      expect([step,read,why,fix].every(s=>s.length>6),id).toBe(true)
    }
  }
})
test('平板核对起讫、航班与气压，数据库从 MCDU 状态页读取',()=>{
  const [brief,status]=a320Guide.find(item=>item.id==='init')!.steps
  expect(brief[1]).not.toContain('数据库')
  expect(status[1]).toContain('A/C STATUS')
  expect(status[1]).toContain('数据库')
})
test('分享只定位到当前步骤或条目，旧链接和无效位置可回退',()=>{
  expect(guideLocation('guide/heading/2/fma')?.item).toBe('fma')
  expect(guideLocation('guide/heading/2')?.chapter.id).toBe('heading')
  for(const bad of ['ext-pwr','guide/none','guide/heading/0','guide/heading/999','guide/heading/2/missing']) {
    expect(guideLocation(bad)).toBeUndefined()
  }
  expect(shareLink(new URL('https://user:pwd@example.org/?attempt=5#old'),'a320/guide/heading/2')).toBe('https://example.org/companion/#a320/guide/heading/2')
})

test('按段筛选包括同一步的其他按键、显示和排故参照，所有关联都在本机型内',()=>{
  for(const chapter of a320Guide) {
    for(const id of guideControls(chapter)) expect(controls.some(c=>c.id===id),chapter.id+' / '+id).toBe(true)
  }
  const ids=(id:string)=>guideControls(a320Guide.find(s=>s.id===id)!)
  expect(ids('power')).toEqual(expect.arrayContaining(['bat-1','bat-2','efb','ext-pwr','sd','pfd']))
  expect(ids('services')).toEqual(expect.arrayContaining(['beacon','nav-logo','elec-pump','elec-pump-yellow']))
  expect(ids('init')).toEqual(expect.arrayContaining(['pfd','mcdu-clr','lsk']))
  expect(ids('handover')).toEqual(expect.arrayContaining(['athr','fd','ap','sidestick','thrust']))
  expect(ids('parking')).toEqual(expect.arrayContaining(['eng-1','eng-2','apu-bleed','fuel-pumps']))
  expect(ids('power')).not.toContain('xpdr')
})

test('两档摘要覆盖 18 段 53 步，保留双发启动条件和关键反馈',()=>{
  expect(a320Guide).toHaveLength(18)
  expect(a320Guide.flatMap(item=>item.steps)).toHaveLength(53)
  for(const {id,compact,checklist} of a320Guide) {
    for(const summary of [compact,checklist]) {
      expect(summary,id).toMatch(/[A-Z]{2}/)
      expect(summary,id).toContain(' · ')
    }
    expect(checklist.length,id).toBeLessThan(compact.length)
  }
  for(const field of ['compact','checklist'] as const) {
    const start=a320Guide.find(item=>item.id==='start')![field]
    for(const cue of ['BLEED','IGN/START','N2','EGT','FF','稳定','ENG']) expect(start).toContain(cue)
    expect(start).toContain('缺气')
    expect(a320Guide.find(item=>item.id==='power')![field]).toMatch(/AVAIL.*ELEC/)
  }
})

test('先根据当前灯窗和仪表辨认情景，简版无需记住网页组号',()=>{
  const power=a320Guide.find(item=>item.id==='power')!
  expect(power.goal).toMatch(/AVAIL.*ELEC/)
  const apu=a320Guide.find(item=>item.id==='apu')!
  expect(apu.goal).toMatch(/AVAIL.*BLEED/)
  for(const {compact,checklist} of [power,apu]){
    expect(compact+checklist).not.toMatch(/[A-E](?:、[A-E])? 组/)
  }
})
