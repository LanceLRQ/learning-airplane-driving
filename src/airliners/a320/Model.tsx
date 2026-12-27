import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useGLTF } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { type BufferGeometry, Mesh, MeshStandardMaterial } from 'three'
import { rest, type Motion } from './cockpit'
import { display, displayPage } from './instruments'
import { powerIndications, type PowerState, type Touch } from './power'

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

type ModelProps={state:PowerState;night:boolean;press?:{id:Touch};motion?:Motion}
export function Model({state,night,press,motion}:ModelProps) {
  const {scene}=useGLTF('/a320/cockpit.glb')
  const {gl,invalidate}=useThree()
  const {external,source}=powerIndications(state)
  const model=useMemo(()=>{
    const root=scene.clone()
    const meshes:Record<string,Mesh<BufferGeometry,MeshStandardMaterial>>={}
    root.traverse(obj=>{
      if(!(obj instanceof Mesh)) return
      obj.material=obj.material.clone()
      if(obj.material.map) obj.material.map.anisotropy=8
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
    return {root,meshes}
  },[scene])
  const {root,meshes}=model
  const walk=motion!==undefined
  useEffect(()=>()=>{for(const obj of Object.values(meshes)) obj.material.dispose()},[meshes])
  useLayoutEffect(()=>{
    const pages:Record<string,ReturnType<typeof display>>={}
    for(const [id,{material:mat}] of Object.entries(meshes)) {
      if(mat.name!=='Display') continue
      const page=displayPage(id,walk)
      mat.emissiveMap=page?(pages[page]??=display(page,state)):null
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
    for(const [id,on,color] of [
      ['bat-1Off',!state.bat1,0xffffff],['bat-2Off',!state.bat2,0xffffff],
      ['ext-pwrAvail',external==='AVAIL',0x39ff57],['ext-pwrOn',external==='ON',0x23acff],
      ['gen-1Fault',lit,0xffa615],['gen-2Fault',lit,0xffa615],
      ['Voltage1',true,0xffac19],['Voltage2',true,0xffac19]
    ] as const) {
      const lamp=meshes[id]
      lamp.visible=on
      lamp.material.color.setHex(color)
      lamp.material.emissive.setHex(color)
      lamp.material.emissiveIntensity=night?1.45:2.22
    }
    gl.shadowMap.needsUpdate=true
    invalidate()
    return ()=>{for(const map of Object.values(pages)) map.dispose()}
  },[external,gl,invalidate,meshes,night,source,state,walk])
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
  useLayoutEffect(()=>{
    start.current=press?performance.now():0
    invalidate()
  },[press,invalidate])
  useFrame(()=>{
    const t=Math.min(1,(performance.now()-start.current)/156)
    for(const id of switches) {
      const latched=id==='bat-1'?state.bat1:id==='bat-2'?state.bat2:state.externalInUse
      meshes[id].position.z=.004-(latched?.0008:0)-(press?.id===id?.00135*Math.sin(Math.PI*t):0)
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
    <hemisphereLight args={['#e4f0ff','#d2ac8d',night?.28:.98]}/>
    <directionalLight castShadow position={[-1.47,.35,.49]} intensity={night?.35:2.82}
      color={night?'#8aa9ff':'#ffdfba'} shadow-mapSize={[2048,2048]} shadow-normalBias={.00036}
      shadow-bias={-.00008} shadow-camera-near={.05} shadow-camera-far={4}
      shadow-camera-left={-1.4} shadow-camera-right={1.4} shadow-camera-top={1.25} shadow-camera-bottom={-1.26}/>
    <directionalLight color="#c8e0ff" position={[.58,-.8,.35]} intensity={night?.28:.77}/>
    <pointLight position={[-.45,.08,-.22]} color="#ffac61" distance={1.16} intensity={night && source?.083:0}/>
    <pointLight position={[-.1,-.06,-.48]} color="#ffba77" distance={1.08} intensity={night && source?.052:0}/>
  </>
}
