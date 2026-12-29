import { expect, test } from 'vitest'
import { createActor } from 'xstate'
import { comPath, comPoint, trackPath, trackPoint } from './avionicsPrinciple'
import { advance, diagnosticPanel, initialPanel, panel, setControl, type Panel } from './panel'

const com=(p:Panel,id:string)=>comPath(p).nodes.find(n=>n.id===id)!
const nav=(p:Panel,id:string)=>trackPath(p).nodes.find(n=>n.id===id)!

test('COM2 待用、现用、RX、加听和 MIC 各自取值，换频保留 COM1',()=>{
  const a=createActor(panel,{input:'com2'}).start()
  const p=()=>a.getSnapshot().context
  const first=com(p(),'com1').detail
  for (const action of ['push','outer','inner'] as const) a.send({type:'COM',action,screen:'display',steps:1})
  expect(com(p(),'standby').detail).toBe('120.825')
  expect(com(p(),'active').detail).toBe('123.450')
  expect(comPoint(p(),'display',4)).toBe('standby')
  expect(comPoint(p(),'display',13)).toBeUndefined()
  a.send({type:'COM',action:'swap',screen:'mfd',steps:1})
  expect(comPoint(p(),'mfd',3)).toBe('active')
  expect(comPoint(p(),'display',13)).toBe('rx')
  expect(com(p(),'standby').detail).toBe('123.450')
  expect(com(p(),'listen').state).toBe('off')
  expect(comPath(p()).note).toContain('未加听')
  a.send({type:'SET',id:'Listen2',value:1})
  expect(com(p(),'listen').state).toBe('on')
  expect(com(p(),'mic').detail).toBe('MIC 1')
  expect(com(p(),'com1').detail).toBe(first)
  a.send({type:'SET',id:'Mic2',value:1})
  expect(com(p(),'mic').detail).toBe('MIC 2')
  a.send({type:'SET',id:'PttL',value:1})
  expect(comPoint(p(),'display',13)).toBeUndefined()
  expect(com(p(),'rx').detail).toContain('TX')
})

test('VOL 遮住待用值，机内音量归零时仍能读 RX',()=>{
  const listening=setControl(initialPanel('monitor'),{type:'SET',id:'Listen2',value:1})
  const silent=setControl(listening,{type:'SET',id:'COMVolume',value:0})
  expect(com(silent,'standby').detail).toContain('VOL 0%')
  expect(comPoint(silent,'display',4)).toBeUndefined()
  expect(comPoint(silent,'mfd',13)).toBe('rx')
  expect(comPath(silent).note).toContain('音量')
  expect(comPoint(advance(silent,21),'display',4)).toBe('standby')
})

test('右屏断电和自检不暴露 COM2 值，左屏 COM1 仍可读',()=>{
  const off=setControl(initialPanel('monitor'),{type:'SET',id:'Bus2',value:0})
  const boot=setControl(off,{type:'SET',id:'Bus2',value:1})
  for (const p of [off,boot]) {
    for (const row of [3,4,13]) {
      expect(comPoint(p,'mfd',row)).toBeUndefined()
      expect(comPoint(p,'display',row)).toBeUndefined()
    }
    expect(comPoint(p,'display',1)).toBe('com1')
    expect(comPoint(p,'mfd',1)).toBeUndefined()
    expect(JSON.stringify(comPath(p))).not.toMatch(/120\.825|123\.450/)
  }
  expect(com(boot,'active').detail).toContain('自检')
})

test('活动航段不代表 GPS 截获，白字预位不随时间生效，断开 AP 后仍可有 GPS 指引',()=>{
  const a=createActor(panel,{input:'track'}).start()
  const p=()=>a.getSnapshot().context
  expect(nav(p(),'leg').detail).toContain('SIMA → SIMC')
  expect(nav(p(),'source').detail).toBe('VOR1')
  expect(trackPoint(p(),'display',20)).toBe('leg')
  expect(trackPoint(p(),'mfd',20)).toBe('leg')
  expect(trackPoint(p(),'mfd',18)).toBeUndefined()
  a.send({type:'AFCS',screen:'display',key:'NAV'})
  expect(trackPoint(p(),'display',36)).toBeUndefined()
  a.send({type:'PFD',key:6})
  a.send({type:'PFD',key:6})
  a.send({type:'AFCS',screen:'display',key:'NAV'})
  expect(trackPoint(p(),'display',18)).toBe('source')
  expect(trackPoint(p(),'display',19)).toBe('deviation')
  expect(trackPoint(p(),'display',36)).toBe('armed')
  expect(trackPoint(p(),'display',30)).toBe('lateral')
  expect(nav(p(),'lateral').detail).toContain('HDG')
  expect(nav(p(),'armed')).toMatchObject({state:'wait',detail:expect.stringContaining('GPS')})
  const waiting=trackPath(p())
  a.send({type:'TICK',ticks:400})
  expect(trackPath(p())).toEqual(waiting)
  a.send({type:'TRACK',dots:.5})
  expect(nav(p(),'lateral').detail).toContain('GPS')
  expect(trackPoint(p(),'display',36)).toBeUndefined()
  expect(trackPoint(p(),'display',31)).toBe('ap')
  a.send({type:'DISC'})
  expect(nav(p(),'ap').state).not.toBe('on')
  expect(nav(p(),'lateral').detail).toContain('GPS')
  a.send({type:'TICK',ticks:6})
  expect(trackPoint(p(),'display',31)).toBeUndefined()
  a.send({type:'TRACK',dots:null})
  expect(nav(p(),'deviation').detail).toContain('NO SIG')
  expect(trackPoint(p(),'display',19)).toBeUndefined()
  expect(trackPoint(p(),'display',36)).toBeUndefined()
})

test('近距可直接截获，FPL 遮住来源时不从底层取值',()=>{
  const a=createActor(panel,{input:'track'}).start()
  a.send({type:'RESTORE',state:diagnosticPanel('route-b').state})
  const p=()=>a.getSnapshot().context
  a.send({type:'AFCS',screen:'display',key:'NAV'})
  expect(nav(p(),'lateral').detail).toContain('GPS')
  a.send({type:'FMS',screen:'display',action:'fpl',steps:1})
  expect(trackPoint(p(),'display',18)).toBeUndefined()
  expect(trackPoint(p(),'display',19)).toBeUndefined()
  expect(nav(p(),'source').state).toBe('off')
  expect(nav(p(),'deviation').detail).not.toContain('DOT')
  expect(trackPoint(p(),'display',30)).toBe('lateral')
})

test('无 GPS 样例和断电、自检期间不能靠固定起点补出活动航段或模式',()=>{
  const off=setControl(setControl(initialPanel('track'),{type:'SET',id:'Standby',value:0}),{type:'SET',id:'Bat',value:0})
  const boot=setControl(off,{type:'SET',id:'Bat',value:1})
  for (const p of [initialPanel('powered'),initialPanel('hold'),off,boot]) {
    for (const row of [18,19,20,30,31,36]) expect(trackPoint(p,'display',row)).toBeUndefined()
    expect(trackPath(p).nodes.every(n=>n.state==='off')).toBe(true)
  }
})

test('进近装入和激活按顶栏各自显示，丢失有效航段后不能点读旧目标',()=>{
  const loaded=initialPanel('track-alt')
  expect(nav(loaded,'leg').detail).toContain('LPV 12 · LD')
  expect(trackPath(loaded).note).toContain('装入')
  const proc=createActor(panel,{input:'track-alt'}).start()
  for (const action of ['proc','ent'] as const)
    proc.send({type:'FMS',screen:'display',action,steps:1})
  expect(nav(proc.getSnapshot().context,'leg').detail).toContain('LPV 12 · ACT')
  const a=createActor(panel,{input:'track'}).start()
  for (const action of ['fpl','clr','ent'] as const)
    a.send({type:'FMS',screen:'display',action,steps:1})
  const p=a.getSnapshot().context
  expect(nav(p,'leg')).toMatchObject({state:'off',detail:'NO LEG'})
  expect(trackPoint(p,'display',20)).toBeUndefined()
  expect(trackPoint(p,'mfd',20)).toBeUndefined()
})
