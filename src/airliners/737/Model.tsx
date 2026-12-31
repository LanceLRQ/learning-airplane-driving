import { useJetMix } from '../jetSound'
import { boeingContact, boeingMix } from './sound'
import { useCallback, useEffect, useLayoutEffect, useMemo } from 'react'
import { useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { renderScale, useCockpitDisplay } from '../../CockpitDisplay'
import { type BufferGeometry, type CanvasTexture, Mesh, type MeshStandardMaterial } from 'three'
import { cockpitMaterials } from '../../cockpitMaterials'
import type { Avionics } from './avionics'
import { avionicsLamps } from './avionicsPanel'
import { engineDisplay, type Engines } from './engines'
import { modeLamps } from './modePanel'
import { modeNodes, type Modes } from './modes'
import { instrument } from './instruments'
import { powerIndications, type PowerState } from './power'
import type { Motion, Pulse } from './motion'
import { useMechanics } from '../../useMechanics'
import { boeingMechanisms } from './pose'
import { displayGlass, legendLight } from './surfaces'
import { systemIndications, type Systems } from './systems'

type Props={step:number|undefined;onPose?:()=>void;state:PowerState; night:boolean; motion?:Motion; pulse?:Pulse; systems?:Systems|Engines; avionics?:Avionics; modes?:Modes}
type Part=Mesh<BufferGeometry,MeshStandardMaterial>
const alarms:string[]=modeNodes.filter(id=>id.includes('reset-'))
const powerWindows=new Set(['ground-available','transfer-1','transfer-2','source-1','source-2','gen-off-1','gen-off-2','apu-off-bus'])

export function Model({step,onPose,state,night,motion,pulse,systems,avionics,modes}:Props) {
  const {scene}=useGLTF('/737/cockpit.glb',false,false)
  const {gl,invalidate}=useThree()
  const {light,quality,interrupted}=useCockpitDisplay()
  const dusk=light==='dusk'
  const {shadow}=renderScale[quality]
  const {root,meshes,disposeMaterials,pose}=useMemo(()=>{
    const root=scene.clone()
    const disposeMaterials=cockpitMaterials(root,'737')
    const meshes:Record<string,Part>={}
    root.traverse(obj=>{
      if(!(obj instanceof Mesh)) return
      const mat=obj.material
      if(mat.name==='Contact') {
        mat.color.setHex(0)
        mat.depthWrite=false
        obj.raycast=()=>{}
      }
      if(mat.name==='Lens') mat.roughness=.54
      if(mat.name==='Glass'&&obj.name!=='duct-press'&&obj.name!=='air-temp') obj.raycast=()=>{}
      if(mat.name==='Legend'||mat.name==='Ink') {
        if(mat.name==='Ink') mat.color.setHex(0x191c21)
        mat.depthWrite=false
        mat.alphaTest=.055
      }
      obj.castShadow=!mat.transparent
      obj.receiveShadow=true
      meshes[obj.name]=obj
    })
    return {root,meshes,disposeMaterials,pose:boeingMechanisms(meshes)}
  },[scene])
  const s=useMemo(()=>powerIndications(state),[state])
  const i=useMemo(()=>systems&&systemIndications(systems),[systems])
  useJetMix(step,meshes,boeingContact,systems?boeingMix(systems,i):{apu:Number(state.apuRunning)})
  const dynamic=!!avionics,flight=!!modes
  const panel=motion?.['panel-light']??0
  const flood=motion?.['flood-light']??0
  useEffect(()=>disposeMaterials,[disposeMaterials])
  useLayoutEffect(()=>{
    const active:Record<string,boolean>={
      'ground-available':s.available,'apu-off-bus':s.apuOffBus,
      'transfer-1':s.transferOff,'transfer-2':s.transferOff,'source-1':s.transferOff,'source-2':s.transferOff,
      'gen-off-1':s.standby,'gen-off-2':s.standby,'drive-1':s.standby,'drive-2':s.standby,...i?.lamps
    }
    for(const [name,obj] of Object.entries(meshes)) {
      const m=obj.material
      if(name==='duct-left'||name==='duct-right'||name==='air-temp-needle') {
        m.emissive.setHex(0xffdba2)
        m.emissiveIntensity=night&&i?.readable?.44:0
      }
      if(m.name==='Legend') {
        if(name.endsWith('Text')) {
          const id=name.slice(0,-4)
          const blue=id==='ground-available'||id==='apu-off-bus'||id.startsWith('gen-off')||id.startsWith('valve-')
          const on=active[id]
          // 配电灯熄灭时只隐藏透光字，保留灯窗本体的反射和点读。
          if(powerWindows.has(id)) obj.visible=on
          const glass=meshes[id].material
          glass.color.setHex(on?(blue?0x12396c:0x392815):0x0b0d10)
          // 在模式课中，左右 A/P、A/T 灯窗和亮字由下方闪灯逻辑控制，暂停时也要保留。
          if(flight&&alarms.includes(id)) continue
          glass.emissive.setHex(on?(blue?0x0079e9:0x96531b):0)
          glass.emissiveIntensity=id.startsWith('valve-')?.21:night?.48:1.1
          m.color.setHex(on?(blue?0xeaf7ff:0xffb848):0x756f60)
          m.emissive.setHex(on?(blue?0xb5e3ff:0xff960d):0)
          m.emissiveIntensity=id.startsWith('valve-')?.8:night?1.8:3.7
        } else legendLight(obj,s.pfd,light,panel)
      }
    }
    gl.shadowMap.needsUpdate=true
    invalidate()
  },[s,i,gl,meshes,invalidate,night,light,panel,flight])

  useLayoutEffect(()=>{
    if(!avionics) return
    for(const [name,on] of Object.entries(avionicsLamps(avionics))) {
      const m=meshes[name].material
      const color=name==='exec-light'?0xffad18:name.startsWith('audio-')||name.startsWith('right-audio-')?0xf5fff9:0x65f777
      m.emissive.setHex(on?color:0)
      m.emissiveIntensity=night?1.45:3.9
    }
    invalidate()
  },[avionics,night,meshes,invalidate])

  useLayoutEffect(()=>{
    if(!modes) return
    const lights=modeLamps(modes)
    for(const [id,on] of Object.entries(lights)) {
      if(alarms.includes(id)) continue
      const m=meshes[id].material
      m.emissive.setHex(on?0x64f880:0)
      m.emissiveIntensity=night?1.55:4
    }
    let bright=true
    function blink() {
      for(const id of alarms) {
        const glass=meshes[id].material,legend=meshes[id+'Text'].material
        const on=lights[id]
        glass.emissive.setHex(on?0xfc2016:0)
        glass.emissiveIntensity=(bright?1:.2)*(night?.29:.73)
        legend.color.setHex(on?0xffeee5:0x756f60)
        legend.emissive.setHex(on?0xffccad:0)
        legend.emissiveIntensity=bright?1.83:.56
      }
      bright=!bright
      invalidate()
    }
    blink()
    if(!interrupted&&!modes.paused&&alarms.some(id=>lights[id])) {
      const timer=window.setInterval(blink,480)
      return ()=>window.clearInterval(timer)
    }
  },[modes,night,meshes,invalidate,interrupted])

  const travel=useMechanics(step,!!motion&&!systems)
  useLayoutEffect(()=>{
    pose({state,systems,motion,pulse},travel)
    meshes['duct-left'].rotation.z=-(i?.duct?.[0]??0)*Math.PI/60
    meshes['duct-right'].rotation.z=-(i?.duct?.[1]??0)*Math.PI/60
    meshes['air-temp-needle'].rotation.z=-(i?.temperature??0)*2.6*Math.PI/180
    meshes['park-light'].material.emissive.setHex(motion?.['parking-brake']&&(systems?state.battery:s.pfd)?0xff1000:0)
    gl.shadowMap.needsUpdate=true
    invalidate()
  },[step,state,s,i,systems,motion,pulse,gl,meshes,pose,travel,invalidate])
  // 视区在 R3F 提交新情景的实际杆位后才能重新接受操作。
  useLayoutEffect(()=>onPose?.(),[onPose])
  // 地面演示保留原预选窗。空中固定样本另读机型的目标与实际值。
  const {heading=0,speed=0,altitude=0,vs=0,course=0,'right-course':right=0}=motion??{}
  // 拨动与显示无关的机械件时，不重建整套屏幕纹理。
  const engines=systems&&'eng' in systems?systems:undefined
  const display=useMemo(()=>i&&{readable:i.readable,hyd:i.hyd,fuel:i.fuel,engines:engines&&engineDisplay(engines)},
    [i?.readable,i?.hyd?.[0],i?.hyd?.[1],i?.fuel,engines?.left.phase,engines?.right.phase,engines?.eng])
  const lightDisplays=useCallback((group:'fixed'|'pfd'|'target'|'cdu'|'map'|'radio',targets?:Motion,unit?:Avionics,sample?:Modes)=>{
    const maps:CanvasTexture[]=[]
    for(const [name,{material:m}] of Object.entries(meshes)) {
      if(m.name!=='Display') continue
      const kind=dynamic&&name==='cdu'?'cdu':(dynamic||flight)&&name.endsWith('nd')?'map':
        dynamic&&/^(?:xpdr|(?:right-)?rtp-(active|standby))$/.test(name)?'radio':name.endsWith('Window')?'target':name.endsWith('pfd')||flight&&name==='isfd'?'pfd':'fixed'
      if(kind!==group) continue
      const map=instrument(name,s,targets,display,unit,sample)
      if(map) {map.anisotropy=8;maps.push(map)}
      displayGlass(m,name,map,light)
    }
    invalidate()
    return ()=>{for(const map of maps) map.dispose()}
  },[light,s,display,meshes,invalidate,dynamic,flight])
  // 输入字符只刷新机长终端，地图只跟随有效计划。
  useLayoutEffect(()=>avionics&&lightDisplays('cdu',undefined,avionics),
    [lightDisplays,avionics?.page,avionics?.scratchpad,avionics?.message,avionics?.pendingChange,avionics?.active])
  useLayoutEffect(()=>avionics&&lightDisplays('map',undefined,avionics),[lightDisplays,avionics?.active])
  useLayoutEffect(()=>avionics&&lightDisplays('radio',undefined,avionics),
    [lightDisplays,avionics?.radios,avionics?.vhf,avionics?.entry,avionics?.code])
  useLayoutEffect(()=>modes&&lightDisplays('map',undefined,undefined,modes),
    [lightDisplays,modes?.leg,modes?.actualHeading,modes?.actualSpeed])
  useLayoutEffect(()=>lightDisplays('fixed'),[lightDisplays])
  useLayoutEffect(()=>lightDisplays('pfd',{speed,altitude},undefined,modes),[lightDisplays,speed,altitude,modes])
  useLayoutEffect(()=>lightDisplays('target',{heading,speed,altitude,vs,course,'right-course':right},undefined,modes),
    [lightDisplays,heading,speed,altitude,vs,course,right,modes?.mach,modes?.pitch])

  return <>
    <primitive object={root} dispose={null}/>
    <hemisphereLight args={['#e1efff','#d1b79d',night?.24:dusk?.46:.88]}/>
    <directionalLight castShadow color={night?'#93b9ff':dusk?'#ff9f56':'#ffe7ca'} intensity={night?.29:dusk?2.15:2.72}
      position={dusk?[-1.32,.1,.86]:[-1.32,.25,.67]} shadow-mapSize={[shadow,shadow]} shadow-radius={shadow/1152} shadow-normalBias={.00031}
      shadow-bias={-.00007} shadow-camera-near={.02} shadow-camera-far={4.1}
      shadow-camera-left={-1.2} shadow-camera-right={1.16} shadow-camera-top={1.03} shadow-camera-bottom={-1.08}/>
    <directionalLight color="#c4dcff" position={[.51,-.68,.42]} intensity={night?.21:dusk?.42:.82}/>
    <pointLight color="#ffc17a" position={[-.12,.14,-.28]} intensity={night?(s.pfd?.084:.035):dusk?.062:.051} distance={.92}/>
    <pointLight color="#bfdbfd" position={[-.51,-.115,-.173]} intensity={s.pfd?(night?.042:dusk?.018:0):0} distance={.76}/>
    <pointLight color="#ffbc75" position={[0,-.146,-.078]} intensity={(night?.058:dusk?.044:.038)*(s.pfd?1+flood*.88:.24)} distance={.91}/>
  </>
}
