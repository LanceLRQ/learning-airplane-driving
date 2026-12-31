import { expect, test } from 'vitest'
import { initialAvionics, operateAvionics } from './avionics'
import { initialModes, operateModes } from './modes'
import { resolvePart } from './cockpit'
import { avionicsPath, flightPoint, modePath } from './flightPath'

test('调谐改变待用，交换才改有效，关闭 RMP 或无电、自检均不取频率',()=>{
  let s=operateAvionics(initialAvionics('B'),'rmp-vhf2')
  s=operateAvionics(operateAvionics(s,'rmp-outer',-1),'rmp-inner',-1)
  const path=avionicsPath(s,'radio')
  expect(path.nodes.find(n=>n.id==='rmp')!.detail).toContain('125.700')
  expect(path.nodes.find(n=>n.id==='rmp-stby')!.detail).toContain('124.100')
  expect(flightPoint(path,'rmp-swap')).toBeUndefined()
  expect(flightPoint(path,'rmp')).toBe('rmp')
  s=operateAvionics(s,'rmp-swap')
  expect(avionicsPath(s,'radio').nodes.find(n=>n.id==='rmp')!.detail).toContain('124.100')
  expect(s.radios[1]).toEqual({active:122800,standby:124000})
  for(const state of [operateAvionics(s,'rmp-on'),initialAvionics('A'),{...s,selfTest:true}]) {
    const blank=avionicsPath(state,'radio')
    expect(JSON.stringify(blank)).not.toMatch(/125.700|124.100|122.800/)
    expect(flightPoint(blank,'rmp')).toBeUndefined()
  }
})

test('取消临时修改保留原目标，换页后 MCDU 不报隐藏航段，ND 仍可查，失电后均不可读',()=>{
  const s=initialAvionics('B')
  const route=(state=s)=>avionicsPath(state,'route')
  const init=route(operateAvionics(s,'mcdu-init'))
  expect(init.nodes.find(n=>n.id==='mcdu')!.detail).not.toMatch(/RIVER|TMPY|CEDAR/)
  expect(flightPoint(init,'mcdu')).toBeUndefined()
  expect(flightPoint(init,'nd')).toBe('nd')
  const erase=route(operateAvionics(s,'mcdu-l6'))
  expect(erase.nodes.find(n=>n.id==='nd')!.detail).toContain('生效 CEDAR')
  expect(JSON.stringify(erase)).not.toContain('RIVER')
  expect(route(operateAvionics(s,'mcdu-r6')).nodes.find(n=>n.id==='nd')!.detail).toContain('生效 RIVER')
  expect(JSON.stringify(route(operateAvionics(s,'gpu')))).not.toMatch(/RIVER|CEDAR/)
  for(const path of [route(),avionicsPath(s,'radio')]) {
    for(const n of path.nodes) expect(resolvePart(n.target)?.view).toBeDefined()
  }
})

test('横线不报隐藏航向，FCU 其他窗口不能点读 HDG，预位后断开 AP 不截获也不抹去 FD',()=>{
  let s=initialModes('track','B')
  expect(JSON.stringify(modePath(s))).not.toContain('120')
  s=operateModes(operateModes(s,'hdg','left'),'hdg','left')
  const trk=operateModes(s,'reference')
  expect(modePath(trk).nodes[0].detail).not.toBe(modePath(s).nodes[0].detail)
  expect(flightPoint(modePath(s),'fcu',{x:145/1620})).toBeUndefined()
  expect(flightPoint(modePath(s),'fcu',{x:469/1620})).toBe('fcu')
  s=operateModes(operateModes(s,'hdg','pull'),'hdg','push')
  s=operateModes(s,'ap-disc')
  for(let i=0;i<25;i++) s=operateModes(s,'tick')
  const p=modePath(s)
  expect(p.nodes.find(n=>n.id==='lateral')!.detail).toMatch(/生效 HDG.*NAV 预位/)
  expect(p.nodes.find(n=>n.id==='status')!.detail).toMatch(/AP 未接通.*1 FD 2/)
  expect(p.note).toContain('AP')
  expect(JSON.stringify(modePath({...s,selfTest:true}))).not.toMatch(/118|AP1|1 FD 2/)
})

test('错行遮挡时不能读成有效修改，清空消息与暂存行才可确认',()=>{
  const edited=operateAvionics(initialAvionics('B'),'mcdu-a')
  const blocked=operateAvionics(edited,'mcdu-r6')
  const error=avionicsPath(blocked,'route')
  expect(flightPoint(error,'mcdu')).toBeUndefined()
  expect(error.nodes.find(n=>n.id==='mcdu')!.detail).toContain('NOT ALLOWED')
  expect(flightPoint(error,'nd')).toBe('nd')
  const clear=operateAvionics(blocked,'mcdu-clr')
  const insert=(state:typeof clear)=>avionicsPath(state,'route').nodes.find(n=>n.id==='mcdu-r6')!
  expect(insert(clear).detail).toContain('暂存行')
  expect(insert(operateAvionics(clear,'mcdu-clr')).detail).toContain('右六确认')
})
