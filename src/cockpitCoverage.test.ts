import { expect, test } from 'vitest'
import { createActor } from 'xstate'
import { Object3D, Vector3 } from 'three'
import { groups, items } from './catalog'
import { coverage, scopeCounts, verificationCases } from './cockpitCoverage'
import { searchAtlas } from './companion/atlas'
import { practiceHash, practiceRoute } from './courseRoutes'
import { breakers, capability, details, devices, operation, pilotKeys } from './devices'
import { eisWindows } from './eis'
import { guidance, planOrder } from './flightPlan'
import { describeHit, explain } from './guide'
import { instrumentData } from './Instruments'
import { initial, initialPanel, panel, readings, type Control, type FmsInput } from './panel'
import { afcsKey, fmsKey } from './parts'

test('每个主题都能从同一带练起点复查网页反例和成功，不把设备说明作为游戏证据',()=>{
  const checks=verificationCases()
  expect(checks).toHaveLength(8)
  for (const scene of ['mfd-off','com2','leg','disconnect']) {
    const pair=checks.filter(c=>c.scene===scene)
    expect(pair.map(c=>c.kind)).toEqual(['网页反例','网页成功'])
    for (const c of pair) {
      expect(practiceRoute(practiceHash(c.scene))).toBe(scene)
      expect(c.game).toBe('游戏待核')
      expect(c.start && c.action && c.feedback && c.verify).toBeTruthy()
      expect(c.source.url).toMatch(/^https:.*\.pdf#page=\d+$/)
      expect(searchAtlas(c.device)[0]?.device.name).toBe(c.device)
    }
  }
})

test('图号与细项逐条对应，命令、输入、断路器和同名铭牌各自核对',()=>{
  expect(coverage.map(entry=>entry.device)).toEqual([...devices,...details])
  expect(searchAtlas('游戏待核')).toEqual(searchAtlas(''))
  for (const row of scopeCounts) {
    expect(searchAtlas(row.level).map(e=>e.level)).toEqual(Array(row.groups+row.details).fill(row.level))
  }
  expect(scopeCounts.map(r=>[r.groups,r.details,r.inputs])).toEqual([[7,29,30],[12,50,22],[3,0,3],[1,12,0],[10,24,0],[1,0,0]])
  const rows=[...eisWindows('home'),...eisWindows('system')].map(w=>w.row)
  expect(coverage.flatMap(e=>e.device.readout?[e.device.readout]:[]).sort()).toEqual([...new Set(rows)].sort())
  expect(new Set(coverage.map(e=>e.device.name)).size).toBe(devices.length+details.length)
  const ids=Object.keys(initial).sort() as Control[]
  expect(ids).toHaveLength(55)
  expect(groups.flatMap(g=>g.ids).sort()).toEqual(ids)
  expect(Object.keys(items).sort()).toEqual(ids)
  expect(Object.keys(operation).sort()).toEqual(ids)
  expect([...new Set(coverage.flatMap(e=>e.device.controls??[]))].sort()).toEqual(ids)
  for (const id of ids) {
    expect(capability(explain(id)!),id).toBe(operation[id])
    const actor=createActor(panel,{input:'powered'}).start()
    if (id==='Course') actor.send({type:'PFD',key:6})
    if (id==='Mic1' || id==='Listen1') actor.send({type:'SET',id:'Mic2',value:1})
    const before=actor.getSnapshot().context.controls[id]
    const step=items[id].scale?.[2] ?? 1
    actor.send({type:'SET',id,value:before===1?0:before+step})
    expect(actor.getSnapshot().context.controls[id],id).not.toBe(before)
    actor.stop()
  }
  expect(coverage.filter(e=>e.device.no==='31' && details.includes(e.device)).map(e=>e.device)).toEqual(breakers)
  expect(breakers).toHaveLength(21)
  expect(coverage.filter(e=>e.level==='仅行程').map(e=>e.device.name)).toEqual(['暖风','座舱进气','备用静压源'])
  expect(coverage.filter(e=>e.level==='未装').map(e=>e.device.no)).toEqual(['13'])
  expect(coverage.filter(e=>e.device.mark==='NAV').map(e=>e.device.name)).toEqual(['导航待用频率','航行灯','导航模式'])
  expect(coverage.filter(e=>e.device.mark==='ALT').map(e=>e.device.name)).toEqual(['发电机','高度保持'])
  for (const {device,level} of coverage) {
    expect(level,device.name).toBeTruthy()
    if (level==='仅辨认' || level==='未装' || level==='动态读数') expect(device.controls,device.name).toBeUndefined()
    if (level!=='未装') expect(device.view,device.name).toBeTruthy()
  }
})

test('按真实屏框命中核对模式键和同名旋钮，地面与自动驾驶课分开',()=>{
  const button=new Object3D()
  button.name='Button'
  const modes=['pilot','climb','track'] as const
  const keys=new Set(modes.flatMap(scene=>pilotKeys(initialPanel(scene).afcs)))
  const pilot=coverage.filter(e=>e.groundOnlyRecognition)
  expect(pilot.map(e=>e.device.mark).sort()).toEqual([...keys,'AP DISC'].sort())
  for (const {device,level,groundOnlyRecognition} of coverage) {
    if (!details.includes(device) || !device.point || device.controls || device.view!=='display' && device.view!=='mfd') continue
    const point=new Vector3(...device.point).multiplyScalar(.001)
    const key=afcsKey(button,point)
    if (groundOnlyRecognition) expect(key).toBe(device.mark)
    if (key) {
      expect(device.mark).toBe(key)
      expect(groundOnlyRecognition).toBe(true)
      expect(level).toBe('有限演示')
    }
  }
})

test.each(['display','mfd'] as const)('%s 屏六枚 FMS 键的辨认、实物命令和范围逐一匹配',view=>{
  const expected={'D→ · DIRECT-TO':'direct',MENU:'menu',FPL:'fpl',PROC:'proc',CLR:'clr',ENT:'ent'}
  const button=new Object3D()
  button.name='Button'
  const p=initialPanel('powered')
  for (const [mark,action] of Object.entries(expected)) {
    const entries=coverage.filter(e=>e.device.view===view && e.device.mark===mark)
    expect(entries,mark).toHaveLength(1)
    const {device,level}=entries[0]
    const point=new Vector3(...device.point!).multiplyScalar(.001)
    expect(describeHit(button,point,p),mark).toMatchObject({name:device.name,view,mark})
    expect(fmsKey(button,point),mark).toBe(action)
    expect(level,mark).toBe('有限演示')
  }
})

test('按案例所列起点实际操作，对比两次反馈及复位',()=>{
  for (const c of verificationCases()) {
    const actor=createActor(panel,{input:c.scene}).start()
    const p=()=>actor.getSnapshot().context
    const success=c.kind==='网页成功'
    if (c.scene==='mfd-off') {
      actor.send({type:'TICK',ticks:40})
      expect(readings(p())).toMatchObject({mfd:'off',amps:-6})
      if (success) {
        actor.send({type:'SET',id:'Bus2',value:1})
        expect(readings(p()).mfd).toBe('boot')
        actor.send({type:'TICK',ticks:40})
        expect(readings(p())).toMatchObject({mfd:'on',amps:-10})
      }
      expect(c.feedback).toContain(readings(p()).amps+' A')
    } else if (c.scene==='com2') {
      for (const action of ['push','outer','inner'] as const) actor.send({type:'COM',screen:'display',action,steps:1})
      if (success) actor.send({type:'COM',screen:'display',action:'swap',steps:1})
      const {comActive,com2Active,com2}=instrumentData(p())
      expect(comActive).toBe('118.300')
      expect(com2Active).toBe(success?'120.825':'123.450')
      expect(c.feedback).toContain('左 '+com2Active+'，右 '+com2)
    } else if (c.scene==='leg') {
      const key=(action:FmsInput['action'],steps=1)=>actor.send({type:'FMS',action,steps,screen:'display'})
      expect(guidance(p()).label).toBe('SIMC → ABC')
      key('direct');key('inner',-1);key('inner');key('ent');key('ent');key('direct');key('clr')
      if (success) {key('direct');key('menu');key('ent')}
      expect(guidance(p()).label).toBe(success?'ABC → MABIX':'D→ SIMB')
      expect(c.feedback).toContain(guidance(p()).label)
      expect(planOrder(p().plan)).toBe('SIMC → ABC → MABIX')
    } else {
      actor.send({type:'AFCS',screen:'display',key:'FD'})
      expect(p().afcs).toMatchObject({ap:true,fd:true})
      if (success) {
        actor.send({type:'DISC'})
        expect(instrumentData(p()).modes?.warning).toBe('amber')
        actor.send({type:'DISC'})
        expect(p().afcs?.alert).toBeUndefined()
      }
      expect(instrumentData(p()).modes).toMatchObject({ap:success?'':'AP',lateral:'ROL',vertical:'PIT'})
      expect(c.feedback).toContain(success?'中央空白':'绿色 AP')
    }
    actor.send({type:'RESET',input:c.scene})
    expect(p()).toEqual(initialPanel(c.scene))
    actor.stop()
  }
})
