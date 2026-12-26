import { Suspense, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, OrbitControls } from '@react-three/drei'
import { AgXToneMapping, PCFShadowMap, PerspectiveCamera, Vector3 } from 'three'
import type { OrbitControls as Orbit } from 'three-stdlib'
import { ArrowLeft, Gauge, Minus, Mouse, Plus, RotateCcw } from 'lucide-react'
import { Airframe, offset, type Demonstration } from './Airframe'
import './showroom.css'

const directions = {
  全机:[-.87,.131,-.53],正面:[0,.015,-1],侧面:[-1,.028,0],俯视:[0,1,.001],尾部:[.56,.24,1]
}
// 机身不动，座舱的小观察窗只改变相机与观察点。
const closeUps={
  配平片:[[.74,.98,7.4],[1.83,1.56,8.18]],
  方向舵:[[0,1.61,7.68],[1.94,4.71,10.79]],
  襟翼:[[1.48,2.04,3.39],[3.05,1.18,7.3]]
}
export type View=keyof typeof directions|keyof typeof closeUps
const views=Object.keys(directions) as View[]
type Move = View|'left'|'right'|'up'|'down'|'in'|'out'
const keys:Record<string,Move> = {
  ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',
  '+':'in','=':'in','-':'out',Home:'全机'
}

// 取实际轮廓在当前取景方向上的投影。窄屏、侧视和俯视各自保留翼尖及轮胎。
function frame(orbit:Orbit,view:View,lesson:boolean) {
  const camera=orbit.object as PerspectiveCamera
  if (view==='配平片' || view==='方向舵' || view==='襟翼') {
    const [[x,y,z],[cx,cy,cz]]=closeUps[view]
    camera.fov=23
    camera.updateProjectionMatrix()
    orbit.target.set(x,y,z-offset)
    camera.position.set(cx,cy,cz-offset)
    orbit.update()
    return
  }
  const back=lesson && view==='尾部' ? new Vector3(0,.27,1).normalize() : new Vector3(...directions[view]).normalize()
  const right=new Vector3().crossVectors(camera.up,back).normalize()
  const up=new Vector3().crossVectors(back,right)
  camera.fov=view==='侧面' || view==='正面' || view==='俯视'?13:24
  camera.updateProjectionMatrix()
  const tan=Math.tan(camera.fov*Math.PI/360)
  const target=orbit.target.set(0,1.31,view==='俯视' || view==='侧面'?4.13-offset:0)
  let distance=0
  for (const [width,h,s] of [[5.5,2.2,2.14],[5.5,2.2,3.23],[0,2.71,7.73],[0,2.55,8.28],
    [1.73,.98,7.57],[0,1.25,0],[.3,2.22,.29],[.3,.28,.29],[0,0,1.17],[1.27,0,2.82]]) {
    for(const x of [-width,width]){
      const p=new Vector3(x,h,s-offset).sub(target)
      distance=Math.max(distance,p.dot(back)+Math.max(
        Math.abs(p.dot(right))/(camera.aspect*.84),Math.abs(p.dot(up))/.84
      )/tan)
    }
  }
  // 课内视口较小，给右侧工具和滚转的翼尖预留空间。
  if (lesson) distance=Math.max(distance*1.09,view==='尾部'?3.15/tan:0)
  camera.position.copy(target).addScaledVector(back,Math.max(8,distance))
  orbit.update()
}

type Props={
  movement:RefObject<((action:Move)=>void)|null>
  selected:(name:View|null)=>void
  ready:(loaded:boolean)=>void
  initial:View
  lesson:boolean
}

function Rig({movement,selected,ready,initial,lesson}:Props) {
  const controls=useRef<Orbit>(null)
  const {width,height}=useThree(s=>s.size)
  useLayoutEffect(()=>{
    const orbit=controls.current!
    function move(action:Move) {
      const camera=orbit.object
      if (action==='left' || action==='right')
        orbit.setAzimuthalAngle(orbit.getAzimuthalAngle()+(action==='left'?-.16:.16))
      else if (action==='up' || action==='down')
        orbit.setPolarAngle(Math.max(.001,Math.min(Math.PI-.001,orbit.getPolarAngle()+(action==='up'?-.12:.12))))
      else if (action==='in' || action==='out') {
        camera.position.sub(orbit.target).multiplyScalar(action==='in'?.8:1.25).add(orbit.target)
        orbit.update()
      } else {
        frame(orbit,action,lesson)
        selected(action)
        return
      }
      selected(null)
    }
    movement.current=move
    move(initial)
    ready(true)
    return ()=>{movement.current=null}
  },[width,height,movement,ready,selected,initial,lesson])
  return <OrbitControls ref={controls} enableDamping={false} minDistance={.55} maxDistance={160}
      rotateSpeed={.65} zoomToCursor onChange={()=>selected(null)}/>
}

export default function Showroom({enter}:{enter:()=>void}) {
  return <div className="showroom">
    <div className="ac-wrap showroom-head">
      <a className="ac-more" href="#/hangar/c172"><ArrowLeft/>返回机库</a>
      <h1>Cessna 172 <span>Skyhawk · G1000</span></h1>
      <a className="basics-access" href="#/basics/structure">认识部件</a>
      <button className="ac-action" onClick={enter}><Gauge/>进入座舱</button>
    </div>
    <AircraftView/>
  </div>
}

export function AircraftView({initial='全机',compact=false,...demo}:Demonstration & {initial?:View;compact?:boolean}) {
  const movement=useRef<((action:Move)=>void)|null>(null)
  const [ready,setReady]=useState(false)
  const [view,select]=useState<View|null>(initial)
  const [lost,setLost]=useState(false)
  return <>
    <section className="showroom-view" aria-label="C172 整机观察"
      aria-description={(compact && view ? view+'视角。':'')+'方向键旋转，加减键缩放，Home 回正'}
      aria-busy={!ready || lost} tabIndex={0}
      onKeyDown={e=>{
        if (e.target!==e.currentTarget || e.altKey || e.ctrlKey || e.metaKey) return
        const action=keys[e.key]
        if (action) { e.preventDefault(); e.stopPropagation(); movement.current?.(action) }
      }}>
      {!(compact && lost) && <Canvas frameloop="demand" shadows="percentage" dpr={[1,1.5]}
        fallback={<div className="plane-loading" role="alert">整机观察需要启用 WebGL 2。</div>}
        camera={{fov:24,position:[-10,4,-12],near:.025,far:200}}
        onCreated={({gl})=>{
          gl.toneMapping=AgXToneMapping
          gl.toneMappingExposure=1.08
          gl.shadowMap.type=PCFShadowMap
          gl.domElement.addEventListener('webglcontextlost',()=>{setReady(false);setLost(true)},{once:true})
        }}>
        <Suspense fallback={null}>
          <Environment files="/scenery/airfield.hdr" environmentIntensity={.62} environmentRotation={[0,2.45,0]}/>
          <hemisphereLight args={['#d2e0ff','#a8998e',.43]}/>
          <directionalLight position={[-5,8,-5]} color="#ffe8ce" intensity={3.4} castShadow
            shadow-camera-near={.1} shadow-camera-far={24} shadow-mapSize={[2048,2048]}
            shadow-camera-left={-7} shadow-camera-right={7} shadow-camera-top={6} shadow-camera-bottom={-6}
            shadow-bias={-.00015} shadow-normalBias={.004}/>
          <directionalLight color="#bccfff" position={[4,3,4]} intensity={1.6}/>
          <Rig movement={movement} ready={setReady} selected={select} initial={initial} lesson={!!demo.inputs || !!demo.part}/>
          <Airframe {...demo}/>
          {!demo.motion && <>
            <mesh rotation-x={-Math.PI/2} position-y={-.008} receiveShadow>
              <planeGeometry args={[40,40]}/>
              <shadowMaterial transparent opacity={.21}/>
            </mesh>
            <mesh rotation-x={-Math.PI/2} position-y={-.004}>
              <ringGeometry args={[5.85,5.864,240]}/>
              <meshBasicMaterial color="#98b9db" transparent opacity={.23} depthWrite={false}/>
            </mesh>
            <ContactShadows opacity={.76} scale={16} resolution={768} far={3.5} blur={2.6} frames={1}/>
          </>}
        </Suspense>
      </Canvas>}
      {(!ready || lost) && <div className="plane-loading" role="status">{lost?
        compact?<button className="ac-outline" onClick={()=>setLost(false)}>舵面观察已中断，点击重试</button>:
          <button className="ac-outline" onClick={()=>location.reload()}>三维显示已中断，重新加载</button>:'正在装配整机…'}</div>}
      {!compact && <div className="showroom-zoom">
        <button disabled={!ready} title="放大" aria-label="放大" onClick={()=>movement.current?.('in')}><Plus/></button>
        <button disabled={!ready} title="缩小" aria-label="缩小" onClick={()=>movement.current?.('out')}><Minus/></button>
        <button disabled={!ready} title="回正" aria-label="回正" onClick={()=>movement.current?.('全机')}><RotateCcw/></button>
      </div>}
    </section>
    {!compact && <div className="ac-wrap showroom-foot">
      <div className="showroom-views" role="group" aria-label="观察视角">
        {views.map(v=><button key={v} disabled={!ready} aria-pressed={view===v}
          onClick={()=>movement.current?.(v)}>{v}</button>)}
      </div>
      <span><Mouse/>拖动旋转 · 滚轮缩放 · 右键平移</span>
    </div>}
  </>
}
