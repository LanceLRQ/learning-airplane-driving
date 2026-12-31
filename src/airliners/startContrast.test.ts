import { expect, test } from 'vitest'
import { checkStart, type StartEntry } from './startPractice'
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

test('另一侧、护盖、瞬时请求和独立读窗均不能充当右发修正',()=>{
  for(const group of ['a','b'] as const) {
    const a=airbusStart(group),b=boeingStart(group)
    expect(airbusPoint(a,'eng-1')).toBe('eng-1')
    for(const id of ['eng-2Label','apu-bleedOn','apu-startAvail','idg-1Guard'])
      expect(airbusPoint(a,id)).toBeUndefined()
    for(const id of ['bat-guard','grd-pwr','grd-on','grd-off','eng-start-2-grdLabel','isolationWindow','start-2'])
      expect(boeingPoint(b,id)).toBeUndefined()
  }
})

for(const [model,checks] of [
  ['空客',[['BLEED','SD · BLEED'],['right','右发 N2']]],
  ['波音',[['duct-press','DUCT PRESS'],['nd','2 号 N2']]]
] as const) {
  for(const answer of [0,1]) test(model+'起点 '+answer+' 的判断、修正与同侧复读相互独立',()=>{
    const reads=checks.map(([read,text])=>({read,text}))
    const grade=(history:StartEntry[],restored=true)=>checkStart(history,answer,restored,checks)
    const wrong={choice:1-answer,text:'误选'},correct={choice:answer,text:'改选'}
    const fix={action:true,text:'实际变位'}
    expect(grade(reads,false).issue).toContain('没有选择')
    expect(grade([...reads,correct],false).issue).toContain('仍未带转')
    expect(grade([...reads,wrong,fix,...reads]).issue).toContain('不符')
    expect(grade([...reads,correct,fix,reads[0]]).issue).toContain(checks[1][1])
    expect(grade([...reads,correct,fix,...reads,fix,reads[1]]).issue).toContain(checks[0][1])
    expect(grade([...reads,wrong,correct,fix,...reads])).toEqual({issue:'',first:1-answer,choice:answer})
  })
}
