import { createActor } from 'xstate'
import { expect, test } from 'vitest'
import { instrumentData } from './Instruments'
import { groundRead, groundStep, groundTransition, type GroundRound } from './ground'
import { comPair, panel, readings, type Control, type FmsInput, type MfdScene } from './panel'
import { recorder } from './session'
import { appendMoment, type Moment } from './timeline'

function cockpit(scene:MfdScene='map') {
  const actor=createActor(panel,{input:scene}).start()
  const tape=recorder(actor)
  let round:GroundRound={scene,picks:[]},log:Moment[]=[]
  tape.listen((at,before,after,input)=>{
    round=groundTransition(round,before,after,input)
    log=appendMoment(log,at,before,after,input)
  })
  const p=()=>actor.getSnapshot().context
  const f=(action:FmsInput['action'],steps=1,screen:FmsInput['screen']='mfd')=>tape.send({type:'FMS',screen,action,steps})
  const set=(id:Control,value:number)=>tape.send({type:'SET',id,value})
  const read=(row:number)=>{round=groundRead(round,p(),'mfd',row,tape.elapsed())}
  const com=()=>[...comPair(p(),1),...comPair(p(),2)]
  const open=()=>{f('outer');f('push');f('inner',scene==='map-alt'?2:1);f('freq');f('ent')}
  return {f,p,tape,set,read,com,open,page:()=>p().mfdPage,step:()=>groundStep(round,p()),log:()=>log,round:()=>round}
}

test('右屏与地图先取消 COM1 现用，再核对 COM2 待用，缩放、平移、回中和简图各需有效动作',()=>{
  const {f,page,open,com,set,read,step,round,p,log,tape}=cockpit()
  open()
  f('inner',-1)
  expect(page()).toMatchObject({page:'airports',airport:1,load:0})
  f('clr')
  expect(page().load).toBeNull()
  expect(com()).toEqual([118300,121700,123450,119800])
  f('ent');f('outer',2)
  expect(com()).toEqual([118300,121700,123450,119800])
  f('ent')
  expect(com()).toEqual([118300,121700,123450,120825])
  expect(p().com.selected).toBe(1)
  expect(readings(p()).audio.mic).toBe(1)
  expect(log().at(-1)?.title).toContain('SIMB 装入 COM2 待用')
  set('Backup',1);f('ent');set('Backup',0)
  set('COMVolume',.2)
  read(3)
  expect(round().picks).toHaveLength(0)
  read(4)
  expect(round().picks[0].value).toBe('120.825')
  f('home')
  expect(page().page).toBe('map')
  f('panX');f('pointer');f('pointer')
  expect(step().complete).toBeFalsy()
  set('Range',3)
  expect(instrumentData(p()).range).toBe(10)
  f('pointer');f('pointer')
  expect(step().complete).toBeFalsy()
  f('pointer');tape.step(2);f('panX',2);f('panY',-1)
  expect(page().pointer).toEqual({x:4,y:-2})
  expect(step().title).toContain('回中')
  tape.step(2)
  f('pointer')
  expect(page().pointer).toBeNull()
  expect(step().complete).toBeFalsy()
  f('menu');f('clr')
  expect(step().complete).toBeFalsy()
  f('menu');f('ent')
  expect(page().detail).toBe(3)
  expect(step().complete).toBe(true)
  const count=log().length
  tape.replay();tape.step(2)
  expect(page().pointer).toEqual({x:4,y:-2})
  tape.step(2)
  expect(log()).toHaveLength(count)
  expect(step().complete).toBe(true)
  set('Bus2',0)
  expect(round().picks).toHaveLength(0)
  expect(step().complete).toBeFalsy()
})

test.each([
  [-1,[120825,121700,123450,119800]],
  [0,[118300,120825,123450,119800]],
  [1,[118300,121700,120825,119800]],
  [2,[118300,121700,123450,120825]]
] as const)('大旋钮进频率栏，目的格偏移 %i 只修改指定格，不干扰左屏查频', (offset,want)=>{
  const {f,com,page,p}=cockpit()
  f('nrst',1,'display');f('outer',3,'display')
  f('outer');f('inner')
  expect(page().page).toBe('intersections')
  f('inner',-1);f('push');f('inner');f('outer')
  f('ent');f('inner',offset);f('ent')
  expect(com()).toEqual(want)
  expect(p().nearest.list?.cell).toBe(3)
})

test('B 组用 MENU 选 SIMC 频率，编辑取消、无电、自检和音量遮挡都不能留下装载或读回',()=>{
  const {f,com,page,set,tape,read,step,round}=cockpit('map-alt')
  f('outer');f('apt');f('inner',2);f('freq');f('clr')
  expect(page().cursor).toBeNull()
  set('Bus2',0);f('ent');set('Bus2',1);f('ent')
  expect(com()).toEqual([124850,120600,123450,121850])
  tape.step(24);f('ent')
  expect(page().page).toBe('map')
  f('outer');f('apt');f('inner',2);f('menu');f('outer');f('ent')
  expect(page().cursor).toBe('freq')
  tape.send({type:'COM',action:'push',steps:1,screen:'mfd'})
  f('ent')
  expect(com()).toEqual([124850,120600,123450,120825])
  set('COMVolume',.3);read(4)
  expect(round().picks).toHaveLength(0)
  tape.step(20);read(4)
  expect(round().picks).toHaveLength(1)
  set('COM',120850);set('COM',120825);read(4)
  expect(round().picks).toHaveLength(0)
  f('home');set('Range',3);f('pointer');f('panY');f('pointer');f('detail')
  expect(step().complete).toBeFalsy()
})

test('左屏同频、误改现用、错误发话台不能冒充右屏查表，重做后恢复',()=>{
  const {f,open,set,tape,read,round,step}=cockpit()
  tape.send({type:'COM',action:'push',screen:'display',steps:1})
  f('nrst',1,'display');f('inner',3,'display');f('ent',1,'display')
  read(4)
  expect(round().picks).toHaveLength(0)
  open();f('inner');f('ent')
  expect(step().title).toContain('还原')
  set('COM',123450)
  tape.send({type:'COM',action:'swap',screen:'mfd',steps:1})
  f('home');open();f('inner',2);f('ent')
  set('Mic2',1);read(4)
  expect(round().picks).toHaveLength(0)
  set('Mic1',1);read(4)
  expect(round().picks).toHaveLength(1)
})

test('单独启动确认须在右屏按 ENT，备份恢复后完成；断电后自检、重新确认',()=>{
  const {p,f,step,set,tape}=cockpit('map-start')
  f('ent',1,'display');f('home')
  expect(instrumentData(p()).mfd).toBe('startup')
  f('ent')
  expect(instrumentData(p()).mfd).toBe('map')
  expect(step().complete).toBeFalsy()
  set('Backup',1)
  expect(instrumentData(p())).toMatchObject({mfd:'backup',pfd:'backup'})
  set('Backup',0)
  expect(step().complete).toBe(true)
  set('Bus2',0);set('Bus2',1)
  expect(instrumentData(p()).mfd).toBe('boot')
  tape.step(24)
  expect(instrumentData(p()).mfd).toBe('startup')
  expect(step().complete).toBeFalsy()
})

test('只按开关、平移后用 CLR、预先改图层或点中邻键都不能替代实际地图动作',()=>{
  const {f,open,read,set,step,page}=cockpit()
  f('detail')
  open();f('inner',2);f('ent');read(4)
  set('Range',3);f('detail');f('pointer')
  expect(page()).toMatchObject({page:'airports',pointer:null,detail:3})
  f('home');f('pointer');f('panX');f('pointer');f('detail')
  expect(step().title).toContain('缩放')
  set('Range',3);f('pointer');f('pointer');f('detail')
  expect(step().title).toContain('指针')
  f('pointer');f('panX');f('clr');f('detail')
  expect(step().title).toContain('指针')
  f('pointer');f('panX');f('pointer')
  expect(step().complete).toBeFalsy()
  f('detail')
  expect(step().complete).toBe(true)
})

test.each([[2],[1,1]])('整段或分步旋转外圈都只在 APT 和 FREQ 间切换，保留机场 %j',(...moves)=>{
  const {f,page,com}=cockpit()
  f('outer');f('push');f('ent')
  for (const step of moves) f('outer',step)
  expect(page()).toMatchObject({cursor:'freq',airport:1})
  f('outer',-1)
  expect(page()).toMatchObject({cursor:'apt',airport:1})
  f('outer');f('ent');f('inner',2);f('ent')
  expect(com()).toEqual([118300,121700,123450,120825])
})

test.each([['map',1,'SIMB'],['map-alt',2,'SIMC']] as const)('%s 的 MENU 先引导纠正机场，选对后再选频率窗口', (scene,index,id)=>{
  const {f,step,page,read,round,tape}=cockpit(scene)
  f('outer');f('menu')
  expect(step().target?.mark).toBe('ENT')
  expect(step().help).toContain('Select Airport Window')
  f('inner')
  expect(step().target?.mark).toBe('FMS')
  expect(step().help).toContain('向下')
  f('inner',-1);f('ent')
  expect(page().cursor).toBe('apt')
  expect(step().title).toContain(id)
  f('inner',index);f('menu')
  expect(step().target?.mark).toBe('FMS')
  expect(step().help).toContain('向上')
  f('outer')
  expect(step().target?.mark).toBe('ENT')
  expect(step().help).toContain('Select Frequency Window')
  f('ent')
  expect(page().cursor).toBe('freq')
  if (scene==='map-alt') tape.send({type:'COM',action:'push',steps:1,screen:'mfd'})
  f('ent')
  if (scene==='map') {f('inner',2);f('ent')}
  read(4)
  expect(round().picks[0].value).toBe('120.825')
})

test.each([
  ['map',118300,121700,119800,1,-5],
  ['map-alt',124850,120600,121850,0,-9]
] as const)('%s 误装 COM1 待用后先还原再从右屏重装，全程保留现用台和 MIC 1', (scene,active,spare,standby2,coarse,fine)=>{
  const {open,f,p,tape,step,read,round,com,set}=cockpit(scene)
  open();f('ent')
  expect(com()).toEqual([active,120825,123450,standby2])
  const select=()=>tape.send({type:'COM',action:'push',steps:1,screen:'mfd'})
  if (scene==='map-alt') {select();f('ent');select()}
  else {f('ent');f('inner',2);f('ent')}
  read(4)
  expect(round().picks).toHaveLength(0)
  expect(step().title).toContain('还原 COM1')
  expect(step().help).toContain((spare/1000).toFixed(3))
  expect(step().help).toContain('重新装入 COM2')
  if (coarse) tape.send({type:'COM',screen:'mfd',action:'outer',steps:coarse})
  tape.send({type:'COM',screen:'mfd',action:'inner',steps:fine})
  expect(com()).toEqual([active,spare,123450,120825])
  expect(readings(p()).audio.mic).toBe(1)
  if (scene==='map-alt') select()
  expect(step().target?.mark).toBe('ENT')
  f('ent')
  if (scene==='map') {f('inner',2);f('ent')}
  read(4)
  expect(round().picks[0].value).toBe('120.825')
  f('home');set('Range',3);f('pointer');f('panX');f('pointer');f('detail')
  expect(step().complete).toBe(true)
})

test('直接装载样例按 ENT 只改选中台的待用栏，选错台须恢复并从列表重装',()=>{
  const {open,f,p,com,tape,set,read,round,step}=cockpit('map-alt')
  open()
  expect(com()).toEqual([124850,120825,123450,121850])
  expect(step().title).toContain('还原 COM1')
  set('COM',120600)
  tape.send({type:'COM',screen:'mfd',action:'push',steps:1})
  f('ent')
  expect(p().mfdPage.load).toBeNull()
  expect(com()).toEqual([124850,120600,123450,120825])
  read(4)
  expect(round().picks[0]?.value).toBe('120.825')
})
