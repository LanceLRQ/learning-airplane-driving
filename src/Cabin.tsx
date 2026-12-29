import { Bvh, Outlines, useGLTF } from '@react-three/drei'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react'
import {
  ConstantAlphaFactor, CustomBlending, Mesh, MeshStandardMaterial, OneMinusConstantAlphaFactor,
  PointLight, Raycaster, Vector2, Vector3, type Object3D
} from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { cockpitMaterials } from './cockpitMaterials'
import { radioCell, describeHit, softkey, location, screenNodes, type Device } from './guide'
import { capability, pilotKeys } from './devices'
import { audioButtons, items } from './catalog'
import { screenKeys } from './eis'
import { type controls, afcsKey, fmsDial, fmsKey, handles, identify, parts, pfdRightEdge, positionHandles, positionParts, yokeKey } from './parts'
import { standbyAltimeter } from './StandbyAltimeter'
import { altimeterData } from './altimeter'
import { Instruments } from './Instruments'
import { comVolume, navVolume, readings, type Control, type Panel } from './panel'

type Props = {
  p: Panel
  night: boolean
  yoke: boolean
  look: RefObject<boolean>
  input: ReturnType<typeof controls>
  hover: (id?:Control) => void
  ready: (available:boolean) => void
  locked: boolean
  device?:Device
  guiding:boolean
  readStandby?:boolean
  inspect?:(device?:Device)=>void
  recognize?:(device:Device)=>void
  read?:(screen:'display'|'mfd',row:number)=>void
  center?:RefObject<(()=>void) | null>
  pin:RefObject<HTMLDivElement | null>
}

function prepare(scene: Object3D) {
  const root = scene.clone(true)
  const disposeMaterials = cockpitMaterials(root,'c172')
  const m = parts(root)
  const cloned: MeshStandardMaterial[] = []
  root.traverse(obj => {
    if (!(obj instanceof Mesh)) return
    const material = obj.material as MeshStandardMaterial
    // 蚀刻片贴在控制件前方，只对实体作遮挡检查。
    if (material.name === 'Legend') {
      if (!material.map) throw new Error('未找到铭牌贴图')
      obj.raycast = () => {}
    }
    if (material.transparent) {
      material.depthWrite = false
      obj.renderOrder = material.name === 'Legend' ? 2 : 1
      return
    }
    if (obj === m.Screen || obj === m.MfdScreen) return
    obj.receiveShadow = true
    // 窗外高翼和整片内衬不参与左前窗局部太阳光的深度图。
    obj.castShadow = !['AirframePaint','AirframeTrim','CabinIvory','CabinVinyl'].includes(obj.name)
  })
  function emitter(mesh: Mesh, color: string) {
    const material = (mesh.material as MeshStandardMaterial).clone()
    material.emissive.set(color)
    material.emissiveMap = material.map
    mesh.material = material
    cloned.push(material)
    return material
  }
  // 两片玻璃共面，合并反射采样。反射中真实包含座椅、驾驶盘和侧窗。
  const panes = [m.Glass, m.MfdGlass].map(pane => {
    pane.visible = false
    return pane.geometry.clone().translate(pane.position.x,pane.position.y,0)
  })
  const reflection = new Reflector(mergeGeometries(panes),{
    textureWidth:640,textureHeight:384,multisample:0,clipBias:.00025,color:0xa6b4c6
  })
  reflection.position.z = m.Glass.position.z
  reflection.renderOrder = 1
  reflection.raycast = () => {}
  Object.assign(reflection.material,{
    transparent:true,depthWrite:false,blending:CustomBlending,
    blendSrc:ConstantAlphaFactor,blendDst:OneMinusConstantAlphaFactor
  })
  root.add(reflection)
  const mapLight = new PointLight('#ffc78a',0,.36)
  mapLight.position.set(.006,-.041,.006)
  m.YokeMapLamp.add(mapLight)
  // GLB 的航电铭牌共用网格。按三角面拆分，音频板与右屏同属航电 2。
  const ink = m.AvionicsInk.geometry.clone()
  const left:number[]=[], right:number[]=[]
  const indices = ink.index!.array
  for (let i=0; i<indices.length; i+=3) {
    const group=ink.attributes.position.getX(indices[i])<pfdRightEdge ? left : right
    group.push(indices[i],indices[i+1],indices[i+2])
  }
  ink.setIndex(left.concat(right))
  ink.addGroup(0,left.length,0)
  ink.addGroup(left.length,right.length,1)
  m.AvionicsInk.geometry=ink
  const lights = {
    mapLight,
    panel: emitter(m.Legend,'#ffda98'), standby: emitter(m.StandbyInk,'#ffcd91'),
    compass: emitter(m.CompassInk,'#ffcd91'), pedestal: emitter(m.PedestalInk,'#ffcc93'),
    pfdKeys: emitter(m.AvionicsInk,'#f0f3ec'), mfdKeys: emitter(m.AvionicsInk,'#f0f3ec'),
    test: emitter(m.TestLamp,'#42ff76'),
    left: emitter(m.FloodLeftLens,'#ffd49d'), right: emitter(m.FloodRightLens,'#ffd49d'),
    dome: emitter(m.DomeLens,'#ffdda2'), courtesy: emitter(m.CourtesyLens,'#ffd49d'),
    map: emitter(m.YokeMapLamp,'#ffb57e')
  }
  m.AvionicsInk.material=[lights.pfdKeys,lights.mfdKeys]
  const altimeter=standbyAltimeter()
  root.add(altimeter.face)
  return { root, m, lights, cloned, reflection, altimeter, disposeMaterials }
}

function Marker({device,root,pin,guiding}:{device:Device;root:Object3D;pin:Props['pin'];guiding:boolean}) {
  const target = useMemo(()=>new Vector3(),[])
  const invalidate=useThree(s=>s.invalidate)
  const node=guiding && (device.node ?? (device.controls?.[0]==='Key' ? 'Key' : undefined))
  const part=node && node!=='TestLamp' && !screenNodes.includes(node) ? root.getObjectByName(node) : undefined
  const outline=useRef<Mesh>(null)
  useLayoutEffect(()=>invalidate(),[device,invalidate])
  useFrame(({camera,size})=>{
    if (!pin.current) return
    camera.updateMatrixWorld()
    root.updateMatrixWorld()
    const point = location(device,root,camera,target)
    if (outline.current && part) {
      outline.current.visible=!!point
      outline.current.matrix.copy(part.matrixWorld)
      outline.current.matrixWorldNeedsUpdate=true
    }
    pin.current.hidden = !point
    if (point) {
      pin.current.dataset.side=point.x>1-360/size.width || (device.readout && point.x>360/size.width-1)?'left':'right'
      pin.current.dataset.down=point.y>1-120/size.height?'yes':'no'
      pin.current.style.left = (point.x+1)*size.width/2+'px'
      pin.current.style.top = (1-point.y)*size.height/2+'px'
    }
  })
  // 独立描边仅复用网格，不改原色，也不进入座舱的点选或遮挡检测。
  return part instanceof Mesh ? <mesh ref={outline} matrixAutoUpdate={false} geometry={part.geometry}>
    <meshBasicMaterial visible={false}/>
    <Outlines angle={0} color="#ffc16b" thickness={2.1} toneMapped={false}/>
  </mesh> : null
}

function AudioLights({p}:{p:Panel}) {
  const {power,audio}=readings(p)
  const [blink,setBlink]=useState(false)
  useEffect(()=>{
    if (!audio.tx) return
    const timer=window.setInterval(()=>setBlink(prev=>!prev),350)
    return ()=>window.clearInterval(timer)
  },[audio.tx])
  return power.audio && audioButtons.map(([id,x,y])=>p.controls[id] && !(audio.tx && id.startsWith('Mic') && blink) ?
    <mesh key={id} position={[x/1000,(y+4.5)/1000,-.6098]}>
      <boxGeometry args={[.005,.0013,.0008]}/>
      <meshBasicMaterial color="#82ff99" toneMapped={false}/>
    </mesh>:null)
}

export function Cabin({ p, night, yoke, look, input, hover, ready, locked, device, guiding, inspect, recognize, readStandby, read, center, pin }: Props) {
  const { scene } = useGLTF('/c172/cockpit.glb', false, false)
  const { root, m, lights, cloned, reflection, altimeter, disposeMaterials } = useMemo(() => prepare(scene), [scene])
  const gl = useThree(s => s.gl)
  const camera = useThree(s => s.camera)
  const invalidate = useThree(s => s.invalidate)
  const canvas = gl.domElement
  const c = p.controls
  const pose = useRef({ ...c })
  const reduce = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)'), [])

  // 只插值几何位置，档位、回放和仪表共用离散的飞机状态。
  useFrame((_,delta) => {
    const current = pose.current
    let changed = false
    for (const id of handles) {
      const diff = c[id] - current[id]
      if (!diff) continue
      const step = Math.min(.032,delta) * (id === 'ParkBrake' ? 4 : id === 'Flaps' ? 18 : 8)
      current[id] = reduce.matches || Math.abs(diff)<=step ? c[id] : current[id]+Math.sign(diff)*step
      changed = true
    }
    if (changed) {
      positionHandles(m,current)
      gl.shadowMap.needsUpdate = true
      invalidate()
    }
  },-1)

  useLayoutEffect(() => {
    const r = readings(p,night)
    Object.assign(reflection.material, { blendAlpha: r.pfd === 'off' ? .19 : .078 })
    positionParts(m,p)
    altimeter.update(altimeterData(p).standbyAltitude,c.StandbyBaro,r.standby)
    lights.panel.emissiveIntensity = 1.18*r.flood
    lights.compass.emissiveIntensity = lights.standby.emissiveIntensity = 1.26*r.standby
    lights.pedestal.emissiveIntensity = 1.1*r.pedestal
    lights.pfdKeys.emissiveIntensity = r.pfdKeys
    lights.mfdKeys.emissiveIntensity = r.mfdKeys
    lights.test.emissiveIntensity = r.testLamp ? 3.8 : 0
    lights.left.emissiveIntensity = r.lights.FloodLeft*3.2
    lights.right.emissiveIntensity = r.lights.FloodRight*3.2
    lights.dome.emissiveIntensity = lights.courtesy.emissiveIntensity = r.lights.DomeSwitch*3
    lights.map.emissiveIntensity = r.mapLight*2.8
    lights.mapLight.intensity = r.mapLight*.055
    invalidate()
  }, [c, p, m, lights, night, reflection, altimeter, invalidate])

  useLayoutEffect(() => {
    for (const grip of [m.Yoke,m.RightYoke]) {
      grip.visible = yoke
      // THREE.Raycaster 仍然命中不可见的后代。同步切换拾取层，保留加速结构。
      grip.traverse(node => node.layers.set(yoke ? 0 : 1))
    }
  }, [m, yoke])

  useLayoutEffect(() => {
    gl.shadowMap.needsUpdate = true
    invalidate()
  }, [gl, c, p.flapAngle, night, yoke, invalidate])

  useEffect(() => {
    canvas.setAttribute('aria-label', 'C172 三维座舱')
    function restored() {
      gl.shadowMap.needsUpdate = true
      invalidate()
      ready(true)
    }
    function lost() { ready(false) }
    canvas.addEventListener('webglcontextlost',lost)
    canvas.addEventListener('webglcontextrestored',restored)
    ready(true)
    return () => {
      canvas.removeEventListener('webglcontextlost',lost)
      canvas.removeEventListener('webglcontextrestored',restored)
      canvas.removeAttribute('aria-label')
      canvas.style.cursor = ''
      disposeMaterials()
      cloned.forEach(material => material.dispose())
      m.AvionicsInk.geometry.dispose()
      altimeter.dispose()
      reflection.dispose()
      reflection.geometry.dispose()
    }
  }, [canvas, ready, disposeMaterials, cloned, m, reflection, altimeter, gl, invalidate])

  useEffect(() => {
    if (locked) return
    // 原生捕获保持连续拖动，松手则交给场景判断真实交点，未命中时由失去捕获释放。
    const release = (e: PointerEvent) => input.cancel(e.pointerId)
    const cancel = () => input.cancel()
    window.addEventListener('blur', cancel)
    window.addEventListener('pointercancel', release)
    canvas.addEventListener('lostpointercapture', release)
    canvas.addEventListener('pointermove', input.move)
    return () => {
      cancel()
      window.removeEventListener('blur', cancel)
      window.removeEventListener('pointercancel', release)
      canvas.removeEventListener('lostpointercapture', release)
      canvas.removeEventListener('pointermove', input.move)
    }
  }, [canvas,input,locked])

  const standbyFace=(point:Vector3)=>(p.altimeter.sample || readStandby) &&
    Math.hypot(point.x-.261,point.y+.249)<.033 && Math.abs(point.z+.616)<.001
  const modes=pilotKeys(p.afcs)

  // 指针与键盘准星都只能读取视线中第一件实物，不能穿过驾驶盘或屏框。
  function pick(object:Object3D,point:Vector3,pointer=false) {
    const hit = identify(object,point)
    if (inspect) {
      inspect(describeHit(hit?.node ?? object,point,p,hit?.id))
      return true
    }
    const right=point.x>.2
    const key=softkey(object,point)
    if (key) {
      const screen=right?'mfd':'display'
      const name=screenKeys(p,screen)[key-1]
      if (name==='ACT Leg') input.fms('actLeg',1,'mfd')
      if (p.proc[screen] || p.plan[screen] || p.direct[screen]) return true
      if (p.eis[screen]!=='home' || name==='Engine') input.eis(screen,key)
      else if (!right) input.softkey(p.altimeter.menu ?? p.xpdr.page,key)
      else {
        if (name==='APT') input.fms('apt',1,'mfd')
        if (name==='FREQ') input.fms('freq',1,'mfd')
        if (name==='Detail') input.fms('detail',1,'mfd')
      }
      return true
    }
    if (p.afcs && yokeKey(object,point)?.mark==='AP DISC') {
      input.disconnect()
      return true
    }
    const mode=afcsKey(object,point)
    if (mode && modes.includes(mode)) {
      input.afcs(right?'mfd':'display',mode)
      return true
    }
    const button=fmsKey(object,point)
    if (button) {
      if (pointer && right && button==='clr') return false
      input.fms(button,1,right?'mfd':'display')
      return true
    }
    if (fmsDial(object.name)) return false
    if (read && standbyFace(point)) {
      read('display',17)
      return true
    }
    if (read && screenNodes.includes(object.name)) {
      const device = describeHit(object,point,p)
      const screen=object.name.startsWith('Mfd') ? 'mfd' : 'display'
      read(screen,device?.readout ?? radioCell(point,screen,readings(p).backup,p))
      return true
    }
    if (!hit && recognize) {
      const device=describeHit(object,point,p)
      if (device && capability(device,p.afcs)==='仅辨认') recognize(device)
    }
    return !hit
  }
  useImperativeHandle(center,()=>()=>{
    if (locked) return
    const ray = new Raycaster()
    camera.updateMatrixWorld()
    ray.setFromCamera(new Vector2(),camera)
    const hit = ray.intersectObject(root,true)[0]
    if (hit) pick(hit.object,hit.point)
  })

  function down(e: ThreeEvent<PointerEvent>) {
    e.stopPropagation()
    if (look.current || locked || e.button !== 0) return
    if (pick(e.object,e.point,true)) return
    canvas.setPointerCapture(e.pointerId)
    input.down(e,c,comVolume(p),navVolume(p),!!p.mfdPage.pointer,p.altimeter.unit==='HPA')
  }
  function move(e: ThreeEvent<PointerEvent>) {
    e.stopPropagation()
    if (e.buttons) return
    const hit = !locked ? identify(e.object,e.point) : undefined
    const id = hit?.id
    if (read && !locked && (screenNodes.includes(e.object.name) || standbyFace(e.point))) {
      canvas.style.cursor = 'crosshair'
      return
    }
    if (inspect && !locked) {
      canvas.style.cursor = describeHit(hit?.node ?? e.object,e.point,p,id) ? 'help' : ''
      return
    }
    if (!locked && fmsDial(e.object.name)) {
      canvas.style.cursor='ns-resize'
      hover()
      return
    }
    const mode=afcsKey(e.object,e.point)
    if (!locked && (mode && modes.includes(mode) || p.afcs && yokeKey(e.object,e.point)?.mark==='AP DISC' || softkey(e.object,e.point) || fmsKey(e.object,e.point))) {
      canvas.style.cursor='pointer'
      hover()
      return
    }
    if (!locked && !hit && recognize) {
      const device=describeHit(e.object,e.point,p)
      canvas.style.cursor = device && capability(device,p.afcs)==='仅辨认' ? 'help' : ''
      hover()
      return
    }
    canvas.style.cursor = !id ? '' : e.object.name==='MfdRange' && p.mfdPage.pointer ? 'move' : hit.node.name==='Button' ? 'pointer' : id === 'Roll' ? 'move' : id === 'FuelSelector' ? 'ew-resize' :
      items[id].scale ? 'ns-resize' : 'pointer'
    hover(id)
  }
  function up(e: ThreeEvent<PointerEvent>) {
    e.stopPropagation()
    if (!look.current && !locked) input.up(e)
  }

  return <>
    <Bvh firstHitOnly indirect>
      <primitive object={root} dispose={null}
        onPointerDown={down} onPointerMove={move} onPointerUp={up}
        onPointerOut={() => { canvas.style.cursor = ''; hover() }}/>
    </Bvh>
    {device && <Marker root={root} device={device} pin={pin} guiding={guiding}/>}
    <AudioLights p={p}/>
    <Instruments screen={m.Screen} mfd={m.MfdScreen} p={p} night={night}/>
  </>
}
