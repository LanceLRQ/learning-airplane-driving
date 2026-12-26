import { createActor } from 'xstate'
import { test,expect } from 'vitest'
import { captureNavigation } from './assessment'
import { planStatus } from './directTo'
import { guidance } from './flightPlan'
import { groundRead, groundStep, groundTransition, type GroundRound } from './ground'
import { panel, type FmsInput, type Ground } from './panel'
import { recorder } from './session'
import { appendMoment, type Moment } from './timeline'

function cockpit(scene:Ground='proc') {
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
    picks:()=>round.picks.map(x=>x.value),gps:()=>guidance(p()).label,last:()=>log.at(-1)}
}
type Key=ReturnType<typeof cockpit>['left']
function preview(key:Key,alt=false,loaded=false) {
  key('proc')
  if (loaded) key('outer')
  key('outer',2);key('outer',-1);key('outer',-1);key('ent')
  key('ent')
  if (alt) key('outer')
  key('ent')
  if (alt) key('outer')
  key('ent');key('ent')
}

test('仅加载时普通计划、当前段不变。比较机场和程序行后从另一屏激活，必须读回实际引导',()=>{
  const {left,right,read,p,step,gps,picks,last}=cockpit()
  expect(gps()).toBe('SIMA → SIMC')
  const points=p().plan.points
  preview(right)
  expect(p().proc.mfd?.phase).toBe('load')
  expect(p().plan.approach).toBeUndefined()
  expect(last()?.detail).toContain('Load?')
  read();right('ent')
  expect(gps()).toBe('SIMA → SIMC')
  expect(p().plan.points).toBe(points)
  expect(p().plan.approach).toMatchObject({name:'DEMO A',transition:{id:'ACD'},active:false})
  expect(planStatus(p(),'mfd')).toContain('DEMO A')
  read(25,'mfd');read(23,'mfd');read(24,'mfd');read(25,'mfd');read()
  expect(picks()).toEqual(['SIMA → SIMC · 16.6 NM','SIMC','ACD','SIMA → SIMC · 16.6 NM'])
  left('proc');left('ent')
  expect(gps()).toBe('APR ACD')
  expect(last()?.detail).toContain('APR ACD')
  read();read(21,'mfd')
  expect(step().complete).toBeFalsy()
  right('fpl');read(21,'mfd')
  expect(step().complete).toBe(true)
})

test('另组直接激活，改错先退出，不改有效引导，也不能借过期预览完成',()=>{
  const {p,left,read,gps,step,picks}=cockpit('proc-alt')
  preview(left,true);read();left('clr')
  expect(gps()).toBe('SIMA → SIMB')
  expect(picks()).toEqual([])
  preview(left,true);read();left('outer');left('ent')
  expect(gps()).toBe('APR ABC')
  expect(p().plan.approach?.name).toBe('DEMO B')
  read();read(21,'mfd')
  expect(step().complete).toBe(true)
})

test.each(['proc','proc-alt'] as const)('%s 两屏误直飞又进入任一机场资料，按提示逐层退出后能继续程序课',scene=>{
  for (const screen of ['display','mfd']) for (const cell of [0,2,4]) {
    const {p,left,right,step,read,picks}=cockpit(scene)
    const key=screen==='display'?left:right
    key('direct');key('ent');key('ent')
    left('nrst');if (cell) left('outer',cell)
    left('ent')
    expect(p().nearest.list).toMatchObject({cell,info:true})
    for (const [mark,action] of [['CLR','clr'],['CLR','clr'],['D→ · DIRECT-TO','direct'],['MENU','menu'],['ENT','ent']] as const) {
      expect(step().target).toMatchObject({view:'display',mark})
      left(action)
    }
    expect(p().nearest.list).toBeNull()
    expect(p().direct.active).toBeNull()
    expect(step().target?.mark).toBe('PROC')
    preview(key,scene==='proc-alt');read()
    expect(picks()).toHaveLength(1)
  }
})

test('不同普通计划长度与滚动位置下，APR 组内编号一致，取样保留实际点击行',()=>{
  for (const scene of ['leg-alt','proc','leg'] as const) for (const screen of ['display','mfd'] as const) {
    const {left,right,p}=cockpit(scene)
    const key=screen==='display'?left:right
    preview(key);key('ent')
    if (screen==='mfd') key('push')
    key('outer',3)
    const first=Math.min(23+p().plan.points.length,25)
    for (const [i,label] of ['APR 1','APR 2','APR END'].entries()) {
      const row=first+i
      expect(captureNavigation(p(),screen,row,0)).toMatchObject({row,label,value:['ACD','HIL1','SIMC'][i]})
    }
  }
})

test('三个入口、未确认的双屏草稿和其他屏框键不能穿透，另一屏加载使旧选择失效',()=>{
  const {left,right,tape,p,gps}=cockpit()
  left('proc')
  for (const menu of [2,3]) {
    left('outer');left('ent')
    expect(p().proc.display).toMatchObject({phase:'menu',menu})
  }
  for (const key of ['fpl','direct','actLeg','menu','nrst','push'] as const) left(key)
  tape.send({type:'PFD',key:6});tape.send({type:'XPDR',key:8})
  expect(p()).toMatchObject({navSource:0,nearest:{list:null},xpdr:{page:'home'},plan:{display:null},direct:{display:null}})
  left('clr');preview(left)
  right('proc');right('ent');right('inner',-1);right('ent')
  expect(p().proc).toMatchObject({display:{phase:'load',airport:1},mfd:{phase:'approach',airport:0}})
  right('ent');right('ent');right('ent');right('outer')
  for (const key of ['actLeg','detail','pointer','fpl','direct','menu'] as const) right(key)
  tape.send({type:'EIS',screen:'mfd',key:1});tape.send({type:'SET',id:'Range',value:1})
  expect(p()).toMatchObject({eis:{mfd:'home'},mfdPage:{pointer:null,detail:0},controls:{Range:4}})
  left('ent')
  expect(p().proc.mfd?.phase).toBe('modified')
  right('ent')
  expect(gps()).toBe('SIMA → SIMC')
  expect(p().plan.approach?.airport.id).toBe('SIMC')
})

test('重复装入和替换仅保留一个只读程序组。取消临时直飞恢复普通航段，再次激活可选回普通航段',()=>{
  const {left,right,gps,p}=cockpit()
  left('direct');left('inner',-1);left('inner');left('ent');left('ent')
  expect(gps()).toBe('D→ SIMB')
  for (const loaded of [false,true]) {
    preview(right,false,loaded);right('ent')
    expect(gps()).toBe('D→ SIMB')
    expect(p().plan.points).toHaveLength(2)
    expect(captureNavigation(p(),'mfd',24,0)).toBeUndefined()
    expect(captureNavigation(p(),'mfd',27,0)?.value).toBe('SIMC')
    right('fpl')
  }
  preview(right,true,true);right('ent')
  expect(p().plan.approach?.name).toBe('DEMO B')
  right('push');right('outer');right('clr');right('inner',-1);right('menu');right('actLeg');right('ent')
  expect(p().plan.mfd).toEqual({row:3,cursor:true})
  left('direct');left('menu');left('ent')
  expect(gps()).toBe('SIMA → SIMC')
  left('proc');left('ent')
  expect(gps()).toBe('APR DELVA')
  right('outer',-2);right('actLeg');right('ent')
  expect(gps()).toBe('SIMA → SIMC')
  expect(p().plan.approach?.active).toBe(false)
})

test('预览中改计划或改道作废旧确认，激活进近也不能被旧选段和直飞确认覆盖',()=>{
  const {p,left,right,gps}=cockpit()
  preview(right)
  left('fpl');left('outer');left('inner',-1);left('inner',6);left('ent')
  right('ent')
  expect(p().plan.approach).toBeUndefined()
  expect(gps()).toBe('SIMA → SILON')
  preview(right)
  left('menu');left('ent');left('ent')
  expect(gps()).toBe('SILON → SIMC')
  right('ent')
  expect(p().plan.approach).toBeUndefined()
  left('menu');left('ent')
  preview(right);right('ent')
  expect(p().plan.display?.modified).toBe(true)
  left('ent');left('fpl');left('direct');left('ent')
  right('fpl');right('proc');right('ent')
  left('ent')
  expect(gps()).toBe('APR ACD')
  left('direct');left('inner',-1);left('inner');left('ent');left('ent')
  expect(gps()).toBe('D→ SIMB')
  expect(p().plan.approach?.active).toBe(false)
  right('fpl');right('proc')
  left('direct');left('menu');left('ent');right('ent')
  expect(gps()).toBe('SIMA → SILON')
})

test('错误屏幕、被遮挡的读数、未辨认与误激活都不能完成题目',()=>{
  const {p,left,right,read,picks,step}=cockpit()
  right('proc')
  for (let i=0;i<5;i++) right('ent')
  read();expect(picks()).toHaveLength(0)
  right('proc');preview(right);read(20,'mfd');expect(picks()).toHaveLength(0)
  read();right('ent');right('push');right('outer',-1);right('clr');read(23,'mfd')
  expect(picks()).toHaveLength(1)
  expect(captureNavigation(p(),'mfd',23,0)).toBeUndefined()
  right('clr');read(23,'mfd');read(25,'mfd')
  left('proc');left('ent');read();right('fpl');read(21,'mfd')
  expect(picks()).toEqual([])
  expect(step().complete).toBeFalsy()
  expect(step().help).toContain('重新开始')
})

test('失电、自检和显示备份放弃双屏草稿。右屏复电保留有效计划，主屏断电清除',()=>{
  const {p,tape,left,right,gps,read,picks}=cockpit()
  const set=(id:'Bus2'|'Bat'|'Backup',value:number)=>tape.send({type:'SET',id,value})
  preview(right);read();left('proc')
  set('Backup',1)
  expect(p().proc).toEqual({display:null,mfd:null})
  expect(picks()).toEqual([])
  set('Backup',0)
  preview(right);right('ent')
  left('proc');right('fpl');right('proc')
  set('Bus2',0);set('Bus2',1);left('proc');right('ent')
  expect(p().proc).toEqual({display:null,mfd:null})
  expect(captureNavigation(p(),'display',20,0)).toBeUndefined()
  tape.step(25)
  expect(p().plan.approach?.active).toBe(false)
  right('proc');right('ent')
  expect(gps()).toBe('APR ACD')
  set('Bat',0)
  expect(p().plan.approach).toBeUndefined()
  expect(gps()).toBe('NO LEG')
})

test('同刻回放保留各屏选择和生效时点，复位清除进近',()=>{
  const {p,tape,left,right,gps}=cockpit('proc-alt')
  preview(left,true);right('proc');left('outer')
  tape.step(1);left('ent')
  tape.replay()
  expect(gps()).toBe('SIMA → SIMB')
  expect(p().proc).toMatchObject({display:{phase:'activate'},mfd:{phase:'menu'}})
  tape.step(1)
  expect(gps()).toBe('APR ABC')
  tape.reset('proc')
  expect(p().plan.approach).toBeUndefined()
  expect(p().proc).toEqual({display:null,mfd:null})
})

test.each(['direct','waypoint','fpl','leg'] as const)('%s 误开可退出，程序改变引导后旧课不能冒领',scene=>{
  const {left,right,picks,read,step}=cockpit(scene)
  const title=step().title
  left('proc')
  expect(step().target?.mark).toBe('PROC')
  left('clr')
  expect(step().title).toBe(title)
  preview(right);right('outer');right('ent');right('fpl')
  read();read(21,'mfd')
  expect(picks()).toHaveLength(0)
  expect(step().help).toContain('重新开始')
})

test.each(['display','mfd'] as const)('%s 异侧预先停在进场，关闭刚辨认的离场窗口后不能跳过顺序或提示零格',screen=>{
  const {left,right,step,picks,read}=cockpit()
  const [first,other]=screen==='display'?[left,right]:[right,left]
  other('proc');other('outer')
  first('proc');first('outer',2);first('clr')
  expect(step().help).not.toContain('拖 0 格')
  expect(step().title).toContain('离场')
  other('outer',-1)
  for (let i=0;i<5;i++) other('ent')
  read()
  expect(picks()).toEqual([])
  other('proc');preview(other);read()
  expect(picks()).toHaveLength(1)
})

test.each(['display','mfd'] as const)('%s 等待预览时另一侧选离场不挪用进度，原屏关闭后可重选',screen=>{
  const {left,right,step,picks,read}=cockpit()
  const [first,other]=screen==='display'?[left,right]:[right,left]
  preview(first);read();other('proc');other('outer',2)
  expect(picks()).toHaveLength(1)
  first('proc')
  expect(picks()).toEqual([])
  expect(step().help).not.toContain('拖 0 格')
  other('outer',-1);other('outer',-1)
  for (let i=0;i<5;i++) other('ent')
  read()
  expect(picks()).toEqual([])
  other('clr');preview(other);read()
  expect(picks()).toHaveLength(1)
})

test('另一屏确认相同航段也会作废旧预览和取样，按 ENT 不改变引导',()=>{
  const {p,picks,left,right,read,gps}=cockpit()
  preview(right);read()
  left('fpl');left('outer');left('menu');left('ent');left('ent')
  expect(p().proc.mfd?.phase).toBe('modified')
  expect(picks()).toEqual([])
  right('ent')
  expect(gps()).toBe('SIMA → SIMC')
  expect(p().plan.approach).toBeUndefined()
})

test('已有有效进近时无法用 Load 覆盖引导，转外圈并确认后才改变目标',()=>{
  const {p,left,right,gps}=cockpit()
  preview(right);right('outer');right('ent')
  expect(gps()).toBe('APR ACD')
  preview(left,true,true);left('ent')
  expect(gps()).toBe('APR ACD')
  expect(p().plan.approach?.name).toBe('DEMO A')
  left('outer');left('ent')
  expect(gps()).toBe('APR DELVA')
})

test.each(['display','mfd'] as const)('%s 空计划先装入程序，双屏追加普通点，删空后仍能重建，程序组受保护',screen=>{
  const {left,right,p,gps}=cockpit('fpl-alt')
  const [key,other]=screen==='display'?[left,right]:[right,left]
  const read=(row:number)=>captureNavigation(p(),screen,row,0)?.value
  preview(key);key('ent')
  const group=p().plan.approach!
  expect(read(22)).toBeUndefined()
  expect(read(23)).toBe('ACD')
  other('fpl')
  if (screen==='display') other('push')
  else key('push')
  key('inner',-1);key('ent')
  expect(p().plan.points.map(w=>w.id)).toEqual(['SIMA'])
  other('inner',-1);other('inner',2);other('ent')
  expect(gps()).toBe('SIMA → SIMC')
  expect([22,23,24,25,26,27].map(read)).toEqual(['SIMA','SIMC',undefined,'ACD','HIL1','SIMC'])
  key('outer');key('inner',-1);key('clr');key('menu');key('actLeg');key('ent')
  expect(p().plan[screen]).toMatchObject({row:3,cursor:true})
  expect(p().plan[screen]?.entry).toBeUndefined()
  expect(gps()).toBe('SIMA → SIMC')
  other('outer',-2);other('clr');other('ent');other('clr');other('ent')
  expect(p().plan.points).toHaveLength(0)
  expect(gps()).toBe('NO LEG')
  expect(read(22)).toBeUndefined()
  expect(read(23)).toBe('ACD')
  key('outer',-1);key('inner',-1);key('inner');key('ent')
  expect(p().plan.points.map(w=>w.id)).toEqual(['SIMB'])
  expect(p().plan.approach).toBe(group)
  expect(read(24)).toBe('ACD')
})

test('超过六行时保留空行，滚动后正确读回 APR、跟随另一屏增删并激活普通段',()=>{
  const {left,right,p,gps}=cockpit()
  preview(left);left('ent')
  right('fpl');right('push');right('outer',5)
  const visible=()=>[22,23,24,25,26,27].map(row=>captureNavigation(p(),'mfd',row,0)?.value)
  for (const key of ['clr','menu','actLeg','ent'] as const) left(key)
  expect(p().plan.display).toEqual({row:2,cursor:true})
  for (const index of [3,4,5]) {
    left('inner',-1);left('inner',index);left('ent')
  }
  expect(p().plan.mfd?.row).toBe(8)
  expect(visible()).toEqual(['ACD','VIDRA',undefined,'ACD','HIL1','SIMC'])
  left('outer',-1);left('clr');left('ent')
  expect(p().plan.mfd?.row).toBe(7)
  expect(visible()).toEqual(['ABC','ACD',undefined,'ACD','HIL1','SIMC'])
  right('outer',-4);right('actLeg');right('ent')
  expect(gps()).toBe('ABC → ACD')
})
