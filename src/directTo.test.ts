import { createActor } from 'xstate'
import { Vector3 } from 'three'
import { radioCell } from './guide'
import { mapPoint } from './mfdPages'
import { expect, test } from 'vitest'
import { groundRead, groundStep, groundTransition, type GroundRound } from './ground'
import { instrumentData } from './Instruments'
import { panel, comPair, type Control, type FmsInput } from './panel'
import { recorder } from './session'
import { appendMoment, type Moment } from './timeline'

function cockpit(scene:'direct'|'direct-alt'='direct') {
  const actor=createActor(panel,{input:scene}).start()
  const p=()=>actor.getSnapshot().context
  const tape=recorder(actor)
  let round:GroundRound={scene,picks:[]}
  let log:Moment[]=[]
  tape.listen((at,a,b,input)=>{
    round=groundTransition(round,a,b,input)
    log=appendMoment(log,at,a,b,input)
  })
  const key=(screen:FmsInput['screen'])=>(action:FmsInput['action'],steps=1)=>tape.send({type:'FMS',action,steps,screen})
  const set=(id:Control,value:number)=>tape.send({type:'SET',id,value})
  const read=(row:number,screen:FmsInput['screen']='display')=>{round=groundRead(round,p(),screen,row,tape.elapsed())}
  return {p,tape,set,read,left:key('display'),right:key('mfd'),log:()=>log,step:()=>groundStep(round,p()),picks:()=>round.picks}
}

for (const [scene,id,nm] of [['direct','SIMB','6.3'],['direct-alt','SIMC','16.6']] as const)
  test(scene+' 从列表预览退出、再激活、读双屏、重新开窗退出、菜单取消后核对无引导',()=>{
    const {p,left,right,read,step,picks,log,tape}=cockpit(scene)
    expect(instrumentData(p())).toMatchObject({pfd:'primary',mfd:'map',cdi:{source:'GPS',feedback:'NO LEG'}})
    expect(step().help+step().title).toContain(id)
    const key=scene==='direct'?left:right
    if (key===left) {left('nrst');left('outer',2)}
    else {right('outer');right('push');right('inner',2)}
    const screen=key===left?'display':'mfd'
    key('direct')
    expect(p().direct[screen]).toMatchObject({target:{id,nm},phase:'preview'})
    key('ent')
    expect(p().direct[screen]?.phase).toBe('activate')
    expect(p().direct.active).toBeNull()
    key('clr')
    expect(p().direct[screen]).toBeNull()
    expect(p().direct.active).toBeNull()
    key('direct');key('ent');key('ent')
    expect(instrumentData(p()).cdi.feedback).toContain(id)
    expect(p().direct.active).toMatchObject({id,nm})
    expect(log().at(-1)?.detail).toContain(id)
    read(20,'mfd');read(21,'mfd')
    expect(picks()).toHaveLength(0)
    read(20)
    right('menu');read(21,'mfd')
    expect(picks()).toHaveLength(1)
    right('clr');read(21,'mfd')
    expect(picks().map(p=>p.value)).toEqual(['D→ '+id+' · '+nm+' NM','SIMA → '+id])
    key('direct');key('clr')
    expect(p().direct.active?.id).toBe(id)
    tape.step(2)
    key('direct');key('menu')
    expect(p().direct[screen]?.phase).toBe('cancel')
    key('ent')
    expect(p().direct.active).toBeNull()
    expect(instrumentData(p()).cdi.feedback).toBe('NO LEG')
    expect(step().complete).toBeFalsy()
    read(20)
    expect(step().complete).toBe(true)
    const count=log().length
    tape.replay()
    expect(p().direct.active?.id).toBe(id)
    tape.step(2)
    expect(p().direct.active).toBeNull()
    expect(log()).toHaveLength(count)
  })

test('右屏直飞窗短按 CLR 逐层退出，长按回地图，保留左屏草稿和有效直飞',()=>{
  for (const phase of ['preview','activate','menu','cancel']) for (const action of ['clr','home'] as const) {
    const {p,left,right}=cockpit()
    left('nrst');left('outer',2);left('direct');left('ent');left('ent');left('direct')
    const {active,display}=p().direct
    right('outer');right('push');right('inner',2);right('direct')
    if (phase==='activate') right('ent')
    if (phase==='cancel') right('menu')
    if (phase==='menu') right('inner',-1)
    expect(p().direct.mfd).toMatchObject(phase==='menu'?{menu:0}:{phase})
    right(action)
    expect(p().direct).toMatchObject({active,display,mfd:action==='clr' && phase==='menu'?{menu:null}:null})
    expect(p().mfdPage).toMatchObject(action==='home'?{page:'map',cursor:null,airport:0}:{page:'airports',cursor:'apt',airport:2})
  }
})

test('两侧频率列不能带入机场或穿透写台，退出后仍能用原有查频流程',()=>{
  const {p,left,right}=cockpit()
  left('nrst');left('outer',3)
  right('outer');right('apt');right('inner');right('freq')
  for (const key of [left,right]) {
    key('direct');key('ent');key('ent')
    expect(p().direct.active).toBeNull()
    expect(comPair(p(),1)).toEqual([118300,121700])
    expect(p().mfdPage.load).toBeNull()
    key('clr')
  }
  left('ent')
  expect(comPair(p(),1)).toEqual([118300,120825])
  right('ent');right('direct')
  expect(p().direct.mfd).toBeNull()
  expect(p().mfdPage.load).toBe(1)
  right('inner',2);right('ent')
  expect(comPair(p(),2)).toEqual([123450,120825])
})

test('分屏草稿独立，弹窗阻止软键与旋钮穿透，跨屏改目标不改变 CDI 来源',()=>{
  const {p,left,right,tape}=cockpit()
  tape.send({type:'PFD',key:6})
  left('nrst');left('inner',2);left('direct');left('ent')
  right('outer');right('push');right('inner',2);right('direct')
  tape.send({type:'PFD',key:6})
  tape.send({type:'XPDR',key:8})
  tape.send({type:'EIS',screen:'mfd',key:1})
  left('inner');right('freq');right('outer')
  expect(p().direct).toMatchObject({active:null,display:{target:{id:'SIMB'},phase:'activate'},mfd:{target:{id:'SIMC'},phase:'preview'}})
  expect(p().nearest.list?.cell).toBe(2)
  expect(p().mfdPage.cursor).toBe('apt')
  expect(p().xpdr.page).toBe('home')
  left('ent');right('ent')
  expect(p().direct.active?.id).toBe('SIMB')
  right('ent')
  expect(p().direct.active?.id).toBe('SIMC')
  expect(instrumentData(p()).cdi.source).toBe('VOR1')
  left('direct');left('menu');left('clr')
  expect(p().direct.active?.id).toBe('SIMC')
})

test('显示备份和失电弃草稿，自检不受理确认，重试不能跳过预览退出或冒领读数',()=>{
  const {p,set,left,right,tape,read,picks,step}=cockpit()
  left('nrst');left('inner',2);left('direct');left('ent')
  right('direct')
  set('Backup',1)
  expect(p().direct).toMatchObject({active:null,display:null,mfd:null})
  set('Backup',0)
  left('direct');left('ent');left('ent')
  read(20)
  expect(picks()).toHaveLength(0)
  expect(step().complete).toBeFalsy()
  left('direct');left('menu');left('ent')
  left('nrst');left('inner',2);left('direct');left('ent');left('clr')
  left('direct');left('ent');left('ent');read(20)
  expect(picks()).toHaveLength(1)
  right('direct');right('menu')
  set('Bus2',0);read(21,'mfd')
  expect(picks()).toHaveLength(0)
  set('Bus2',1)
  right('direct');right('ent')
  expect(p().direct.mfd).toBeNull()
  tape.step(24)
  expect(p().direct.active?.id).toBe('SIMB')
  set('Bat',0);set('Bat',1);left('direct');left('ent')
  expect(p().direct).toMatchObject({active:null,display:null,mfd:null})
})

test('取消共享引导使对侧取消项失效，但保留对侧独立的预览',()=>{
  const {p,left,right}=cockpit()
  for (const both of [true,false]) {
    left('nrst');left('outer',2);left('direct');left('ent');left('ent')
    right('direct')
    if (both) right('menu')
    left('direct');left('menu');left('ent')
    expect(p().direct.active).toBeNull()
    if (both) expect(p().direct.mfd).toBeNull()
    else expect(p().direct.mfd?.phase).toBe('preview')
  }
})

test('核对完目标误入资料或机场页时，退出列表再关直飞窗口，不会循环卡住',()=>{
  const {left,right,read,step,picks}=cockpit()
  left('nrst');left('outer',2);left('direct');left('ent');left('clr');left('direct');left('ent');left('ent')
  read(20);read(21,'mfd')
  left('nrst');left('ent')
  expect(step().target?.mark).toBe('CLR')
  left('clr')
  expect(step().target?.mark).toBe('NRST')
  left('nrst')
  right('outer')
  expect(step().target?.mark).toBe('CLR')
  right('home')
  left('direct');left('clr')
  right('direct');right('menu');right('ent');read(20)
  expect(step().complete).toBe(true)
  expect(picks()).toHaveLength(3)
})

test('读回仅命中目标标识和当前地图品红线，缩放和平移使用同一投影',()=>{
  const {p,left,right,set}=cockpit()
  const cell=(x:number,y:number,screen:'display'|'mfd')=>radioCell(new Vector3(
    ((x-512)*211/1024+(screen==='mfd'?346:0))/1000,((384-y)*158/768-100)/1000,-.619
  ),screen,false,p())
  expect(cell(436,48,'mfd')).toBe(0)
  left('nrst');left('outer',2);left('direct');left('ent');left('ent')
  expect(cell(435,45,'display')).toBe(20)
  expect(cell(436,48,'mfd')).toBe(20)
  expect(cell(553,48,'mfd')).toBe(0)
  expect(cell(650,45,'display')).toBe(0)
  expect(cell(547,462,'mfd')).toBe(21)
  expect(cell(608,415,'mfd')).toBe(0)
  set('Range',4)
  expect(cell(547,462,'mfd')).toBe(0)
  expect(cell(578,439,'mfd')).toBe(21)
  right('direct')
  expect(cell(578,439,'mfd')).toBe(0)
  right('clr');right('pointer');right('panX');right('panY',-1)
  expect(cell(578,439,'mfd')).toBe(0)
  const end=mapPoint(p().mfdPage,20,-5,3.9)
  expect(end.x).toBeCloseTo(499.1)
  expect(end.y).toBeCloseTo(510.59)
  right('pointer')
  expect(cell(578,439,'mfd')).toBe(21)
})

test('先开双屏草稿再退出一侧，另一侧旧窗口可激活但不能充当重新开窗的证据',()=>{
  const {left,right,p,read,picks,step}=cockpit()
  left('nrst');left('outer',2);right('outer');right('push');right('inner')
  left('direct');left('ent');right('direct');right('ent');left('clr')
  expect(p().direct.mfd?.phase).toBe('activate')
  expect(step().target?.mark).toBe('CLR')
  left('direct')
  right('ent')
  expect(p().direct.active?.id).toBe('SIMB')
  expect(step().target?.mark).toBe('MENU')
  left('menu');left('ent')
  expect(p().direct.active).toBeNull()
  left('direct');left('ent');left('clr')
  right('outer');right('push');right('inner');right('direct');right('ent');right('ent')
  left('nrst')
  read(20);read(21,'mfd')
  expect(picks()).toHaveLength(2)
  right('direct');right('clr');right('direct');right('menu');right('ent')
  read(20)
  expect(step().complete).toBe(true)
})
