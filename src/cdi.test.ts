import { createActor } from 'xstate'
import { expect, test } from 'vitest'
import { groundRead, groundStep, groundTransition, type GroundRound } from './ground'
import { instrumentData } from './Instruments'
import { panel, readings, type Control } from './panel'
import { recorder } from './session'
import { pfdKey } from './transponder'
import { appendMoment } from './timeline'

function cockpit(scene:'cdi'|'cdi-alt'='cdi') {
  const actor=createActor(panel,{input:scene}).start()
  const p=()=>actor.getSnapshot().context
  const session=recorder(actor)
  let round:GroundRound={scene,picks:[]}
  session.listen((_,before,after,input)=>{round=groundTransition(round,before,after,input)})
  return {
    p,session,data:()=>instrumentData(p()),step:()=>groundStep(round,p()),picks:()=>round.picks,
    set:(id:Control,value:number)=>session.send({type:'SET',id,value}),
    key:(key=6)=>session.send(pfdKey(p().altimeter.menu ?? p().xpdr.page,key)),
    nav:(action:'swap'|'push'|'inner'|'id')=>session.send({type:'NAV',action,screen:'display',steps:1}),
    center:()=>session.send({type:'CRS',screen:'display'}),
    read:(row:number,screen:'display'|'mfd'='display')=>{round=groundRead(round,p(),screen,row,session.elapsed())}
  }
}

test('监听、ID、选行和调谐不切源，CDI 选择 VOR 时移动青框，GPS 无航段',()=>{
  const {p,data,key,nav,center,set}=cockpit()
  expect(readings(p()).nav1.volume).toBeGreaterThan(0)
  expect(data()).toMatchObject({navSource:2,navTuning:2,cdi:{source:'VOR2',feedback:'NO SIG',deviation:null}})
  nav('push')
  nav('id')
  nav('inner')
  set('NavListen1',0)
  center()
  expect(data()).toMatchObject({navSource:2,navTuning:1,course:'350°',cdi:{direction:null}})
  key()
  center()
  set('Course',30)
  expect(data()).toMatchObject({navSource:0,cdi:{source:'GPS',feedback:'NO LEG',deviation:null}})
  nav('push')
  const gps=p()
  key()
  expect(appendMoment([],1,gps,p(),pfdKey('home',6))[0].detail).toContain('VOR1')
  expect(data()).toMatchObject({navSource:1,navTuning:1,course:'350°',cdi:{station:'LAB',deviation:8}})
  expect(p().controls).toMatchObject({NavLight:0,NavListen1:0,Mic1:1})
  key()
  expect(data()).toMatchObject({navSource:2,navTuning:2})
})

test('第六键按所在页操作，失电和自检期间不能按压归中或重用读数',()=>{
  const {key,set,center,session,data,read,picks}=cockpit('cdi-alt')
  key(4); key(9); key()
  expect(data()).toMatchObject({unit:'IN',navSource:1})
  key(11); key(11); key(8); key(8); key()
  expect(data()).toMatchObject({draft:'5',navSource:1})
  key(11); key(11)
  read(18); read(19); key(); read(18)
  expect(picks()).toHaveLength(3)
  set('Bus2',0)
  center()
  expect(data()).toMatchObject({pfd:'backup',mfd:'off',course:'010°',cdi:{deviation:null,direction:null}})
  expect(picks()).toHaveLength(0)
  set('Bus2',1)
  center()
  expect(data().course).toBe('010°')
  session.step(24)
  center()
  expect(data()).toMatchObject({course:'002°',cdi:{feedback:'TO CTR'}})
  set('Bat',0)
  key()
  set('Course',12)
  expect(data()).toMatchObject({pfd:'off',navSource:2,course:'002°',cdi:{deviation:null}})
})

test.each([
  [358,'TO',0,'TO CTR'],[2,'TO',-4,'TO L'],[354,'TO',4,'TO R'],
  [348,'TO',10,'TO R'],[340,'TO',18,'TO R MAX'],[11,'TO',-13,'TO L MAX'],
  [178,'FROM',0,'FROM CTR'],[174,'FROM',-4,'FROM L'],[182,'FROM',4,'FROM R'],
  [88,null,-90,'L MAX'],[268,null,90,'R MAX']
] as const)('LAB 航道 %i° 按所选航道区分向背台、左右与越界',(course,direction,deviation,feedback)=>{
  const {data,key,set}=cockpit()
  key(); key()
  set('Course',course)
  expect(data().cdi).toMatchObject({source:'VOR1',station:'LAB',bearing:358,direction,deviation,feedback})
})

test('必须读当前来源和反馈，错屏、遮挡、按错顺序、手调居中与失台不能通过',()=>{
  const {key,read,step,picks,nav,center,set}=cockpit()
  read(19); read(18,'mfd')
  key(11); read(18)
  expect(picks()).toHaveLength(0)
  key(11)
  read(18); read(19)
  key(); read(18); read(19)
  expect(picks()).toHaveLength(2)
  key(); read(18)
  center(); read(19)
  expect(picks()).toHaveLength(3)
  set('Course',354); read(19)
  set('Course',358); read(19)
  expect(step().complete).not.toBe(true)
  set('Course',354); read(19); center(); read(19)
  expect(step().complete).toBe(true)
  expect(picks().at(-1)?.value).toContain('TO CTR')
  set('Course',355)
  expect(step().complete).not.toBe(true)
  nav('swap')
  center()
  nav('swap')
  read(19)
  expect(picks()).toHaveLength(2)
  expect(step().row).toBe(18)
  read(18); key(); key(); key()
  expect(picks()).toHaveLength(2)
})

test('备用显示与地图区分，回放复现 CDI、航道和归中，暂停不接收操作',()=>{
  const {p,read,set,key,session,data,picks}=cockpit('cdi-alt')
  set('Backup',1)
  read(18,'mfd'); read(19,'mfd')
  expect(picks()).toHaveLength(2)
  session.step(2)
  key()
  session.step(2)
  session.send({type:'CRS',screen:'mfd'})
  const final=p()
  session.replay()
  expect(data().navSource).toBe(1)
  session.step(2)
  expect(data()).toMatchObject({navSource:2,course:'010°'})
  session.step(2)
  expect(p()).toEqual(final)
  expect(data().cdi.feedback).toBe('TO CTR')
  session.freeze()
  key()
  expect(data().navSource).toBe(2)
})

test('先行碰到目标角不能代替有效来源下转动，误换频能按提示恢复',()=>{
  const {step,picks,read,key,set,nav,center,session}=cockpit()
  set('Course',354)
  read(18); read(19)
  key(); key(); read(18)
  read(19)
  expect(picks()).toHaveLength(3)
  expect(step().target?.mark).toBe('CRS')
  set('Course',353); set('Course',354)
  read(19)
  nav('id')
  set('NAVVolume',0)
  set('NavListen1',0)
  center()
  read(19)
  expect(step().complete).toBe(true)
  nav('swap')
  expect(step().complete).not.toBe(true)
  expect(step().help).toContain('VOL')
  session.step(20)
  expect(step().target?.mark).toBe('NAV ↔')
  nav('swap')
  expect(step().row).toBe(18)
})
