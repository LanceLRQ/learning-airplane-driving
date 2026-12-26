import { createActor } from 'xstate'
import { expect, test } from 'vitest'
import { goalFor } from './lessons'
import { assess, capture, type Screen } from './assessment'
import { groundRead, groundStep, groundTransition, type GroundRound } from './ground'
import { instrumentData } from './Instruments'
import { initialPanel, panel, type Control } from './panel'
import { recorder } from './session'

function cockpit(scene:'eis'|'eis-alt'='eis') {
  const actor=createActor(panel,{input:scene}).start()
  const p=()=>actor.getSnapshot().context
  const session=recorder(actor)
  let round:GroundRound={scene,picks:[]}
  session.listen((_,before,after,input)=>{round=groundTransition(round,before,after,input)})
  const set=(id:Control,value:number)=>session.send({type:'SET',id,value})
  return {
    p,session,set,step:()=>groundStep(round,p()),picks:()=>round.picks,
    dual:()=>{set('Bus2',1); session.step(24)},
    key:(key:number,screen:Screen='mfd')=>session.send({type:'EIS',screen,key}),
    sample:(row:number,screen:Screen='mfd')=>capture(p(),screen,row,0),
    read:(row:number,screen:Screen='mfd')=>{round=groundRead(round,p(),screen,row,session.elapsed())}
  }
}

test.each([['eis','34 GAL'],['eis-alt','40 GAL']] as const)('%s 两侧指示保持不变，累计器从不同起始量扣减', (scene,remaining)=>{
  const {p,key,sample,dual}=cockpit(scene)
  expect(instrumentData(p())).toMatchObject({pfd:'backup',mfd:'off',eis:{rpm:990,oil:76,flow:expect.closeTo(3.6)}})
  expect(sample(170,'display').value).toBe('990 RPM')
  expect(sample(170).row).toBe(0)
  dual()
  expect(sample(170,'display').row).toBe(0)
  expect([170,281,366,418,442,498,499,532].map(row=>sample(row).value))
    .toEqual(['990 RPM','3.6 GPH','76 PSI','170 °F','1250 °F','18 GAL','16 GAL','123.4 HRS'])
  expect(sample(430).row).toBe(0)
  key(3)
  expect(sample(430).row).toBe(0)
  key(1); key(3)
  expect(sample(442).row).toBe(0)
  expect(sample(532).row).toBe(0)
  expect([366,418,281,396,430,498,499].map(row=>sample(row).value))
    .toEqual(['76 PSI','170 °F','3.6 GPH','6.0 GAL',remaining,'18 GAL','16 GAL'])
  key(11)
  expect(sample(430).row).toBe(0)
  expect(sample(532).row).toBe(532)
})

test('无电、正常零值、未模拟和关车各自判读，改变运转条件后不沿用温度',()=>{
  expect(capture(initialPanel('powered'),'mfd',281,0).value).toBe('0.0 GPH')
  expect(capture(initialPanel('powered'),'mfd',418,0).row).toBe(0)
  const {set,sample,p,session}=cockpit()
  expect(sample(442,'display').value).toBe('1250 °F')
  set('Throttle',.3)
  session.step(50)
  expect(sample(442,'display').row).toBe(0)
  set('Throttle',.18)
  session.step(50)
  expect(sample(442,'display').value).toBe('1250 °F')
  set('Mixture',0)
  session.step(50)
  expect(sample(170,'display').value).toBe('0 RPM')
  expect(sample(418,'display').row).toBe(0)
  set('Bat',0); set('Standby',0)
  expect(instrumentData(p()).eis).toBeNull()
  expect(sample(498,'display').row).toBe(0)
})

test('失电清除已读证据和该屏系统页，另一屏与自检不能代答，弹窗内不能采样',()=>{
  const {read,key,dual,set,picks,sample,session}=cockpit()
  read(170); read(281,'display')
  expect(picks()).toHaveLength(0)
  read(170,'display'); dual()
  session.send({type:'FMS',screen:'mfd',action:'menu',steps:1})
  read(170); key(1); key(3)
  expect(picks()).toHaveLength(1)
  session.send({type:'FMS',screen:'mfd',action:'clr',steps:1})
  expect(sample(430).row).toBe(0)
  read(170)
  expect(picks()).toHaveLength(2)
  key(1); key(3)
  expect(sample(430).row).toBe(430)
  set('Bus2',0)
  expect(picks()).toHaveLength(0)
  expect(sample(430,'display').row).toBe(0)
  set('Bus2',1)
  key(1); key(3); read(170)
  session.step(24)
  expect(sample(430).row).toBe(0)
  expect(picks()).toHaveLength(0)
})

test.each([['Key',4],['Throttle',.18001],['Throttle',.3]] as const)('跳过左右任一油箱、提前退出备份或改动 %s 至 %s 都不能通过',(id,value)=>{
  const {step,picks,read,key,dual,set,session,sample}=cockpit()
  read(170,'display'); dual()
  for (const row of [170,281,366,418,442,499,532]) read(row)
  expect(step().row).toBe(498)
  for (const row of [498,499,532]) read(row)
  key(1); key(3)
  read(430); read(396); read(430)
  expect(picks()).toHaveLength(11)
  key(11)
  set('Backup',1); read(170,'display'); set('Backup',0)
  expect(step().complete).not.toBe(true)
  set('Backup',1); read(170,'display'); read(170)
  expect(step().complete).not.toBe(true)
  set('Backup',0)
  expect(step().complete).toBe(true)
  set(id,value)
  expect(sample(442).row).toBe(0)
  if (id==='Key') session.send({type:'RELEASE'})
  else set('Throttle',.18)
  expect(picks()).toHaveLength(0)
  expect(step().complete).not.toBe(true)
})

test('双屏备份共享数据但菜单各自操作，暂停和回放保留页面顺序',()=>{
  const {key,dual,set,sample,session}=cockpit()
  dual(); set('Backup',1)
  key(1,'display'); key(3,'display')
  session.step(2)
  expect(sample(430,'display').value).toBe('34 GAL')
  expect(sample(430).row).toBe(0)
  key(1); key(3)
  session.replay()
  session.step(25)
  expect(sample(430,'display').value).toBe('34 GAL')
  expect(sample(430).row).toBe(0)
  session.step(2)
  session.freeze(); key(11)
  expect(sample(430).value).toBe('34 GAL')
})

test('单屏切到 System 后调整灯光或航向不影响该屏，右屏就绪后左屏退出菜单',()=>{
  const {key,set,sample,dual,p}=cockpit()
  key(1,'display'); key(3,'display')
  set('Taxi',1)
  set('Heading',10)
  expect(sample(430,'display').value).toBe('34 GAL')
  dual()
  expect(p().eis.display).toBe('home')
})

test('启动确认期间地图软键还不可用，已显示的转速、油压和电气读数可以读取',()=>{
  const p=initialPanel('map-start')
  expect([170,281,366,604,680].map(row=>capture(p,'mfd',row,0).row)).toEqual([170,281,366,604,680])
})

test.each(['pointer','outer'] as const)('右屏误入 %s 又开 Engine，先退回再长按 CLR 恢复地图',action=>{
  const {step,read,key,dual,session}=cockpit()
  read(170,'display'); dual()
  for (const row of [170,281,366,418,442,498,499,532]) read(row)
  for (const row of [396,430]) {
    session.send({type:'FMS',screen:'mfd',action,steps:1})
    key(1)
    expect(step().target?.mark).toBe('Back')
    key(11)
    expect(step().target?.mark).toBe('CLR')
    session.send({type:'FMS',screen:'mfd',action:'home',steps:1})
    key(1); key(3)
    expect(step().row).toBe(row)
    read(row); key(11)
  }
})

test('旧课误开 Engine 时可以按提示退回，不能代替查频或校压操作',()=>{
  for (const [scene,screen] of [['map','mfd'],['altimeter','display']] as const) {
    const actor=createActor(panel,{input:scene}).start()
    const p=()=>actor.getSnapshot().context
    if (scene==='altimeter') actor.send({type:'SET',id:'Backup',value:1})
    const round={scene,picks:[]}
    const target=groundStep(round,p()).target?.mark
    actor.send({type:'EIS',screen,key:1})
    expect(groundStep(round,p()).target).toMatchObject({mark:'Back',view:screen})
    actor.send({type:'EIS',screen,key:11})
    expect(groundStep(round,p()).target?.mark).toBe(target)
  }
})

test('读完温度后按住 START 再松开，温度恢复显示但证据已失效',()=>{
  const {read,dual,set,sample,session,picks}=cockpit()
  read(170,'display'); dual()
  for (const row of [170,281,366,418,442]) read(row)
  expect(picks()).toHaveLength(6)
  set('Key',4)
  expect(sample(442).row).toBe(0)
  session.send({type:'RELEASE'})
  expect(sample(442).value).toBe('1250 °F')
  expect(picks()).toHaveLength(0)
})

test('System 的 Oil PSI 可读数，不能代答旧课与考核的指针色区',()=>{
  const {p,dual,key,sample}=cockpit()
  dual(); key(1); key(3)
  const checks={tested:true,primed:true,startReady:true}
  const marks=['5-oil','5-volts','5-amps','5-dual']
  const engine={choice:'持续运转',picks:[sample(170)]}
  const oil={choice:'压力在绿色区',picks:[sample(366)]}
  expect.soft(oil.picks[0]).toMatchObject({label:'Oil PSI',value:'76 PSI'})
  expect.soft(goalFor(5,p(),checks,[],{}).target).toMatchObject({mark:'Back',view:'mfd'})
  expect.soft(goalFor(5,p(),checks,marks,{engine}).target).toMatchObject({mark:'Back',view:'mfd'})
  const finding=assess(p(),checks,{oil}).findings.find(f=>f.topic==='oil')!
  expect.soft(finding.ok).toBe(false)
  expect.soft(finding.explanation).toContain('Back')
  expect.soft(finding.explanation).not.toContain('指针在绿色区')
  key(11)
  expect(goalFor(5,p(),checks,marks,{engine}).target?.readout).toBe(366)
  expect(assess(p(),checks,{oil}).findings.find(f=>f.topic==='oil')?.ok).toBe(false)
  oil.picks=[sample(366)]
  expect(assess(p(),checks,{oil}).findings.find(f=>f.topic==='oil')?.ok).toBe(true)
})
