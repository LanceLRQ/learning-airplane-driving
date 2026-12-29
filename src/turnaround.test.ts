import { expect, test, vi } from 'vitest'
import { createActor } from 'xstate'
import { panel, type Control, type FmsInput } from './panel'
import { recorder } from './session'
import { drillTurn, reviewAttempt } from './integrationHistory'
import { groundFlowIds, beginTurnaround, decodeTurnaround, type Snapshot } from './turnaround'

test('整套地面练习',()=>{
  expect(groundFlowIds().length).toBe(6)
})

function lesson(saved?:Snapshot) {
  const actor=createActor(panel,{input:'cold'}).start()
  const session=recorder(actor)
  const run=beginTurnaround(session,saved)
  const set=(id:Control,value=1)=>session.send({type:'SET',id,value})
  const read=(row:number,right=false)=>run.act({type:'read',screen:right?'mfd':'display',row})
  const next=()=>run.act({type:'next'})
  const fms=(action:FmsInput['action'],steps=1)=>session.send({type:'FMS',screen:'display',action,steps})
  const start=()=>{
    set('ParkBrake');next()
    set('Standby',-1);session.release();set('Standby')
    set('Alt');set('Beacon');set('Throttle',.1)
    set('FuelPump');set('Mixture');session.step(10)
    set('Mixture',0);set('FuelPump',0)
    set('Key',4);session.step(16);session.release();set('Mixture');session.step(75)
    next()
  }
  const avionics=()=>{
    for (const row of [680,604,366,170]) read(row)
    set('Bus2');set('Bus1');session.step(30);next()
    set('StandbyBaro',2996);set('Baro',2996)
    for (const action of ['push','inner','outer','swap'] as const)
      session.send({type:'COM',action,steps:1,screen:'mfd'})
    set('Listen2')
    fms('nrst');fms('outer',2);fms('direct');fms('ent');fms('ent')
    next()
  }
  const cross=()=>{for (const row of [20,14,17,13,3]) read(row);next()}
  const cut=()=>{
    set('Bus1',0);set('Bus2',0);set('Beacon',0);set('Throttle',0);set('Mixture',0)
    session.step(30)
  }
  const park=()=>{
    set('Key',0);set('Bat',0);set('Standby',0);set('FuelSelector',-1)
  }
  return {session,run,set,read,next,fms,start,avionics,cross,cut,park}
}

test('未驻车、未预注或错用 START 无法靠过段、时间或带练通过',()=>{
  const {run,next,set,session}=lesson()
  next()
  expect(run.flow.stage).toBe(0)
  set('ParkBrake');next()
  set('Alt');set('Throttle',.2);set('Mixture');set('Key',4);session.step(70)
  session.release();session.step(100);next()
  expect(run.flow.stage).toBe(1)
  run.act({type:'guide'});run.act({type:'submit'})
  expect(run.flow.result?.issues.join()).toMatch(/预注/)
  expect(run.flow.guided).toBe(true)
})

test('同一架冷舱从启动到关车，保留前段结果和已设置的备频，读回顺序可换',()=>{
  const {run,start,avionics,cross,cut,read,park}=lesson()
  start();avionics()
  expect(run.flow.stage).toBe(4)
  expect(run.snapshot().p.com.standby2).toBe(123450)
  expect(run.snapshot().p.afcs).toBeNull()
  cross();cut();read(170);park()
  run.act({type:'submit'})
  expect(run.flow.result?.issues).toEqual([])
  expect(run.flow.guided).toBe(false)
  expect(run.flow.stage).toBe(5)
})

test.each([['交叉检查',4],['停妥关车',5]] as const)('%s 已完成现场从段首补练，未完成时保留有效读数',(_,stage)=>{
  const {run,start,avionics,cross,cut,read,park}=lesson()
  start();avionics();cross();cut();read(170);park()
  run.act({type:'submit'})
  const review=reviewAttempt('turnaround',run.snapshot().events)
  expect(review.passed).toBe(true)
  const last=review.frames.map(f=>f.stage).lastIndexOf(stage)
  const partial=drillTurn(review,last-2)
  expect(partial.flow.picks).toHaveLength(stage===4?4:1)
  for (const index of [last-1,last]) {
    const drill=drillTurn(review,index)
    expect(drill.flow).toMatchObject({stage,drill:true,picks:[],cut:false})
    expect(drill.p.engine).toBe('running')
    const again=lesson(drill)
    again.run.act({type:'submit'})
    expect(again.run.flow.result?.issues.length).toBeGreaterThan(0)
  }
})

test('不接受误点和遮挡，电流、气压、监听更改后须重取，纠正后不保留误判',()=>{
  const {run,start,set,read,session,next,avionics,fms,cross}=lesson()
  start()
  expect(run.flow.stage).toBe(2)
  read(170,true);read(281)
  expect(run.flow.picks).toHaveLength(0)
  read(680);set('Alt',0);set('Alt')
  expect(run.flow.picks).toHaveLength(0)
  avionics()
  fms('direct');read(14);fms('clr')
  expect(run.flow.picks).toHaveLength(0)
  read(14);set('Baro',2997);set('Baro',2996)
  read(3);read(13);set('Listen2',0);read(13)
  set('Listen2');session.step(5);next()
  expect(run.flow.stage).toBe(4)
  cross()
  expect(run.flow.stage).toBe(5)
})

test.each(['断电','钥匙','提前断油','阀门','漏读'])('不能以%s替代正常切断后读回有效零',wrong=>{
  const {run,start,avionics,cross,set,cut,read,park}=lesson()
  start();avionics();cross()
  if (wrong==='钥匙') set('Key',0)
  if (wrong==='提前断油') set('Mixture',0)
  if (wrong==='阀门') set('FuelShutoff',0)
  cut()
  if (wrong==='断电') park()
  if (wrong!=='漏读') read(170)
  park()
  run.act({type:'submit'})
  expect(run.flow.stage).toBe(5)
  expect(run.flow.result?.issues.join()).toMatch(/RPM|停转/)
})

test('开放编辑窗口、读回及带练标记可恢复，回放不重做判读，单段补练回到该段原始起点',()=>{
  const first=lesson()
  first.start();first.avionics()
  first.run.act({type:'guide'})
  first.read(3);first.fms('direct')
  const saved=first.run.snapshot()
  const restored=lesson(decodeTurnaround(JSON.stringify(saved)))
  expect(restored.run.snapshot()).toEqual(saved)
  restored.session.replay();restored.session.step(300)
  expect(restored.run.snapshot()).toEqual(saved)
  restored.fms('clr');restored.cross()
  const drill=restored.run.segment(4)
  expect(drill.p.direct.active?.id).toBe('SIMB')
  expect(drill.flow.picks).toHaveLength(0)
  const repeat=lesson(drill)
  repeat.cross();repeat.run.act({type:'submit'})
  expect(repeat.run.flow.drill).toBe(true)
  expect(repeat.run.flow.stage).toBe(4)
})

test('拒绝版本不符、伪造段号、读回、机况、非法事件和异常时钟',()=>{
  const {start,run,read}=lesson()
  start();read(170)
  const s=run.snapshot()
  for (const item of [null,{...s,version:2},{...s,at:-1},{...s,p:{...s.p,rpm:0}},
    {...s,flow:{...s.flow,stage:4}},{...s,flow:{...s.flow,picks:[]}},
    {...s,events:[{at:0,input:{type:'RESTORE',state:s.p}}]}, {...s,events:[]}])
    expect(decodeTurnaround(JSON.stringify(item))).toBeUndefined()
})

test('真实双屏都有的现用、接收和活动目标可在右屏读回，气压仍需点左屏',()=>{
  const {start,avionics,run,read,next}=lesson()
  start();avionics()
  for (const row of [3,13,20,14]) read(row,true)
  expect(run.flow.picks.map(p=>p.value)).toEqual(['120.825','120.825 RX','D→ SIMB · 6.3 NM'])
  read(17);read(14);next()
  expect(run.flow.stage).toBe(5)
})

test('主电池仍在充电但 S 列变成横线，不能沿用之前的双列电流',()=>{
  const {start,set,run,read}=lesson()
  start();read(680)
  expect(run.flow.picks[0].value).toContain('S 0 A')
  set('Standby',0);set('Standby')
  expect(run.flow.picks).toHaveLength(0)
})

test('第三段可从 System 点读 Oil PSI，邻近 FFLOW 不能代替油压',()=>{
  const {start,run,session,read,next,set}=lesson()
  start()
  for (const key of [1,3]) session.send({type:'EIS',screen:'display',key})
  read(281)
  expect(run.flow.picks).toHaveLength(0)
  read(366)
  expect(run.flow.picks[0]).toMatchObject({label:'Oil PSI',value:'66 PSI'})
  for (const row of [170,604,680]) read(row)
  set('Bus1');set('Bus2');session.step(30);next()
  expect(run.flow.stage).toBe(3)
})

test('双台同频同音量也能加听，未监听、静音、正在发话或换错 MIC 时不能取证',()=>{
  const {start,run,session,read,avionics,cross,set}=lesson()
  start()
  set('COM',120825)
  session.send({type:'COM',screen:'display',steps:1,action:'swap'})
  avionics()
  expect(run.flow.stage).toBe(4)
  for (const [id,wrong,restore] of [['Listen2',0,1],['COMVolume',0,.1],['PttL',1,0]] as const) {
    read(13)
    expect(run.flow.picks[0]?.value).toBe('120.825 RX')
    set(id,wrong);read(13)
    expect(run.flow.picks).toHaveLength(0)
    set(id,restore)
  }
  set('Mic2');read(3)
  expect(run.flow.picks).toHaveLength(0)
  set('Mic1');cross()
  expect(run.flow.stage).toBe(5)
})

test.each(['准备','漏备用表','漏停转读数'] as const)('能力地图只归因地面综合实测的项目：%s',async(kind)=>{
  const {readAbilityMap}=await import('./abilityMap')
  const {run,start,avionics,cross,cut,park,read,set,session}=lesson()
  start()
  if(kind==='准备') {
    for(const row of [680,604,366,170]) read(row)
    set('Bus2');set('Bus1');session.step(30)
    // 完成启动后读数，进入航电准备后交卷。
    run.act({type:'next'})
  } else {
    avionics()
    if(kind==='漏备用表') for(const row of [20,14,13,3]) read(row)
    else {cross();cut();park()}
  }
  run.act({type:'submit'})
  const key='c172.integration.v1:12345678-1234-1234-1234-123456789abc'
  const record={id:'turnaround',kind:'independent',passed:false,date:990,events:run.snapshot().events}
  const storage={[key]:JSON.stringify(record),key:()=>key,length:1,getItem:(k:string)=>k===key?JSON.stringify(record):null}
  vi.stubGlobal('localStorage',storage)
  try {
    const {abilities}=await readAbilityMap('c172')
    const checks=abilities.flatMap(a=>a.checks)
    const state=(id:string)=>checks.find(c=>c.id===id)?.state
    if(kind==='准备') {
      expect(run.flow.stage).toBe(3)
      expect(state('radio')).toBe('review')
      expect(state('plan')).toBe('review')
    } else if(kind==='漏备用表') {
      expect(run.flow.result?.issues.join()).toContain('备用高度表')
      expect(state('instruments')).toBe('review')
      expect(state('radio')).not.toBe('review')
      expect(state('plan')).not.toBe('review')
    } else {
      expect(state('stop')).toBe('review')
      expect(state('secure')).not.toBe('review')
    }
  } finally {vi.unstubAllGlobals()}
})
test('中断回位的保存现场与复盘一致，旧记录仍显示玩家松手',()=>{
  const {session,run,set}=lesson()
  set('Key',4)
  session.step(7)
  session.send({type:'RELEASE',cause:'interruption'})
  const saved=run.snapshot()
  expect(decodeTurnaround(JSON.stringify(saved))).toEqual(saved)
  const review=reviewAttempt('turnaround',saved.events)
  expect(review.frames.at(-1)).toMatchObject({p:saved.p,text:'中断时控件自动回位'})
  const legacy=saved.events.map(event=>event.input.type==='RELEASE'?{...event,input:{type:'RELEASE'} as const}:event)
  expect(reviewAttempt('turnaround',legacy).frames.at(-1)).toMatchObject({p:saved.p,text:'松开'})
})
