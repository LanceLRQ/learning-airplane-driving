import { expect, test } from 'vitest'
import { airbusPoint, airbusStart } from './a320/startContrast'
import { engineReadings, operateEngines as airbus } from './a320/engines'
import { systemIndications } from './a320/systems'
import { boeingPoint, boeingStart } from './737/startContrast'
import { engineDisplay, operateEngines as boeing } from './737/engines'
import { engineReading } from './737/engineLesson'

test('空客两组均有 APU、右发 N2 为零，缺气组恢复引气后仍需重新请求',()=>{
  const a=airbusStart('a'),b=airbusStart('b')
  expect(systemIndications(a)).toMatchObject({sd:'BLEED',air:false,start:'AVAIL'})
  expect(systemIndications(b)).toMatchObject({sd:'BLEED',air:true,start:'AVAIL'})
  expect(a.right.master).toBe(true)
  expect(b.right.master).toBe(false)
  const gas=airbus(a,'apu-bleed')
  for(const s of [a,b,gas]) expect(engineReadings(s)?.right.n2).toBe(0)
  expect(airbus(gas,'eng-2')).toEqual(b)
  expect(engineReadings(airbus(b,'eng-2'))?.right).toMatchObject({n2:12,ff:0})
})

test('空客上屏左列、右发 EGT 和备忘不能代读右发 N2，下屏须在 BLEED',()=>{
  const s=airbusStart('a')
  expect(airbusPoint(s,'ewd',{x:.25,y:.5})).toBeUndefined()
  expect(airbusPoint(s,'ewd',{x:.99,y:.5})).toBeUndefined()
  expect(airbusPoint(s,'ewd',{x:.74,y:.41})).toBeUndefined()
  expect(airbusPoint(s,'ewd',{x:.74,y:.5})).toBe('right')
  expect(airbusPoint(s,'ewd',{x:.75,y:.84})).toBe('memo')
  expect(airbusPoint(s,'sd')).toBe('BLEED')
  expect(airbusPoint(airbus(s,'ecam-eng'),'sd')).toBeUndefined()
  expect(airbusPoint({...s,selfTest:true},'ewd',{x:.74,y:.5})).toBeUndefined()
})

test('波音两组均为 1 号稳定、2 号未转，分别由管路和本侧选择器恢复预转',()=>{
  const a=boeingStart('a'),b=boeingStart('b')
  for(const s of [a,b]) {
    expect(s.left).toMatchObject({phase:'running',grd:false})
    expect(engineDisplay(s)?.primary[1]).toMatchObject({n2:0,motoring:false,valve:false})
  }
  expect(a.right.grd).toBe(true)
  expect(b.right.grd).toBe(false)
  expect(engineReading(a,'duct-press')).toContain('L 38 / R 0 PSI')
  expect(engineReading(b,'duct-press')).toContain('L 38 / R 34 PSI')
  const motoring=boeing(a,'isolation')
  expect(boeing(b,'eng-start-2')).toEqual(motoring)
  expect(engineDisplay(motoring)?.primary[1]).toMatchObject({n2:10.3,motoring:true,valve:true,ff:0})
})

test('波音同一内屏的地图、1 号列、2 号 EGT、油量和自检不能代读 2 号 N2',()=>{
  const s=boeingStart('a')
  for(const [x,y] of [[.25,.5],[.62,.5],[.83,.35],[.83,.86],[.99,.5]]) expect(boeingPoint(s,'nd',{x,y})).toBeUndefined()
  expect(boeingPoint(s,'nd',{x:.83,y:.5})).toBe('nd')
  expect(boeingPoint({...s,selfTest:true},'nd',{x:.83,y:.5})).toBeUndefined()
  expect(boeingPoint(s,'duct-left')).toBe('duct-press')
  expect(boeingPoint(s,'eng-start-1')).toBe('eng-start-1')
  expect(boeingPoint(s,'eng-start-2')).toBe('eng-start-2')
})
