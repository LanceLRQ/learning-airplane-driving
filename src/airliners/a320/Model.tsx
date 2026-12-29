import { useJetMix } from '../jetSound'
import { airbusContact, airbusMix } from './sound'
import { useEffect, useLayoutEffect, useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import { renderScale, useCockpitDisplay } from '../../CockpitDisplay'
import { useThree } from '@react-three/fiber'
import { type BufferGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry } from 'three'
import { cockpitMaterials } from '../../cockpitMaterials'
import { panelFinish } from './surfaces'
import { useMechanics } from '../../useMechanics'
import { airbusMechanisms, type Pose } from './pose'
import { display, displayPage } from './instruments'
import { isModes } from './modes'
import { isAvionics } from './avionics'
import { ecamKeys, enginePages, wingPumps, systemIndications } from './systems'
import { powerIndications } from './power'

const screens=['pfd','sd','nd','ewd','right-pfd','right-nd']
const switches=['bat-1','bat-2','ext-pwr']

// 指示窗是活动按键的子网格。读电压时只取证，不按相邻电瓶。
export function target(name:string,lookup:boolean) {
  for(const id of switches) if(name===id || lookup && name.startsWith(id)) return id
  if(['external-read','ext-pwrLegend','ext-pwrAvail','ext-pwrOn'].includes(name))
    return lookup?'ext-pwr':'external-read'
  if(name==='Voltage1'||name==='voltage-1') return lookup?'bat-1':'voltage-1'
  if(name==='Voltage2'||name==='voltage-2') return lookup?'bat-2':'voltage-2'
  if(['ElecPlate','ElecLegend','TopBus'].includes(name)) return 'elec'
  if(screens.includes(name)) return name
}

export function Model({step,state,night,press,motion,systems}:Pose & {step:number|undefined;night:boolean}) {
  const {scene}=useGLTF('/a320/cockpit.glb',false,false)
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
      obj.castShadow=!obj.material.transparent
      obj.receiveShadow=true
      if(obj.material.name==='Legend') {
        obj.material.depthWrite=false
        obj.material.alphaTest=.04
      }
      meshes[obj.name]=obj
    })
    // 数字间隙和铭牌留白也属于读数区。矩形与模型的电压镜片及外电铭牌等宽，保留按钮行程。
    const face=new PlaneGeometry(1,1)
    const invisible=new MeshBasicMaterial({visible:false})
    for(const [name,parent,width,height,y] of [
      ['voltage-1','Voltage1',.0314,.0163,0],['voltage-2','Voltage2',.0314,.0163,0],
      ['external-read','ext-pwrLegend',.0221,.005,.01485]
    ] as const) {
      const area=new Mesh(face,invisible)
      area.name=name
      area.position.set(0,y,.0005)
      area.scale.set(width,height,1)
      meshes[parent].add(area)
    }
    return {root,meshes,disposeMaterials:()=>{face.dispose();invisible.dispose();disposeMaterials()},pose:airbusMechanisms(meshes)}
  },[scene])
  const {root,meshes,disposeMaterials,pose}=model
  const walk=motion!==undefined
  const flight=systems && isModes(systems)?systems:undefined
  const fixedPages=useMemo<Record<string,ReturnType<typeof display>>>(()=>({}),[meshes])
  useEffect(()=>()=>{for(const map of Object.values(fixedPages)) map.dispose()},[fixedPages])
  const avionics=systems && isAvionics(systems)?systems:undefined
  const ground=useMemo(()=>systems && systemIndications(systems),[systems])
  useJetMix(step,meshes,airbusContact,systems?airbusMix(systems,ground):{apu:Number(state.apu)})
  useEffect(()=>disposeMaterials,[disposeMaterials])
  useLayoutEffect(()=>{
    const pages:Record<string,ReturnType<typeof display>>={}
    const lit=!!source
    for(const [id,{material:mat}] of Object.entries(meshes)) {
      if(mat.name!=='Display') continue
      const screen=displayPage(id,walk || !!ground?.readable,!!flight)
      const off=avionics && (screen==='efb' && !avionics.tablet || (screen==='rmp'||screen==='rmp-stby') && !avionics.radioOn)
      const page=off?undefined:systems?.selfTest && screen==='sd'?'test':screen
      const cache=flight && page && !['pfd','right-pfd','nd','fcu','isis','ewd'].includes(page)?fixedPages:pages
      mat.emissiveMap=source && page?(cache[page]??=display(page,state,systems)):null
      mat.needsUpdate=true
    }
    const settings={light,quality}
    for(const part of Object.values(meshes)) panelFinish(part,lit,settings)
    meshes.TopBus.material.emissive.setHex(!lit?0:night?0x1e7d34:dusk?0x105425:0)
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
  },[avionics,dusk,external,flight,fixedPages,gl,ground,invalidate,light,meshes,night,quality,source,state,systems,walk])
  const travel=useMechanics(step,walk)
  useLayoutEffect(()=>{
    pose({state,systems,press,motion},travel)
    gl.shadowMap.needsUpdate=true
    invalidate()
  },[step,state,systems,press,motion,pose,travel,gl,invalidate])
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
