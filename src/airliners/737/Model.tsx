import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { renderScale, useCockpitDisplay } from '../../CockpitDisplay'
import { type BufferGeometry, type CanvasTexture, Mesh, type MeshStandardMaterial, Vector3 } from 'three'
import { cockpitMaterials } from '../../cockpitMaterials'
import type { Avionics } from './avionics'
import { avionicsLamps } from './avionicsPanel'
import { engineDisplay, type Engines } from './engines'
import { modeLamps } from './modePanel'
import type { Modes } from './modes'
import { instrument } from './instruments'
import { powerIndications, type PowerState } from './power'
import type { Motion, Pulse } from './motion'
import { systemIndications, type Systems } from './systems'

type Props={state:PowerState; night:boolean; stroke?:{on:boolean}; motion?:Motion; pulse?:Pulse; systems?:Systems|Engines; avionics?:Avionics; modes?:Modes}
type Part=Mesh<BufferGeometry,MeshStandardMaterial>

export function Model({state,night,stroke,motion,pulse,systems,avionics,modes}:Props) {
  const {scene}=useGLTF('/737/cockpit.glb')
  const {gl,invalidate}=useThree()
  const {light,quality}=useCockpitDisplay()
  const dusk=light==='dusk'
  const {shadow}=renderScale[quality]
  const {root,meshes,disposeMaterials,rest}=useMemo(()=>{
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
      if(mat.name==='Display') mat.envMapIntensity=1.77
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
    const rest=Object.fromEntries(Object.entries(meshes).map(([name,mesh])=>[name,mesh.position.clone()]))
    return {root,meshes,disposeMaterials,rest}
  },[scene])
  const s=useMemo(()=>powerIndications(state),[state])
  const i=useMemo(()=>systems&&systemIndications(systems),[systems])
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
          const glass=meshes[id].material
          glass.color.setHex(on?(blue?0x12396c:0x392815):0x0b0d10)
          glass.emissive.setHex(on?(blue?0x0079e9:0x96531b):0)
          glass.emissiveIntensity=id.startsWith('valve-')?.21:night?.48:1.1
          m.color.setHex(on?(blue?0xeaf7ff:0xffb848):0x756f60)
          m.emissive.setHex(on?(blue?0xb5e3ff:0xff960d):0)
          m.emissiveIntensity=id.startsWith('valve-')?.8:night?1.8:3.7
        } else {
          m.color.setHex(0xf3eee2)
          m.emissive.setHex(0xffb970)
          const local=[obj.parent?.name,obj.parent?.parent?.name].some(id=>id==='Aft'||id==='Stand')
          m.emissiveIntensity=s.pfd?(night?1.31:.18)*(local?1+panel*.42:1):0
        }
      }
    }
    gl.shadowMap.needsUpdate=true
    invalidate()
  },[s,i,gl,meshes,invalidate,night,panel])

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
    const alarms=Object.keys(lights).filter(id=>id.includes('reset-'))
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
    if(!modes.paused&&alarms.some(id=>lights[id])) {
      const timer=window.setInterval(blink,480)
      return ()=>window.clearInterval(timer)
    }
  },[modes,night,meshes,invalidate])

  // 独立机构演示只改变本模型的杆位。退出时所有节点都回到课程快照。
  useLayoutEffect(()=>{
    const at=(key:string)=>motion?.[key]??0
    const x=(key:string,angle:number)=>{meshes[key].rotation.x=angle}
    const z=(key:string,angle:number)=>{meshes[key].rotation.z=angle}
    const slide=(key:string,dy:number,dz:number)=>{
      meshes[key].position.copy(rest[key])
      meshes[key].position.y+=dy
      meshes[key].position.z+=dz
    }
    x('bat-guard',(motion?at('bat-guard'):state.guardOpen)?-1.76:0)
    x('bat',(motion?!at('bat'):state.battery)?.39:-.39)
    // 网格在 OFF 位已向上倾斜 0.37 弧度。运行中回到 ON 中位，换源不会关停 APU。
    x('apu',(systems?['on','starting','running'].includes(systems.apu):state.apuRunning)?.37:0)
    z('duct-left',-(i?.duct?.[0]??0)*Math.PI/60)
    z('duct-right',-(i?.duct?.[1]??0)*Math.PI/60)
    z('air-temp-needle',-(i?.temperature??0)*2.6*Math.PI/180)
    z('temp-source',systems?(at('temp-source')?-1:1)*132*Math.PI/180:0)
    for(const key of ['standby-power','bus-transfer']) meshes[key].rotation.y=-1.75*at(key)
    meshes['standby-switch'].rotation.y=.4*(1+at('standby-switch'))
    meshes['bus-switch'].rotation.y=.42-.84*at('bus-switch')
    for(const p of ['','right-']) {
      x(p+'trim',at('trim')*.56)
      const dy=-.006*at('trim')
      slide(p+'trim-pointer',dy,Math.sqrt(.135**2-(dy-.024)**2)-Math.sqrt(.135**2-.024**2))
      z(p+'wheel',at('wheel')*-.16)
      const axis=new Vector3(235,0,p?92:-92).normalize()
      meshes[p+'shade'].setRotationFromAxisAngle(axis,at(p+'shade')*.93)
      x(p+'fd',-.78*at(p+'fd'))
      for(const k of ['course','map-light','chart-light','cdu-brt','rtp-coarse','rtp-fine','range','baro','minimums','efis']) {
        z(p+k,-.28*at(p+k))
      }
      for(let i=0;i<16;i++) z(p+'audio-'+i,-.27*at(p+'audio-'+i))
    }
    for(const n of [1,2]) {
      x('start-'+n,-1.16*at('start-'+n))
      x('thrust-'+n,-.33*at('thrust-'+n))
      z('eng-start-'+n,-Math.PI/4*at('eng-start-'+n))
      z('irs-mode-'+n,-Math.PI/4*at('irs-mode-'+n))
      x('pack-'+n,.42*at('pack-'+n)-.36)
      x('bleed-'+n,.72*(at('bleed-'+n)-1))
      for(const k of ['ctr','fwd','aft']) x('fuel-'+k+'-'+n,.72*at('fuel-'+k+'-'+n))
    }
    for(let i=0;i<4;i++) x('hyd-'+i,.72*at('hyd-'+i))
    x('isolation',.36+.42*at('isolation'))
    x('beacon',.74*at('beacon'))
    x('apu-bleed',.72*at('apu-bleed'))
    x('at-arm',-.78*at('at-arm'))
    slide('disengage',-.011*at('disengage'),0)
    x('speed-brake',.31*at('speed-brake'))
    x('flaps',.12*at('flaps'))
    slide('parking-brake',-.006*at('parking-brake'),.026*at('parking-brake'))
    meshes['park-light'].material.emissive.setHex(at('parking-brake')&&(systems?state.battery:s.pfd)?0xff1000:0)
    x('vs',.23*at('vs'))
    for(const k of ['heading','speed','altitude','bank']) z(k,-.29*at(k))
    z('xpdr-mode',-.815*at('xpdr-mode'))
    meshes['xpdr-select'].rotation.y=.33*at('xpdr-select')
    z('autobrake',-Math.PI/5*at('autobrake'))
    z('panel-light',-2.16*(panel+1))
    z('flood-light',-2.16*flood)
    gl.shadowMap.needsUpdate=true
    invalidate()
  },[state,s,i,systems,motion,panel,flood,gl,meshes,rest,invalidate])
  // 地面演示保留原预选窗。空中固定样本另读机型的目标与实际值。
  const {heading=0,speed=0,altitude=0,vs=0,course=0,'right-course':right=0}=motion??{}
  // 拨动与显示无关的机械件时，不重建整套屏幕纹理。
  const engines=systems&&'eng' in systems?systems:undefined
  const display=useMemo(()=>i&&{readable:i.readable,hyd:i.hyd,fuel:i.fuel,engines:engines&&engineDisplay(engines)},
    [i?.readable,i?.hyd?.[0],i?.hyd?.[1],i?.fuel,engines?.left.phase,engines?.right.phase,engines?.eng])
  const dynamic=!!avionics,flight=!!modes
  const lightDisplays=useCallback((group:'fixed'|'pfd'|'target'|'cdu'|'map'|'radio',targets?:Motion,unit?:Avionics,sample?:Modes)=>{
    const maps:CanvasTexture[]=[]
    for(const [name,{material:m}] of Object.entries(meshes)) {
      if(m.name!=='Display') continue
      const kind=dynamic&&name==='cdu'?'cdu':(dynamic||flight)&&name.endsWith('nd')?'map':
        dynamic&&/^(?:xpdr|(?:right-)?rtp-(active|standby))$/.test(name)?'radio':name.endsWith('Window')?'target':name.endsWith('pfd')||flight&&name==='isfd'?'pfd':'fixed'
      if(kind!==group) continue
      if(unit&&(name==='cdu'||name==='xpdr')) m.roughness=.36
      const map=instrument(name,s,targets,display,unit,sample)
      if(map) {map.anisotropy=8;maps.push(map)}
      m.emissiveMap=map??null
      m.emissive.setHex(0xffffff)
      m.emissiveIntensity=map?(night?.9:1.96):0
      m.needsUpdate=true
    }
    invalidate()
    return ()=>{for(const map of maps) map.dispose()}
  },[night,s,display,meshes,invalidate,dynamic,flight])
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

  // 拨杆回弹只影响机构，接触器状态由操作事件确定。
  const start=useRef(0)
  useLayoutEffect(()=>{
    start.current=stroke||pulse?performance.now():0
    if(!stroke) meshes['grd-pwr'].rotation.x=0
    invalidate()
    return ()=>{
      if(!pulse) return
      const mesh=meshes[pulse.node]
      mesh.position.copy(rest[pulse.node])
      // 紧接着读灯也会结束瞬时动画。START 的释放位置是 ON。
      mesh.rotation.x=pulse.node==='apu'?.37:0
    }
  },[stroke,pulse,meshes,rest,invalidate])
  useFrame(()=>{
    if(!start.current) return
    const t=Math.min(1,(performance.now()-start.current)/285)
    const amount=Math.sin(Math.PI*t)
    if(pulse) {
      const mesh=meshes[pulse.node]
      if(pulse.node==='apu') mesh.rotation.x=.37+.37*amount
      else if(/^(gen-|apu-gen-|grd-pwr)/.test(pulse.node)) mesh.rotation.x=pulse.sign*.43*amount
      else {
        mesh.position.copy(rest[pulse.node])
        if(pulse.node.startsWith('at-disc-')) mesh.position.x+=(pulse.node==='at-disc-1'?1:-1)*.003*amount
        else if(pulse.node.endsWith('ap-disc')) mesh.position.x+=(pulse.node==='ap-disc'?-1:1)*.003*amount
        else if(pulse.node.endsWith('ptt')) mesh.position.x+=(pulse.node==='ptt'?1:-1)*.003*amount
        else mesh.position.z-=(pulse.node.includes('reset-')?.00042:.0023)*amount
      }
    } else meshes['grd-pwr'].rotation.x=(stroke?.on?.43:-.43)*amount
    if(t<1) invalidate()
    else start.current=0
  })
  return <>
    <primitive object={root} dispose={null}/>
    <hemisphereLight args={['#e1efff','#d1b79d',night?.24:dusk?.46:.88]}/>
    <directionalLight castShadow color={night?'#93b9ff':dusk?'#ff9f56':'#ffe7ca'} intensity={night?.29:dusk?2.15:2.72}
      position={dusk?[-1.32,.1,.86]:[-1.32,.25,.67]} shadow-mapSize={[shadow,shadow]} shadow-radius={shadow/1152} shadow-normalBias={.00031}
      shadow-bias={-.00007} shadow-camera-near={.02} shadow-camera-far={4.1}
      shadow-camera-left={-1.2} shadow-camera-right={1.16} shadow-camera-top={1.03} shadow-camera-bottom={-1.08}/>
    <directionalLight color="#c4dcff" position={[.51,-.68,.42]} intensity={night?.21:dusk?.42:.82}/>
    <pointLight color="#ffcd8c" position={[-.12,.12,-.35]} intensity={night?(s.pfd?.092:.037):.069} distance={1.09}/>
    <pointLight color="#b8dcff" position={[-.5,-.23,-.59]} intensity={s.pfd?(night?.019:dusk?.012:0):0} distance={.78}/>
    <pointLight color="#ffd3a1" position={[0,-.144,.128]} intensity={(night?.036:.061)*(s.pfd?1+flood*.88:.24)} distance={1.04}/>
  </>
}
