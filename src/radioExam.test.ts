import { createActor } from 'xstate'
import { expect, test } from 'vitest'
import { panel, type Control } from './panel'
import { recorder } from './session'
import { assessRadio, radioPanel, radioTransition, readRadio, type RadioRound } from './radioExam'

function paper(id:RadioRound['paper']) {
  const actor=createActor(panel,{input:'powered'}).start()
  const tape=recorder(actor)
  tape.reset('powered',radioPanel(id))
  let round:RadioRound={paper:id}
  tape.listen((at,a,b,input)=>{round=radioTransition(round,a,b,at,input)})
  const p=()=>actor.getSnapshot().context
  const set=(id:Control,value=1)=>tape.send({type:'SET',id,value})
  const tune=(type:'COM'|'NAV',action:'push'|'inner'|'swap',steps=1)=>tape.send({type,action,steps,screen:'display'})
  const key=(...keys:number[])=>keys.forEach(key=>tape.send({type:'XPDR',key}))
  const read=(row:number,screen:'display'|'mfd'='display')=>{round=readRadio(round,p(),screen,row,tape.elapsed())}
  const choose=(choice:string)=>{round={...round,choice}}
  const issues=()=>assessRadio(round,p(),tape.elapsed()).issues
  const reboot=()=>{set('Bus2',0);set('Bus2');tape.step(25)}
  return {p,set,tune,key,read,choose,tape,issues,reboot}
}

test.each(['comA','comB'] as const)('%s 换到天气、双台接收、发话台正确且实际松开才通过',id=>{
  const {p,tape,set,tune,issues,reboot}=paper(id)
  expect(issues().length).toBeGreaterThan(0)
  const a=id==='comA'
  if (a) tune('COM','push')
  set('COM',120825)
  tune('COM','swap')
  set(a?'Listen2':'Listen1')
  const talk=()=>{set('PttL');set('PttL',0)}
  set(a?'Mic2':'Mic1')
  talk()
  set(a?'Mic1':'Mic2')
  expect(issues().map(i=>i.target)).toContain('ptt')
  set('PttL')
  expect(issues().length).toBeGreaterThan(0)
  tape.send({type:'RELEASE',cause:'interruption'})
  expect(issues().map(i=>i.target)).toContain('ptt')
  set('PttL')
  set('PttL',0)
  expect(issues()).toEqual([])
  set(a?'Listen2':'Listen1',0)
  set(a?'Listen2':'Listen1')
  expect(issues().length).toBeGreaterThan(0)
  talk()
  expect(issues()).toEqual([])
  reboot()
  talk()
  expect(issues().length).toBeGreaterThan(0)
  tune('COM','swap')
  tune('COM','swap')
  talk()
  expect(issues()).toEqual([])
  set('COM',120825)
  tune('COM','swap')
  expect(p().com.selected).toBe(a?2:1)
  expect(issues().length).toBeGreaterThan(0)
  tape.replay()
  tape.step(tape.duration())
  expect(issues().length).toBeGreaterThan(0)
})

test.each(['navA','navB'] as const)('%s 识别音开关、真实换频和该行有效读数缺一不可，可改答',id=>{
  const {tape,set,tune,read,choose,issues,reboot}=paper(id)
  const a=id==='navA',row=a?6:9,station=a?'EDU':'无台标'
  if (!a) tune('NAV','push')
  set('NAV',a?11225:11220)
  tune('NAV','swap')
  set(a?'NavListen1':'NavListen2')
  read(row)
  choose(station)
  expect(issues().length).toBeGreaterThan(0)
  tape.send({type:'NAV',action:'id',steps:1,screen:'display'})
  read(row-1)
  choose(station)
  expect(issues().length).toBeGreaterThan(0)
  read(row,'mfd')
  choose('LAB')
  expect(issues().length).toBeGreaterThan(0)
  choose(station)
  expect(issues()).toEqual([])
  reboot()
  read(row)
  choose(station)
  expect(issues().length).toBeGreaterThan(0)
  tune('NAV','swap')
  tune('NAV','swap')
  read(row)
  choose(station)
  expect(issues()).toEqual([])
})

test.each(['xpdrA','xpdrB'] as const)('%s 编辑、旧读数、错屏、重启都不能替代主屏有效读回',id=>{
  const {key,tape,read,issues,reboot}=paper(id)
  const a=id==='xpdrA'
  key(8,a?5:4,8,...(a?[1,5,3]:[4,7,2]))
  read(11)
  expect(issues().length).toBeGreaterThan(0)
  key(a?2:5)
  if (a) tape.step(50)
  expect(issues().length).toBeGreaterThan(0)
  read(11,'mfd')
  expect(issues().length).toBeGreaterThan(0)
  read(11)
  expect(issues()).toEqual([])
  if (a) key(8)
  key(3,a?5:4)
  expect(issues().length).toBeGreaterThan(0)
  read(11)
  expect(issues()).toEqual([])
  key(8,1)
  expect(issues().length).toBeGreaterThan(0)
  reboot()
  read(11)
  expect(issues().length).toBeGreaterThan(0)
})

test('编辑时读旧码再 Back 不能当作读回，失电恢复后也需重设代码',()=>{
  const {key,tape,read,reboot,issues}=paper('xpdrA')
  key(8,5,8,1,5,3,2)
  tape.step(50)
  key(8,8,5)
  read(11)
  key(11)
  expect(issues().map(i=>i.target)).toContain('read')
  read(11)
  expect(issues()).toEqual([])
  reboot()
  key(8,5)
  read(11)
  expect(issues().map(i=>i.target)).toContain('code')
  key(8,1,5,3,2)
  tape.step(50)
  read(11)
  expect(issues()).toEqual([])
})

test('PTT 只按不放，失焦或请求交卷触发的自动释放不能补齐证据',()=>{
  const {tape,set,tune,issues}=paper('comA')
  tune('COM','push')
  set('COM',120825)
  tune('COM','swap')
  set('Listen2')
  set('PttL')
  tape.release()
  expect(issues().map(i=>i.target)).toContain('ptt')
})

test('补练不能用断电或改变预设条件蒙混',()=>{
  for (const [id,drill] of [['comA','ptt'],['navB','station'],['xpdrB','read'],['xpdrA','mode']] as const) {
    const p=radioPanel(id,drill)
    p.controls.Bus2=0
    expect(assessRadio({paper:id,drill},p,10).issues.map(i=>i.target)).toContain(drill)
  }
})

test('NAV 在音量为零时选取的读数，不能在恢复音量后直接提交',()=>{
  const {set,tune,tape,read,choose,issues}=paper('navA')
  tune('NAV','inner')
  tune('NAV','swap')
  set('NavListen1')
  tape.send({type:'NAV',action:'id',steps:1,screen:'display'})
  set('NAVVolume',0)
  read(6)
  choose('EDU')
  set('NAVVolume',.5)
  expect(issues().map(i=>i.target)).toContain('station')
  read(6)
  choose('EDU')
  expect(issues()).toEqual([])
})

test.each(['navA','navB'] as const)('%s 台标补练无需另选调谐行，按面板监听和 VOL/ID 即可判读',id=>{
  const p=radioPanel(id,'station')
  const actor=createActor(panel,{input:'powered'}).start()
  actor.send({type:'RESTORE',state:p})
  const a=id==='navA'
  actor.send({type:'SET',id:a?'NavListen1':'NavListen2',value:1})
  actor.send({type:'NAV',action:'id',steps:1,screen:'display'})
  const after=actor.getSnapshot().context
  const round=readRadio({paper:id,drill:'station'},after,'display',a?6:9,2)
  expect(assessRadio({...round,choice:a?'EDU':'无台标'},after,3).issues.map(i=>i.target)).not.toContain('station')
})

test('中止一个 PTT 不释放另一个座位或其他按住的控件',()=>{
  const {p,set,tape}=paper('comA')
  set('BrakeL')
  set('PttR')
  tape.send({type:'RELEASE',id:'PttL'})
  expect(p().controls).toMatchObject({BrakeL:1,PttR:1})
  tape.send({type:'RELEASE',id:'PttR'})
  expect(p().controls).toMatchObject({BrakeL:1,PttR:0})
})

test('应答机复盘按误读时刻排在交卷才发现的漏项前，不能把未操作说成先错',()=>{
  const p=radioPanel('xpdrA')
  const r=assessRadio(readRadio({paper:'xpdrA'},p,'mfd',11,2),p,30)
  expect(r.issues.map(i=>i.at)).toEqual([2,30,30])
})
