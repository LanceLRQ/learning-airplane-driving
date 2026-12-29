import { createActor } from 'xstate'
import { test,expect } from 'vitest'
import { captureNavigation } from './assessment'
import { directBearing, planStatus } from './directTo'
import { screenKeys } from './eis'
import { closestLeg, guidance, planOrder } from './flightPlan'
import { groundRead, groundStep, groundTransition, type GroundRound } from './ground'
import { panel, ranges, type FmsInput, type Ground } from './panel'
import { recorder } from './session'
import { appendMoment, type Moment } from './timeline'
import { waypoints } from './waypoint'

function cockpit(scene:Ground='leg') {
  const actor=createActor(panel,{input:scene}).start()
  const tape=recorder(actor),p=()=>actor.getSnapshot().context
  let round:GroundRound={scene,picks:[]},log:Moment[]=[]
  tape.listen((at,a,b,input)=>{
    round=groundTransition(round,a,b,input)
    log=appendMoment(log,at,a,b,input)
  })
  const key=(screen:FmsInput['screen'])=>(action:FmsInput['action'],steps=1)=>tape.send({type:'FMS',screen,action,steps})
  const read=(row=20,screen:FmsInput['screen']='display')=>{round=groundRead(round,p(),screen,row,tape.elapsed())}
  return {p,tape,left:key('display'),right:key('mfd'),read,step:()=>groundStep(round,p()),
    picks:()=>round.picks.map(x=>x.value),gps:()=>guidance(p()),last:()=>log.at(-1)}
}
type Key=ReturnType<typeof cockpit>['left']
function divert(key:Key,index=1) {
  key('direct');key('inner',-1);key('inner',index);key('ent');key('ent')
}
function cancel(key:Key) {
  key('direct');key('menu');key('ent')
}
const order='SIMC → ABC → MABIX'

test('初始段、临时直飞、关窗、最近段与重新激活，双屏共用引导，不修改三点计划',()=>{
  const {p,left,right,step,read,picks,gps,tape,last}=cockpit()
  expect([p().navSource,ranges[p().controls.Range],planOrder(p().plan)]).toEqual([0,20,order])
  expect(gps()).toMatchObject({leg:1,course:260,label:'SIMC → ABC'})
  expect(directBearing(gps().target!)).toBe(302)
  read();divert(left)
  right('direct');right('clr')
  expect(gps().label).toBe('D→ SIMB')
  read();cancel(left)
  expect(gps()).toMatchObject({leg:2,course:136,label:'ABC → MABIX'})
  expect(directBearing(gps().target!)).toBe(144)
  right('fpl');read(22,'mfd');left('fpl');left('clr');read(23)
  expect(picks()).toHaveLength(3)
  read(23,'mfd');left('clr');right('fpl');read(24);left('fpl');read()
  expect(picks()).toEqual(['SIMC → ABC · 9.4 NM','D→ SIMB · 6.3 NM','SIMC','ABC','MABIX','ABC → MABIX · 18.6 NM'])
  left('fpl');left('outer');left('menu')
  expect(planStatus(p(),'display')).toContain('Activate Leg')
  left('ent')
  expect(planStatus(p(),'display')).toContain('Activate?')
  left('clr')
  expect(gps().leg).toBe(2)
  expect(p().plan.display?.remove).toBeFalsy()
  right('fpl');right('push');right('outer')
  expect(screenKeys(p(),'mfd')[9]).toBe('ACT Leg')
  right('actLeg')
  expect(last()?.title).toContain('ACT Leg')
  expect(gps().leg).toBe(2)
  tape.step(1);right('ent')
  expect(last()?.detail).toContain('GPS SIMC → ABC')
  expect(gps().leg).toBe(1)
  expect(step().complete).toBeFalsy()
  right('fpl');read()
  expect(step().complete).toBe(true)
  tape.replay()
  expect(gps().leg).toBe(2)
  tape.step(1)
  expect(gps().leg).toBe(1)
  expect(planOrder(p().plan)).toBe(order)
})

test('选段确认中切换 Cancel 带动本侧对应旋钮，同拍回放保留转数，取消不换段',()=>{
  for (const screen of ['display','mfd'] as const) for (const ring of ['inner','outer'] as const) {
    const {p,tape,left,right}=cockpit()
    const key=screen==='display'?left:right
    key('fpl')
    if (screen==='mfd') key('push')
    key('outer',2);key('menu');key('ent')
    const turns=()=>[p().nearest.inner,p().nearest.outer,p().mfdPage.inner,p().mfdPage.outer]
    const expected=turns(),index=(screen==='display'?0:2)+(ring==='inner'?0:1)
    expected[index]+=2
    key(ring,3);key(ring,-1)
    expect(p().plan[screen]?.activate).toBe('confirm')
    expect(turns()).toEqual(expected)
    key(ring);key('ent')
    expected[index]++
    expect(turns()).toEqual(expected)
    expect(p().plan.leg).toBe(1)
    tape.replay()
    expect(turns()).toEqual(expected)
    expect(p().plan.leg).toBe(1)
  }
})

test('右屏菜单只在有效终点可用，放弃可选 Cancel，弹窗不穿透到删除、地图、软键或光标',()=>{
  const {p,right,gps,tape}=cockpit()
  right('fpl');right('actLeg');right('menu');right('ent')
  expect(p().plan.mfd).toEqual({row:0,cursor:false})
  right('push');right('menu');right('ent');right('actLeg')
  expect(p().plan.mfd).toEqual({row:0,cursor:true})
  right('outer',3);right('actLeg');right('menu')
  expect(p().plan.mfd).toEqual({row:3,cursor:true})
  right('outer',-1);right('menu');right('ent')
  for (const key of ['push','detail','direct','actLeg','pointer','menu'] as const) right(key)
  tape.send({type:'EIS',screen:'mfd',key:1})
  expect(p()).toMatchObject({plan:{mfd:{row:2,cursor:true}},mfdPage:{pointer:null,detail:0},eis:{mfd:'home'},direct:{mfd:null}})
  expect(captureNavigation(p(),'mfd',24,0)).toBeUndefined()
  right('outer');expect(planStatus(p(),'mfd')).toContain('Cancel')
  right('ent')
  expect(gps().leg).toBe(1)
  right('menu');right('ent');right('ent')
  expect(gps().leg).toBe(2)
  expect(planOrder(p().plan)).toBe(order)
})

test('另一屏改计划使菜单和确认失效，ENT 只返回列表，不能误选新段',()=>{
  for (const confirm of [false,true]) {
    const {left,right,p,gps}=cockpit()
    left('fpl');left('outer',2);left('menu')
    if (confirm) left('ent')
    right('fpl');right('push');right('inner',-1);right('ent')
    expect(p().plan.display?.modified).toBe(true)
    left('ent');left('ent')
    expect(gps().label).toBe('SIMA → SIMC')
    expect(planOrder(p().plan)).toBe('SIMA → '+order)
  }
})

test('无计划组必须先读起点，错误直飞、提前取消和用计划选段均不能冒充有效证据',()=>{
  const {left,right,p,step,read,picks,gps}=cockpit('leg-alt')
  expect(gps().label).toBe('NO LEG')
  divert(left);cancel(left);read()
  expect(picks()).toEqual(['NO LEG'])
  divert(right,2);cancel(right);read()
  divert(right);read();cancel(right);read()
  expect(step().complete).toBeFalsy()
  divert(left);left('direct');left('clr');read();cancel(right);read()
  expect(picks()).toEqual(['NO LEG','D→ SIMB · 6.3 NM','NO LEG'])
  expect(step().complete).toBe(true)
  expect(p().plan.points).toEqual([])
})

test('双屏直飞旧草稿不能冒充激活后重新开窗，未确认删除和放弃激活互不替代',()=>{
  const {left,right,picks,read,step,gps}=cockpit()
  read();right('direct');divert(left);right('clr');read()
  expect(picks()).toHaveLength(1)
  left('direct');left('clr');read();cancel(left)
  right('fpl');for (const i of [22,23,24]) read(i,'mfd')
  read();right('push');right('outer');right('clr');right('clr')
  right('actLeg');right('ent');read()
  expect(step().complete).toBeFalsy()
  right('outer');right('actLeg');right('ent')
  expect(gps().leg).toBe(2)
  right('outer',-1);right('actLeg');right('clr');right('actLeg');right('ent');read()
  expect(step().complete).toBe(true)
})

test('备份、掉电与自检清除待确认和取证，重置后初值独立，旧课不变',()=>{
  const {left,right,p,read,picks,tape}=cockpit()
  read();right('fpl');right('push');right('outer',2);right('actLeg')
  tape.send({type:'SET',id:'Bus2',value:0});read()
  expect(picks()).toEqual([])
  tape.send({type:'SET',id:'Bus2',value:1});right('ent');left('fpl');read()
  expect(p().plan).toMatchObject({leg:1,display:null,mfd:null})
  expect(picks()).toEqual([])
  tape.step(24);read()
  expect(picks()).toHaveLength(1)
  tape.send({type:'SET',id:'Backup',value:1});read()
  expect(picks()).toEqual([])
  tape.send({type:'SET',id:'Bat',value:0})
  expect(p().plan.points).toEqual([])
  tape.reset('fpl');expect(planOrder(p().plan)).toBe('SIMA → SIMC')
  tape.reset('leg');expect(planOrder(p().plan)).toBe(order)
})

test('不比较无限延长线，重合点和单点没有可激活的航段',()=>{
  const point=(x:number,y:number)=>({...waypoints[0],x,y})
  expect(closestLeg([point(4,0),point(5,0),point(0,1)])).toBe(2)
  for (const n of [1,2]) {
    const {left,right,gps,p}=cockpit('fpl-alt')
    left('fpl')
    for (let i=0;i<n;i++) {left('inner',-1);left('ent')}
    left('outer',-1);left('menu');left('ent');left('ent')
    expect(p().plan.display).toEqual({cursor:true,row:n-1})
    divert(right);cancel(right)
    expect(gps().label).toBe('NO LEG')
  }
})

test('右屏误入最近机场后先长按 CLR，避免每次开窗都带入 SIMA',()=>{
  const {p,right,step,read,picks}=cockpit('leg-alt')
  read();divert(right);right('outer');right('push');right('direct')
  expect(p().direct.mfd?.target?.id).toBe('SIMA')
  right('clr')
  expect(step().target?.mark).toBe('CLR')
  expect(step().help).toContain('长按')
  right('home');right('direct')
  expect(p().direct.mfd?.target?.id).toBe('SIMB')
  right('clr');read();cancel(right);read()
  expect(picks()).toHaveLength(3)
  expect(step().complete).toBe(true)
})

test('放弃后另一屏已有的确认窗不能代替新一次选段，实际激活可纠正',()=>{
  const {left,right,read,step}=cockpit()
  read();divert(left);left('direct');left('clr');read();cancel(left)
  left('fpl');for (const i of [22,23,24]) read(i)
  read();left('outer');left('menu');left('ent')
  right('fpl');right('push');right('outer');right('actLeg')
  left('clr');right('ent');read()
  expect(step().complete).toBeFalsy()
  right('outer');right('actLeg');right('ent')
  right('outer',-1);right('actLeg');right('ent');read()
  expect(step().complete).toBe(true)
})

test('输入航点课中手动激活计划段会结束直飞，旧的读回证据失效',()=>{
  const {left,right,p,step,read,picks,gps,last}=cockpit('waypoint')
  left('direct');left('inner');left('outer');left('inner',2);left('outer');left('inner',3);left('ent');left('ent')
  read()
  expect(picks()).toHaveLength(1)
  right('fpl');right('push');right('inner',-1);right('ent');right('inner',-1);right('inner',2);right('ent')
  left('direct');left('menu')
  right('outer',-1);right('actLeg');right('ent')
  expect(last()?.detail).toContain('GPS SIMA → SIMC')
  expect(gps().label).toBe('SIMA → SIMC')
  expect(p().direct.display).toBeNull()
  right('fpl')
  expect(picks()).toEqual([])
  expect(step().target?.mark).toBe('D→ · DIRECT-TO')
})

for (const scene of ['fpl','fpl-alt'] as const) test(scene+' 插入后误选第二段，按提示恢复第一段并接续真实读回',()=>{
  const alt=scene==='fpl-alt',via=alt?'ABC':'SILON',end=alt?'SIMB':'SIMC'
  for (const screen of ['display','mfd'] as const) for (let count=0;count<4;count++) {
    const {p,left,right,step,read,picks,gps}=cockpit(scene)
    const key=screen==='display'?left:right
    key('fpl')
    if (screen==='mfd') key('push')
    if (alt) {
      key('inner',-1);key('ent');key('inner',-1);key('inner');key('ent')
    }
    key('outer',alt?-1:1);key('inner',-1);key('inner',alt?3:6);key('ent')
    for (let i=0;i<count;i++) read(22+i,screen)
    key('menu');key('ent');key('ent')
    expect(gps().leg).toBe(2)
    read(count===3?20:22+count,count===3?'display':screen)
    expect(picks()).toHaveLength(count)
    if (count===3) {
      key('fpl');expect(step().target?.mark).toBe('FPL')
      key('fpl')
      if (screen==='mfd') {expect(step().target?.mark).toBe('FMS');key('push')}
    }
    expect(step().target?.mark).toBe('FMS')
    key('outer',count===3?1:-1)
    if (screen==='display' || alt) {
      if (alt && screen==='mfd') {
        key('actLeg')
        expect(p().plan.mfd?.activate).toBeUndefined()
      }
      expect(step().target?.mark).toBe('MENU');key('menu')
      expect(step().target?.mark).toBe('ENT');key('ent')
    } else {
      expect(step().target?.mark).toBe('ACT Leg');key('actLeg')
    }
    expect(step().target?.mark).toBe('ENT');key('ent')
    expect(gps().label).toBe('SIMA → '+via)
    expect(planOrder(p().plan)).toBe('SIMA → '+via+' → '+end)
    for (let i=count;i<3;i++) {
      expect(step().row).toBe(22+i);read(22+i,screen)
    }
    expect(step().row).toBe(20);read()
    expect(picks()).toEqual(['SIMA',via,end,'SIMA → '+via+' · '+(alt?'9.4':'4.6')+' NM'])
    key('clr');key('clr');key('clr');key('ent')
    expect(step().complete).toBe(true)
    expect(planOrder(p().plan)).toBe('SIMA → '+end)
  }
})
