import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { type BufferGeometry, type CanvasTexture, Mesh, type MeshStandardMaterial } from 'three'
import { instrument } from './instruments'
import { powerIndications, type PowerState } from './power'

type Props={state:PowerState; night:boolean; stroke?:{on:boolean}}
type Part=Mesh<BufferGeometry,MeshStandardMaterial>

export function Model({state,night,stroke}:Props) {
  const {scene}=useGLTF('/737/cockpit.glb')
  const {gl,invalidate}=useThree()
  const {root,meshes}=useMemo(()=>{
    const root=scene.clone()
    const meshes:Record<string,Part>={}
    root.traverse(obj=>{
      if(!(obj instanceof Mesh)) return
      const mat=obj.material=obj.material.clone()
      if(mat.map) mat.map.anisotropy=8
      if(mat.name==='Contact') {
        mat.color.setHex(0)
        mat.depthWrite=false
        obj.raycast=()=>{}
      }
      if(mat.name==='Display') mat.envMapIntensity=1.77
      if(mat.name==='Legend') {
        mat.depthWrite=false
        mat.alphaTest=.055
      }
      obj.castShadow=!mat.transparent
      obj.receiveShadow=true
      meshes[obj.name]=obj
    })
    return {root,meshes}
  },[scene])
  const s=useMemo(()=>powerIndications(state),[state])
  useEffect(()=>()=>{for(const obj of Object.values(meshes)) obj.material.dispose()},[meshes])
  useLayoutEffect(()=>{
    meshes['bat-guard'].rotation.x=state.guardOpen?-1.76:0
    meshes.bat.rotation.x=state.battery?.39:-.39
    // 网格在 OFF 位已向上倾斜 0.37 弧度。运行中回到 ON 中位，换源不会关停 APU。
    meshes.apu.rotation.x=state.apuRunning ? .37 : 0
    const active:Record<string,boolean>={
      'ground-available':s.available,'apu-off-bus':s.apuOffBus,
      'transfer-1':s.transferOff,'transfer-2':s.transferOff,'source-1':s.transferOff,'source-2':s.transferOff,
      'gen-off-1':s.standby,'gen-off-2':s.standby,'drive-1':s.standby,'drive-2':s.standby
    }
    for(const [name,obj] of Object.entries(meshes)) {
      const m=obj.material
      if(m.name==='Legend') {
        if(name.endsWith('Text')) {
          const id=name.slice(0,-4)
          const blue=id==='ground-available'||id==='apu-off-bus'||id.startsWith('gen-off')
          const on=active[id]
          const glass=meshes[id].material
          glass.color.setHex(on?(blue?0x12396c:0x392815):0x0b0d10)
          glass.emissive.setHex(on?(blue?0x0079e9:0x96531b):0)
          glass.emissiveIntensity=night?.48:1.1
          m.color.setHex(on?(blue?0xeaf7ff:0xffb848):0x756f60)
          m.emissive.setHex(on?(blue?0xb5e3ff:0xff960d):0)
          m.emissiveIntensity=night?1.8:3.7
        } else {
          m.color.setHex(0xf3eee2)
          m.emissive.setHex(0xffb970)
          m.emissiveIntensity=s.pfd?(night?1.31:.18):0
        }
      }
    }
    gl.shadowMap.needsUpdate=true
    invalidate()
  },[state,s,gl,meshes,invalidate,night])
  useLayoutEffect(()=>{
    const maps:CanvasTexture[]=[]
    for(const [name,{material:m}] of Object.entries(meshes)) {
      if(m.name!=='Display') continue
      const map=instrument(name,s)
      if(map) maps.push(map)
      m.emissiveMap=map??null
      m.emissive.setHex(0xffffff)
      m.emissiveIntensity=map?(night?.9:1.96):0
      m.needsUpdate=true
    }
    invalidate()
    return ()=>{for(const map of maps) map.dispose()}
  },[night,s,meshes,invalidate])

  // 拨杆回弹只影响机构，接触器状态由操作事件确定。
  const start=useRef(0)
  useLayoutEffect(()=>{
    start.current=stroke?performance.now():0
    if(!stroke) meshes['grd-pwr'].rotation.x=0
    invalidate()
  },[stroke,meshes,invalidate])
  useFrame(()=>{
    if(!start.current) return
    const t=Math.min(1,(performance.now()-start.current)/285)
    meshes['grd-pwr'].rotation.x=(stroke?.on?.43:-.43)*Math.sin(Math.PI*t)
    if(t<1) invalidate()
    else start.current=0
  })
  return <>
    <primitive object={root} dispose={null}/>
    <hemisphereLight args={['#e1efff','#d1b79d',night?.24:.96]}/>
    <directionalLight castShadow color={night?'#93b9ff':'#ffe4c4'} intensity={night?.29:2.6}
      position={[-1.32,.25,.67]} shadow-mapSize={[2048,2048]} shadow-normalBias={.00031}
      shadow-bias={-.00007} shadow-camera-near={.02} shadow-camera-far={4.1}
      shadow-camera-left={-1.2} shadow-camera-right={1.16} shadow-camera-top={1.03} shadow-camera-bottom={-1.08}/>
    <directionalLight color="#c4dcff" position={[.51,-.68,.42]} intensity={night?.21:.82}/>
    <pointLight color="#ffcd8c" position={[-.12,.12,-.35]} intensity={night?(s.pfd?.092:.037):.069} distance={1.09}/>
    <pointLight color="#b8dcff" position={[-.5,-.23,-.59]} intensity={night && s.pfd?.019:0} distance={.78}/>
  </>
}
