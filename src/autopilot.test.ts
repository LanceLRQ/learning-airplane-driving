import { Mesh, Vector3 } from 'three'
import { expect, test } from 'vitest'
import { createActor } from 'xstate'
import { groundRead, groundStep, groundTransition, type GroundRound } from './ground'
import { radioCell } from './guide'
import { instrumentData } from './Instruments'
import { initialPanel, panel, readings } from './panel'
import { afcsKey } from './parts'
import { recorder } from './session'

test('指引与接通有独立样本',()=>{
  const a=initialPanel("pilot"), b=initialPanel("pilot-alt")
  expect(a.afcs).toMatchObject({fd:true,ap:false})
  expect(b.afcs).toMatchObject({fd:true,ap:true})
  expect(initialPanel("powered").afcs).toBeNull()
})

test('两框共享指引和接通，AP 接通时 FD 不能单独关闭',()=>{
  const actor=createActor(panel,{input:'pilot'}).start()
  const state=()=>actor.getSnapshot().context.afcs
  actor.send({type:'AFCS',screen:'display',key:'FD'})
  expect(state()).toMatchObject({fd:false,ap:false})
  actor.send({type:'AFCS',screen:'mfd',key:'AP'})
  expect(state()).toMatchObject({fd:true,ap:true})
  actor.send({type:'AFCS',screen:'display',key:'FD'})
  expect(state()).toMatchObject({fd:true,ap:true})
  actor.send({type:'AFCS',screen:'display',key:'AP'})
  expect(state()).toMatchObject({fd:true,ap:false})
  actor.send({type:'RESET',input:'powered'})
  actor.send({type:'AFCS',screen:'display',key:'AP'})
  expect(state()).toBeNull()
})

test('无电与自检中的屏框不接收 AP，左框仍可独立工作',()=>{
  const actor=createActor(panel,{input:'pilot'}).start()
  const ap=()=>actor.getSnapshot().context.afcs?.ap
  actor.send({type:'SET',id:'Bus2',value:0})
  actor.send({type:'AFCS',screen:'mfd',key:'AP'})
  expect(ap()).toBe(false)
  actor.send({type:'SET',id:'Bus2',value:1})
  actor.send({type:'AFCS',screen:'mfd',key:'AP'})
  expect(ap()).toBe(false)
  actor.send({type:'AFCS',screen:'display',key:'AP'})
  expect(ap()).toBe(true)
  actor.send({type:'TICK',ticks:24})
  actor.send({type:'AFCS',screen:'mfd',key:'AP'})
  expect(ap()).toBe(false)
})

test('同拍操作可回放，重置清空记录',()=>{
  const actor=createActor(panel,{input:'powered'}).start()
  const s=recorder(actor)
  s.reset('pilot')
  s.listen(()=>{})
  s.step(10)
  s.send({type:'AFCS',screen:'display',key:'FD'})
  s.send({type:'AFCS',screen:'mfd',key:'AP'})
  expect(s.recorded()).toBe(true)
  s.replay()
  s.step(9)
  expect(actor.getSnapshot().context.afcs).toMatchObject({fd:true,ap:false})
  s.step(1)
  expect(actor.getSnapshot().context.afcs).toMatchObject({fd:true,ap:true})
  s.reset('cold')
  expect(s.recorded()).toBe(false)
  expect(actor.getSnapshot().context.afcs).toBeNull()
})

test('固定巡航有空速、航向与双表高度，FD 关闭后保留巡航读数',()=>{
  const actor=createActor(panel,{input:'pilot'}).start()
  const data=()=>instrumentData(actor.getSnapshot().context)
  expect(data()).toMatchObject({pfd:'primary',mfd:'map',indicated:3500,standbyAltitude:3500,actualHeading:90,ias:105,
    modes:{lateral:'ROL',ap:'',vertical:'PIT',armed:'ALTS'}})
  expect(readings(actor.getSnapshot().context).steady).toBe(true)
  actor.send({type:'AFCS',screen:'display',key:'FD'})
  expect(data()).toMatchObject({modes:null,ias:105})
  actor.send({type:'AFCS',screen:'display',key:'AP'})
  expect(data().modes).toMatchObject({ap:'AP',lateral:'ROL',vertical:'PIT'})
  actor.send({type:'SET',id:'Heading',value:45})
  actor.send({type:'HDG'})
  expect(data().heading).toBe('090°')
  actor.send({type:'RESET',input:'powered'})
  expect(data()).toMatchObject({modes:null,ias:0,indicated:500})
})

test('模式栏和 GPS 分开，白色 ALTS 或指引杆不能代替生效模式',()=>{
  const p=initialPanel('pilot')
  const hit=(x:number,y:number)=>radioCell(new Vector3((x-512)*.211/1024,(384-y)*.158/768-.1,-.62),'display',false,p)
  expect(hit(440,48)).toBe(20)
  expect(hit(896,105)).toBe(16)
  expect(hit(350,95)).toBe(30)
  expect(hit(484,95)).toBe(31)
  expect(hit(584,95)).toBe(32)
  expect(hit(670,95)).not.toBe(32)
  expect(hit(484,300)).not.toBe(31)
})

test.each(['pilot','pilot-alt'] as const)('%s 要有三栏读回、FD 独立开关与 AP 切换，错误可恢复',scene=>{
  const actor=createActor(panel,{input:scene}).start()
  const p=()=>actor.getSnapshot().context
  let round:GroundRound={scene,picks:[]}
  const read=(row:number)=>{round=groundRead(round,p(),'display',row,0)}
  const press=(key:'AP'|'FD'|'DISC')=>{
    const before=p(),event=key==='DISC'?{type:'DISC'} as const:{type:'AFCS',key,screen:'display'} as const
    actor.send(event)
    round=groundTransition(round,before,p(),event)
  }
  read(20)
  expect(round.picks).toHaveLength(0)
  expect(round.message).toBeTruthy()
  const hit=(x:number,y:number)=>radioCell(new Vector3((x-512)*.211/1024,(384-y)*.158/768-.1,-.62),'display',false,p())
  const headings=[hit(240,544),hit(484,437)]
  expect(headings).toEqual([34,35])
  headings.forEach(read)
  expect(round.picks).toHaveLength(0)
  read(31)
  expect(round.picks[0]?.value).toBe(scene==='pilot'?'空白':'AP')
  press('AP')
  expect(round.picks).toHaveLength(0)
  press('AP')
  if (scene==='pilot') press('DISC')
  read(32)
  read(32)
  read(33)
  expect(round.picks).toHaveLength(1)
  read(30)
  read(31)
  expect(round.picks).toHaveLength(3)
  if (scene==='pilot-alt') press('AP')
  press('FD')
  read(31)
  expect(round.picks).toHaveLength(3)
  press('FD')
  if (scene==='pilot') press('AP')
  else {
    read(31)
    expect(round.picks).toHaveLength(3)
    press('DISC')
  }
  read(30)
  read(35)
  read(34)
  expect(round.picks.map(pick=>pick.row)).toEqual([32,30,31,30])
  read(32)
  expect(groundStep(round,p()).complete).toBeFalsy()
  read(31)
  expect(round.picks.at(-1)?.value).toBe(scene==='pilot'?'AP':'空白')
  expect(groundStep(round,p()).complete).toBe(true)
  press('AP')
  expect(groundStep(round,p()).complete).toBeFalsy()
})

test('断电、自检及无 FD 时的空白不能证明 AP 状态',()=>{
  const actor=createActor(panel,{input:'pilot-alt'}).start()
  const p=()=>actor.getSnapshot().context
  const read=()=>groundRead({scene:'pilot-alt',picks:[]},p(),'display',31,0)
  actor.send({type:'SET',id:'Standby',value:0})
  actor.send({type:'SET',id:'Bat',value:0})
  expect(read().picks).toHaveLength(0)
  actor.send({type:'SET',id:'Bat',value:1})
  expect(read().picks).toHaveLength(0)
  actor.send({type:'TICK',ticks:24})
  expect(p().afcs).toMatchObject({fd:false,ap:false})
  expect(read().picks).toHaveLength(0)
})

test('键帽左右同组，缝隙、第二排和面板不触发 AP 或 FD',()=>{
  const obj=new Mesh()
  obj.name='Button'
  expect(afcsKey(obj,new Vector3(-.134,-.104,-.61))).toBe('AP')
  expect(afcsKey(obj,new Vector3(.227,-.104,-.61))).toBe('FD')
  expect(afcsKey(obj,new Vector3(-.126,-.104,-.61))).toBeUndefined()
  expect(afcsKey(obj,new Vector3(-.134,-.115,-.61))).toBe('HDG')
  obj.name='Plate'
  expect(afcsKey(obj,new Vector3(-.134,-.104,-.61))).toBeUndefined()
})

test('备份布局的模式栏跟随姿态仪，右屏不能代替左屏读回',()=>{
  const actor=createActor(panel,{input:'pilot-alt'}).start()
  actor.send({type:'SET',id:'Backup',value:1})
  const p=actor.getSnapshot().context
  const row=radioCell(new Vector3(.014,-.0405,-.62),'display',readings(p).backup,p)
  const round:GroundRound={scene:'pilot-alt',picks:[]}
  expect(groundRead(round,p,'mfd',row,2).picks).toHaveLength(0)
  expect(groundRead(round,p,'display',row,3).picks).toEqual([{row:31,at:3,label:'AP 栏',value:'AP',screen:'display'}])
})

test('只有 BUS 2 失电时暂停 AP 带练，左屏和第一电台仍可操作',()=>{
  const actor=createActor(panel,{input:'hold'}).start()
  const p=()=>actor.getSnapshot().context
  const round:GroundRound={scene:'hold',picks:[],headingSynced:true}
  actor.send({type:'SET',id:'Bus1',value:0})
  expect(p().afcs?.ap).toBe(true)
  actor.send({type:'AFCS',key:'HDG',screen:'display'})
  const before=p()
  const off={type:'SET',id:'Bus2',value:0} as const
  actor.send(off)
  const paused=groundTransition(round,before,p(),off)
  expect(groundStep(paused,p()).help).toContain('BUS 2')
  expect(paused.headingSynced).toBeFalsy()
  expect(p().afcs).toMatchObject({ap:false,fd:false,alert:undefined})
  const unpowered=p().afcs
  for (const screen of ['display','mfd'] as const)
    for (const key of ['AP','FD','HDG','ALT'] as const) actor.send({type:'AFCS',key,screen})
  actor.send({type:'DISC'})
  actor.send({type:'TICK',ticks:30})
  expect(p().afcs).toEqual(unpowered)
  expect(instrumentData(p())).toMatchObject({pfd:'backup',mfd:'off',modes:null})
  expect(groundRead(paused,p(),'display',31,0).picks).toEqual([])
  actor.send({type:'SET',id:'Heading',value:123})
  actor.send({type:'COM',screen:'display',action:'swap',steps:1})
  expect(p().controls.Heading).toBe(123)
  expect(p().com.active1).toBe(before.controls.COM)
  actor.send({type:'SET',id:'Bus2',value:1})
  actor.send({type:'TICK',ticks:30})
  expect(p().afcs?.ap).toBe(false)
  actor.send({type:'AFCS',screen:'mfd',key:'AP'})
  expect(p().afcs?.ap).toBe(true)
})

test('备用单供时拒绝模拟指引故障与航线截获条件',()=>{
  for (const scene of ['disconnect-alt','track'] as const) {
    const actor=createActor(panel,{input:scene}).start()
    actor.send({type:'SET',id:'Bat',value:0})
    const off=actor.getSnapshot().context
    expect(readings(off)).toMatchObject({pfd:'on',mfd:'off',amps:null,standbyAmps:-3})
    actor.send({type:'GUIDANCE',available:false})
    actor.send({type:'TRACK',dots:.5})
    expect(actor.getSnapshot().context.afcs).toEqual(off.afcs)
  }
})
