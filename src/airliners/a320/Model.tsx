import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useGLTF } from '@react-three/drei'
import { renderScale, useCockpitDisplay } from '../../CockpitDisplay'
import { useFrame, useThree } from '@react-three/fiber'
import { type BufferGeometry, Mesh, MeshStandardMaterial } from 'three'
import { cockpitMaterials } from '../../cockpitMaterials'
import { rest, type Motion } from './cockpit'
import { display, displayPage } from './instruments'
import { isModes } from './modes'
import { isAvionics, modes } from './avionics'
import { isEngines, inertial } from './engines'
import { ecamKeys, enginePages, wingPumps, systemIndications, type Systems } from './systems'
import { powerIndications, type PowerState } from './power'

const screens=['pfd','sd','nd','ewd','right-pfd','right-nd']
const switches=['bat-1','bat-2','ext-pwr']

// 指示窗是活动按键的子网格。读电压时只取证，不按相邻电瓶。
export function target(name:string,lookup:boolean) {
  for(const id of switches) {
    if(name===id+'Legend' && !lookup) return 'elec'
    if(name.startsWith(id)) return id
  }
  if(name==='Voltage1' || name==='Voltage2') return lookup?(name==='Voltage1'?'bat-1':'bat-2'):'elec'
  if(['ElecPlate','ElecLegend','TopBus'].includes(name)) return 'elec'
  if(screens.includes(name)) return name
}

type ModelProps={state:PowerState;night:boolean;press?:{id:string;action?:Motion['action']};motion?:Motion;systems?:Systems}
export function Model({state,night,press,motion,systems}:ModelProps) {
  const {scene}=useGLTF('/a320/cockpit.glb')
  const {gl,invalidate}=useThree()
  const {light,quality}=useCockpitDisplay()
  const dusk=light==='dusk'
  const {shadow}=renderScale[quality]
  const {external,source}=powerIndications(state)
  const model=useMemo(()=>{
    const root=scene.clone()
    const disposeMaterials=cockpitMaterials(root,'a320')
    const meshes:Record<string,Mesh<BufferGeometry,MeshStandardMaterial>>={}
    root.traverse(obj=>{
      if(!(obj instanceof Mesh)) return
      if(obj.material.name==='Contact') {
        obj.material.color.setHex(0)
        obj.material.depthWrite=false
        obj.raycast=()=>{}
      }
      if(obj.material.name==='Display') obj.material.envMapIntensity=2.7
      obj.castShadow=!obj.material.transparent
      obj.receiveShadow=true
      if(obj.material.name==='Legend') {
        obj.material.depthWrite=false
        obj.material.alphaTest=.04
      }
      meshes[obj.name]=obj
    })
    return {root,meshes,disposeMaterials}
  },[scene])
  const {root,meshes,disposeMaterials}=model
  const walk=motion!==undefined
  const flight=systems && isModes(systems)?systems:undefined
  const fixedPages=useMemo<Record<string,ReturnType<typeof display>>>(()=>({}),[meshes])
  useEffect(()=>()=>{for(const map of Object.values(fixedPages)) map.dispose()},[fixedPages])
  const avionics=systems && isAvionics(systems)?systems:undefined
  const ground=useMemo(()=>systems && systemIndications(systems),[systems])
  useEffect(()=>disposeMaterials,[disposeMaterials])
  useLayoutEffect(()=>{
    const pages:Record<string,ReturnType<typeof display>>={}
    for(const [id,{material:mat}] of Object.entries(meshes)) {
      if(mat.name!=='Display') continue
      const screen=displayPage(id,walk || !!ground?.readable,!!flight)
      const off=avionics && (screen==='efb' && !avionics.tablet || (screen==='rmp'||screen==='rmp-stby') && !avionics.radioOn)
      const page=off?undefined:systems?.selfTest && screen==='sd'?'test':screen
      const cache=flight && page && !['pfd','right-pfd','nd','fcu','isis','ewd'].includes(page)?fixedPages:pages
      mat.emissiveMap=source && page?(cache[page]??=display(page,state,systems)):null
      mat.emissive.setHex(0xffffff)
      mat.emissiveIntensity=source && page?(night?.92:1.9):0
      mat.needsUpdate=true
    }
    const lit=!!source
    for(const {material:mat} of Object.values(meshes)) {
      if(mat.name!=='Legend') continue
      mat.color.setHex(night && lit?0xe5b077:0xf3eee0)
      mat.emissive.setHex(0xff831e)
      mat.emissiveIntensity=lit?(night?1.45:.21):0
    }
    meshes.TopBus.material.emissive.setHex(lit && night?0x1e7d34:0)
    const lamps:[string,boolean,number][]=[
      ['ap-1Light',lit && flight?.autopilot===1,0x71ff53],['ap-2Light',lit && flight?.autopilot===2,0x71ff53],
      ['athrLight',lit && !!flight?.autoThrust,0x71ff53],['fdLight',lit && !!flight?.fd,0x71ff53],
      ['right-fdLight',lit && !!flight,0x71ff53],
      ['bat-1Off',!state.bat1,0xffffff],['bat-2Off',!state.bat2,0xffffff],
      ['ext-pwrAvail',external==='AVAIL',0x39ff57],['ext-pwrOn',external==='ON',0x23acff],
      ['gen-1Fault',lit && !systems?.left?.running,0xffa615],['gen-2Fault',lit && !systems?.right?.running,0xffa615],
      ['Voltage1',true,0xffac19],['Voltage2',true,0xffac19],
      ['apu-masterOn',systems?.master??state.apu,0x23acff],['apu-startOn',ground?.start==='ON',0x23acff],
      ['apu-startAvail',ground?ground.start==='AVAIL':state.apu,0x39ff57],['apu-genOff',!!ground?.dc && !systems?.generator,0xffffff],
      ['apu-bleedOn',!!ground?.bleedOn,0x23acff],['elec-pump-yellowOn',!!ground?.ac && !!systems?.yellowPump,0x23acff]
    ]
    for(const side of ['','right-']) {
      const radio=avionics && ground?.readable && avionics.radioOn?avionics.vhf:0
      for(const key of [1,2]) lamps.push([side+'rmp-vhf'+key+'Light',radio===key,0x50ff62])
      if(avionics) {
        meshes[side+'rmp-on'].rotation.x=avionics.radioOn?-.84:0
        const swap=meshes[side+'rmp-swapLegend'].material
        if(radio) {
          swap.color.setHex(0x50ff62)
          swap.emissive.setHex(0x50ff62)
          swap.emissiveIntensity=1.8
        } else swap.emissiveIntensity=0
      }
    }
    for(const id of wingPumps)
      lamps.push([id+'Off',lit && !!systems && !systems.pumps[id],0xffffff])
    for(const [id,page] of Object.entries({...ecamKeys,...enginePages}))
      lamps.push([id+'Light',ground?.sd===page,0x39ff57])
    for(const [id,on,color] of lamps) {
      const lamp=meshes[id]
      lamp.visible=on
      lamp.material.color.setHex(color)
      lamp.material.emissive.setHex(color)
      lamp.material.emissiveIntensity=night?1.45:2.22
    }
    gl.shadowMap.needsUpdate=true
    invalidate()
    return ()=>{for(const map of Object.values(pages)) map.dispose()}
  },[avionics,external,flight,fixedPages,gl,ground,invalidate,meshes,night,source,state,systems,walk])
  useLayoutEffect(()=>{
    if(!systems) return
    if(isModes(systems)) {
      for(const [node,turns] of Object.entries(systems.rotation)) meshes[node].rotation.z=-turns*.31
      meshes['alt-step'].rotation.z=systems.step===100?.45:-.52
      meshes['thrust-1'].rotation.x=meshes['thrust-2'].rotation.x=systems.lever==='CL'?-.355:-.67
    }
    if(isAvionics(systems)) {
      meshes['xpdr-switch1'].rotation.z=(1-modes.indexOf(systems.mode))*.74
      meshes['rmp-outer'].rotation.z=-systems.turns.outer*.31
      meshes['rmp-inner'].rotation.z=-systems.turns.inner*.31
    }
    if(isEngines(systems)) {
      for(const id of inertial) meshes[id].rotation.z=systems.ir[id]?0:.84
      meshes['eng-mode'].rotation.z=systems.ignition?-.92:0
      meshes['eng-1'].rotation.x=systems.left.master?-.74:0
      meshes['eng-2'].rotation.x=systems.right.master?-.74:0
      meshes['park-brk'].rotation.z=systems.brake?-Math.PI/2:0
      meshes['speed-brake'].position.z=systems.armed?.014:.001
      meshes.flaps.position.y=systems.flap1?-.037:-.017
      meshes['trim-l'].rotation.x=meshes['trim-r'].rotation.x=systems.trimUp?-.213:0
    }
    for(const [id,on] of [
      ['beacon',systems.beacon],['nav-logo',systems.nav],['seat-belts',systems.belts],['dome',systems.dome]
    ] as const) meshes[id].rotation.x=on?-.84:0
    for(const [id,on] of Object.entries({
      'apu-master':systems.master,'apu-bleed':systems.bleed,'apu-gen':systems.generator,
      'elec-pump-yellow':systems.yellowPump,...systems.pumps
    })) meshes[id].position.z=.004-(on?.0008:0)
  },[systems,meshes])
  // 单件机械示范独立于上电状态。移开时恢复按键、转轴和护盖的建模原位。
  const stroke=useRef(0)
  useLayoutEffect(()=>{
    const {node,angle,open,offset,action}=motion??rest
    const guard=open?meshes[open]:undefined
    const part=node?meshes[node]:undefined
    const origin=part?.position.clone()
    if(guard) guard.rotation.x=-1.81
    if(part && node) {
      if(node==='flaps'||node==='speed-brake') part.position.y-=action==='retard'?.072:0
      else if(/^(eng-[12]|thrust-|trim-|beacon|nav-logo|seat-belts)/.test(node)) part.rotation.x=angle
      else part.rotation.z=angle
      if(action==='press') stroke.current=performance.now()
      else part.position.z+=offset
    }
    gl.shadowMap.needsUpdate=true
    invalidate()
    return ()=>{
      if(guard) guard.rotation.x=0
      if(part && origin) {
        part.position.copy(origin)
        part.rotation.z=part.rotation.x=0
      }
    }
  },[motion,meshes,invalidate,gl])
  const start=useRef(0)
  const active=useRef<{part:Mesh;axis:'x'|'z';origin:number;delta:number}|null>(null)
  useLayoutEffect(()=>{
    start.current=press?performance.now():0
    invalidate()
    if(!systems || !press || switches.includes(press.id)) return
    const part=meshes[press.id],axis=press.id.startsWith('disc-')?'x':'z'
    const origin=part.position[axis]
    const delta=axis==='x'?(press.id==='disc-1'?.002:-.002):press.action==='pull'?.005:press.action==='push'?-.003:-.00135
    active.current={part,axis,origin,delta}
    return ()=>{part.position[axis]=origin;active.current=null}
  },[press,invalidate,meshes,systems])
  useFrame(()=>{
    const t=Math.min(1,(performance.now()-start.current)/156)
    for(const id of switches) {
      const latched=id==='bat-1'?state.bat1:id==='bat-2'?state.bat2:state.externalInUse
      meshes[id].position.z=.004-(latched?.0008:0)-(press?.id===id?.00135*Math.sin(Math.PI*t):0)
    }
    if(active.current) {
      const {part,axis,origin,delta}=active.current
      part.position[axis]=origin+delta*Math.sin(Math.PI*t)
    }
    if(motion?.node && motion.action==='press') {
      const part=meshes[motion.node]
      const dt=Math.min(1,(performance.now()-stroke.current)/295)
      const z=scene.getObjectByName(motion.node)!.position.z
      part.position.z=z+motion.offset*Math.sin(Math.PI*dt)
      if(dt<1) invalidate()
    }
    if(t<1) invalidate()
  })
  return <>
    <primitive object={root} dispose={null}/>
    {systems && <>
      <pointLight position={[-.2,.21,-.123]} color="#ffd9b0" distance={1.68} intensity={ground?.dome?.54:0}/>
      <pointLight position={[-1.03,.12,-.28]} color="#ef2a13" distance={1.01} intensity={ground?.beacon?.18:0}/>
    </>}
    <hemisphereLight args={['#e4f0ff','#d2ac8d',night?.28:dusk?.48:.9]}/>
    <directionalLight castShadow position={dusk?[-1.47,.12,.67]:[-1.47,.35,.49]} intensity={night?.35:dusk?2.24:2.92}
      color={night?'#8aa9ff':dusk?'#ffa35c':'#ffe4c5'} shadow-mapSize={[shadow,shadow]} shadow-radius={shadow/1152} shadow-normalBias={.00036}
      shadow-bias={-.00008} shadow-camera-near={.05} shadow-camera-far={4}
      shadow-camera-left={-1.4} shadow-camera-right={1.4} shadow-camera-top={1.25} shadow-camera-bottom={-1.26}/>
    <directionalLight color="#c8e0ff" position={[.58,-.8,.35]} intensity={night?.28:dusk?.46:.77}/>
    <pointLight position={[-.45,.08,-.22]} color="#ffac61" distance={1.16} intensity={source?(night?.083:dusk?.045:0):0}/>
    <pointLight position={[-.1,-.06,-.48]} color="#ffba77" distance={1.08} intensity={source?(night?.052:dusk?.029:0):0}/>
  </>
}
