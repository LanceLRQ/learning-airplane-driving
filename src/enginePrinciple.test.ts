import { expect, test } from 'vitest'
import { advance, initialPanel, setControl, type Control, type Panel } from './panelState'
import { appendMoment } from './timeline'
import { enginePath, enginePoint } from './enginePrinciple'

const set=(p:Panel,id:Control,value:number)=>setControl(p,{type:'SET',id,value})
const node=(p:Panel,id:string)=>enginePath(p).nodes.find(n=>n.id===id)!

test('仅预注时 FFLOW 有流量，RPM 为有效零，选单箱不切断供油',()=>{
  const priming=advance(set(set(initialPanel('dry-start'),'FuelPump',1),'Mixture',1),8)
  const left=set(priming,'FuelSelector',-1)
  expect(node(left,'tank').detail).toContain('LEFT')
  expect(node(left,'flow')).toMatchObject({label:'FFLOW',detail:'3.6 GPH',target:'display'})
  expect(node(left,'rpm')).toMatchObject({state:'on',detail:'0 RPM'})
  expect(node(left,'oil')).toMatchObject({state:'wait',detail:'0 PSI（红色）'})
  expect(enginePath(left).note).toContain('预注有流量')
  for (const p of [set(left,'Mixture',0),set(left,'FuelShutoff',0),set(left,'Bat',0)])
    expect(node(p,'flow').detail).toBe('0.0 GPH')
})

test('起动机带转、短暂点火和失去持续供油后停转分别解释',()=>{
  const dry=advance(set(initialPanel('dry-start'),'Key',4),24)
  expect(node(dry,'rpm').detail).toBe('210 RPM')
  expect(enginePath(dry).note).toContain('起动机带转')
  expect(enginePath(dry).note).toContain('滑油压力未在绿色区')
  const firing=advance(set(initialPanel('primed-start'),'Key',4),24)
  expect(node(firing,'rpm').detail).toBe('760 RPM')
  expect(enginePath(firing).note).toContain('短暂点火')
  expect(enginePath(advance(set(firing,'Key',3),80)).note).toContain('发动机已停转')
})

test('持续按住 START 即使已稳定也不能判松匙后自持，转速与油压分开看',()=>{
  const start=set(set(initialPanel('primed-start'),'Key',4),'Mixture',1)
  const held=advance(start,90)
  expect(enginePath(held).note).toContain('START')
  expect(enginePath(held).note).not.toContain('松匙后转速稳定')
  const released=advance(set(held,'Key',3),40)
  expect(enginePath(released).note).toContain('松匙后转速稳定')
  expect(enginePath(released).note).toContain('滑油压力在绿色区')
  expect(node(released,'rpm').detail).toBe('850 RPM')
  expect(node(released,'flow').detail).toBe('2.8 GPH')
  expect(node(released,'oil')).toMatchObject({state:'on',detail:'66 PSI'})
})

test('断油立即失去流量，转速和油压稍后回落，各读数跟随当时状态',()=>{
  const running=initialPanel('fuel-cut')
  for (const cut of [set(running,'FuelShutoff',0),set(running,'Mixture',0)]) {
    expect(node(cut,'flow').detail).toBe('0.0 GPH')
    expect(enginePath(cut).note).toContain('断油后仍有余转')
    expect(enginePath(advance(cut,4)).note).toContain('断油后仍有余转')
    const stopped=advance(cut,40)
    expect(enginePath(stopped).note).toContain('发动机已停转')
    expect(enginePath(stopped).note).toContain('滑油压力未在绿色区')
  }
})

test('双屏按真实表位取证，System 页只能读 Oil PSI 数字，失电与自检均不可读',()=>{
  const running=initialPanel('fuel-cut')
  const system:Panel={...running,eis:{...running.eis,mfd:'system'}}
  expect(node(system,'oil')).toMatchObject({label:'OIL PRES',detail:'76 PSI'})
  expect(enginePath(system).note).toContain('返回常规栏')
  expect(enginePath(system).note).not.toContain('滑油压力在绿色区')
  const onlyLeft=set(running,'Bus2',0)
  const cold=set(set(onlyLeft,'Standby',0),'Bat',0)
  const boot=set(cold,'Bat',1)
  expect(enginePath(cold).note).toContain('未通电')
  expect(enginePath(boot).note).toContain('自检中')
  for (const [row,id] of [[281,'flow'],[170,'rpm'],[366,'oil']] as const) {
    expect(enginePoint(system,'mfd',row)).toBe(id)
    expect(enginePoint(system,'display',row)).toBeUndefined()
    expect(enginePoint(onlyLeft,'display',row)).toBe(id)
    expect(node(onlyLeft,id).target).toBe('display')
    for (const p of [cold,boot]) {
      expect(enginePoint(p,'display',row)).toBeUndefined()
      expect(node(p,id).state).toBe('off')
      expect(node(p,id).detail).not.toMatch(/\d/)
    }
  }
  expect(enginePoint(running,'mfd',604)).toBeUndefined()
})

test('点火快照保留当时的选油和预注依据，后补开关不改变旧图',()=>{
  const start=set(set(initialPanel('primed-start'),'FuelSelector',-1),'Key',4)
  const before=advance(start,11)
  const fired=advance(before,1)
  const moment=appendMoment([],12,before,fired).at(-1)!
  const now=set(fired,'FuelSelector',0)
  expect(moment.missing).toEqual(['选油器未在 BOTH'])
  expect(node(moment.snapshot,'tank').detail).toContain('LEFT')
  expect(node(now,'tank').detail).toContain('BOTH')
  expect(enginePath(moment.snapshot).note).not.toContain('预注未完成')
})

test('备份双屏只有右屏打开 System 时，左屏常规栏仍能核对油压色区',()=>{
  const both=set(initialPanel('fuel-cut'),'Backup',1)
  const mixed:Panel={...both,eis:{...both.eis,mfd:'system'}}
  expect(enginePoint(mixed,'mfd',366)).toBe('oil')
  expect(enginePoint(mixed,'display',366)).toBe('oil')
  expect(node(mixed,'oil')).toMatchObject({target:'display',state:'on'})
  expect(enginePath(mixed).note).toContain('滑油压力在绿色区')
})
