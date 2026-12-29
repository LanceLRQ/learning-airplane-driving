import { readFileSync } from 'node:fs'
import { GLTFLoader } from 'three-stdlib'
import { MeshStandardMaterial, Object3D, PerspectiveCamera, Raycaster, Vector2, Vector3 } from 'three'
import { createActor } from 'xstate'
import { test,expect } from 'vitest'
import { items } from './catalog'
import { radioCell, controlValue, describeHit, devices, findDevices, location, details, explain, resolveDevice } from './guide'
import { breakers, capability, operation } from './devices'
import { initial, initialPanel, panel } from './panel'
import { controls, identify, parts,positionParts } from './parts'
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

test('图号、输入、仪表和选装件按课堂能力区分，COM 换频支持短按',()=>{
  const counts=Object.values(operation)
  expect(counts.filter(s=>s==='基础可操作')).toHaveLength(30)
  expect(counts.filter(s=>s==='部分可用')).toHaveLength(22)
  expect(counts.filter(s=>s==='仅行程')).toHaveLength(3)
  for (const id of Object.keys(initial) as (keyof typeof initial)[])
    expect(capability(explain(id)!),id).toBe(operation[id])
  for (const [term,level] of Object.entries({
    '01':'基础可操作','03':'动态读数','05':'部分可用','07':'部分可用','10':'部分可用',
    '13':'选装未装','14':'部分可用','27':'仅辨认','32':'部分可用','COM 换频':'基础可操作','PUSH 1–2':'基础可操作',
    'NAV 换频':'基础可操作','导航模式':'部分可用','进近模式':'部分可用','VOL/ID':'基础可操作','监听导航一台':'基础可操作',
    'PROC':'部分可用','FPL':'部分可用','D→':'部分可用','MENU':'部分可用','FMS':'部分可用','NRST':'部分可用','CDI':'基础可操作','CLR':'部分可用','ENT':'部分可用','配平键':'仅辨认','STROBE':'部分可用','阅读灯':'部分可用','油压':'动态读数'
  })) expect(capability(findDevices(term)[0]),term).toBe(level)
  expect(devices.filter(d=>capability(d)==='仅辨认')).toHaveLength(10)
  expect(details.filter(d=>capability(d)==='动态读数')).toHaveLength(12)
  expect(details.filter(d=>d.no==='05' && capability(d)==='仅辨认').map(d=>d.mark))
    .toEqual(['VNV','BC'])
  for (const key of ['AP','FD','HDG','ALT','NAV','APR','VS','FLC','NOSE +','NOSE −']) expect(capability(details.find(d=>!d.controls && d.mark===key)!)).toBe('部分可用')
})

test.each(['powered','pilot','hold-alt','disconnect','climb-alt','track'] as const)('%s 的屏框模式键仅在本课可用，图鉴可查全部铭牌',scene=>{
  const {afcs}=initialPanel(scene)
  const common=['AP','FD','HDG','ALT']
  const climb=['VS','FLC','NOSE +','NOSE −'],track=['NAV','APR']
  const enabled=scene==='powered'?[]:[...common,...scene==='climb-alt'?climb:scene==='track'?track:[]]
  for (const key of [...common,...climb,...track]) {
    const d=findDevices(key).find(d=>!d.controls && d.mark===key)!
    expect.soft(capability(d,afcs),key).toBe(enabled.includes(key)?'部分可用':'仅辨认')
  }
})

test('无电和自检中不标记油压，单屏转双屏时定位随仪表移动',()=>{
  const a = createActor(panel,{input:'cold'}).start()
  const d = findDevices('油压')[0]
  const target = ()=>resolveDevice(d,a.getSnapshot().context)
  expect(target().point).toBeUndefined()
  expect(controlValue('COM',a.getSnapshot().context)).toBe('屏幕未就绪')
  a.send({type:'SET',id:'Bat',value:1})
  expect(target().point).toBeUndefined()
  expect(controlValue('COM',a.getSnapshot().context)).toBe('屏幕未就绪')
  a.send({type:'TICK',ticks:25})
  expect(target()).toMatchObject({view:'display',node:'Screen'})
  expect(controlValue('COM',a.getSnapshot().context)).toContain('MHz')
  expect(controlValue('Range',a.getSnapshot().context)).toBe('地图未显示')
  a.send({type:'SET',id:'Bus2',value:1})
  expect(target().view).toBe('display')
  a.send({type:'TICK',ticks:25})
  expect(target()).toMatchObject({view:'mfd',node:'MfdScreen'})
  expect(controlValue('Range',a.getSnapshot().context)).toContain('NM')
})

test('手动备份时标记跟随点选的屏幕，搜索优先副屏，原屏不再显示读数时改用可用屏幕',()=>{
  const a = createActor(panel,{input:'powered'}).start()
  const state = ()=>a.getSnapshot().context
  a.send({type:'SET',id:'Backup',value:1})
  const glass = new Object3D()
  const hit = (row:number,right:boolean)=>{
    const x=row===498?-.095:row===499?-.076:-.0857
    glass.name = right ? 'MfdGlass' : 'Glass'
    const point = new Vector3((right ? .346 : 0)+x,(384-row)*.158/768-.1,-.62)
    return describeHit(glass,point,state())!
  }
  for (const d of details) {
    if (!d.readout) continue
    if (d.readout===396) for (const screen of ['display','mfd'] as const) {
      a.send({type:'EIS',screen,key:1})
      a.send({type:'EIS',screen,key:3})
    }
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

test('下沿软键按屏幕当前铭牌辨认，地图、单屏和手动备份分别切换',()=>{
  const actor=createActor(panel,{input:'eis'}).start()
  const button=new Object3D()
  button.name='Button'
  const hit=(screen:'display'|'mfd',key:number)=>{
    const x=(screen==='mfd'?346:0)+(key-6.5)*16.85
    return describeHit(button,new Vector3(x,-186.7,-610).multiplyScalar(.001),actor.getSnapshot().context)?.mark
  }
  const menu=(screen:'display'|'mfd')=>{
    expect.soft(hit(screen,1)).toBe('Engine')
    actor.send({type:'EIS',screen,key:1})
    expect.soft(hit(screen,3)).toBe('System')
    expect.soft(hit(screen,11)).toBe('Back')
    actor.send({type:'EIS',screen,key:3})
    expect.soft(hit(screen,11)).toBe('Back')
    actor.send({type:'EIS',screen,key:11})
  }
  menu('display')
  expect(hit('display',11)).toBe('NRST')
  actor.send({type:'SET',id:'Bus2',value:1})
  actor.send({type:'TICK',ticks:24})
  expect.soft(hit('mfd',3)).toBe('Map Opt')
  menu('mfd')
  actor.send({type:'SET',id:'Backup',value:1})
  expect.soft(hit('mfd',3)).not.toBe('System')
  menu('display'); menu('mfd')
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
      const system=entry.readout===396 || entry.readout===430
      p.eis.mfd=system?'system':entry.mark==='System'?'engine':'home'
      p.mfdPage.page=entry.mark==='APT' || entry.mark==='FREQ'?'airports':'map'
      // ACT Leg 与地图 Detail 共用键帽，点亮后按计划页上的铭牌核验。
      p.plan.mfd=mode==='powered' && entry.mark==='ACT Leg'?{row:0,cursor:false}:null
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
      if (point) {
        ray.setFromCamera(new Vector2(point.x,point.y),camera)
        const hit = ray.intersectObject(scene,true)[0]
        const control = identify(hit.object,hit.point)
        const entry = describeHit(control?.node ?? hit.object,hit.point,p,control?.id)
        expect.soft(entry?.no,d.name+' → '+entry?.name).toBe(d.no)
        if (details.includes(d) || d.readout || d.no==='31') expect.soft(entry?.name,d.name).toBe(d.name)
        if (capability(d)==='仅辨认') expect.soft(control,d.name).toBeUndefined()
      }
    }
    p.eis.mfd='home'
    for (const d of details.filter(d=>d.no==='05' && !d.controls)) {
      const [x,y,z]=d.point!
      const v=views.mfd
      camera.position.set(v.x,v.y,v.z)
      camera.rotation.set(v.pitch,v.yaw,0,'YXZ')
      camera.fov=v.fov
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      const point=location({...d,point:[x+346,y,z]},scene,camera,new Vector3())!
      ray.setFromCamera(new Vector2(point.x,point.y),camera)
      const hit=ray.intersectObject(scene,true)[0]
      expect(identify(hit.object,hit.point),d.mark).toBeUndefined()
      expect(describeHit(hit.object,hit.point,p)).toMatchObject({mark:['NRST','PFD Opt','CDI'].includes(d.mark)?'SOFTKEY':d.mark,view:'mfd'})
    }
  }
  const view=views.power
  camera.position.set(view.x,view.y,view.z)
  camera.rotation.set(view.pitch,view.yaw,0,'YXZ')
  camera.fov=view.fov
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  expect(location(devices[32],scene,camera,new Vector3())).toBeUndefined()
},60000)

test('实物首命中随两座驾驶盘运动，拖盘上键不带动驾驶盘，旁边的握把仍可斜拖双轴',async()=>{
  const bytes=readFileSync(new URL('../public/c172/cockpit.glb',import.meta.url))
  const loader=new GLTFLoader().register(()=>({name:'Materials',loadMaterial:async()=>new MeshStandardMaterial()}))
  const {scene}=await loader.parseAsync(new Uint8Array(bytes).buffer,'')
  const m=parts(scene)
  scene.traverse(obj=>{if (obj.name.endsWith('Ink')) obj.raycast=()=>{}})
  for (const mode of ['cold','powered'] as const) {
    const p=initialPanel(mode)
    Object.assign(p.controls,{Roll:.21,Pitch:-.4})
    positionParts(m,p)
    scene.updateMatrixWorld(true)
    for (const yoke of [m.Yoke,m.RightYoke]) {
      const seat=yoke===m.Yoke ? views.home : views.copilot
      const origin=new Vector3(seat.x,seat.y,seat.z)
      for (const [x,y,z,mark] of [[-89.6,71,61.3,'AP DISC'],[-105,71,61,'TRIM'],[-97,71,61,'TRIM'],
        [93,71,59.7,'MIC / PTT'],[105,71,59.7,'MIC / PTT'],[110,40,40,'YOKE']] as const) {
        const target=yoke.localToWorld(new Vector3(x,y,z).multiplyScalar(.001))
        const ray=new Raycaster(origin,target.sub(origin).normalize())
        const {object,point}=ray.intersectObject(scene,true)[0]
        const input=identify(object,point)
        const device=describeHit(input?.node ?? object,point,p,input?.id)!
        const expected=yoke===m.RightYoke && x<0 ? 'YOKE' : mark
        expect(device.mark,object.name+' '+x).toBe(expected)
        expect(device.node).toBe(yoke.name)
        const commands:unknown[]=[]
        const drag=controls(c=>commands.push(c))
        const event={object,point,clientX:0,clientY:0,pointerId:1,button:0,shiftKey:false}
        drag.down(event,p.controls)
        drag.move({...event,clientX:60,clientY:-30})
        drag.up(event)
        expect(commands).toEqual(expected==='YOKE' ? [
          {type:'SET',id:'Roll',value:.5},{type:'SET',id:'Pitch',value:-.25},{type:'RELEASE'}
        ] : expected==='MIC / PTT' ? [1,0].map(value=>({type:'SET',id:yoke===m.Yoke?'PttL':'PttR',value})) : [])
      }
    }
  }
})

test('取证命中真实表区，油温不能混作油压，姿态区和黑屏不能当发动机读数',()=>{
  const actor=createActor(panel,{input:'powered'}).start()
  const pane=new Object3D()
  pane.name='MfdGlass'
  const row=(y:number,x=.26)=>describeHit(pane,new Vector3(x,(384-y)*.158/768-.1,-.62),actor.getSnapshot().context)?.readout
  expect(row(84)).toBe(170)
  expect(row(262)).toBe(281)
  expect(row(345)).toBe(366)
  expect(row(400)).toBe(366)
  expect(row(425)).toBe(418)
  expect(row(498,.25)).toBe(498)
  expect(row(498,.27)).toBe(499)
  expect(row(571)).toBe(604)
  expect(row(648)).toBe(680)
  expect(row(346,.345)).toBeUndefined()
  actor.send({type:'SET',id:'Bat',value:0})
  expect(row(170)).toBeUndefined()
})

test('断路器三排仅 21 处标字，空盖、未知缩写与未装选配不假定用途',()=>{
  const p=initialPanel('cold')
  const mesh=new Object3D()
  const hit=(x:number,y:number)=>describeHit(mesh,new Vector3(x,y,-616).multiplyScalar(.001),p)
  const marked=[]
  for (let row=0;row<3;row++) for (let col=0;col<14;col++) {
    const d=hit(-166+col*19.4,-330-row*25.6)!
    expect(capability(d)).toBe('仅辨认')
    if (d!==devices[30]) marked.push(d)
  }
  expect(marked).toEqual(breakers)
  expect(marked).toHaveLength(21)
  expect(hit(-166+10*19.4,-355.6)?.note).toContain('未能唯一确认')
  expect(hit(-166+11*19.4,-355.6)?.note).toContain('未安装')
  expect(hit(-166+2*19.4,-330)).toBe(devices[30])
})

test('XPDR 能从图鉴找到主屏第八键，读数只认左屏右下角',()=>{
  expect(findDevices('XPDR')[0]).toMatchObject({name:'屏幕软键',view:'display',point:[25.275,-187,-610]})
  expect(capability(findDevices('XPDR')[0])).toBe('部分可用')
  expect(radioCell(new Vector3(.08,-.163,-.619),'display')).toBe(11)
  expect(radioCell(new Vector3(.426,-.163,-.619),'mfd')).toBe(0)
})
