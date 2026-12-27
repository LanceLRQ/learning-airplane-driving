import { expect, test } from 'vitest'
import { pickPart } from './cockpit'
import { engineAction, engineFeedback, engineMotion, engineNodes } from './enginePanel'
import { engineLabels, initialEngines, operateEngines } from './engines'
import { findControls } from './index'

test('键盘瞄准和鼠标点选相同实物。活动件、牌字、驻车灯和手柄不得互代',()=>{
  const all=Object.keys(engineLabels).filter(id=>id!=='gpu'&&id!=='advance')
  expect(new Set(engineNodes)).toEqual(new Set(all))
  for(const id of engineNodes) expect(engineAction(id),id).toBe(id)
  for(const [node,id] of [
    ['eng-start-1Line','eng-start-1'],['start-2Cap','start-2'],['start-1Cross-1','start-1'],
    ['parking-brakeLegend2','parking-brake'],['park-light','park-light'],['mfd-engLegend','mfd-eng'],
    ['gen-off-2Text','gen-off-2'],['beaconCap','beacon'],['duct-rightLine','duct-press']
  ]) expect(engineAction(node)).toBe(id)
  for(const id of ['start-1Label','thrust-1','ign','advance','gpu','right-pfd','mfd-tfr']) expect(engineAction(id)).toBeUndefined()
})

test('动作快照可还原 GRD、同侧 IDLE、稳定后的回位、驻车与防撞灯，不带动另一侧',()=>{
  const ready=initialEngines('ready')
  const grd=operateEngines(ready,'eng-start-2')
  const idle=operateEngines(operateEngines(grd,'advance'),'start-2')
  const steady=operateEngines(operateEngines(idle,'advance'),'parking-brake')
  expect(engineMotion(steady)).toMatchObject({'eng-start-2':0,'start-2':1,'parking-brake':1,beacon:1})
  expect(engineMotion(idle)).toMatchObject({'eng-start-2':-1,'start-2':1,'start-1':0,'eng-start-1':0})
  expect(engineMotion(grd)).toMatchObject({'eng-start-2':-1,'start-2':0,'parking-brake':0})
  expect(engineMotion(ready)).toMatchObject({'eng-start-2':0,'start-2':0})
})

test('机内点查和离线平板从同一张卡解释侧别、预转、供电交接与停机边界',()=>{
  for(const [term,id] of [
    ['启动 旋钮','engine-start'],['MOTORING','engine'],['滑油压力','engine'],['启动阀','start-valve'],
    ['启动 手柄','start-levers'],['GEN OFF BUS','gen'],['防撞灯','beacon'],['驻车刹车','parking-brake'],['ENG','mfd'],['MFD ENG','mfd']
  ]) {
    const item=findControls(term).find(c=>c.id===id)
    expect.soft(item?.engines,term).toBeTruthy()
    expect.soft(item?.sources.length,term).toBeGreaterThan(0)
  }
  for(const id of ['eng-start-1','eng-start-2','start-1','start-2','park-light','parking-brake','gen-off-1','gen-2','mfd-eng','beacon']) {
    expect.soft(pickPart(id).item?.engines,id).toBeTruthy()
  }
})

test('接入请求和控制位不充当读表。失电和自检时明确没有读数，关车以流量和剩余转速区分',()=>{
  const prepare=initialEngines('ready')
  const request=operateEngines(prepare,'eng-start-1')
  expect(engineFeedback(request,'eng-start-1')).toContain('GRD')
  expect(engineFeedback(request,'eng-start-1')).not.toContain('N2')
  expect(engineFeedback(request,'nd')).toContain('MOTORING')
  expect(engineFeedback(initialEngines('cold'),'nd')).toContain('无显示')
  expect(engineFeedback(operateEngines(initialEngines('cold'),'grd-pwr'),'nd')).toContain('自检')
  const idle=initialEngines('running')
  expect(engineFeedback(idle,'gen-1')).toContain('未接入')
  expect(engineFeedback(operateEngines(idle,'gen-1'),'gen-1')).not.toContain('未接入')
  const stopping=operateEngines(idle,'start-1')
  expect(engineFeedback(stopping,'nd')).toContain('N2 32.1')
  expect(engineFeedback(stopping,'nd')).toContain('FF 0.00')
})

test('DRIVE 与两个燃油阀灯按侧定位，不能把它们当成发电机离线或启动活门提示',()=>{
  const powered=initialEngines('ready')
  const started=initialEngines('running')
  for(const [id,key] of [['drive-1','drive'],['drive-2','drive'],['valve-1-0','fuel-valves'],['valve-2-1','fuel-valves']] as const) {
    expect.soft(engineAction(id+'Text')).toBe(id)
    expect.soft(pickPart(id).id).toBe(key)
    expect.soft(operateEngines(powered,id)).toBe(powered)
    expect.soft(engineFeedback(powered,id)).toContain('亮')
    expect.soft(engineFeedback(started,id)).toContain('灭')
  }
})
