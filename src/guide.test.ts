import { readFileSync } from 'node:fs'
import { GLTFLoader } from 'three-stdlib'
import { MeshStandardMaterial, Object3D, PerspectiveCamera, Raycaster, Vector2, Vector3 } from 'three'
import { createActor } from 'xstate'
import { test,expect } from 'vitest'
import { items } from './catalog'
import { describeHit, devices, findDevices, location, details, explain, resolveDevice } from './guide'
import { initial, panel } from './panel'
import { identify, parts,positionParts } from './parts'
import { views } from './Seat'

test('图 7-2 的 34 组可按中文、铭牌、编号和别名查找，未安装件无定位',()=>{
  expect(devices.map(d=>d.no)).toEqual(Array.from({length:34},(_,i)=>String(i+1).padStart(2,'0')))
  for (const [term,no] of [['电瓶','01'],[' G1000 ','05'],['magnetos','33'],['钥匙','33'],
    ['pfd','05'],['手持话筒','20'],['pitot heat','32'],['29','29'],['oil','10']])
    expect(findDevices(term).map(d=>d.no)).toContain(no)
  expect(findDevices('KR 87')[0].view).toBeUndefined()
  for (const d of devices) for (const id of d.controls ?? []) expect(items[id]).toBeDefined()
})

test('每个操作都能反查，检索子控件可直接定位到部件',()=>{
  for (const id of Object.keys(initial) as (keyof typeof initial)[]) {
    const d = explain(id)
    expect(d?.controls,id).toContain(id)
    expect(findDevices(items[id].name).some(x=>x.controls?.includes(id)),id).toBe(true)
  }
  for (const [term,node] of [['电泵','FuelPump'],['pitot heat','Pitot'],['BARO','Course'],
    ['航道','CourseInner'],['航行灯','NavLight'],['导航音量','NAVVolume']])
    expect(findDevices(term)[0]?.node,term).toBe(node)
  expect(findDevices('红钮').map(d=>d.no)).toEqual(expect.arrayContaining(['19','21','28']))
  expect(findDevices('FPL')[0]?.name).toBe('飞行计划')
})

test('无电和自检中不标记油压，单屏转双屏时定位随仪表移动',()=>{
  const a = createActor(panel,{input:'cold'}).start()
  const d = findDevices('油压')[0]
  const target = ()=>resolveDevice(d,a.getSnapshot().context)
  expect(target().point).toBeUndefined()
  a.send({type:'SET',id:'Bat',value:1})
  expect(target().point).toBeUndefined()
  a.send({type:'TICK',ticks:25})
  expect(target()).toMatchObject({view:'display',node:'Screen'})
  a.send({type:'SET',id:'Bus2',value:1})
  expect(target().view).toBe('display')
  a.send({type:'TICK',ticks:25})
  expect(target()).toMatchObject({view:'mfd',node:'MfdScreen'})
})

test('手动备份时标记跟随点选的屏幕，搜索优先副屏，原屏不再显示读数时改用可用屏幕',()=>{
  const a = createActor(panel,{input:'powered'}).start()
  const state = ()=>a.getSnapshot().context
  a.send({type:'SET',id:'Backup',value:1})
  const glass = new Object3D()
  const hit = (row:number,right:boolean)=>{
    glass.name = right ? 'MfdGlass' : 'Glass'
    const point = new Vector3(right ? .2603 : -.0857,(384-row)*.158/768-.1,-.62)
    return describeHit(glass,point,state())!
  }
  for (const d of details) {
    if (!d.readout) continue
    expect(resolveDevice(hit(d.readout,false),state())).toMatchObject({name:d.name,view:'display',node:'Screen'})
    expect(resolveDevice(hit(d.readout,true),state())).toMatchObject({name:d.name,view:'mfd',node:'MfdScreen'})
    expect(resolveDevice(findDevices(d.name)[0],state()).node).toBe('MfdScreen')
  }
  const left = hit(170,false), right = hit(170,true)
  a.send({type:'SET',id:'Backup',value:0})
  expect(resolveDevice(left,state()).node).toBe('MfdScreen')
  expect(hit(170,false).readout).toBeUndefined()
  a.send({type:'SET',id:'Bus2',value:0})
  expect(resolveDevice(right,state()).node).toBe('Screen')
  a.send({type:'SET',id:'Bat',value:0})
  expect(resolveDevice(left,state()).point).toBeUndefined()
  expect(resolveDevice(right,state()).point).toBeUndefined()
})

test('左右驾驶盘的通话键均位于各自的右侧握把',()=>{
  const p = createActor(panel,{input:'powered'}).start().getSnapshot().context
  for (const name of ['Yoke','RightYoke']) {
    const yoke = new Object3D()
    yoke.name = name
    const key = describeHit(yoke,new Vector3(.099,.071,.06),p,'Roll')
    expect(key?.node).toBe(name)
    expect(key?.note).toContain('驾驶盘右侧握把')
  }
})

test('真实模型两个初态下定位到实物，未安装件不能出现透视标记',async ()=>{
  const bytes = readFileSync(new URL('../public/c172/cockpit.glb', import.meta.url))
  const loader = new GLTFLoader().register(()=>({name:'Materials',loadMaterial:async()=>new MeshStandardMaterial()}))
  const {scene} = await loader.parseAsync(new Uint8Array(bytes).buffer,'')
  const m = parts(scene)
  const camera = new PerspectiveCamera()
  const ray = new Raycaster()
  scene.traverse(obj=>{
    if (obj.name==='Legend' || obj.name.endsWith('Ink')) obj.raycast=()=>{}
  })
  for (const mode of ['cold','powered'] as const) {
    const p = createActor(panel,{input:mode}).start().getSnapshot().context
    positionParts(m,p)
    scene.updateMatrixWorld(true)
    for (const entry of [...devices,...details]) {
      const d = resolveDevice(entry,p)
      if (!d.view || (mode==='cold' && d.readout)) continue
      const v = views[d.view]
      camera.position.set(v.x,v.y,v.z)
      camera.rotation.set(v.pitch,v.yaw,0,'YXZ')
      camera.fov=v.fov
      camera.aspect=1.36
      camera.updateMatrixWorld()
      camera.updateProjectionMatrix()
      const point = location(d,scene,camera,new Vector3())
      expect.soft(point,mode+' '+d.no+' '+d.name).toBeTruthy()
      if (point && mode==='powered') {
        ray.setFromCamera(new Vector2(point.x,point.y),camera)
        const hit = ray.intersectObject(scene,true)[0]
        const control = identify(hit.object)
        const entry = describeHit(control?.node ?? hit.object,hit.point,p,control?.id)
        expect.soft(entry?.no,d.name+' → '+entry?.name).toBe(d.no)
        if (details.includes(d) || d.readout) expect.soft(entry?.name,d.name).toBe(d.name)
      }
    }
  }
  const view=views.power
  camera.position.set(view.x,view.y,view.z)
  camera.rotation.set(view.pitch,view.yaw,0,'YXZ')
  camera.fov=view.fov
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  expect(location(devices[32],scene,camera,new Vector3())).toBeUndefined()
},12000)

test('取证命中真实表区，油温、姿态区和黑屏不能当发动机读数',()=>{
  const actor=createActor(panel,{input:'powered'}).start()
  const pane=new Object3D()
  pane.name='MfdGlass'
  const row=(y:number,x=.26)=>describeHit(pane,new Vector3(x,(384-y)*.158/768-.1,-.62),actor.getSnapshot().context)?.readout
  expect(row(84)).toBe(170)
  expect(row(262)).toBe(281)
  expect(row(345)).toBe(366)
  expect(row(400)).toBe(366)
  expect(row(425)).toBeUndefined()
  expect(row(571)).toBe(604)
  expect(row(648)).toBe(680)
  expect(row(346,.345)).toBeUndefined()
  actor.send({type:'SET',id:'Bat',value:0})
  expect(row(170)).toBeUndefined()
})
