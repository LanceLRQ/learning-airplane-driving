import { createActor } from 'xstate'
import { engineLesson, nextEngineCheck } from './enginesLesson'
import { test, expect } from 'vitest'
import { engineReadings, initialEngines, operateEngines, type EngineAction, type EngineStart } from './engines'
import { systemIndications } from './systems'
import { locatePart } from './cockpit'

function run(start:EngineStart,...ids:EngineAction[]) {
  return ids.reduce(operateEngines,initialEngines(start))
}
const spin:EngineAction[]=['advance','advance','advance']
const prep:EngineAction[]=['bat-1','bat-2','apu-master','apu-start','advance','advance','apu-bleed','eng-mode']

test('双发启动与关车，机械位置不代表接通。无电和自检都不能读发动机',()=>{
  const cold=initialEngines('cold')
  expect(cold.right.running).toBe(false)
  expect(engineReadings(cold)).toBeNull()
  expect(engineReadings(run('cold','ext-pwr'))).toBeNull()
  expect(run('cold','eng-mode','eng-2',...spin).right).toMatchObject({master:true,running:false})
  expect(run('cold','ext-pwr','advance','eng-2',...spin).right).toMatchObject({master:true,running:false})
})

test('APU AVAIL 缺引气时不能启动。补齐后重新请求，先带转再升温，AVAIL 消退后仍可判读',()=>{
  const blocked=run('air','advance','ewd')
  expect(blocked.right).toMatchObject({master:true,running:false,phase:'blocked'})
  expect(systemIndications(blocked)).toMatchObject({source:'APU GEN',air:false,memos:expect.arrayContaining(['APU AVAIL'])})
  expect(engineReadings(blocked)?.right).toMatchObject({n2:0,ff:0})
  const fixed=run('air','apu-bleed','advance')
  expect(fixed.right.running).toBe(false)
  const start=run('air','apu-bleed','eng-2','eng-2')
  expect(engineReadings(start)?.right).toMatchObject({n2:12,ff:0,avail:false})
  const heating=operateEngines(start,'advance')
  expect(engineReadings(heating)?.right).toMatchObject({egt:412,ff:190})
  expect(heating.right.running).toBe(false)
  const avail=operateEngines(heating,'advance')
  expect(engineReadings(avail)?.right.avail).toBe(true)
  const stable=operateEngines(avail,'advance')
  expect(engineReadings(stable)?.right).toMatchObject({avail:false,ff:320})
  expect(stable.right.running).toBe(true)
  expect(start.right.running).toBe(false)
})

test('两种启动顺序、起动中断和单侧误关分别保留另一侧，双发发电、液压和气源按实际工作侧显示',()=>{
  for(const [first,second,side] of [['eng-1','eng-2','left'],['eng-2','eng-1','right']] as const) {
    const one=run('cold',...prep,first,...spin)
    expect(one[side].running).toBe(true)
    const abort=run('cold',...prep,first,...spin,second,'apu-bleed',...spin)
    expect(abort[side].running).toBe(true)
    expect(abort[side==='left'?'right':'left'].running).toBe(false)
    const both=run('cold',...prep,first,...spin,second,...spin,'eng-mode','apu-bleed','apu-master')
    expect(systemIndications(both)).toMatchObject({source:'GEN 1 + GEN 2',green:true,blue:true,yellow:true,
      air:false,engineAir:[true,true],sd:'ELEC'})
    expect(engineReadings(both)).toMatchObject({left:{n1:19.5,n2:68.1,ff:310},right:{n1:19.7,n2:68.3,ff:320}})
    const cut=operateEngines(both,second)
    expect(cut[side]).toEqual(both[side])
    const other=side==='left'?'right':'left'
    expect(engineReadings(cut)?.[other]).toMatchObject({ff:0,n2:33})
    const stopped=operateEngines(cut,'advance')
    expect(engineReadings(stopped)?.[other]).toMatchObject({ff:0,n2:0})
    expect(systemIndications(stopped).source).toBe(side==='left'?'GEN 1':'GEN 2')
    expect(stopped[side].running).toBe(true)
  }
})

test('未点火就关右发，转子回落且温度不反升，左发保持原有稳定读数',()=>{
  const turning=run('one','eng-2')
  const abort=operateEngines(turning,'eng-2')
  const before=engineReadings(turning)!,after=engineReadings(abort)!
  expect(after.right.n2).toBeLessThan(before.right.n2)
  expect(after.right.n2).toBeGreaterThan(0)
  expect(after.right.n1).toBeLessThan(before.right.n1)
  expect(after.right.oil).toBeLessThan(before.right.oil)
  expect(after.right).toMatchObject({egt:14,ff:0,avail:false})
  expect(abort.right).toMatchObject({master:false,running:false})
  expect(abort.left).toBe(turning.left)
  expect(after.left).toEqual(before.left)
  const rest=operateEngines(abort,'advance')
  expect(engineReadings(rest)).toMatchObject({left:before.left,right:{n1:0,n2:0,egt:14,ff:0,oil:0}})
})

test('关掉第二台若无后备交流电会黑屏。APU 接手后可看回落和零流量，供油泵与黄电泵互不替代',()=>{
  expect(engineReadings(run('parking','eng-1','eng-2'))).toBeNull()
  const still=run('parking','apu-master','apu-start','advance','apu-bleed','eng-1','eng-2','advance')
  expect(systemIndications(still)).toMatchObject({source:'APU GEN',green:false,yellow:false,air:true,engineAir:[false,false]})
  expect(engineReadings(still)).toMatchObject({left:{ff:0,n2:0},right:{ff:0,n2:0}})
  const handover=operateEngines(still,'elec-pump-yellow')
  expect(systemIndications(handover).yellow).toBe(true)
  expect(systemIndications(operateEngines(handover,'apu-master'))).toMatchObject({source:null,yellow:false})
})

test('实际点查与简称定位到具体系统按键，左右启动和两个不同配平不能串位',()=>{
  for(const [term,id] of [['ECAM ENG','ecam-eng'],['ECAM STS','ecam-sts'],['ECAM DOOR','ecam-door'],
    ['左发主开关','eng-1'],['ENG MASTER 2','eng-2'],['配平复位','rud-trim-reset'],['俯仰配平','trim-l'],['IR 3','adirs-3']]) {
    expect(locatePart(term)?.view.node).toBe(id)
  }
})


function lesson(input:EngineStart) {
  const actor=createActor(engineLesson,{input}).start()
  const read=()=>actor.getSnapshot().context
  return {
    read,
    act(...ids:EngineAction[]) {for(const id of ids) actor.send({type:'touch',id})},
    say(choice:string) {
      const a=read().state
      actor.send({type:'answer',choice})
      expect(read().state).toBe(a)
      return read().complete
    },
    reset:()=>actor.send({type:'reset',start:input}),
    stop:()=>actor.stop()
  }
}
const fuel:EngineAction[]=['fuel-l1','fuel-l2','fuel-r1','fuel-r2']
const ir:EngineAction[]=['adirs-3','adirs-2','adirs-1']
const stable:EngineAction[]=['ewd','ecam-eng','sd']
const ready:EngineAction[]=['eng-mode','apu-bleed','apu-master','speed-brake','flaps','trim-r','rud-trim-reset','rud-trim-read',
  'ecam-elec','sd','ecam-bleed','sd','ecam-hyd','sd','ecam-sts','sd','ewd']
const park:EngineAction[]=['speed-brake','flaps','apu-master','apu-start','advance','apu-bleed','eng-1','advance','eng-2','advance',
  ...fuel,'beacon','seat-belts','ecam-elec','sd','ecam-bleed','sd','ewd']
const shutdown:EngineAction[]=['nav-logo',...ir,'apu-bleed','apu-master','bat-2','bat-1']
const dualAnswer='左 310 · 右 320 KG/H'
const afterAnswer='GEN 1 + GEN 2 · NORMAL · 1+F'
const parkAnswer='APU GEN · 双侧 FF 0 · PARK BRK'
const secureAnswer='BAT 1 + 2 OFF · IR 全部 OFF'

test('全套一条状态链。读回与提示不改飞机，分段不覆盖输入，未终检、未关两只电瓶都不完成',()=>{
  const a=lesson('cold')
  a.act('bat-1','bat-2','ext-pwr','advance','apu-master','apu-start','advance','ext-pwr','gpu','apu-bleed',
    'nav-logo','beacon','seat-belts',...fuel,...ir,'thrust-1','thrust-2','efb',
    'ecam-elec','sd','ecam-bleed','sd','ecam-fuel','sd','ecam-door','sd')
  expect(nextEngineCheck(a.read())).toBeUndefined()
  expect(a.say('APU GEN · 35 PSI · 6200 KG')).toBe(false)
  expect(a.read().stage).toBe('dual')
  a.act('eng-mode','eng-1',...spin,'eng-2',...spin,...stable)
  expect(a.say(dualAnswer)).toBe(false)
  expect(a.read().stage).toBe('after')
  a.act(...ready)
  expect(a.say(afterAnswer)).toBe(false)
  expect(a.read().stage).toBe('parking')
  expect(a.read().state).toMatchObject({armed:true,flap1:true,trimUp:true,apuOnline:false})
  a.act(...park)
  expect(a.say(parkAnswer)).toBe(false)
  expect(a.read().stage).toBe('secure')
  a.act(...shutdown.slice(0,-1))
  expect(a.say(secureAnswer)).toBe(false)
  a.act('bat-1')
  expect(a.say(secureAnswer)).toBe(true)
  expect(a.read().history[0].state.bat1).toBe(true)
  expect(a.read().history[0].state.bat2).toBe(false)
  a.reset()
  expect(a.read()).toMatchObject({history:[],stage:'prep',complete:false})
  a.stop()
})

test('缺气纠错先核实气源及未启动，再亲自重试。缺点读、猜答案、误关一发都要拦住',()=>{
  const b=lesson('air')
  b.act('ewd')
  b.say('APU AVAIL · 右发未带转')
  expect(b.read().stage).toBe('fault')
  b.act('sd')
  b.say('APU AVAIL · 右发未带转')
  expect(b.read().stage).toBe('dual')
  b.act('apu-bleed','advance','eng-2','eng-2',...spin,'eng-1',...spin,...stable)
  expect(b.say('左 320 · 右 310 KG/H')).toBe(false)
  b.act('eng-1')
  expect(b.say(dualAnswer)).toBe(false)
  b.act('advance','eng-1',...spin,'ewd')
  expect(b.say(dualAnswer)).toBe(false)
  b.act('sd')
  expect(b.say(dualAnswer)).toBe(true)
  b.stop()
})

test('单台复练必须辨明运行侧，第二台不能靠记录或选择器启动',()=>{
  const c=lesson('one')
  c.act('ewd','sd')
  c.say('仅右发稳定 · 左侧 FF 0')
  expect(c.read().stage).toBe('single')
  c.say('仅左发稳定 · 右侧 FF 0')
  expect(c.read().stage).toBe('dual')
  c.act('advance',...stable)
  expect(c.say(dualAnswer)).toBe(false)
  c.act('eng-2',...spin,...stable)
  expect(c.say(dualAnswer)).toBe(true)
  c.stop()
})

test('课堂中连续请求两侧时，单侧中断不影响另一侧，也不凭顺序判错',()=>{
  const b=lesson('air')
  b.act('ewd','sd')
  b.say('APU AVAIL · 右发未带转')
  b.act('apu-bleed','eng-2','eng-1','eng-2','eng-1')
  expect(engineReadings(b.read().state)).toMatchObject({left:{egt:14,ff:0},right:{n2:12,ff:0}})
  b.act('advance','eng-1',...spin,...stable)
  expect(b.say(dualAnswer)).toBe(true)
  b.stop()
})

test('双发稳定后可先回正常并退出辅助引气或辅助动力，再点读流量。若误关一侧则要恢复启动气源',()=>{
  for(const exit of [[],['apu-master']] as const) {
    const c=lesson('one')
    c.act('ewd','sd')
    c.say('仅左发稳定 · 右侧 FF 0')
    c.act('eng-2',...spin,'eng-mode','apu-bleed',...exit)
    expect(systemIndications(c.read().state)).toMatchObject({source:'GEN 1 + GEN 2',air:false})
    expect(c.say(dualAnswer)).toBe(false)
    c.act(...stable)
    expect(nextEngineCheck(c.read())).toBeUndefined()
    expect(c.say(dualAnswer)).toBe(true)
    c.act('eng-2','advance',...stable)
    expect(nextEngineCheck(c.read())?.target).toBe(exit.length?'apu-master':'apu-bleed')
    expect(c.say(dualAnswer)).toBe(false)
    c.stop()
  }
})

test('启动后要实际复查构型，失效的上屏读数不能沿用',()=>{
  const d=lesson('after')
  d.act(...ready,'flaps','flaps')
  expect(d.say(afterAnswer)).toBe(false)
  d.act('ewd')
  expect(d.say(afterAnswer)).toBe(true)
  d.stop()
})

test('短停要保留供能，离机必须在断电前读回，黑屏不能冒充关车证据',()=>{
  const e=lesson('parking')
  e.act(...park,'apu-master')
  expect(e.say(parkAnswer)).toBe(false)
  e.reset()
  e.act(...park)
  expect(e.say(parkAnswer)).toBe(true)
  e.stop()
  const f=lesson('secure')
  f.act(...shutdown,'sd','ewd')
  expect(f.say(secureAnswer)).toBe(false)
  f.reset()
  f.act('sd','ewd',...shutdown)
  expect(f.say(secureAnswer)).toBe(true)
  f.stop()
})

test('两根慢车推力杆的机械位置可在冷舱取证，不能靠断电时点亮屏幕补证',()=>{
  const a=lesson('cold')
  a.act('thrust-1','thrust-2','efb','sd','bat-1','bat-2','apu-master','apu-start','advance','advance')
  expect(a.read().seen).toEqual({'thrust-1':true,'thrust-2':true})
  a.stop()
})

test('点火备忘只在上屏已受电且选择 IGN/START 时出现，NORM 后保留气源备忘',()=>{
  expect(systemIndications(run('cold','eng-mode')).memos).toEqual([])
  expect(systemIndications(initialEngines('after')).memos).toEqual(['SEAT BELTS','APU BLEED','IGNITION'])
  expect(systemIndications(run('after','eng-mode')).memos).toEqual(['SEAT BELTS','APU BLEED'])
})
