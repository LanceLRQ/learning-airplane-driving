import { createActor } from 'xstate'
import { expect, test, vi } from 'vitest'
import { emptyProgress, finishLesson, readProgress } from './progress'
import { captureNavigation } from './assessment'
import { groundRead, groundStep, groundTransition, type GroundRound } from './ground'
import { panel, type FmsInput, type Ground } from './panel'
import { recorder } from './session'
import { appendMoment, type Moment } from './timeline'
import { waypoints } from './waypoint'

function cockpit(scene:Ground='fpl') {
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
  return {p,tape,read,left:key('display'),right:key('mfd'),step:()=>groundStep(round,p()),picks:()=>round.picks,
    order:()=>p().plan.points.map(w=>w.id).join(' '),gps:()=>captureNavigation(p(),'display',20,0)?.value,log:()=>log}
}
type Key=ReturnType<typeof cockpit>['left']
function insert(key:Key,id:string) {
  key('inner',-1)
  const index=waypoints.findIndex(w=>w.id===id)
  if (index) key('inner',index)
  key('ent')
}

test('左屏在 SIMC 前插 SILON 即生效，读回三行和当前航段，先放弃删除再确认，按同刻回放',()=>{
  const {left,right,p,order,gps,read,picks,tape,step,log}=cockpit()
  left('fpl');right('fpl')
  expect(p().plan).toMatchObject({display:{cursor:true,row:0},mfd:{cursor:false},leg:1})
  left('outer');left('inner',-1);left('inner',6)
  expect(order()).toBe('SIMA SIMC')
  left('ent')
  expect(order()).toBe('SIMA SILON SIMC')
  expect(log().at(-1)?.detail).toContain('SIMA → SILON → SIMC')
  expect(p().plan.display?.row).toBe(2)
  expect(gps()).toContain('SIMA → SILON')
  read(23);read(22,'mfd');read(23);read(24);read(20)
  expect(picks().map(x=>x.value)).toEqual(['SIMA','SILON','SIMC',gps()])
  left('outer',-1);left('clr');left('outer');left('clr')
  expect(order()).toBe('SIMA SILON SIMC')
  expect(step().complete).toBeFalsy()
  tape.step(1);left('clr');left('ent')
  expect(order()).toBe('SIMA SIMC')
  expect(step().complete).toBe(true)
  tape.replay()
  expect(order()).toBe('SIMA SILON SIMC')
  tape.step(1)
  expect(order()).toBe('SIMA SIMC')
})

test('右屏从空开始，光标、逐点提交与错序纠正，提前删除不能跳过读回',()=>{
  const {right,p,order,read,step,picks}=cockpit('fpl-alt')
  right('fpl');insert(right,'SIMA')
  expect(order()).toBe('')
  right('push');insert(right,'SIMA')
  expect(p().plan.leg).toBeNull()
  insert(right,'SIMB');right('outer',-1);insert(right,'ABC')
  expect(order()).toBe('SIMA ABC SIMB')
  right('outer',-1);right('clr');read(22,'mfd')
  expect(picks()).toHaveLength(0)
  right('ent')
  expect(step().complete).toBeFalsy()
  insert(right,'ABC')
  for (const row of [22,23,24]) read(row,'mfd')
  read(20)
  right('outer',-1);right('clr');right('clr');right('clr');right('ent')
  expect(step().complete).toBe(true)
  right('outer',-1);right('clr');right('ent');right('clr');right('ent')
  expect(step().complete).toBeFalsy()
  expect(order()).toBe('')
  expect(p().plan.leg).toBeNull()
})

test('双屏未确认输入互不替换，首行插入或删除后对侧 ENT 只关闭过期通知',()=>{
  const {left,right,p,order}=cockpit()
  left('fpl');right('fpl');right('push');right('inner')
  left('inner',-1);left('inner',3)
  expect(p().plan.mfd?.entry?.text).toBe('')
  left('ent');right('ent')
  expect(order()).toBe('ABC SIMA SIMC')
  right('clr');left('outer',-1);left('clr');left('ent');right('ent')
  expect(order()).toBe('SIMA SIMC')
  right('outer',99);right('clr')
  expect(order()).toBe('SIMA SIMC')
})

test('手输地点、同名核对和计划外直飞，取消后恢复最近的有限航段，忽略零长段',()=>{
  const {left,right,order,gps,p}=cockpit('fpl-alt')
  left('fpl');insert(left,'SIMC')
  left('inner');left('outer',2);left('inner');left('outer');left('inner',4);left('outer');left('inner');left('ent')
  insert(left,'MABIX');insert(left,'MABIX')
  expect(order()).toBe('SIMC ABC MABIX MABIX')
  right('direct');insert(right,'SIMB');right('ent')
  expect(gps()).toContain('D→ SIMB')
  right('direct');right('menu');right('ent')
  expect(gps()).toContain('ABC → MABIX')
  expect(p().plan.leg).toBe(2)
})

test('窗口不穿透，切备份、失电、自检、复位与重入不保留草稿',()=>{
  const {left,right,p,tape,order,read,picks}=cockpit()
  left('fpl');left('outer');insert(left,'SILON');read(22)
  expect(picks()).toHaveLength(1)
  left('clr');left('direct');left('nrst');right('fpl');right('pointer')
  tape.send({type:'PFD',key:6});tape.send({type:'XPDR',key:8});tape.send({type:'EIS',screen:'mfd',key:1})
  expect(p()).toMatchObject({navSource:0,nearest:{list:null},xpdr:{page:'home'},direct:{display:null},mfdPage:{pointer:null},eis:{mfd:'home'}})
  tape.send({type:'SET',id:'Bus2',value:0})
  expect(picks()).toHaveLength(0)
  tape.send({type:'SET',id:'Bus2',value:1});right('fpl');left('ent')
  expect(p().plan).toMatchObject({display:null,mfd:null})
  expect(order()).toBe('SIMA SILON SIMC')
  tape.step(24);left('fpl');left('clr');tape.send({type:'SET',id:'Backup',value:1})
  expect(p().plan.display).toBeNull()
  tape.send({type:'SET',id:'Bat',value:0})
  expect(order()).toBe('')
  tape.reset('fpl')
  expect(order()).toBe('SIMA SIMC')
})

test('误入机场资料时先退出再取消直飞，重新核对计划',()=>{
  const {left,p,step,gps}=cockpit()
  left('direct');insert(left,'SIMB');left('ent');left('nrst');left('ent')
  expect(p().nearest.list?.info).toBe(true)
  expect(step().target?.mark).toBe('CLR')
  left('clr');left('clr')
  expect(step().target?.mark).toBe('D→ · DIRECT-TO')
  left('direct');left('menu');left('ent')
  expect(gps()).toContain('SIMA → SIMC')
  expect(step().target?.mark).toBe('FPL')
})

test('频率栏上方打开 FPL，写入和退出均不算查频装载，遮挡时不能读回地图',()=>{
  const {left,right,p,step}=cockpit('nearest')
  left('nrst');left('outer',3);left('fpl');insert(left,'SIMB');left('fpl')
  expect(p().nearest.list?.cell).toBe(3)
  expect(step().target?.mark).toBe('COM')
  expect(p().controls.COM).toBe(121700)
  right('direct');insert(right,'SIMB');right('ent');right('fpl')
  expect(captureNavigation(p(),'mfd',21,0)).toBeUndefined()
  right('fpl')
  expect(captureNavigation(p(),'mfd',21,0)?.value).toBe('SIMA → SIMB')
})

test('先输入错点再删除重排，直接追加三点不能代替前插和放弃删除',()=>{
  const {left,order,read,step,picks}=cockpit('fpl-alt')
  left('fpl')
  for (const id of ['SIMA','ABC','SIMB']) insert(left,id)
  read(22)
  expect(picks()).toHaveLength(0)
  left('outer',-2);left('clr');left('ent')
  insert(left,'ABC')
  for (const row of [22,23,24,20]) read(row)
  left('outer',-1);left('clr');left('ent')
  expect(step().complete).toBeFalsy()
  expect(picks()).toHaveLength(0)
  insert(left,'SILON');left('outer',-1);left('clr');left('ent');insert(left,'ABC')
  expect(order()).toBe('SIMA ABC SIMB')
  expect(step().row).toBe(22)
})

test('固定机位等距时按先后顺序选段，折返和零长度不会改变选择',()=>{
  const {left,right,p,gps}=cockpit('fpl-alt')
  left('fpl')
  for (const id of ['SIMB','SILON','SIMB','SIMB']) insert(left,id)
  right('direct');insert(right,'SIMC');right('ent')
  right('direct');right('menu');right('ent')
  expect(p().plan.leg).toBe(1)
  expect(gps()).toContain('SIMB → SILON')
})

test('旧检查点补空计划，续课不会写入临时航线或输入窗',()=>{
  const {left,p}=cockpit()
  left('fpl');left('inner',-1)
  const checks={tested:false,primed:false,startReady:false}
  const data=finishLesson(emptyProgress(),1,{p:p(),checks})
  const empty={points:[],leg:null,mfd:null,display:null}
  expect(data.starts[2]?.p.plan).toEqual(empty)
  const legacy=JSON.stringify(data,(key,value)=>key==='plan'?undefined:value)
  vi.stubGlobal('localStorage',{getItem:()=>legacy})
  const restored=readProgress()
  vi.unstubAllGlobals()
  expect(restored.warning).toBe('')
  expect(restored.data.starts[2]?.p.plan).toEqual(empty)
})

test('三行已读后可收起 FPL，仍能在左屏顶栏核对活动段，再开窗完成试删',()=>{
  const {left,picks,read,step}=cockpit()
  left('fpl');left('outer');insert(left,'SILON')
  for (const row of [22,23,24]) read(row)
  left('fpl');read(20,'mfd')
  expect(picks()).toHaveLength(3)
  expect(step().row).toBe(20)
  read(20)
  expect(picks()).toHaveLength(4)
  left('fpl');left('outer');left('clr');left('clr');left('clr');left('ent')
  expect(step().complete).toBe(true)
})

test('左屏过期、输入、候选或删除通知只挡本屏列表，右屏三行与左顶栏仍可读',()=>{
  for (const overlay of ['modified','input','menu','remove']) {
    const {left,right,picks,read,step}=cockpit('fpl-alt')
    right('fpl');right('push');insert(right,'SIMA');insert(right,'SIMB')
    left('fpl')
    if (overlay==='modified') left('inner')
    right('outer',-1);insert(right,'ABC')
    if (overlay==='input') left('inner')
    if (overlay==='menu') left('inner',-1)
    if (overlay==='remove') left('clr')
    for (const [i,row] of [22,23,24].entries()) {
      read(row)
      expect(picks()).toHaveLength(i)
      read(row,'mfd')
      expect(picks()).toHaveLength(i+1)
    }
    read(20)
    expect(picks()).toHaveLength(4)
    left('fpl')
    right('outer',-1);right('clr');right('clr');right('clr');right('ent')
    expect(step().complete).toBe(true)
  }
})

test('关窗后读回仍需 GPS 计划引导和正常双屏',()=>{
  const {right,left,read,picks,tape}=cockpit()
  right('fpl');right('push');right('outer');insert(right,'SILON')
  for (const row of [22,23,24]) read(row,'mfd')
  right('fpl')
  tape.send({type:'PFD',key:6})
  read(20);expect(picks()).toHaveLength(3)
  tape.send({type:'PFD',key:6});tape.send({type:'PFD',key:6})
  left('direct');insert(left,'SIMB');left('ent')
  read(20);expect(picks()).toHaveLength(3)
  left('direct');left('menu');left('ent')
  tape.send({type:'SET',id:'Backup',value:1})
  read(20);expect(picks()).toHaveLength(0)
})
