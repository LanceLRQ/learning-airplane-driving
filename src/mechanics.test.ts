import { readFileSync } from 'node:fs'
import { Mesh, MeshStandardMaterial, Vector3, type BufferGeometry } from 'three'
import { GLTFLoader } from 'three-stdlib'
import { expect, test } from 'vitest'
import { createActor } from 'xstate'
import { panel, type Command } from './panel'
import { parts, positionParts, keycaps, tuneKnobs, type RadioKnobs } from './parts'
import { mechanics } from './mechanics'
import { airbusMechanisms } from './airliners/a320/pose'
import { movement, rest } from './airliners/a320/cockpit'
import { initialPower as airbusPower } from './airliners/a320/power'
import { boeingMechanisms } from './airliners/737/pose'
import { initialPower as boeingPower } from './airliners/737/power'

const loader=new GLTFLoader().register(()=>({name:'Materials',loadMaterial:async()=>new MeshStandardMaterial()}))
const bytes=readFileSync(new URL('../public/c172/cockpit.glb',import.meta.url))
const {scene}=await loader.parseAsync(new Uint8Array(bytes).buffer,'')

test('拨杆和钥匙在当前帧换向，提前松手立即释放机型，环在每个中间帧垂下',()=>{
  const m=parts(scene.clone()),drive=mechanics()
  const actor=createActor(panel,{input:'cold'}).start()
  const sync=()=>positionParts(m,actor.getSnapshot().context,drive.move)
  drive.begin(0)
  sync()
  drive.begin(1)
  actor.send({type:'SET',id:'Beacon',value:1})
  actor.send({type:'SET',id:'Key',value:3})
  sync()
  drive.frame(48)
  expect(m.Beacon.rotation.x).toBeLessThan(0)
  expect(m.Beacon.rotation.x).toBeGreaterThan(-.65)
  expect(m.KeyRing.rotation.z+m.Key.rotation.z).toBe(0)
  drive.frame(300)
  actor.send({type:'SET',id:'Key',value:4})
  sync()
  drive.frame(36)
  const midway=m.Key.rotation.z
  expect(midway).toBeLessThan(-1.56)
  expect(midway).toBeGreaterThan(-2.08)
  actor.send({type:'RELEASE'})
  sync()
  expect(actor.getSnapshot().context.controls.Key).toBe(3)
  expect(m.Key.rotation.z).toBe(midway)
  drive.frame(32)
  expect(m.Key.rotation.z).toBeGreaterThan(midway)
  expect(m.KeyRing.rotation.z+m.Key.rotation.z).toBe(0)
  expect(drive.frame(320)).toBe(false)
  expect(m.Key.rotation.z).toBeCloseTo(-1.56)
})

test('驻车拉到行程末端才转动，松开先回转，航向跨零只走一个刻度',()=>{
  const m=parts(scene.clone()),drive=mechanics()
  const p=createActor(panel,{input:'powered'}).start().getSnapshot().context
  const set=(ParkBrake:number,Heading:number)=>positionParts(m,{...p,controls:{...p.controls,ParkBrake,Heading}},drive.move)
  drive.begin(0)
  set(0,359)
  drive.begin(1)
  const start=m.Heading.rotation.z
  set(1,0)
  drive.frame(70)
  expect(m.ParkBrake.position.z).toBeGreaterThan(-.605)
  expect(m.ParkBrake.rotation.z).toBe(0)
  expect(m.Heading.rotation.z-start).toBeLessThan(0)
  expect(m.Heading.rotation.z-start).toBeGreaterThan(-.24)
  drive.frame(130)
  expect(m.ParkBrake.position.z).toBeCloseTo(-.56)
  expect(m.ParkBrake.rotation.z).toBeGreaterThan(0)
  drive.frame(200)
  expect(m.Heading.rotation.z-start).toBeCloseTo(-.24)
  set(0,1)
  drive.frame(60)
  expect(m.ParkBrake.position.z).toBeCloseTo(-.56)
  expect(m.ParkBrake.rotation.z).toBeLessThan(Math.PI/2)
})

test('按钮触底后回到新锁止深度，连按不跳回起点，其他件刷新不重播',()=>{
  const drive=mechanics()
  let z=0
  const write=(value:number)=>{z=value}
  drive.begin(0)
  drive.begin(1)
  drive.move('bat',-.8,write,200,-2)
  drive.frame(80)
  expect(z).toBe(-2)
  drive.move('bat',-.8,write)
  drive.frame(55)
  expect(z).toBeGreaterThan(-2)
  expect(z).toBeLessThan(-.8)
  const held=z
  drive.move('bat',0,write,200,-2)
  expect(z).toBe(held)
  drive.frame(80)
  expect(z).toBe(-2)
  expect(drive.frame(120)).toBe(false)
  expect(z).toBe(0)
})

test('暂停、重置、撤销和回放时清除半途动作，退出后不补播，运行中可切换减少动态',()=>{
  for(const boundary of [undefined,0,1]){
    const drive=mechanics()
    let angle=0
    const set=(v:number)=>drive.move('lid',v,value=>{angle=value},200)
    drive.begin(0)
    drive.begin(2)
    set(1)
    drive.frame(50)
    expect(angle).toBeGreaterThan(0)
    expect(angle).toBeLessThan(1)
    drive.begin(boundary)
    expect(angle).toBe(1)
    set(.5)
    expect(angle).toBe(.5)
    drive.begin(3)
    if(boundary===undefined) {
      set(.75)
      expect(angle).toBe(.75)
      drive.begin(4)
    }
    set(0)
    expect(drive.frame(40)).toBe(true)
    expect(drive.frame(10,true)).toBe(false)
    expect(angle).toBe(0)
    drive.begin(5,true)
    set(1)
    expect(angle).toBe(1)
    expect(drive.frame(5)).toBe(false)
  }
})

test('G1000 合批键帽和铭牌只移动命中一枚，连按不累积误差也不污染缓存',()=>{
  const m=parts(scene.clone())
  const drive=mechanics()
  for(const mesh of [m.Button,m.AvionicsInk]) mesh.geometry=mesh.geometry.clone()
  drive.begin(0)
  drive.begin(1)
  const keycap=keycaps(m)
  const changed=(name:'Button'|'AvionicsInk')=>{
    const current=m[name].geometry.attributes.position
    const base=parts(scene)[name].geometry.attributes.position
    return Array.from({length:current.count},(_,i)=>i).filter(i=>current.getZ(i)!==base.getZ(i))
  }
  for(const point of [new Vector3(-.134,-.104,-.610),new Vector3(.465,-.156,-.61),new Vector3(.1805,-.017,-.61),new Vector3(-.092675,-.1867,-.61)]){
    const press=()=>keycap(point,drive.move)
    press()
    drive.frame(65)
    press()
    drive.frame(80)
    const moved=changed('Button')
    expect(moved).toHaveLength(48)
    expect(changed('AvionicsInk').length).toBeGreaterThan(0)
    expect(moved.every(i=>Math.abs(m.Button.geometry.attributes.position.getX(i)-point.x)<.007)).toBe(true)
    drive.frame(250)
    expect(changed('Button')).toHaveLength(0)
    expect(changed('AvionicsInk')).toHaveLength(0)
  }
})

async function load(plane:string){
  const bytes=readFileSync(new URL('../public/'+plane+'/cockpit.glb',import.meta.url))
  const {scene}=await loader.parseAsync(new Uint8Array(bytes).buffer,'')
  const meshes:Record<string,Mesh<BufferGeometry,MeshStandardMaterial>>={}
  scene.traverse(node=>{if(node instanceof Mesh) meshes[node.name]=node})
  return meshes
}

test('A320 顶板护盖绕固定铰链，推力手柄带断开钮，驻车提起旋转后落座',async()=>{
  const m=await load('a320'),drive=mechanics(),pose=airbusMechanisms(m)
  const state=airbusPower('available')
  drive.begin(0)
  pose({state,motion:rest},drive.move)
  const lid=m['idg-1Guard'],pin=lid.position.clone()
  drive.begin(1)
  pose({state,motion:movement(rest,'idg-1Guard','open')},drive.move)
  drive.frame(100)
  expect(lid.rotation.x).toBeLessThan(0)
  expect(lid.rotation.x).toBeGreaterThan(-1.81)
  expect(lid.position).toEqual(pin)
  drive.frame(200)
  expect(lid.rotation.x).toBe(-1.81)
  const thrust=m['thrust-1'],disc=m['disc-1'],origin=disc.getWorldPosition(new Vector3())
  pose({state,motion:movement(rest,'thrust-1','advance')},drive.move)
  drive.frame(100)
  expect(disc.getWorldPosition(new Vector3()).distanceTo(origin)).toBeGreaterThan(.01)
  expect(m['thrust-2'].rotation.x).toBe(0)
  drive.frame(220)
  expect(thrust.rotation.x).toBeCloseTo(-.355)
  const brake=m['park-brk'],z=brake.position.z
  pose({state,motion:movement(rest,'park-brk','right')},drive.move)
  drive.frame(70)
  expect(brake.position.z).toBeGreaterThan(z)
  expect(brake.rotation.z).toBeCloseTo(0)
  drive.frame(95)
  expect(brake.rotation.z).toBeLessThan(0)
  expect(brake.rotation.z).toBeGreaterThan(-Math.PI/2)
  drive.frame(250)
  expect(brake.rotation.z).toBeCloseTo(-Math.PI/2)
  expect(brake.position.z).toBe(z)
  const press={id:'bat-1'}
  const powered={state:{...state,bat1:true},press}
  pose(powered,drive.move)
  drive.frame(75)
  const bottom=m['bat-1'].position.z
  pose({...powered,state:{...powered.state}},drive.move)
  drive.frame(150)
  expect(m['bat-1'].position.z).toBeGreaterThan(bottom)
  expect(m['bat-1'].position.z).toBeCloseTo(.0032,5)
})

test('737 侧铰盖和顶铰盖分别绕 Y、X 轴，推力握把和驻车手柄到位，瞬时拨杆反向回中',async()=>{
  const m=await load('737'),drive=mechanics(),pose=boeingMechanisms(m)
  const state=boeingPower('available')
  drive.begin(0)
  pose({state,motion:{}},drive.move)
  const park=m['parking-brake'],z=park.position.z
  drive.begin(1)
  const motion={'bat-guard':1,'standby-power':1,'thrust-2':1,'parking-brake':1,'eng-start-1':-1}
  pose({state,motion,pulse:{node:'grd-pwr',sign:1}},drive.move)
  drive.frame(90)
  expect(m['bat-guard'].rotation.x).toBeLessThan(0)
  expect(m['bat-guard'].rotation.x).toBeGreaterThan(-1.76)
  expect(m['standby-power'].rotation.y).toBeLessThan(0)
  expect(m['standby-power'].rotation.x).toBe(0)
  expect(m['eng-start-1'].rotation.z).toBeGreaterThan(0)
  expect(m['thrust-2'].rotation.x).toBeGreaterThan(-.33)
  expect(m['thrust-2'].rotation.x).toBeLessThan(0)
  expect(park.position.z-z).toBeGreaterThan(0)
  const held=m['grd-pwr'].rotation.x
  expect(held).toBeGreaterThan(0)
  pose({state,motion,pulse:{node:'grd-pwr',sign:-1}},drive.move)
  expect(m['grd-pwr'].rotation.x).toBe(held)
  drive.frame(115)
  expect(m['grd-pwr'].rotation.x).toBeLessThan(0)
  drive.frame(320)
  expect(m['grd-pwr'].rotation.x).toBe(0)
  expect(m['eng-start-1'].rotation.z).toBeCloseTo(Math.PI/4)
  expect(park.position.z-z).toBeCloseTo(.026,5)
  expect(m['thrust-2'].rotation.x).toBe(-.33)
})

test('选择器跟随模型的刻线间隔，空客 EFIS 选择器和高度环保留限位',async()=>{
  for(const [node,min,max] of [
    ['efis',-Math.PI/4,3*Math.PI/4],['range',-3*Math.PI/5,2*Math.PI/5],
    ['eng-mode',-.92,.92],['adirs-1',-.84,.84],['xpdr-switch1',-.74,.74],['alt-step',-.52,.45]
  ] as const) {
    let pose=rest
    for(let i=0;i<10;i++) pose=movement(pose,node,'right')
    expect(pose.angle,node).toBeCloseTo(min,5)
    for(let i=0;i<10;i++) pose=movement(pose,node,'left')
    expect(pose.angle,node).toBeCloseTo(max,5)
  }
  const m=await load('737'),drive=mechanics(),pose=boeingMechanisms(m)
  const state=boeingPower('available')
  drive.begin(0)
  for(const [i,angle] of [0,-49,-94,-136,-187].entries()) {
    pose({state,motion:{'xpdr-mode':i,'irs-mode-1':Math.min(3,i)}},drive.move)
    expect(m['xpdr-mode'].rotation.z).toBeCloseTo(angle*Math.PI/180,5)
    expect(m['irs-mode-1'].rotation.z).toBeCloseTo([0,-46,-90,-135,-135][i]*Math.PI/180,5)
  }
})

test('初始未录入操作时按键仍可触底，供电和考核状态不必改变',()=>{
  const drive=mechanics()
  let depth=0
  drive.begin(0)
  drive.begin(0)
  drive.move('soft',0,z=>{depth=z},180,-.00085)
  drive.frame(72)
  expect(depth).toBe(-.00085)
  drive.begin(0)
  drive.frame(24)
  expect(depth).toBeLessThan(0)
  drive.frame(180)
  expect(depth).toBe(0)
})

test('COM 和 NAV 换频、选台不转旋钮，内外圈跨零和连续输入只转操作侧',()=>{
  const actor=createActor(panel,{input:'powered'}).start()
  const m=parts(scene.clone()),drive=mechanics()
  let knobs:RadioKnobs={}
  const send=(event:Command)=>{
    const before=actor.getSnapshot().context
    actor.send(event)
    const after=actor.getSnapshot().context
    knobs=tuneKnobs(knobs,event,before,after)
    positionParts(m,after,drive.move,knobs)
  }
  drive.begin(0)
  positionParts(m,actor.getSnapshot().context,drive.move,knobs)
  drive.begin(1)
  for(const type of ['COM','NAV'] as const){
    const angle=()=>[m[type].rotation.z,m[`${type}Inner`].rotation.z,m[`Mfd${type}`].rotation.z,m[`Mfd${type}Inner`].rotation.z]
    const initial=angle()
    for(const action of ['swap','push','push','swap'] as const){
      send({type,screen:'display',action,steps:1})
      expect(drive.frame(40),type+' '+action).toBe(false)
      expect(angle()).toEqual(initial)
    }
    const steps=type==='COM'?12:2
    send({type,screen:'mfd',action:'inner',steps})
    drive.frame(32)
    const midway=angle()
    expect(midway.slice(0,3)).toEqual(initial.slice(0,3))
    expect(midway[3]).toBeLessThan(initial[3])
    send({type,screen:'mfd',action:'inner',steps:1})
    expect(angle()).toEqual(midway)
    drive.frame(150)
    expect(angle()[3]-initial[3]).toBeCloseTo(-.24*(steps+1))
    send({type,screen:'display',action:'outer',steps:1})
    drive.frame(150)
    expect(angle()[0]-initial[0]).toBeCloseTo(-.24)
    expect(angle()[1]).toBe(initial[1])
    expect(angle()[2]).toBe(initial[2])
  }
  send({type:'SET',id:'COMVolume',value:.9,screen:'mfd'})
  drive.frame(150)
  const volume=m.MfdCOMVolume.rotation.z
  expect(m.COMVolume.rotation.z).not.toBe(volume)
  send({type:'COM',action:'push',steps:1,screen:'mfd'})
  expect(drive.frame(120)).toBe(false)
  expect(m.MfdCOMVolume.rotation.z).toBe(volume)
  const left=m.COMInner.rotation.z,right=m.MfdCOMInner.rotation.z
  send({type:'SET',id:'COM',value:119825})
  drive.frame(150)
  expect(m.COMInner.rotation.z-left).toBeCloseTo(-.24)
  expect(m.MfdCOMInner.rotation.z).toBe(right)
})

test('滑块跨过整兆赫边界只走相邻刻度，选台后调音量仍按手势方向转动',()=>{
  const actor=createActor(panel,{input:'powered'}).start()
  let knobs:RadioKnobs={}
  const send=(event:Command)=>{
    const before=actor.getSnapshot().context
    actor.send(event)
    knobs=tuneKnobs(knobs,event,before,actor.getSnapshot().context)
  }
  send({type:'SET',id:'COM',value:136975})
  const previous=knobs
  send({type:'SET',id:'COM',value:118000})
  expect(knobs.COM!-previous.COM!).toBe(1)
  expect(knobs.COMInner!-previous.COMInner!).toBe(1)
  send({type:'SET',id:'NAVVolume',value:.7})
  const first=knobs.NAVVolume!
  send({type:'NAV',action:'push',screen:'display',steps:1})
  send({type:'SET',id:'NAVVolume',value:.54})
  expect(knobs.NAVVolume!-first).toBeCloseTo(.02)
})
