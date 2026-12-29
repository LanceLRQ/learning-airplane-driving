import { expect,it } from 'vitest'
import { explain, details, type Device } from './guide'
import { initialPanel, readings } from './panel'
import { c172Sample, c172ExtraHit, beginHold, finishHold } from './locateC172Extra'
import { recordLocate,readLocateHistory,extraTargets,locateRoute,locateHash,locateTargets } from './locateTraining'

it('四道基础题之外逐题直达，扩展的八十次记录不挤掉基础成绩',()=>{
  const db=new Map<string,string>()
  const store={setItem:(key:string,value:string)=>db.set(key,value),getItem:(key:string)=>db.get(key)??null}
  expect(extraTargets.c172).toHaveLength(12)
  for(const {id} of [...locateTargets.c172,...extraTargets.c172]) {
    expect(locateRoute(locateHash('c172',id)+'/single')).toMatchObject({target:id,single:true})
  }
  const rec={aircraft:'c172',target:'rpm',level:'independent',correct:true,at:1} as const
  recordLocate(rec,store)
  for(let i=0;i<81;i++) recordLocate({...rec,at:i+2,target:'alt'},store)
  expect(readLocateHistory('c172',store)).toEqual([rec])
  expect(readLocateHistory('c172',store,true)).toHaveLength(80)
})
it('操作必须命中指定部件，指认不动机况',()=>{
  for(const [id,control,other,action,value] of [
    ['bat','Bat','Alt','press',1],['alt','Alt','Altitude','press',1],['bus-2','Bus2','Bus1','press',1],
    ['selector','FuelSelector','FuelShutoff','right',1],['mixture','Mixture','Throttle','right',1],
    ['throttle','Throttle','Mixture','right',.1],['pump','FuelPump','Beacon','press',1]
  ] as const) {
    const p=c172Sample(id)
    expect(c172ExtraHit(id,p,explain(other),action)).toMatchObject({success:false,state:p})
    const result=c172ExtraHit(id,p,explain(control),action)
    expect(result).toMatchObject({success:true,id})
    expect(result.state.controls[control]).toBe(value)
    expect(result.state.controls[other]).toBe(p.controls[other])
  }
  const p=c172Sample('shutoff')
  expect(c172ExtraHit('shutoff',p,explain('Mixture'),'press').success).toBe(false)
  expect(c172ExtraHit('shutoff',p,explain('FuelShutoff'),'press')).toMatchObject({success:true,state:p})
})
it('按住和松开是两次事件，错点灯无效，带转没有自持',()=>{
  for(const [id,node] of [['standby','Standby'],['key','Key']] as const) {
    const p=c172Sample(id)
    expect(beginHold(id,p,{node:'TestLamp'} as Device,'press')).toBeUndefined()
    expect(beginHold(id,p,explain(node),'right')).toBeUndefined()
    expect(finishHold(id,p).success).toBe(false)
    const held=beginHold(id,p,explain(node),'press')!
    expect(id==='key'?held.engine==='cranking':readings(held).testLamp).toBe(true)
    const result=finishHold(id,held)
    expect(result).toMatchObject({success:true,id})
    expect(result.state.controls[node]).toBe(p.controls[node])
    expect(result.state.engine).toBe('stopped')
  }
})
it('点油压和电流必须点中副屏可见行，黑屏无效',()=>{
  for(const [id,row,other] of [['oil',366,680],['amps',680,604]] as const) {
    const item=details.find(d=>d.readout===row)!
    const p=c172Sample(id)
    expect(c172ExtraHit(id,p,item,'press')).toMatchObject({success:true,id,state:p})
    expect(c172ExtraHit(id,p,details.find(d=>d.readout===other),'press').success).toBe(false)
    expect(c172ExtraHit(id,initialPanel('cold'),item,'press').success).toBe(false)
    expect(c172ExtraHit(id,p,{...item,view:'display'},'press').success).toBe(false)
  }
})

it('每一项都有自己的图鉴原卡',async()=>{
  const {findDevices,deviceId}=await import('./devices')
  const cards=findDevices('').map(deviceId)
  for(const t of [...locateTargets.c172,...extraTargets.c172]) expect(cards,t.name).toContain(t.card)
})

it('读转速时误点 BCN 不动信标，点备用表时误转 HDG 不动预选值',async()=>{
  const {c172Hit}=await import('./locateInputs')
  const p=initialPanel('powered')
  expect(c172Hit(p,explain('Beacon'),'press','rpm')).toMatchObject({success:false,state:p})
  expect(c172Hit(p,explain('Heading'),'right','airspeed')).toMatchObject({success:false,state:p})
})
