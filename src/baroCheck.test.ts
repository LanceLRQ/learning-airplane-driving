import { expect, test } from 'vitest'
import { createActor } from 'xstate'
import { altimeterData, pressureLabel } from './altimeter'
import { paperPractice, practiceHash, practiceRoute } from './courseRoutes'
import { groundRead, groundStep, groundTransition, type GroundRound } from './ground'
import { initialPanel, panel, readings, type Control } from './panel'
import { recorder } from './session'

function cockpit() {
  const scene='baro-check'
  const tape=recorder(createActor(panel,{input:scene}).start())
  let round:GroundRound={scene,picks:[]}
  tape.listen((_,a,b,input)=>{round=groundTransition(round,a,b,input)})
  const set=(id:Control,value:number)=>tape.send({type:'SET',id,value})
  const keys=(...keys:number[])=>keys.forEach(key=>tape.send({type:'PFD',key}))
  const read=(...rows:number[])=>rows.forEach(row=>{round=groundRead(round,tape.state(),'display',row,tape.elapsed())})
  return {tape,set,keys,read,round:()=>round,step:()=>groundStep(round,tape.state())}
}

test('短练单独起步，旧校表两卷的起点与补练不变',()=>{
  expect(practiceRoute('#/cockpit/practice/baro-check')).toBe('baro-check')
  const p=initialPanel('baro-check')
  expect(readings(p)).toMatchObject({pfd:'on',mfd:'on'})
  expect(p.altimeter).toMatchObject({sample:'altimeter-alt',standard:true,previous:2986})
  expect(p.controls).toMatchObject({Baro:2992,StandbyBaro:2986,Altitude:3500})
  expect(pressureLabel(p)).toBe('STD BARO')
  expect(altimeterData(p)).toMatchObject({indicated:40,standbyAltitude:-20})
  for (const [scene,paper,value] of [['altimeter','altA',2990],['altimeter-alt','altB',2994]] as const) {
    expect(initialPanel(scene).controls).toMatchObject({Baro:value,StandbyBaro:value})
    expect(paperPractice(paper).href).toBe(practiceHash(scene))
  }
})

test('须有两次实际点读，青字、重复读数、右屏和被遮盖的气压都不能补位',()=>{
  const {tape,keys,read,round,step}=cockpit()
  expect(groundRead(round(),tape.state(),'mfd',17,0).picks).toHaveLength(0)
  tape.send({type:'FMS',screen:'display',action:'nrst',steps:1})
  read(14)
  expect(round().picks).toHaveLength(0)
  tape.send({type:'FMS',screen:'display',action:'clr',steps:1})
  read(14,17,17,16)
  expect(round().message).toContain('预选')
  expect(step().row).toBe(15)
  read(15)
  keys(4,10)
  expect(pressureLabel(tape.state())).toBe('29.86 inHg')
  expect(round().baroBefore?.map(r=>r.value)).toEqual(['STD BARO','40 ft','-20 ft · 29.86 inHg'])
  read(15,14,16)
  expect(step().complete).toBeFalsy()
  read(17)
  expect(step().complete).toBe(true)
  expect(round().picks.map(r=>r.value)).toEqual(['29.86 inHg','-20 ft','-20 ft · 29.86 inHg'])
  expect(tape.state().controls.Altitude).toBe(3500)
})

test('先改后读不能虚构起始证据，复原后也可转 BARO 调回目标',()=>{
  const {set,keys,read,step}=cockpit()
  keys(4,10)
  read(14,15,17)
  expect(step().complete).toBeFalsy()
  keys(4,10)
  read(14,15,17)
  set('Baro',2986)
  read(14,15,17)
  expect(step().complete).toBe(true)
})

test('同为 40 ft、只换单位、改动预选均有反馈，恢复并重读可完成',()=>{
  const {set,tape,read,keys,round,step}=cockpit()
  set('StandbyBaro',2992)
  expect(altimeterData(tape.state())).toMatchObject({indicated:40,standbyAltitude:40})
  expect(round().message).toContain('29.92')
  read(14,15,17)
  expect(step().complete).toBeFalsy()
  set('StandbyBaro',2986)
  keys(4,9,7)
  expect(round().message).toContain('单位')
  expect(pressureLabel(tape.state())).toBe('STD BARO')
  keys(6,11,11)
  read(17,15,14)
  keys(4,10)
  set('Altitude',3600)
  expect(round().message).toContain('预选')
  read(14,15,17)
  expect(step().complete).toBeFalsy()
  set('Altitude',3500)
  expect(step().complete).toBeFalsy()
  read(14,15,17)
  expect(step().complete).toBe(true)
  set('StandbyBaro',2985)
  set('StandbyBaro',2986)
  expect(step().complete).toBeFalsy()
  read(14,15,17)
  expect(step().complete).toBe(true)
})

test('失电、自检只允许备用表实读，恢复后须复查主屏，历史读数不能充当复查',()=>{
  const {tape,set,read,keys,round,step}=cockpit()
  read(14,15,17)
  keys(4,10)
  read(14,15,17)
  expect(step().complete).toBe(true)
  for (const power of [0,1]) {
    set('Bat',power)
    read(14,15,17)
    expect(step().complete).toBeFalsy()
    expect(round().picks.map(r=>r.row)).toEqual([17])
  }
  tape.step(24)
  expect(step().row).toBe(14)
  read(14)
  expect(step().complete).toBeFalsy()
  read(15)
  expect(step().complete).toBe(true)
})

test('误动主表后 hPa 步进可能跳过目标，先换回 IN，正确压力也能用 hPa 读回',()=>{
  const {set,keys,read,step}=cockpit()
  read(14,15,17)
  keys(4,10)
  set('Baro',2987)
  keys(4,9,7)
  expect(step().target?.mark).toBe('IN')
  keys(11,11)
  expect(step().target?.mark).toBe('PFD Opt')
  keys(4)
  expect(step().target?.mark).toBe('ALT Units')
  keys(9,6,11,11)
  set('Baro',2986)
  keys(4,9,7,11,11)
  read(14,15,17)
  expect(step().complete).toBe(true)
})
