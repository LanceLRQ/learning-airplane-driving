import { expect, test } from 'vitest'
import { createActor } from 'xstate'
import { diagnosticReturn, observationRoute } from './courseRoutes'
import { beginObservation, type ObservationId } from './diagnosticPractice'
import { diagnosticPanel, panel, readings } from './panel'
import { recorder } from './session'

function open(id:ObservationId) {
  const session=recorder(createActor(panel,{input:'powered'}).start())
  const {start,state}=diagnosticPanel(id)
  session.reset(start,state)
  const run=beginObservation(session,id)
  const swap=()=>session.send({type:'COM',action:'swap',steps:1,screen:'display'})
  const set=(id:'Bat'|'Bus2'|'Listen2'|'COMVolume'|'Mic2'|'Backup',value:number)=>session.send({type:'SET',id,value})
  return {session,run,swap,set,read:run.point}
}

test('临时排查只允许两种现象，刷新回原现象，不接受组别或试卷参数',()=>{
  for (const topic of ['com2','mfd']) {
    const hash='#/cockpit/observe/'+topic
    expect(observationRoute(hash)).toBe(topic)
    expect(diagnosticReturn(hash)).toBe('#/courses/integrated/'+topic)
    expect(observationRoute(hash+'-a')).toBeUndefined()
    expect(observationRoute(hash+'?passed=true')).toBeUndefined()
  }
  expect(observationRoute('#/cockpit/observe/route')).toBeUndefined()
})

for(const id of ['com2-a','com2-b'] as const) {
  test(id+' 两栏与相邻灯都可读，只有确认初查、按现场纠正并复读才通过',()=>{
    const {run,read,set,swap,session}=open(id)
    read(1);read(2);read(3);read(4);read('Mic1')
    expect(run.initial.size).toBe(5)
    expect(run.message).toBe('')
    run.toggleInitial()
    expect(run.message).toContain('初查记录不足')
    expect(run.checked).toBe(false)
    read('Listen2')
    run.toggleInitial()
    expect(run.checked).toBe(true)
    if(id==='com2-a') swap()
    else set('Listen2',1)
    read(3);read(id==='com2-a'?13:'Listen2')
    expect(run.result).toBeUndefined()
    run.check()
    expect(run.result?.issue).toBe('')
    const before=session.state(), length=run.frames.length
    swap();run.guide();run.toggleInitial();read(4);session.step(80)
    expect(session.state()).toBe(before)
    expect(run.frames).toHaveLength(length)
    expect(run.guided).toBe(false)
  })

  test(id+' 同样执行换频，只有待用起点可以完成',()=>{
    const {run,read,swap}=open(id)
    read(3);read(4);read('Listen2')
    run.toggleInitial()
    swap()
    read(3);read('Listen2')
    run.check()
    expect(!run.result?.issue).toBe(id==='com2-a')
  })
}

test('核对后初查仍显示取证时的灭灯，后续点读的亮灯只作复读和回看',()=>{
  for(const reopen of [false,true]) {
    const {run,read,set}=open('com2-b')
    read(3);read('Listen2')
    if (reopen) run.toggleInitial()
    set('Listen2',1)
    if (reopen) run.toggleInitial()
    read('Listen2')
    expect(run.initial.get('Listen2')).toBe('COM 2 监听 亮')
    run.toggleInitial()
    read(3);read('Listen2')
    run.check()
    expect(run.result?.issue).toBe('')
    expect(run.initial.get('Listen2')).toBe('COM 2 监听 灭')
    expect(run.final.get('Listen2')).toBe('COM 2 监听 亮')
    expect(run.frames.some(f=>f.title==='初查' && f.detail==='COM 2 监听 亮')).toBe(true)
  }
})

test('COM2 已接收但未监听，错换后可自行改回；监听灯和 RX 分开核对',()=>{
  for(const fixed of [true,false]) {
    const {run,read,set,swap}=open('com2-b')
    read(3);read('Listen2');run.toggleInitial()
    swap();swap();set('Listen2',1)
    read(3);read(13)
    if (fixed) read('Listen2')
    run.check()
    expect(run.result?.issue).toBe(fixed?'':'COM 2 监听灯缺少纠正后的有效复读。')
    if (fixed) expect(run.result?.correction).toContain('从现用换走')
    expect(run.frames.map(m=>m.title)).toContain('COM2 交换频率')
  }
})

test('备份显示下仍能收听，复盘应区分未恢复双屏与未监听',()=>{
  const {run,read,set,session}=open('com2-b')
  read(3);read('Listen2');run.toggleInitial()
  set('Listen2',1);set('Backup',1)
  read(3);read('Listen2')
  expect(readings(session.state()).audio.source).toBe(2)
  run.check()
  expect(run.result?.issue).toContain('备份显示')
})

test('未结束初查前不能提前留下复读，改动音量或发话台后旧读数无效',()=>{
  for (const changed of ['COMVolume','Mic2','提前复读'] as const) {
    const {run,read,set,swap}=open('com2-a')
    read(4);read('Listen2')
    if (changed!=='提前复读') run.toggleInitial()
    swap();read(3);read(13)
    if (changed==='提前复读') run.toggleInitial()
    else if(changed==='COMVolume') {
      set('COMVolume',0)
      set('COMVolume',.6)
    } else set('Mic2',1)
    run.check()
    expect(run.result?.issue).toBeTruthy()
  }
})

for(const id of ['mfd-a','mfd-b'] as const) {
  test(id+' 右屏和开关完成初查，纠正或等待后在右屏取证',()=>{
    const {run,read,set,session}=open(id)
    read(id==='mfd-a'?0:37,'mfd')
    if (id==='mfd-b') session.step(30)
    read('Bat');read('Bus2');run.toggleInitial()
    expect(run.checked).toBe(true)
    if (id==='mfd-a') set('Bus2',1)
    session.step(30)
    read(604,'mfd')
    run.check()
    expect(run.result?.summary).toContain('24.5')
    expect(run.result?.issue).toBe('')
  })

  test(id+' 同样不调整开关，只有自检起点可以通过',()=>{
    const {run,read,session}=open(id)
    read(0,'mfd');read(37,'mfd');read('Bat');read('Bus2')
    run.toggleInitial()
    session.step(40);read(604,'mfd');run.check()
    expect(!run.result?.issue).toBe(id==='mfd-b')
  })
}

test('错过自检不能事后补读或断电再造。求助保留现场，关闭后仍算求助',()=>{
  const {run,read,session,set}=open('mfd-b')
  read(0,'mfd')
  session.step(30)
  expect(readings(session.state()).mfd).toBe('on')
  const p=session.state()
  run.guide()
  expect(run.message).toContain('未取得当时读数')
  expect(session.state()).toBe(p)
  run.guide()
  expect(run.guided).toBe(true)
  expect(run.hint).toBe(false)
  set('Bus2',0);set('Bus2',1)
  read(37,'mfd');read('Bus2');run.toggleInitial()
  session.step(30);read(604,'mfd');run.check()
  expect(run.result?.issue).toContain('自检')
})

test('黑屏起点中途再断电，恢复后可以重新初查和复读',()=>{
  const {run,read,session,set}=open('mfd-a')
  const start=()=>{read(0,'mfd');read('Bat');read('Bus2');run.toggleInitial()}
  start();set('Bus2',1);session.step(30);read(604,'mfd')
  set('Bus2',0);run.toggleInitial()
  expect(run.final.size).toBe(0)
  start();set('Bus2',1);session.step(30);read(604,'mfd')
  run.check()
  expect(run.result?.issue).toBe('')
})

test('COM2 音量遮住待用时只记录可见 VOL，核对后才指出缺失栏位',()=>{
  const {run,read,set}=open('com2-a')
  set('COMVolume',.5)
  read(4);read('Listen2')
  expect(run.initial.get(4)).toBe('COM2 VOL 50%')
  expect(run.message).toBe('')
  run.check()
  expect(run.result?.issue).toContain('COM2 待用频率')
})
