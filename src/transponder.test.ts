import { expect, test } from 'vitest'
import { createActor } from 'xstate'
import { panel, readings } from './panel'
import { recorder } from './session'
import { groundRead, groundStep, groundTransition, type GroundRound } from './ground'

function cockpit() {
  const actor=createActor(panel,{input:'xpdr'}).start()
  const tape=recorder(actor)
  const p=()=>actor.getSnapshot().context
  const press=(...keys:number[])=>keys.forEach(key=>tape.send({type:'XPDR',key}))
  const bus=(value:number)=>tape.send({type:'SET',id:'Bus2',value})
  return {p,tape,press,bus,x:()=>p().xpdr}
}

test('从左数第 8 键两层，数字 0–7，BKSP 修改；半截 Back 保留有效码，四位等待 5 秒',()=>{
  const {x,press,tape}=cockpit()
  press(8,8,1,5)
  expect(x()).toMatchObject({page:'code',draft:'04'})
  const effective=[x().code]
  press(11)
  expect(x()).toMatchObject({page:'mode',draft:''})
  press(8,1,5,8,10,3,2,8)
  tape.step(49)
  expect(x().draft).toBe('0421')
  effective.push(x().code)
  tape.step(1)
  effective.push(x().code)
  expect(effective).toEqual(['1200','1200','0421'])
  expect(x().draft).toBe('')
})

test('相邻数字重置 10 秒时钟，待机禁止识别，ON 和 ALT 识别有效 18 秒',()=>{
  const {x,press,tape}=cockpit()
  press(9,8,8,1)
  tape.step(99)
  press(9,5)
  tape.step(99)
  expect(x()).toMatchObject({draft:'04',ident:0})
  tape.step(1)
  expect(x()).toMatchObject({code:'1200',draft:'',page:'home'})
  press(8,4,8,1,9)
  expect(x()).toMatchObject({mode:'ON',ident:0,page:'code',draft:'0'})
  press(11,9)
  expect(x()).toMatchObject({mode:'ON',ident:180,page:'home',draft:''})
  tape.step(179)
  expect(x().ident).toBe(1)
  tape.step(1)
  expect(x().ident).toBe(0)
  press(8,5,9)
  expect(x()).toMatchObject({mode:'ALT',ident:180,page:'home'})
  press(8,3,11,9)
  expect(x()).toMatchObject({mode:'STBY',ident:0,page:'home'})
})

test('断 BUS 2 或重开取消暂态；自检不能按软键；回放重现定时生效且不再次取证',()=>{
  const {x,p,press,bus,tape}=cockpit()
  press(8,5,9,8,8,1,5,3,2)
  bus(0)
  expect(readings(p()).xpdr).toBe(false)
  bus(1)
  press(8)
  tape.step(60)
  expect(x()).toMatchObject({ident:0,page:'home',code:'1200',draft:''})
  tape.reset('xpdr')
  let changes=0
  tape.listen(()=>changes++)
  press(8,8,1,5,3,2)
  tape.step(50)
  const count=changes
  tape.replay()
  tape.step(49)
  expect(x().code).toBe('1200')
  tape.step(1)
  expect(x().code).toBe('0421')
  expect(changes).toBe(count)
  tape.reset('xpdr')
  expect(x()).toMatchObject({code:'1200',mode:'STBY'})
})

test('带练纠错后以实际识别事件和主屏有效读数收尾，识别指示熄灭仍可读回',()=>{
  const {p,tape,press,bus}=cockpit()
  let round:GroundRound={scene:'xpdr',picks:[]}
  tape.listen((_,a,b)=>{round=groundTransition(round,a,b)})
  const hint=()=>groundStep(round,p())
  const read=(screen:'display'|'mfd')=>{round=groundRead(round,p(),screen,11,tape.elapsed())}
  expect(hint().target?.mark).toBe('XPDR')
  press(8,8,1,5,4)
  expect(hint().target?.mark).toBe('BKSP')
  press(10,3,2)
  tape.step(50)
  press(8,5,9)
  tape.step(200)
  read('mfd')
  expect(round.picks).toHaveLength(0)
  read('display')
  expect(round.picks[0].value).toContain('0421')
  bus(0)
  expect(round.picks).toHaveLength(0)
})

test('第四位立即生效的样例停在模式页，错码重输后直接选择 ALT',()=>{
  const {p,press,tape,x}=cockpit()
  tape.reset('xpdr-alt')
  let round:GroundRound={scene:'xpdr-alt',picks:[]}
  tape.listen((_,a,b,input)=>{round=groundTransition(round,a,b,input)})
  press(8,8,1,5,3,8)
  expect(x()).toMatchObject({code:'0427',page:'mode',draft:''})
  expect(groundStep(round,p()).target?.mark).toBe('Code')
  press(8,1,5,3,2)
  expect(groundStep(round,p()).target?.mark).toBe('ALT')
  press(5,9)
  round=groundRead(round,p(),'display',11,0)
  expect(groundStep(round,p()).complete).toBe(true)
})

test.each(['xpdr','xpdr-alt'] as const)('%s 复电后保留的代码必须重新登记，单选模式和 Ident 不构成证据',scene=>{
  const {p,tape,press,bus}=cockpit()
  tape.reset(scene)
  let round:GroundRound={scene,picks:[]}
  tape.listen((_,a,b,input)=>{round=groundTransition(round,a,b,input)})
  const read=()=>{round=groundRead(round,p(),'display',11,tape.elapsed())}
  function register() {
    press(8,8,1,5,3,2)
    if (scene==='xpdr') {tape.step(50);press(8)}
  }
  register();press(5,9);read()
  expect(groundStep(round,p()).complete).toBe(true)
  bus(0);bus(1);tape.step(24)
  press(8,5,9);read()
  expect(round.picks).toHaveLength(0)
  expect(groundStep(round,p()).target?.mark).toBe('XPDR')
  register();press(5,9);read()
  expect(groundStep(round,p()).complete).toBe(true)
})
