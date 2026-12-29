import { expect, test } from 'vitest'
import { Object3D, PerspectiveCamera } from 'three'
import { airbusContact, airbusMix } from './a320/sound'
import { boeingContact, boeingMix } from './737/sound'
import { initialSystems as airbus, operateSystems as push } from './a320/systems'
import { initialSystems as boeing, operateSystems as flip } from './737/systems'
import { initialEngines as airbusEngines, operateEngines as operate } from './a320/engines'
import { initialEngines as boeingEngines, operateEngines as select } from './737/engines'
import { contactPan } from './jetSound'

test('同一气源按键与拨杆按本机型区别发声，护盖、瞬拨与回中分开',()=>{
  expect(airbusContact('apu-bleed')).toBe('key')
  expect(boeingContact('apu-bleed')).toBe('down')
  expect(airbusContact('idg-1Guard')).toBe('guard')
  expect(boeingContact('bat-guard')).toBe('guard')
  expect(boeingContact('apu-gen-2')).toBe('spring')
  expect(boeingContact('grd-pwr')).toBe('back')
})

test('A320 引气键已选不代表有气。启动请求、稳定与发电机选择彼此独立',()=>{
  let s=push(airbus('cold'),'apu-bleed')
  expect(airbusMix(push(s,'apu-start'))).toMatchObject({apu:0,bleed:false})
  s=push(push(push(s,'bat-1'),'bat-2'),'apu-master')
  expect(airbusMix(s).apu).toBe(0)
  s=push(s,'apu-start')
  const request=airbusMix(s)
  expect(request.apu).toBeGreaterThan(0)
  expect(request.bleed).toBe(false)
  s=push(s,'advance')
  expect(airbusMix(s).apu).toBeGreaterThan(request.apu)
  expect(airbusMix(s).bleed).toBe(true)
  expect(airbusMix(push(s,'apu-gen'))).toEqual(airbusMix(s))
  expect(airbusMix(push(s,'apu-master'))).toMatchObject({apu:0,bleed:false})
})

test('737 APU ON 未启动，稳定后仍须核对供气与分侧组件，降温后静音',()=>{
  let s=flip(boeing('cold'),'apu')
  expect(boeingMix(s).apu).toBe(0)
  s=flip(flip(flip(s,'bat-guard'),'grd-pwr'),'apu')
  const request=boeingMix(s)
  expect(request.apu).toBeGreaterThan(0)
  s=flip(s,'advance')
  expect(boeingMix(s).apu).toBeGreaterThan(request.apu)
  expect(boeingMix(s)).toMatchObject({bleed:false,packs:[false,false]})
  s=flip(flip(s,'apu-bleed'),'isolation','back')
  expect(boeingMix(s)).toMatchObject({bleed:true,packs:[true,false]})
  s=flip(s,'pack-1','back')
  expect(boeingMix(s).packs).toEqual([false,true])
  s=flip(s,'apu')
  expect(boeingMix(s)).toMatchObject({bleed:false,packs:[false,false]})
  expect(boeingMix(s).apu).toBeGreaterThan(0)
  expect(boeingMix(flip(s,'advance')).apu).toBe(0)
})

test('A320 缺气没有带转，单发稳定时对侧带转、点火、关车均不改变本侧',()=>{
  const blocked=airbusEngines('air')
  expect(airbusMix(blocked).right).toBe(0)
  expect(airbusMix(operate(blocked,'apu-bleed')).right).toBe(0)
  const one=airbusEngines('one')
  const motor=operate(one,'eng-2')
  const coast=operate(motor,'eng-2')
  const light=operate(motor,'advance')
  const ready=operate(light,'advance')
  const stop=operate(ready,'eng-2')
  for(const s of [motor,light,ready,coast,stop]) expect(airbusMix(s).left).toBe(airbusMix(one).left)
  for(const sequence of [[one,coast,motor,light,ready],[operate(stop,'advance'),stop,ready]]) {
    const rates=sequence.map(s=>airbusMix(s).right)
    expect(rates[0]).toBe(0)
    for(let i=1;i<rates.length;i++) expect(rates[i]).toBeGreaterThan(rates[i-1])
  }
})

test('737 缺气侧 GRD 不带转，恢复后按当前侧依次预转、升温、稳定和停转',()=>{
  const start=boeingEngines('left')
  const motor=select(start,'apu-bleed')
  const ready=select(motor,'advance')
  const light=select(ready,'start-1')
  const running=select(light,'advance')
  const stop=select(running,'start-1')
  const rates=[start,motor,ready,light,running].map(s=>boeingMix(s).left)
  expect(rates[0]).toBe(0)
  for(let i=1;i<rates.length;i++) expect(rates[i]).toBeGreaterThan(rates[i-1])
  expect(boeingMix(stop).left).toBeLessThan(boeingMix(running).left)
  expect(boeingMix(stop).left).toBeGreaterThan(0)
  expect(boeingMix(select(stop,'advance'))).toMatchObject({left:0,right:boeingMix(start).right})
})

test('触点声按当前耳位、转头和实物世界坐标定位。只改焦距不会改变方位',()=>{
  const camera=new PerspectiveCamera()
  const panel=new Object3D(),key=new Object3D()
  panel.position.set(1,0,-1)
  panel.add(key)
  const pan=()=>contactPan(camera,key)
  const right=pan()
  expect(right).toBeGreaterThan(0)
  expect(right).toBeLessThan(.5)
  camera.fov=12
  camera.updateProjectionMatrix()
  expect(pan()).toBe(right)
  camera.lookAt(1,0,-1)
  expect(pan()).toBeCloseTo(0)
  camera.position.x=2
  expect(pan()).toBeLessThan(0)
})
