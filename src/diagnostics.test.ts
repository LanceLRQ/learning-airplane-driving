import { expect, test } from 'vitest'
import { Vector3 } from 'three'
import { captureNavigation } from './assessment'
import { radioCell } from './guide'
import { createActor } from 'xstate'
import { panel, diagnosticPanel, readings } from './panel'
import { recorder, type Input } from './session'
import { diagnosticRoute, type DiagnosticId } from './courseRoutes'
import { diagnosticIds, diagnosticPhase, diagnosticRead, diagnosticTransition, newDiagnostic } from './diagnostics'

test('按现象排查',()=>{
  expect(diagnosticIds().length).toBe(8)
})

function open(id:DiagnosticId) {
  const actor=createActor(panel,{input:'powered'}).start()
  const aircraft=recorder(actor)
  const {start,state}=diagnosticPanel(id)
  aircraft.reset(start,state)
  let round=newDiagnostic(id)
  aircraft.listen((_,before,after)=>{round=diagnosticTransition(round,before,after)})
  const current=()=>actor.getSnapshot().context
  const read=(...targets:(number|'Bus2'|'Bat'|'Listen2')[])=>{
    for (const target of targets)
      round=diagnosticRead(round,current(),target,id.startsWith('mfd')?'mfd':'display',aircraft.elapsed())
  }
  const send=(input:Input)=>aircraft.send(input)
  return {current,read,send,step:aircraft.step,phase:()=>diagnosticPhase(round,current())}
}

test('逐题书签只认稳定标识，不携带成绩',()=>{
  expect(new Set(diagnosticIds()).size).toBe(8)
  for (const id of diagnosticIds()) expect(diagnosticRoute('#/cockpit/diagnostics/'+id)).toBe(id)
  expect(diagnosticRoute('#/cockpit/diagnostics/com2-b?passed=true')).toBeUndefined()
})

test('黑屏开关、屏面都要取证，开对后等到有效读数，断电重来',()=>{
  const {read,send,step,phase}=open('mfd-a')
  read('Bat','Bus2',0)
  expect(phase()).toBe('correct')
  send({type:'SET',id:'Bus2',value:1})
  read(604)
  expect(phase()).toBe('wait')
  step(40)
  read(0,170)
  expect(phase()).toBe('read')
  read(604)
  expect(phase()).toBe('done')
  send({type:'SET',id:'Bus2',value:0})
  expect(phase()).toBe('check')
})

test('自检文字以外的空白无效，错过不能事后补读或用断电冒充',()=>{
  const {read,send,step,phase}=open('mfd-b')
  read(0,'Bus2')
  step(100)
  read(37,604)
  expect(phase()).toBe('missed')
  send({type:'SET',id:'Bus2',value:0})
  send({type:'SET',id:'Bus2',value:1})
  read(37,'Bus2')
  step(100)
  read(604)
  expect(phase()).toBe('missed')
})

test('先点自检，正常开机后仍可补核未改变的开关，再读电压',()=>{
  const {read,step,phase}=open('mfd-b')
  read(37)
  step(100)
  read('Bus2')
  expect(phase()).toBe('read')
  read(604)
  expect(phase()).toBe('done')
})

test('只改没查不算，恢复初始条件后重查，复读不得复用交换前的值',()=>{
  const {read,send,phase}=open('com2-a')
  const swap=()=>send({type:'COM',action:'swap',steps:1,screen:'display'})
  read(4,4)
  swap()
  read(3,13)
  expect(phase()).toBe('retry')
  swap()
  read('Listen2',4)
  swap()
  read(3,3)
  expect(phase()).toBe('read')
  read(13)
  expect(phase()).toBe('done')
  send({type:'SET',id:'Listen2',value:0})
  send({type:'SET',id:'Listen2',value:1})
  expect(phase()).toBe('read')
})

test('即使已有 RX 也得核监听开关，音量为零不能过，调错 COM1 可恢复',()=>{
  const {read,send,current,phase}=open('com2-b')
  read(13,3,3)
  expect(readings(current()).audio.rx2).toBe(true)
  expect(phase()).toBe('check')
  read('Listen2')
  send({type:'SET',id:'Listen2',value:1})
  read(3,13)
  expect(phase()).toBe('read')
  send({type:'SET',id:'COMVolume',value:0})
  read('Listen2')
  expect(phase()).toBe('correct')
  send({type:'SET',id:'COMVolume',value:.4})
  send({type:'COM',action:'push',steps:1,screen:'display'})
  send({type:'COM',action:'inner',steps:1,screen:'display'})
  read(3,'Listen2')
  expect(phase()).toBe('correct')
  send({type:'COM',action:'inner',steps:-1,screen:'display'})
  read('Listen2',3)
  expect(phase()).toBe('done')
})

test.each(['route-a','route-b'] as const)('%s 不能拿白色 GPS 预位代替生效',id=>{
  const {read,send,phase,current}=open(id)
  expect(current().navSource).toBe(id==='route-a'?1:0)
  read(18,30,20)
  if (id==='route-a') for(let i=0;i<2;i++) send({type:'PFD',key:6})
  send({type:'TRACK',dots:1.5})
  send({type:'AFCS',key:'NAV',screen:'display'})
  read(18,36,30,31)
  expect(phase()).toBe('correct')
  send({type:'TRACK',dots:.5})
  read(31,30,18)
  expect(phase()).toBe('done')
  send({type:'DISC'})
  expect(phase()).toBe('correct')
})

test.each(['altitude-a','altitude-b'] as const)('%s 预选与保持不是爬降，改回参考后必须重新读',id=>{
  const {read,send,phase,current}=open(id)
  const up=id==='altitude-a'
  expect(current().afcs?.vertical).toBe(up?'PIT':'ALT')
  read(32,16,33)
  expect(phase()).toBe('correct')
  const adjust=(increase:boolean)=>send({type:'AFCS',key:increase?'NOSE +':'NOSE −',screen:'mfd'})
  send({type:'AFCS',key:'VS',screen:'display'})
  read(16,32,33)
  expect(phase()).toBe('correct')
  for(let i=0;i<3;i++) adjust(up)
  read(16,32,33)
  expect(phase()).toBe('done')
  adjust(!up)
  adjust(up)
  read(33)
  expect(phase()).toBe('read')
  read(32,16)
  expect(phase()).toBe('done')
  send({type:'SET',id:'Altitude',value:4500})
  send({type:'SET',id:'Altitude',value:4000})
  expect(phase()).toBe('read')
})

test.each(['altitude-a','altitude-b'] as const)('%s 动力方向错误或指示已越过目标时不能确认爬降',id=>{
  const {read,send,phase,step}=open(id)
  const up=id==='altitude-a'
  read(16,32,33)
  send({type:'SET',id:'Throttle',value:up?.7:.9})
  send({type:'AFCS',key:'VS',screen:'display'})
  for(let i=0;i<3;i++) send({type:'AFCS',key:up?'NOSE +':'NOSE −',screen:'display'})
  step(47)
  read(16,32,33)
  expect(phase()).toBe('correct')
  send({type:'SET',id:'Baro',value:up?3050:2900})
  send({type:'SET',id:'Throttle',value:up?.9:.7})
  read(16,32,33)
  expect(phase()).toBe('correct')
  send({type:'SET',id:'Baro',value:2992})
  read(16,32,33)
  expect(phase()).toBe('done')
})

test('已核对初始模式，切回 HDG 再 NAV，只能沿用初查，复读必须重来',()=>{
  const {read,send,phase}=open('route-b')
  read(30,20,18)
  send({type:'AFCS',key:'NAV',screen:'display'})
  read(31,30)
  send({type:'AFCS',key:'HDG',screen:'display'})
  send({type:'AFCS',key:'NAV',screen:'display'})
  read(18)
  expect(phase()).toBe('read')
  read(31,30)
  expect(phase()).toBe('done')
})

test('下降中短暂选择 4100 ft 会开始截获，调回 4000 ft 不会自动恢复 VS',()=>{
  const {read,send,step,phase,current}=open('altitude-b')
  read(32,16)
  send({type:'AFCS',key:'VS',screen:'display'})
  for(let i=0;i<3;i++) send({type:'AFCS',key:'NOSE −',screen:'mfd'})
  read(16,32,33)
  expect(phase()).toBe('done')
  send({type:'SET',id:'Altitude',value:4100})
  step(6)
  expect(current().afcs?.vertical).toBe('ALTS')
  send({type:'SET',id:'Altitude',value:4000})
  expect(current().afcs?.vertical).toBe('PIT')
  read(33,16,32)
  expect(phase()).toBe('correct')
})

test('已完成的 VS 复读可回看，正常截获后标为历史，未复读不自动通过',()=>{
  for (const complete of [true,false]) {
    const {read,send,step,phase,current}=open('altitude-b')
    read(32,16)
    send({type:'AFCS',key:'VS',screen:'display'})
    for(let i=0;i<3;i++) send({type:'AFCS',key:'NOSE −',screen:'display'})
    read(16,32)
    if (complete) read(33)
    step(600)
    expect(current().afcs?.vertical).toBe('ALT')
    expect(phase()).toBe(complete?'done':'correct')
    send({type:'DISC'})
    expect(phase()).not.toBe('done')
  }
})

test('无电右屏的原电台窗口仍是黑屏，自检必须命中字样',()=>{
  const point=(x:number,y:number)=>new Vector3(.346+(x-512)*.211/1024,(384-y)*.158/768-.1,-.619)
  expect(radioCell(point(763,52),'mfd',true,diagnosticPanel('mfd-a').state)).toBe(0)
  const boot=diagnosticPanel('mfd-b').state
  expect(radioCell(point(512,309),'mfd',true,boot)).toBe(0)
  expect(radioCell(point(512,406),'mfd',true,boot)).toBe(37)
})

test.each(['com2-a','com2-b'] as const)('%s 切换调谐台不改 MIC 1，COM1 静音后须恢复并复读',id=>{
  const {read,send,current,phase}=open(id)
  read('Listen2',id==='com2-a'?4:3)
  if (id==='com2-a') send({type:'COM',action:'swap',steps:1,screen:'display'})
  else send({type:'SET',id:'Listen2',value:1})
  read(3)
  send({type:'COM',action:'push',steps:1,screen:'mfd'})
  expect(current().com.selected).toBe(1)
  expect(readings(current()).audio.mic).toBe(1)
  send({type:'SET',id:'COMVolume',value:0})
  expect(readings(current()).audio.source).toBe(2)
  read(3,'Listen2')
  expect(phase()).toBe('correct')
  send({type:'SET',id:'COMVolume',value:.01})
  read('Listen2')
  expect(phase()).toBe('read')
  read(3)
  expect(phase()).toBe('done')
  send({type:'SET',id:'COMVolume',value:0})
  expect(phase()).toBe('correct')
})

test.each(['route-a','route-b'] as const)('%s 右屏顶栏实绘航段可取证，原航电考核仍限左屏',id=>{
  const p=diagnosticPanel(id).state
  expect(captureNavigation(p,'mfd',20,0)).toBeUndefined()
  const read=()=>diagnosticRead(newDiagnostic(id),p,20,'mfd',0).before
  expect(read()).toMatchObject([{target:20,screen:'mfd',value:expect.stringContaining('SIMA → SIMC')}])
  p.controls.Bus2=0
  expect(readings(p).mfd).toBe('off')
  expect(read()).toEqual([])
})

test('导航排查题在断 BUS 2 后须恢复初始条件并重新初查',()=>{
  const {read,send,step,phase}=open('route-b')
  read(20,18,30)
  expect(phase()).toBe('correct')
  send({type:'SET',id:'Bus2',value:0})
  send({type:'SET',id:'Bus2',value:1});step(30)
  send({type:'AFCS',screen:'display',key:'AP'})
  send({type:'AFCS',screen:'display',key:'HDG'})
  expect(phase()).toBe('check')
})

test('BUS 2 保持 ON 时失去主电源，右屏排查的初查和复读都需重做',()=>{
  const {read,send,step,phase}=open('mfd-a')
  read('Bat','Bus2',0)
  send({type:'SET',id:'Bus2',value:1})
  step(40)
  read(604)
  expect(phase()).toBe('done')
  send({type:'SET',id:'Bat',value:0})
  send({type:'SET',id:'Bat',value:1})
  step(40)
  read(604)
  expect(phase()).toBe('retry')
  send({type:'SET',id:'Bus2',value:0})
  expect(phase()).toBe('check')
})
