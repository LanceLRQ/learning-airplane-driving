import { readFileSync } from 'node:fs'
import { createActor } from 'xstate'
import { brakes, panel, initial } from './panel'
import { groups, items } from './catalog'
import { Group, Mesh, MeshStandardMaterial, Vector3 } from 'three'
import { GLTFLoader } from 'three-stdlib'
import { expect, test } from 'vitest'
import { controls, dimmerAngle, parts, names, pfdRightEdge, positionParts } from './parts'

test('必需部件缺失或重复时不能开始测试', () => {
  const g = new Group()
  expect(() => parts(g)).toThrow('Plate')
  for (const name of names) g.add(Object.assign(new Mesh(), { name }))
  expect(parts(g).Bat.name).toBe('Bat')
  g.add(Object.assign(new Mesh(), { name: 'Bat' }))
  expect(() => parts(g)).toThrow('Bat')
})

test('加载器给重名网格追加序号后，仍按 GLB 原名拒绝重复的 Bat', async () => {
  const bytes = readFileSync(new URL('../public/c172/cockpit.glb', import.meta.url))
  const loader = new GLTFLoader().register(({ json }) => {
    // 在内存中复制真实节点，跳过 Node 环境无法解码的贴图。
    const bat = json.nodes.find((node: { name: string }) => node.name === 'Bat')
    json.scenes[json.scene].nodes.push(json.nodes.length)
    json.nodes.push({ ...bat })
    return { name: 'DuplicateBat', loadMaterial: async () => new MeshStandardMaterial() }
  })
  const { scene } = await loader.parseAsync(new Uint8Array(bytes).buffer, '')
  expect(scene.getObjectByName('Bat')?.userData.name).toBe('Bat')
  expect(scene.getObjectByName('Bat_1')?.userData.name).toBe('Bat')
  expect(() => parts(scene)).toThrow('Bat')
})

const hit = (object: Mesh) => ({ object, pointerId: 1, clientX: 0, clientY: 0, shiftKey: false, button: 0 })

test('调光指示线在最小、中间和最大亮度对准刻度', () => {
  for (const [value, angle] of [[0, Math.PI - .58], [.5, Math.PI / 2], [1, .58]])
    expect(Math.PI / 2 + dimmerAngle(value)).toBeCloseTo(angle, 6)
})

async function setup(input:'cold'|'powered'='cold') {
  const bytes = readFileSync(new URL('../public/c172/cockpit.glb', import.meta.url))
  const loader = new GLTFLoader().register(() =>
    ({ name:'Materials', loadMaterial: async () => new MeshStandardMaterial() }))
  const root = (await loader.parseAsync(new Uint8Array(bytes).buffer, '')).scene
  const m = parts(root)
  const actor = createActor(panel, { input }).start()
  const state = () => actor.getSnapshot().context
  function sync() { positionParts(m,state()) }
  const c = controls(actor.send)
  function click(object: Mesh, shiftKey = false) {
    const e = { ...hit(object), shiftKey }
    c.down(e, state().controls)
    c.up(e)
    sync()
  }
  sync()
  return { m, c, state, click, sync }
}

test('共享的航电铭牌网格在主屏与音频板之间没有跨区三角面',async()=>{
  const {m}=await setup()
  const {index,attributes}=m.AvionicsInk.geometry
  const side=Array.from(index!.array,i=>attributes.position.getX(i)<pfdRightEdge)
  expect(new Set(side).size).toBe(2)
  expect(side.every((left,i)=>i%3===0 || side[i-1]===left)).toBe(true)
})

test('所有状态对应唯一一条中文控件记录', () => {
  expect(Object.keys(items).sort()).toEqual(Object.keys(initial).sort())
  expect(groups.flatMap(group => group.ids).sort()).toEqual(Object.keys(initial).sort())
})

test('按下松开需要同一指针和同一实体，相邻分片不能串动或重复触发', async () => {
  const { m, c, state } = await setup()
  const down = (mesh: Mesh) => c.down(hit(mesh),state().controls)
  for (const mesh of [m.Alt, m.Plate, m.Yoke]) {
    down(mesh)
    c.up({...hit(m.Bat), clientX:2})
  }
  c.down({...hit(m.Bat),button:2},state().controls)
  c.up(hit(m.Bat))
  expect(state().controls.Bat).toBe(0)
  down(m.Bat)
  c.down({...hit(m.Alt),pointerId:2},state().controls)
  c.cancel(2)
  c.up({...hit(m.Bat),pointerId:2})
  c.up(hit(m.Bat))
  c.up(hit(m.Bat))
  expect(state().controls.Bat).toBe(1)
  down(m.Alt)
  c.up({...hit(m.Alt),clientY:5})
  down(m.Alt)
  c.cancel()
  c.up(hit(m.Alt))
  expect(state().controls.Alt).toBe(0)
})

test('两片航电和七个拨杆各自往返两档，联锁动作更新模型', async () => {
  const { m, click } = await setup()
  for (const mesh of [m.Bus1,m.Bus2,m.Beacon,m.Landing,m.Taxi,m.NavLight,m.Strobe,m.FuelPump,m.Pitot]) {
    click(mesh)
    expect(mesh.rotation.x).toBe(mesh === m.Bus1 || mesh === m.Bus2 ? -.3 : -.65)
    click(mesh)
    expect(mesh.rotation.x).toBeCloseTo(0)
  }
  click(m.Alt)
  expect(m.Bat.rotation.x).toBe(-.3)
  click(m.Bat)
  expect(m.Alt.rotation.x).toBeCloseTo(0)
})

test('MASTER、BUS 上下端定向操作，中点切换，跨片拖动只驱动原片一次',async()=>{
  const {m,c,click,state}=await setup()
  for(const id of ['Alt','Bat','Bus1','Bus2'] as const) {
    const e=hit(m[id])
    for(const y of [1,1,-1,-1]) {
      const end={...e,point:new Vector3(0,m[id].position.y+y*.01,0)}
      c.down(end,state().controls)
      c.up(end)
      expect(state().controls[id]).toBe(Number(y>0))
    }
    click(m[id])
    expect(state().controls[id]).toBe(1)
    c.down(e,state().controls)
    for(const clientY of [17,20,22]) c.move({...hit(m.Bat),clientY})
    c.up(e)
    expect(state().controls[id]).toBe(0)
  }
  const events:unknown[]=[]
  const grip=controls(event=>events.push(event))
  grip.down(hit(m.Bus1),state().controls)
  for(const clientY of [-18,-24,-30]) grip.move({...hit(m.Bus2),clientY})
  grip.up(hit(m.Bus2))
  expect(events).toEqual([{type:'SET',id:'Bus1',value:1}])
})

test('黑红杆按住 Shift 精调，松手不补一步，越界取消保留有效位置',async()=>{
  const {m,c,state}=await setup()
  for(const id of ['Throttle','Mixture'] as const) {
    const e={...hit(m[id]),shiftKey:true}
    c.down(e,state().controls)
    c.move({...e,clientY:-70})
    expect(state().controls[id]).toBeCloseTo(.1)
    c.move({...e,clientY:-140})
    c.up(e)
    expect(state().controls[id]).toBeCloseTo(.2)
    c.down(e,state().controls)
    c.move({...e,clientY:35})
    c.cancel()
    c.up(e)
    expect(state().controls[id]).toBeCloseTo(.15)
  }
})

test('分层旋钮分别命中，拖过其他网格不误触，松手取消释放', async () => {
  const { m, c, state } = await setup()
  for (const [mesh, dy] of [[m.Dim,-56],[m.Course,-10],[m.CourseInner,-10],[m.MfdNAVInner,-10]] as const) {
    c.down(hit(mesh),state().controls)
    c.move({...hit(m.Bat), clientY:dy})
    c.cancel(1)
    c.move({...hit(mesh),clientY:120})
    c.up(hit(m.Bat))
  }
  const a = state().controls
  expect(a.Bat).toBe(0)
  expect(a.Dim).toBe(1)
  expect(a.Course).toBe(0)
  expect(a.Baro).toBe(2992)
  expect(a.NAV).toBe(11390)
  const powered=await setup('powered')
  powered.c.down(hit(powered.m.CourseInner),powered.state().controls)
  powered.c.move({...hit(powered.m.Bat),clientY:-10})
  powered.c.cancel(1)
  expect(powered.state().controls.Course).toBeGreaterThan(0)
  powered.c.down(hit(powered.m.Course),powered.state().controls)
  powered.c.move({...hit(powered.m.Bat),clientY:-10})
  powered.c.cancel(1)
  powered.c.move({...hit(powered.m.Course),clientY:120})
  expect(powered.state().controls.Baro).toBe(2993)
  powered.c.down(hit(powered.m.MfdNAVInner),powered.state().controls)
  powered.c.move({...hit(powered.m.Bat),clientY:-10})
  powered.c.cancel(1)
  powered.c.move({...hit(powered.m.MfdNAVInner),clientY:120})
  powered.c.up(hit(powered.m.Bat))
  expect(powered.state().controls.Bat).toBe(1)
  expect(powered.state().controls.NAV).toBe(11395)
})

const wheel=(deltaY:number,deltaMode=0)=>({deltaY,deltaMode,ctrlKey:false,metaKey:false})

test('左屏 COM 抓住哪一层就只调哪一层，交替滚动、拖动和松手不补档或换台',async()=>{
  const {m,c,click,state}=await setup('powered')
  const outer=hit(m.COM),inner=hit(m.COMInner)
  expect(c.wheel(wheel(-100))).toBe(false)
  click(m.COMInner)
  c.down(outer,state().controls)
  c.move({...inner,clientY:-9})
  expect(c.wheel(wheel(-100))).toBe(true)
  c.move({...inner,clientY:-10})
  expect(state().com.standby2).toBe(121800)
  c.move({...inner,clientY:-18})
  expect(state().com.standby2).toBe(122800)
  c.wheel(wheel(120))
  c.move(outer)
  c.up(outer)
  expect(state().com.standby2).toBe(119800)
  c.down(inner,state().controls)
  c.wheel(wheel(-3,1))
  c.up(inner)
  expect(state().com).toMatchObject({selected:2,active2:123450,standby2:119825})
  expect(state().controls.COM).toBe(121700)
  expect(c.wheel(wheel(100))).toBe(false)
})

test('触控板按方向累积且每次抓取重新计数，微滚和浏览器缩放后不触发短按',async()=>{
  const {m,c,state}=await setup('powered')
  const inner=hit(m.COMInner)
  c.down(inner,state().controls)
  expect(c.wheel({...wheel(100),ctrlKey:true})).toBe(false)
  expect(c.wheel({...wheel(100),metaKey:true})).toBe(false)
  c.up(inner)
  c.down(inner,state().controls)
  for(let i=0;i<4;i++) expect(c.wheel(wheel(-10))).toBe(true)
  c.up(inner)
  c.down(inner,state().controls)
  c.wheel(wheel(-10))
  c.wheel(wheel(20))
  c.wheel(wheel(-30))
  expect(state().controls.COM).toBe(121700)
  expect(state().com.selected).toBe(1)
  c.wheel(wheel(-20))
  expect(state().controls.COM).toBe(121725)
  c.cancel(1)
  expect(c.wheel(wheel(100))).toBe(false)
})

test('不支持滚轮调节的旋钮和换频键不拦截滚动，松手也不补按，轻微抖动仍忽略',async()=>{
  const {m,state}=await setup('powered')
  const events:unknown[]=[]
  const input=controls(event=>events.push(event))
  const swap={...hit(m.Button),point:new Vector3(.465,-.03,-.61)}
  for(const e of [hit(m.MfdCOMInner),hit(m.MfdCOM),swap,hit(m.NAV),hit(m.NAVInner),hit(m.NAVVolume),
    hit(m.COMVolume),hit(m.MfdCourseInner),hit(m.FMS),hit(m.MfdFMSInner),hit(m.MfdRange)]) {
    input.down(e,state().controls)
    expect(input.wheel(wheel(-10))).toBe(false)
    expect(input.wheel(wheel(100))).toBe(false)
    input.move({...e,clientY:2})
    input.up(e)
  }
  expect(events).toEqual([])
})

test('START 中断和松手都回位，只有正常松手属于玩家输入',async()=>{
  const {m}=await setup()
  const events:unknown[]=[]
  const input=controls(event=>events.push(event))
  const e=hit(m.Key)
  input.down(e,{...initial,Key:3})
  input.cancel(1)
  input.up(e)
  input.down(e,{...initial,Key:3})
  input.up(e)
  expect(events).toEqual([
    {type:'SET',id:'Key',value:4},{type:'RELEASE',cause:'interruption'},
    {type:'SET',id:'Key',value:4},{type:'RELEASE'}
  ])
})

test('钥匙、备用电池测试在移出、释放、取消后回位，Shift 退档', async () => {
  const { m,c,state,click } = await setup()
  for (const value of [1,2,3]) {
    click(m.Key)
    expect(m.Key.rotation.z).toBeCloseTo(-.52*value)
  }
  for (const end of [() => c.up(hit(m.Plate)), () => c.cancel(1), () => c.cancel()]) {
    c.down(hit(m.Key),state().controls)
    c.cancel(2)
    expect(state().controls.Key).toBe(4)
    end()
    expect(state().controls.Key).toBe(3)
    c.down({...hit(m.Standby),shiftKey:true},state().controls)
    expect(state().controls.Standby).toBe(-1)
    end()
    expect(state().controls.Standby).toBe(0)
  }
  for (const n of [2,1,0,0]) {
    click(m.Key,true)
    expect(state().controls.Key).toBe(n)
  }
})

test('控制轴双座联动，刹车子轴独立，燃油手柄和襟翼指针不混淆',async () => {
  const { m, c, state, sync, click } = await setup()
  const drag = (mesh:Mesh, x=0,y=-100) => {
    c.down(hit(mesh),state().controls)
    c.move({...hit(m.Plate), clientX:x, clientY:y})
    sync()
  }
  drag(m.RightYoke,85)
  expect(m.Yoke.rotation.z).toBeLessThan(0)
  expect(m.RightYoke.position.z).toBeLessThan(-.426)
  expect(m.Yoke.rotation.z).toBe(m.RightYoke.rotation.z)
  c.cancel()
  drag(m.PedalL)
  expect(m.CopilotPedalR.rotation.x).toBeGreaterThan(0)
  c.cancel()
  drag(m.BrakeL)
  expect(m.CopilotBrakeL.rotation.x).toBe(-.25)
  c.cancel()
  drag(m.Mixture,0,-160)
  c.cancel()
  expect(m.Mixture.position.z).toBeCloseTo(-.583)
  drag(m.FuelSelector,-90,0)
  c.cancel()
  expect(m.FuelSelector.rotation.y).toBeCloseTo(Math.PI/2)
  click(m.FuelShutoff)
  expect(m.FuelShutoff.position.z).toBeCloseTo(-.508)
  click(m.ParkBrake)
  expect(m.ParkBrake.rotation.z).toBeCloseTo(Math.PI/2)
  drag(m.Flaps,0,122)
  c.cancel()
  expect(m.Flaps.position.y).toBeCloseTo(-.3745)
  expect(m.FlapIndicator.position.y).toBeCloseTo(-.334)
})

test('拉杆按推拉方向切换并保持，停车刹车先拉出再旋到锁定位',async ()=>{
  const {m,c,state}=await setup()
  const drag = (mesh:Mesh,delta:number) => {
    c.down(hit(mesh),state().controls)
    c.move({...hit(m.Plate),clientY:delta})
    c.up(hit(m.Plate))
  }
  drag(m.ParkBrake,63)
  drag(m.FuelShutoff,60)
  drag(m.AltStatic,38)
  expect(state().controls).toMatchObject({ParkBrake:1,FuelShutoff:0,AltStatic:1})
  positionParts(m,{...state(),controls:{...state().controls,ParkBrake:.5}})
  expect(m.ParkBrake.position.z).toBeCloseTo(-.56)
  expect(m.ParkBrake.rotation.z).toBeCloseTo(0)
  drag(m.ParkBrake,-65)
  drag(m.FuelShutoff,-60)
  drag(m.AltStatic,-38)
  expect(state().controls).toMatchObject({ParkBrake:0,FuelShutoff:1,AltStatic:0})
})

test('左右座任一侧按上踏面只制动同侧，按下横杆只动方向舵，驻车松脚后保持',async()=>{
  const {m,c,state,sync,click}=await setup()
  for (const seat of ['','Copilot'] as const) for (const side of ['L','R'] as const) {
    const left=side==='L'
    c.down(hit(m[`${seat}Brake${side}`]),state().controls)
    sync()
    expect(brakes(state().controls)).toEqual({left,right:!left})
    expect(state().controls.Rudder).toBe(0)
    expect(m[`Brake${side}`].rotation.x).toBe(-.25)
    expect(m[`CopilotBrake${side}`].rotation.x).toBe(-.25)
    c.cancel()
    c.down(hit(m[`${seat}Pedal${side}`]),state().controls)
    sync()
    expect(brakes(state().controls)).toEqual({left:false,right:false})
    expect(state().controls.Rudder).toBe(left?-1:1)
    expect(m[`Pedal${side}`].rotation.x).toBe(-.31)
    expect(m[`CopilotPedal${side}`].rotation.x).toBe(-.31)
    c.cancel()
  }
  click(m.ParkBrake)
  c.down(hit(m.BrakeR),state().controls)
  c.cancel()
  expect(state().controls).toMatchObject({BrakeL:0,BrakeR:0,Rudder:0})
  expect(brakes(state().controls)).toEqual({left:true,right:true})
  click(m.ParkBrake)
  expect(brakes(state().controls)).toEqual({left:false,right:false})
})

test('上下拖配平轮时朝向飞行员的轮面和指针同向，驾驶盘保持不动',async()=>{
  const {m,c,state,sync}=await setup()
  for (const y of [-56,112,-56]) {
    const angle=m.TrimWheel.rotation.x
    const pointer=m.TrimPointer.position.y
    c.down(hit(m.TrimWheel),state().controls)
    c.move({...hit(m.TrimWheel),clientY:y})
    c.cancel()
    sync()
    expect(Math.sign(m.TrimWheel.rotation.x-angle)).toBe(Math.sign(y))
    expect(Math.sign(m.TrimPointer.position.y-pointer)).toBe(-Math.sign(y))
    expect(state().controls.Pitch).toBe(0)
  }
  expect(state().controls.TrimWheel).toBeCloseTo(0)
})

test('左屏 FMS 两圈各自转动，按下切光标不带转，退出资料不会让旋钮跳一格',async()=>{
  const {m,c,state,click,sync}=await setup('powered')
  c.softkey('home',11)
  const outer=m.FMS.rotation.z,inner=m.FMSInner.rotation.z
  click(m.FMS)
  expect(m.FMS.rotation.z).not.toBe(outer)
  expect(m.FMSInner.rotation.z).toBeCloseTo(inner)
  const moved=m.FMS.rotation.z
  const event=hit(m.FMSInner)
  c.down(event,state().controls)
  c.move({...event,clientY:-9})
  c.up(event)
  sync()
  expect(m.FMS.rotation.z).toBe(moved)
  expect(m.FMSInner.rotation.z).not.toBe(inner)
  c.fms('ent')
  c.fms('clr')
  click(m.FMSInner)
  expect(state().nearest.list).toMatchObject({cursor:false,cell:4})
  expect(m.FMS.rotation.z).toBe(moved)
})

test('HDG 抓取滚轮与上下拖动叠加，穿越零度后松开不追加同步',async()=>{
  const {m,c,state}=await setup('powered')
  for(const dial of [m.Heading,m.MfdHeading]){
    const e=hit(dial)
    c.down(e,state().controls)
    expect(c.wheel(wheel(100))).toBe(true)
    expect(state().controls.Heading).toBe(359)
    c.move({...e,clientX:-19,clientY:-18})
    expect(state().controls.Heading).toBe(1)
    c.wheel(wheel(-100))
    c.move({...e,clientY:-9})
    c.up(e)
    expect(state().controls.Heading).toBe(1)
    c.down(e,state().controls)
    c.up(e)
    expect(state().controls.Heading).toBe(0)
  }
})
