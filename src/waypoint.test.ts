import { loadedAirport } from './pfdNearest'
import { createActor } from 'xstate'
import { expect, test } from 'vitest'
import { groundRead, groundStep, groundTransition, type GroundRound } from './ground'
import { panel, type FmsInput, type Ground } from './panel'
import { recorder } from './session'
import { appendMoment, type Moment } from './timeline'

function cockpit(scene:Ground='waypoint') {
  const actor=createActor(panel,{input:scene}).start()
  const p=()=>actor.getSnapshot().context
  const tape=recorder(actor)
  let round:GroundRound={scene,picks:[]},log:Moment[]=[]
  tape.listen((at,a,b,input)=>{
    round=groundTransition(round,a,b,input)
    log=appendMoment(log,at,a,b,input)
  })
  const key=(screen:FmsInput['screen'])=>(action:FmsInput['action'],steps=1)=>tape.send({type:'FMS',screen,action,steps})
  const read=(row:number,screen:FmsInput['screen']='display')=>{round=groundRead(round,p(),screen,row,tape.elapsed())}
  return {p,tape,read,left:key('display'),right:key('mfd'),step:()=>groundStep(round,p()),picks:()=>round.picks,log:()=>log}
}
type Key=ReturnType<typeof cockpit>['left']
function enter(key:Key,text:string) {
  for (const [i,c] of [...text].entries()) {
    if (i) key('outer')
    key('inner',c.charCodeAt(0)-64)
  }
}

test('A 组误输 ABD，关光标后不能确认，改回 ABC，双屏读回，时间线和回放保持原引导直至第二次确认',()=>{
  const {p,tape,left,right,read,step,picks,log}=cockpit()
  expect(p().direct.active?.id).toBe('SIMB')
  left('direct');enter(left,'ABD');left('ent')
  expect(p().direct.display).toMatchObject({target:null,text:'ABD',phase:'preview'})
  expect(log().at(-1)?.detail).toContain('NO MATCH')
  left('push');left('inner',-1);left('ent')
  expect(p().direct.display).toMatchObject({cursor:false,text:'ABD'})
  left('push');left('inner',-1);left('ent')
  expect(p().direct.display).toMatchObject({target:{id:'ABC'},phase:'activate'})
  expect(p().direct.active?.id).toBe('SIMB')
  read(20);expect(picks()).toHaveLength(0)
  tape.step(2);left('ent')
  expect(p().direct.active?.id).toBe('ABC')
  read(20);read(20);read(21)
  right('direct');read(21,'mfd')
  expect(picks()).toHaveLength(1)
  right('clr');read(21,'mfd');read(21,'mfd')
  expect(picks().map(x=>x.value)).toEqual(['D→ ABC · 9.4 NM','SIMA → ABC'])
  expect(step().complete).toBe(true)
  tape.replay()
  expect(p().direct.active?.id).toBe('SIMB')
  tape.step(2)
  expect(p().direct.active?.id).toBe('ABC')
})

test('B 组通过城市输入比较同名设施，按错误标识确认后可原地纠正，单用标识不能完成',()=>{
  const {p,right,left,read,step,picks}=cockpit('waypoint-alt')
  expect(p().direct.active?.id).toBe('SIMC')
  right('direct');enter(right,'ACD');right('ent');right('ent')
  read(20);expect(picks()).toHaveLength(0)
  for (const id of ['ABC','ACD']) {
    right('direct');right('outer',2);enter(right,'ADA')
    expect(p().direct.mfd?.target).toMatchObject({id:'ABC',city:'ADA',facility:'WEST',x:-8,y:-5})
    right('inner')
    expect(p().direct.mfd?.target).toMatchObject({id:'ACD',city:'ADA',facility:'EAST',x:12,y:7})
    if (id==='ABC') right('inner',-1)
    right('ent');right('ent')
    expect(p().direct.active?.id).toBe(id)
    read(20);read(21,'mfd')
    expect(picks().length).toBe(id==='ABC'?0:2)
  }
  expect(step().complete).toBe(true)
  left('direct');left('menu');left('ent')
  expect(picks()).toHaveLength(0)
  expect(step().complete).toBeFalsy()
})

test('开窗前和等待激活时，手输提示都读出实际生效的直飞、空计划或活动段',()=>{
  for (const label of ['D→ SIMB','NO LEG','SIMA → SIMC']) {
    const {left,right,step}=cockpit()
    if (label==='SIMA → SIMC') {
      left('fpl');left('inner',-1);left('ent');left('inner',-1);left('inner',2);left('ent');left('fpl')
    }
    if (label!=='D→ SIMB') {right('direct');right('menu');right('ent')}
    expect(step().help).toContain(label)
    left('direct');enter(left,'ABC');left('ent')
    expect(step().help).toContain(label)
  }
})

test('同名城市末位向前和反向逐格旋转可逆，多格拖动得到同一候选',()=>{
  const {p,left,right}=cockpit('waypoint-alt')
  for (const key of [left,right]) {key('direct');key('outer',2);enter(key,'ADA')}
  const id=()=>p().direct.display?.target?.id
  expect(id()).toBe('ABC')
  left('inner');expect(id()).toBe('ACD')
  left('inner');right('inner',2)
  expect(p().direct.display?.text).toBe('ADB')
  expect(p().direct.display).toEqual(p().direct.mfd)
  left('inner',-1);expect(id()).toBe('ACD')
  left('inner',-1);right('inner',-2)
  expect(id()).toBe('ABC')
  expect(p().direct.display).toEqual(p().direct.mfd)
})

test('预填和空白窗都能手输，反向调菜单不穿透，退出、换字段和跨屏确认不破坏另一侧输入',()=>{
  const {p,left,right,read,picks}=cockpit()
  left('direct');left('inner',-1)
  expect(p().direct.display?.menu).toBe(0)
  left('outer',3);left('clr')
  expect(p().direct.display?.target?.id).toBe('SIMB')
  left('outer');enter(left,'EAST')
  expect(p().direct.display?.target?.id).toBe('ACD')
  right('direct');right('inner',-1);right('outer',3);right('ent');right('ent')
  expect(p().direct.active?.id).toBe('ABC')
  read(20);expect(picks()).toHaveLength(0)
  expect(p().direct.display?.text).toBe('EAST')
  left('clr');left('direct');left('menu');left('ent');left('direct')
  expect(p().direct.display?.target).toBeNull()
  enter(left,'SILON');left('ent');left('ent')
  expect(p().direct.active?.id).toBe('SILON')
})

test('多格拖动和逐次操作等价，移位改中间字符保留其它位，失电与自检不能提交或复用证据',()=>{
  const {p,left,right,tape,read,picks}=cockpit()
  for (const key of [left,right]) {
    key('direct');key('outer',2);key('inner');key('outer');key('inner',4);key('outer')
    if (key===left) key('inner',6)
    else for (let i=0;i<6;i++) key('inner')
  }
  expect(p().direct.display).toEqual(p().direct.mfd)
  left('clr');right('clr');left('direct');enter(left,'ACC');left('outer',-1);left('inner',-1)
  expect(p().direct.display?.text).toBe('ABC')
  left('ent');left('ent');read(20);expect(picks()).toHaveLength(1)
  right('direct');enter(right,'SIMB');right('ent')
  tape.send({type:'SET',id:'Bus2',value:0})
  expect(picks()).toHaveLength(0)
  tape.send({type:'SET',id:'Bus2',value:1})
  right('direct');right('ent');read(21,'mfd')
  expect(p().direct).toMatchObject({active:{id:'ABC'},mfd:null,display:null})
  tape.step(24);left('direct');enter(left,'ACD');left('ent')
  tape.send({type:'SET',id:'Bat',value:0})
  expect(p().direct).toEqual({active:null,display:null,mfd:null})
})

test('列表直飞的预览退出与重新激活都要求来自列表，不能用手输或候选取代',()=>{
  const {left,right,read,picks,step}=cockpit('direct')
  left('direct');enter(left,'SIMB');left('ent');left('clr')
  left('nrst');left('outer',2);left('direct');left('ent')
  expect(step().target?.mark).toBe('CLR')
  left('clr');left('direct');enter(left,'SIMB');left('ent');left('ent')
  read(20);expect(picks()).toHaveLength(0)
  left('direct');left('menu');left('ent')
  left('nrst');left('outer',2);left('direct');left('ent');left('clr')
  right('direct');right('inner',-1);right('outer');right('ent');right('ent')
  read(20);expect(picks()).toHaveLength(0)
})

for (const via of ['手输','候选']) test('频率栏打开空窗后'+via+'直飞不会给左屏查频课记上已装入',()=>{
  const {left,p,step}=cockpit('nearest')
  left('nrst');left('outer',3);left('direct')
  if (via==='手输') enter(left,'ABC')
  else {left('inner',-1);left('outer',3)}
  left('ent')
  const before=p()
  left('ent')
  expect(p().direct.active?.id).toBe('ABC')
  expect(loadedAirport(before,p(),{type:'FMS',action:'ent',steps:1,screen:'display'})).toBeUndefined()
  expect(step().target?.mark).toBe('NRST')
  expect(step().help).toContain('最近机场')
})
