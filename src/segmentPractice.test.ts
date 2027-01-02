import { expect, test } from 'vitest'
import { createActor } from 'xstate'
import { capture, emptyChecks, invalidate, observe, type Answers, type Screen, type Topic } from './assessment'
import { recognitionGoals } from './lessons'
import { initialPanel, panel, readings, readyPrime, type Control } from './panel'
import { emptyProgress, segmentStart, type Progress, type SegmentLesson } from './progress'
import { assessSegment, newSegment, observeSegment, pickSegment, recordRecognition, segmentEvidence, type Segment } from './segmentPractice'
import { recorder } from './session'

function progress():Progress {
  const cold=initialPanel('cold')
  cold.controls.ParkBrake=1
  cold.controls.Throttle=.1
  const p=initialPanel('dry-start')
  p.controls.Key=0
  const running=initialPanel('shutdown')
  running.controls.Bus1=running.controls.Bus2=running.mfdTicks=0
  return {...emptyProgress(),completed:5,starts:{
    2:{p:initialPanel('cold'),checks:{...emptyChecks}},
    3:{p:cold,checks:{...emptyChecks,tested:true}},
    4:{p,checks:{...emptyChecks,tested:true}},
    5:{p:running,checks:{tested:true,primed:true,startReady:true}}
  }}
}

function practice(lesson:SegmentLesson=4) {
  const point=segmentStart(progress(),lesson)!
  const session=recorder(createActor(panel,{input:'cold'}).start())
  const {send,state,step,release}=session
  session.reset('cold',point.p)
  let segment=newSegment(lesson), answers:Answers={}, checks=point.checks
  session.listen((_,before,after,input)=>{
    checks=observe(checks,before,after)
    answers=invalidate(answers,before,after)
    segment=observeSegment(segment,before,after,input)
  })
  const set=(id:Control,value=1)=>send({type:'SET',id,value})
  function pick(row:number,screen:Screen='display',topic:Topic='engine') {
    const sample=capture(state(),screen,row,session.elapsed())
    const next=pickSegment(segment,answers,topic,state(),sample)
    answers=next.answers
    segment=next.segment
  }
  function prime(read=true) {
    set('FuelPump')
    set('Mixture')
    step(readyPrime)
    if (read) pick(281)
    set('Mixture',0)
    set('FuelPump',0)
  }
  function ignite() {
    set('Key',4)
    step(18)
  }
  function start() {
    ignite()
    release()
    set('Mixture')
    step(90)
  }
  function answer(choice='持续运转',topic:Topic='engine') {
    const current=answers[topic]
    if (current) answers={...answers,[topic]:{...current,choice}}
  }
  function column(value:Segment['column']) {
    segment={...segment,column:value}
  }
  return {set,state,send,step,release,pick,prime,ignite,start,answer,column,
    evidence:()=>segmentEvidence(segment),check:()=>assessSegment(segment,state(),checks,answers)}
}

test('前两课只开放已学段，第一课从全新冷舱开始，第二课克隆稳定且未送电的课前副本',()=>{
  const data=progress()
  for (const lesson of [1,2] as const)
    expect(segmentStart({...data,completed:lesson-1},lesson)).toBeUndefined()
  const first=segmentStart({...data,starts:{}},1)!
  first.p.controls.Bat=1
  first.checks.tested=true
  expect(segmentStart(data,1)).toEqual({p:initialPanel('cold'),checks:emptyChecks})
  expect(segmentStart({...data,starts:{}},2)).toBeUndefined()
  const point=data.starts[2]!
  point.p.controls.Dim=.4
  const second=segmentStart(data,2)!
  expect(second).toEqual(point)
  second.p.controls.Throttle=.1
  second.checks.tested=true
  expect(point.p.controls.Throttle).toBe(0)
  expect(point.checks.tested).toBe(false)
  for (const controls of [{Bat:1},{Standby:1},{Alt:1},{Key:4},{PttR:1}]) {
    const p={...point.p,controls:{...point.p.controls,...controls}}
    expect(segmentStart({...data,starts:{2:{...point,p}}},2)).toBeUndefined()
  }
  point.p=initialPanel('shutdown')
  expect(segmentStart(data,2)).toBeUndefined()
})

test('第 1 课按实点顺序记满五处，错选与漏项在核对时指出，最后才记回正',()=>{
  const check=(s:Segment)=>assessSegment(s,initialPanel('cold'),emptyChecks,{})
  const recognitionTargets=recognitionGoals.map(g=>g.target)
  expect(recognitionTargets.map(d=>d.mark)).toEqual(['PFD','ATTITUDE','THROTTLE','MIXTURE','FUEL SELECTOR'])
  const [pfd,attitude]=recognitionTargets
  const wrong=recordRecognition(newSegment(1),attitude)
  expect(wrong.identified).toEqual([attitude])
  expect(check(wrong).findings[0].detail).toMatch(/备用姿态仪.*主飞行显示器/)
  expect(check(wrong).findings[1].detail).toContain('未点选')
  for (const device of [{...pfd,no:attitude.no},{...pfd,mark:attitude.mark}])
    expect(check(recordRecognition(newSegment(1),device)).findings[0].ok).toBe(false)
  const full=recognitionTargets.reduce<Segment>(recordRecognition,{...newSegment(1),home:true})
  expect(recordRecognition(full,pfd)).toBe(full)
  expect(check(full).findings.filter(f=>!f.ok)).toMatchObject([{title:'回正视角'}])
  expect(check({...full,home:true}).passed).toBe(true)
  expect(check(newSegment(1)).findings.every(f=>f.lesson===1 && !f.ok)).toBe(true)
})

test('第 2 课要点读断电主屏并分清无示值与零转速，切换电源和重开都要重新取样',()=>{
  const a=practice(2)
  a.set('ParkBrake')
  a.set('Throttle',.1)
  const missing=()=>a.check().findings.filter(f=>!f.ok)
  expect(missing()).toMatchObject([{topic:'engine'}])
  a.pick(0,'mfd')
  a.answer('读数不可用')
  expect(missing()).toMatchObject([{detail:expect.stringContaining('MFD')}])
  a.pick(0)
  expect(a.check().passed).toBe(false)
  a.answer('未运转')
  expect(missing()).toMatchObject([{detail:expect.stringContaining('读数不可用')}])
  a.answer('读数不可用')
  expect(a.check().passed).toBe(true)
  for (const id of ['Standby','Bat'] as const) {
    a.set(id)
    a.set(id,0)
    expect(missing()).toMatchObject([{detail:expect.stringContaining('过期')}])
    a.set(id)
    a.pick(0)
    a.answer('读数不可用')
    expect(missing().some(f=>f.topic==='engine')).toBe(true)
    a.step(24)
    a.pick(170)
    a.answer('读数不可用')
    expect(missing().some(f=>f.topic==='engine')).toBe(true)
    a.set(id,0)
    a.pick(0)
    a.answer('读数不可用')
    expect(a.check().passed).toBe(true)
  }
  expect(assessSegment(newSegment(2),a.state(),emptyChecks,{}).passed).toBe(false)
})

test('第 2 课逐项核对机械位置、停稳与断电，小油门和混合比沿用带练边界',()=>{
  const p=initialPanel('cold'), c=p.controls
  const engine={picks:[capture(p,'display',0,0)],choice:'读数不可用'}
  const check=()=>assessSegment(newSegment(2),p,emptyChecks,{engine})
  Object.assign(c,{ParkBrake:1,Throttle:.25,Mixture:.004})
  expect(check().passed).toBe(true)
  for (const change of [{ParkBrake:0},{FuelSelector:1},{FuelShutoff:0},{Mixture:.01},{Throttle:.015},{Throttle:.26},
    {Bus1:1},{Bus2:1},{Key:1},{FuelPump:1},{Bat:1},{Standby:-1},{Alt:1}]) {
    const before={...c}
    Object.assign(c,change)
    expect(check().passed,JSON.stringify(change)).toBe(false)
    Object.assign(c,before)
  }
  p.engine='coasting'
  expect(check().passed).toBe(false)
})

test('第 3、5 课各读自己的已学起点，不接收缺失、错段或不稳定的快照',()=>{
  const data=progress()
  for (const lesson of [3,5] as const) {
    expect(segmentStart({...data,completed:lesson-1},lesson)).toBeUndefined()
    expect(segmentStart({...data,starts:{}},lesson)).toBeUndefined()
    expect(segmentStart({...data,starts:{[lesson]:data.starts[4]}},lesson)).toBeUndefined()
  }
  const cold=data.starts[3]!,running=data.starts[5]!
  expect(segmentStart(data,3)?.checks.tested).toBe(false)
  expect(cold.checks.tested).toBe(true)
  for (const controls of [{Bat:1},{Standby:1},{Bus1:1},{Key:1},{ParkBrake:0},{Mixture:1}]) {
    const p={...cold.p,controls:{...cold.p.controls,...controls}}
    expect(segmentStart({...data,starts:{3:{...cold,p}}},3)).toBeUndefined()
  }
  running.p=initialPanel('shutdown')
  const start=segmentStart(data,5)!
  expect(start).toEqual(running)
  start.p.controls.Bus1=0
  expect(running.p.controls.Bus1).toBe(1)
  running.p.steadyTicks=29
  expect(segmentStart(data,5)).toBeUndefined()
})

test('第 3 课先接主电、黑屏或自检时未取得备用电流，断 BAT 重读后仍要重新读主电下的 RPM',()=>{
  const a=practice(3)
  a.pick(680)
  a.set('Standby',-1)
  a.release()
  a.set('Standby')
  a.pick(680)
  a.set('Alt')
  a.set('Beacon')
  a.step(24)
  a.pick(680)
  a.column('S')
  a.pick(170)
  a.answer('未运转')
  expect(a.check().findings.filter(f=>!f.ok)).toMatchObject([{title:'备用电池电流'}])
  a.set('Bat',0)
  a.pick(680)
  expect(a.evidence().map(p=>p.value)).toEqual([expect.stringContaining('S 0 A'),'M — / S -3 A'])
  a.set('Alt')
  expect(a.check().findings.filter(f=>!f.ok)).toMatchObject([{topic:'engine'}])
  a.pick(170)
  a.answer('未运转')
  expect(a.check().passed).toBe(true)
  for (const column of ['M','不可用',undefined] as const) {
    a.column(column)
    expect(a.check().passed).toBe(false)
  }
  a.column('S')
  a.pick(680)
  expect(a.check().passed).toBe(true)
  expect(a.check().findings.every(f=>f.lesson===3)).toBe(true)
})

test('第 3 课不沿用上课的 TEST，备用时的零转速不能代替主电下的观察',()=>{
  const a=practice(3)
  a.set('Standby')
  a.step(24)
  a.pick(680)
  a.column('S')
  a.pick(170)
  a.answer('未运转')
  a.set('Alt')
  a.set('Beacon')
  expect(a.check().findings.filter(f=>!f.ok).map(f=>f.title)).toEqual(['备用电源','发动机'])
  a.set('Standby',-1)
  a.release()
  a.set('Standby')
  a.pick(170)
  a.answer('仅带转')
  expect(a.check().passed).toBe(false)
  a.answer('未运转')
  expect(a.check().passed).toBe(true)
  for (const id of ['Bus1','Bus2','Key','FuelPump'] as const) {
    a.set(id)
    expect(a.check().passed).toBe(false)
    a.set(id,0)
  }
})

test('第 5 课从运转开始，只核对本课双屏和三项判读，System 数值、单看电压或重复点读均不够',()=>{
  const a=practice(5)
  a.set('Bus2')
  a.step(24)
  a.pick(170,'mfd')
  a.answer()
  for (const key of [1,3]) a.send({type:'EIS',screen:'mfd',key})
  a.pick(366,'mfd','oil')
  a.answer('压力在绿色区','oil')
  a.pick(604,'mfd','power')
  a.answer('发电机供电，主电池充电','power')
  expect(a.check().findings.filter(f=>!f.ok)).toMatchObject([
    {title:'航电与显示'},{topic:'oil',detail:expect.stringContaining('System')},{topic:'power'}
  ])
  a.set('Bus1')
  a.send({type:'EIS',screen:'mfd',key:11})
  a.pick(366,'mfd','oil')
  a.answer('压力在绿色区','oil')
  for (const row of [604,604]) a.pick(row,'mfd','power')
  a.answer('发电机供电，主电池充电','power')
  expect(a.check().findings.filter(f=>!f.ok)).toMatchObject([{topic:'power'}])
  for (const row of [680,604]) a.pick(row,'mfd','power')
  a.answer('发电机供电，主电池充电','power')
  expect(a.check().passed).toBe(true)
  expect(a.check().findings.every(f=>f.lesson===5)).toBe(true)
  expect(a.evidence()).toEqual([])
  expect(assessSegment(newSegment(5),a.state(),emptyChecks,{}).passed).toBe(false)
})

test('第 5 课复电后同值也过期，改变供电只需重读电气两处，副屏断电则三项都要重读',()=>{
  const a=practice(5)
  a.set('Bus1')
  a.set('Bus2')
  a.step(24)
  a.pick(170,'mfd')
  a.answer()
  a.pick(366,'mfd','oil')
  a.answer('压力在绿色区','oil')
  for (const row of [604,680]) a.pick(row,'mfd','power')
  a.answer('发电机供电，主电池充电','power')
  a.set('Alt',0)
  a.set('Alt')
  expect(a.check().findings.filter(f=>!f.ok)).toMatchObject([{topic:'power',detail:expect.stringContaining('过期')}])
  a.pick(680,'mfd','power')
  expect(a.check().passed).toBe(false)
  a.pick(604,'mfd','power')
  a.answer('发电机供电，主电池充电','power')
  expect(a.check().passed).toBe(true)
  a.set('Bus2',0)
  a.set('Bus2')
  a.step(24)
  expect(a.check().findings.filter(f=>!f.ok && f.detail.includes('过期')).map(f=>f.topic)).toEqual(['engine','oil','power'])
})

test('第 4 课只从已学分段的兼容副本进入，保留原机况与检查记录',()=>{
  const data=progress(), point=data.starts[4]!
  point.p.controls.Dim=.33
  const start=segmentStart(data,4)!
  expect(start).toEqual(point)
  start.p.controls.Dim=.7
  start.checks.tested=false
  expect(point.p.controls.Dim).toBe(.33)
  expect(point.checks.tested).toBe(true)
  expect(segmentStart({...data,completed:3},4)).toBeUndefined()
  expect(segmentStart({...data,starts:{}},4)).toBeUndefined()
  for (const controls of [{PttL:1},{Key:4},{BrakeR:1},{Bus2:1},{Standby:0},{Beacon:0},{Bat:0},{FuelPump:1}]) {
    const p={...point.p,controls:{...point.p.controls,...controls}}
    expect(segmentStart({...data,starts:{4:{...point,p}}},4)).toBeUndefined()
  }
  for (const p of [initialPanel('cold'),initialPanel('shutdown'),{...point.p,pfdTicks:1},{...point.p,rpm:120}])
    expect(segmentStart({...data,starts:{4:{...point,p}}},4)).toBeUndefined()
  expect(segmentStart({...data,starts:{4:{...point,checks:emptyChecks}}},4)).toBeUndefined()
})

test('不用隐藏确认或第 5 课双屏，点错仪表、选错答案都能在核对前重选',()=>{
  const a=practice()
  a.prime()
  a.start()
  a.pick(366)
  a.answer()
  expect(a.check().findings.find(f=>f.topic)?.detail).toContain('仪表不对')
  a.pick(170)
  a.answer('仅带转')
  expect(a.check().findings.find(f=>f.topic)?.detail).toContain('结论与读数不符')
  a.answer()
  a.pick(281)
  expect(a.evidence().map(p=>p.value)).toEqual(['3.6 GPH','2.8 GPH'])
  expect(a.check().passed).toBe(true)
  expect(a.check().findings.every(f=>f.lesson===4)).toBe(true)
})

test('零流量、预注不足、黑屏或运转后的读数均不能代替本次有效预注点读',()=>{
  const a=practice()
  a.set('FuelPump')
  a.pick(281)
  a.set('Mixture')
  a.step(readyPrime-1)
  a.pick(281)
  a.step(1)
  a.pick(281,'mfd')
  a.set('Key',4)
  a.pick(281)
  a.release()
  a.set('FuelPump',0)
  a.pick(281)
  a.start()
  a.pick(281)
  a.pick(170)
  a.answer()
  expect(a.check().findings.filter(f=>!f.ok)).toMatchObject([{detail:expect.stringContaining('FFLOW')}])
})

test('点火后补开 BCN 不改写准备情况，停稳后重新预注并点火可纠正',()=>{
  const a=practice()
  a.set('Beacon',0)
  a.prime()
  a.start()
  a.set('Beacon')
  a.pick(170)
  a.answer()
  expect(a.check().findings.filter(f=>!f.ok)).toMatchObject([{detail:expect.stringContaining('BCN')}])
  a.set('Mixture',0)
  a.step(50)
  a.prime()
  a.start()
  expect(a.check().passed).toBe(false)
  a.pick(170)
  a.answer()
  expect(a.check().passed).toBe(true)
})

test('本轮从未点读 FFLOW 时只提示补读',()=>{
  const a=practice()
  a.prime(false)
  expect(a.check().findings.find(f=>f.title==='冷车预注')?.detail).toBe('缺少预注时的读数。下次在预注结束前点读 FFLOW。')
})

test('带转、短暂点火和余转均不算持续运转，预注用尽后下一次必须重新点读',()=>{
  const a=practice()
  a.ignite()
  a.pick(170)
  a.answer('仅带转')
  expect(a.state().engine).toBe('cranking')
  expect(a.check().passed).toBe(false)
  a.release()
  a.step(30)
  a.prime()
  a.ignite()
  a.release()
  a.pick(170)
  a.answer()
  expect(a.state().engine).toBe('firing')
  expect(a.check().passed).toBe(false)
  a.step(41)
  expect(a.state().engine).toBe('coasting')
  expect(a.check().passed).toBe(false)
  a.step(30)
  a.prime(false)
  a.start()
  a.pick(170)
  a.answer()
  expect(a.evidence().map(p=>p.value)).toEqual(['3.6 GPH'])
  expect(a.check().findings.filter(f=>!f.ok)).toMatchObject([
    {title:'冷车预注',detail:'这些读数不能代替本次预注时的 FFLOW。下次在预注结束前点读 FFLOW。'}
  ])
})

test('点火后继续带转或重新预注，缺少有效记录不能说从未点火',()=>{
  const a=practice()
  a.prime()
  a.ignite()
  expect(a.state().engine).toBe('firing')
  a.step(50)
  expect(a.state().engine).toBe('cranking')
  a.release()
  a.step(30)
  const missing=()=>a.check().findings.filter(f=>!f.ok).map(f=>f.detail)
  expect(missing()).not.toContainEqual(expect.stringMatching(/未完成预注|未记录到点火/))
  a.prime()
  expect(missing()[0]).toContain('点火准备')
  expect(a.check().passed).toBe(false)
})

test('失焦回位后即使稳定也缺主动松匙证据，重按运转中的 START 不能补记',()=>{
  const a=practice()
  a.prime()
  a.ignite()
  a.send({type:'RELEASE',cause:'interruption'})
  a.set('Mixture')
  a.step(90)
  a.set('Key',4)
  a.release()
  a.pick(170)
  a.answer()
  expect(readings(a.state()).steady).toBe(true)
  expect(a.check().findings.filter(f=>!f.ok)).toMatchObject([
    {title:'松开钥匙',detail:expect.stringMatching(/中断时自动回位.*运转后.*无法补记.*点火后亲手松匙/)}
  ])
})

test('曾主动松匙也不能替代最后一次 START 的中断回位',()=>{
  const a=practice()
  a.prime()
  a.start()
  a.set('Key',4)
  a.send({type:'RELEASE',cause:'interruption'})
  a.pick(170)
  a.answer()
  expect(a.check().findings.filter(f=>!f.ok)).toMatchObject([
    {title:'松开钥匙',detail:expect.stringMatching(/中断时自动回位.*运转后.*无法补记.*点火后亲手松匙/)}
  ])
})

test('按住 START 的稳定转速、断电前的同值读数都需要松匙后重新点读',()=>{
  const a=practice()
  a.prime()
  a.ignite()
  a.set('Mixture')
  a.step(90)
  a.pick(170)
  a.answer()
  expect(a.check().passed).toBe(false)
  a.release()
  expect(a.check().passed).toBe(false)
  a.pick(170)
  a.answer()
  expect(a.check().passed).toBe(true)
  a.set('Standby',0)
  a.set('Bat',0)
  a.set('Alt')
  a.step(30)
  expect(a.check().findings.find(f=>f.topic)?.detail).toContain('过期')
})

test('继承的点火检查和当前机况不能替代本轮操作',()=>{
  const p=initialPanel('shutdown')
  const answer={picks:[capture(p,'mfd',170,0)],choice:'持续运转'}
  const result=assessSegment(newSegment(4),p,{tested:true,primed:true,startReady:true},{engine:answer})
  expect(result.findings.filter(f=>!f.ok).map(f=>f.title)).toEqual(['冷车预注','点火准备','松开钥匙'])
})
