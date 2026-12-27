import { Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment } from '@react-three/drei'
import { AgXToneMapping, MathUtils, PCFShadowMap, PerspectiveCamera, Raycaster, Vector2, Vector3 } from 'three'
import { Minus, Plus, Timer, X } from 'lucide-react'
import { Probe, type Measurement } from '../Probe'
import './cockpit.css'

type Point=[number,number,number]
export type View={eye:Point;target:Point;up?:Point;fov:number;node?:string;offset?:Point}
type Props={
  label:string
  views:Record<string,View>
  night:boolean
  targets:(string|View)[]
  hit:(name:string,uv?:Vector2)=>void
  lookup:boolean
  aim?:View
  children:ReactNode
}
type SeatProps=Pick<Props,'label'|'lookup'> & {
  shot:{current:Pick<Props,'targets'|'hit'> & {view:View;sync?:()=>void;index:number}}
  zoom:{current:((delta:number)=>void)|null}
  home:()=>void
}

function settle(camera:PerspectiveCamera,target:PerspectiveCamera) {
  camera.position.copy(target.position)
  camera.quaternion.copy(target.quaternion)
  camera.fov=target.fov
  camera.updateProjectionMatrix()
}

// 所有输入最终经过同一条视线。只接受最近实体，保护盖、边框和其它物件能挡住后方按钮。
function Seat({label,shot,home,zoom,lookup}:SeatProps) {
  const {gl,scene,invalidate,size}=useThree()
  const camera=useThree(s=>s.camera) as PerspectiveCamera
  const reset=useRef(home)
  useLayoutEffect(()=>{reset.current=home})
  const destination=useRef(new PerspectiveCamera())
  const moving=useRef(false)
  const loaded=useRef(false)
  useLayoutEffect(()=>{
    const request=shot.current
    function sync() {
      const view=request.view
      const c=destination.current
      c.position.fromArray(view.eye)
      c.up.fromArray(view.up ?? [0,1,0])
      const part=view.node && scene.getObjectByName(view.node)
      if(part) c.lookAt(part.localToWorld(new Vector3(...(view.offset??[0,0,0]))))
      else c.lookAt(...view.target)
      c.fov=Math.min(92,2*Math.atan(Math.tan(view.fov*Math.PI/360)*Math.max(1,1.35*size.height/size.width))*180/Math.PI)
      camera.up.copy(c.up)
      moving.current=loaded.current && !matchMedia('(prefers-reduced-motion: reduce)').matches
      if(!moving.current) settle(camera,c)
      loaded.current=true
      invalidate()
    }
    request.sync=sync
    sync()
    return ()=>{request.sync=undefined}
  },[camera,scene,shot,invalidate,size.width,size.height])

  // 点查可以临时转头和靠近。退出时恢复进入点查那一刻的眼点、朝向和变焦。
  useLayoutEffect(()=>{
    if(!lookup) return
    const saved=camera.clone(),view=shot.current.view
    return ()=>{
      moving.current=false
      shot.current.view=view
      camera.up.copy(saved.up)
      settle(camera,saved)
      invalidate()
    }
  },[lookup,camera,invalidate,shot])

  useFrame((_,dt)=>{
    if(!moving.current) return
    const c=destination.current
    const blend=1-Math.exp(-15*Math.min(.045,dt))
    camera.position.lerp(c.position,blend)
    camera.quaternion.slerp(c.quaternion,blend)
    camera.fov+=(c.fov-camera.fov)*blend
    if(camera.position.distanceTo(c.position)<.0005 && camera.quaternion.angleTo(c.quaternion)<.001 && Math.abs(camera.fov-c.fov)<.05) {
      moving.current=false
      settle(camera,c)
    } else camera.updateProjectionMatrix()
    invalidate()
  })

  useEffect(()=>{
    const canvas=gl.domElement
    canvas.setAttribute('aria-label',label)
    canvas.tabIndex=0
    const ray=new Raycaster()
    function pick(x=0,y=0) {
      if(moving.current) return
      camera.updateMatrixWorld()
      // 连续拨动时，机构已变位，下一帧绘制前也要按新位置拾取。
      scene.updateMatrixWorld()
      ray.setFromCamera(new Vector2(x,y),camera)
      const first=ray.intersectObjects(scene.children,true).find(i=>i.object.visible)
      shot.current.hit(first?.object.name??'',first?.uv)
    }
    function turn(dx:number,dy:number) {
      moving.current=false
      camera.rotateY(dx*camera.fov/60)
      camera.rotateX(dy*camera.fov/60)
      invalidate()
    }
    function magnify(delta:number) {
      moving.current=false
      camera.fov=MathUtils.clamp(camera.fov*Math.exp(delta),8,94)
      camera.updateProjectionMatrix()
      invalidate()
    }
    zoom.current=magnify
    function wheel(e:WheelEvent) {
      e.preventDefault()
      magnify(MathUtils.clamp(e.deltaY*.002,-.23,.23))
    }
    let drag:PointerEvent|undefined
    let rotating=false
    function cancel() {drag=undefined;rotating=false}
    function down(e:PointerEvent) {
      if(!e.isPrimary || drag) return
      canvas.focus({preventScroll:true})
      canvas.setPointerCapture(e.pointerId)
      drag=e
    }
    function move(e:PointerEvent) {
      if(!drag || drag.pointerId!==e.pointerId) return
      const dx=e.clientX-drag.clientX,dy=e.clientY-drag.clientY
      if(!rotating && Math.hypot(dx,dy)<5) return
      rotating=true
      turn(dx*.002,dy*.002)
      drag=e
    }
    function up(e:PointerEvent) {
      if(!drag || drag.pointerId!==e.pointerId) return
      if(!rotating && e.button===0 && Math.hypot(e.clientX-drag.clientX,e.clientY-drag.clientY)<5) {
        const r=canvas.getBoundingClientRect()
        pick((e.clientX-r.left)*2/r.width-1,1-(e.clientY-r.top)*2/r.height)
      }
      cancel()
    }
    function key(e:KeyboardEvent) {
      if(e.altKey||e.metaKey||e.ctrlKey) return
      const step=e.shiftKey?.003:.035
      switch(e.key) {
        case 'ArrowUp':turn(0,step);break
        case 'ArrowDown':turn(0,-step);break
        case 'ArrowRight':turn(-step,0);break
        case 'ArrowLeft':turn(step,0);break
        case '+':case '=':magnify(-.14);break
        case '-':magnify(.14);break
        case 'Home':shot.current.index=-1;reset.current();break
        case 'Enter':
          if(e.repeat) break
          // 快速确认时先完成转场，再从终点沿准星拾取。鼠标仍需点在静止的实物上。
          if(moving.current) {
            moving.current=false
            settle(camera,destination.current)
            invalidate()
          }
          pick()
          break
        case ']':case '[':{
          const {targets,index}=shot.current
          const next=e.key===']'?index+1:Math.max(index,0)-1
          shot.current.index=(next+targets.length)%targets.length
          const target=targets[shot.current.index]
          if(typeof target!=='string') {
            shot.current.view=target
            shot.current.sync?.()
            break
          }
          const obj=scene.getObjectByName(target)
          if(obj) {
            moving.current=false
            camera.lookAt(obj.getWorldPosition(new Vector3()))
            invalidate()
          }
          break
        }
        default:return
      }
      e.preventDefault()
    }
    const menu=(e:MouseEvent)=>e.preventDefault()
    canvas.addEventListener('pointerdown',down)
    canvas.addEventListener('pointermove',move)
    canvas.addEventListener('pointerup',up)
    canvas.addEventListener('lostpointercapture',cancel)
    canvas.addEventListener('blur',cancel)
    window.addEventListener('blur',cancel)
    canvas.addEventListener('keydown',key)
    canvas.addEventListener('wheel',wheel,{passive:false})
    canvas.addEventListener('contextmenu',menu)
    return ()=>{
      cancel()
      zoom.current=null
      canvas.removeEventListener('pointerdown',down)
      canvas.removeEventListener('pointermove',move)
      canvas.removeEventListener('pointerup',up)
      canvas.removeEventListener('lostpointercapture',cancel)
      canvas.removeEventListener('blur',cancel)
      window.removeEventListener('blur',cancel)
      canvas.removeEventListener('keydown',key)
      canvas.removeEventListener('wheel',wheel)
      canvas.removeEventListener('contextmenu',menu)
    }
  },[gl,label,camera,invalidate,scene,zoom,shot])
  return null
}

export default function Cockpit({label,views,night,targets,hit,children,lookup,aim}:Props) {
  // R3F 独立提交。按键的目标序列与动作必须和外层已经显示的模式同时切换。
  const shot=useRef<SeatProps['shot']['current']>({view:views.回正,hit,targets,index:-1})
  useLayoutEffect(()=>{
    const current=shot.current
    current.hit=hit
    if(current.targets!==targets) {
      current.targets=targets
      current.index=-1
    }
  },[hit,targets])
  const focus=useCallback((view:View)=>{
    shot.current.view=view
    shot.current.sync?.()
  },[])
  useLayoutEffect(()=>{
    if(aim) focus(aim)
  },[aim,focus])
  const zoom=useRef<((delta:number)=>void)|null>(null)
  const [measuring,measure]=useState(false)
  const [report,setReport]=useState<Measurement|string>()
  const metrics=useRef<HTMLDialogElement>(null)
  const done=useCallback((r:Measurement|string)=>{
    measure(false)
    setReport(r)
  },[])
  return <div className="viewport air-view">
    <section aria-label="机长视区">
      <Suspense fallback={<div className="placeholder" role="status">正在加载三维座舱</div>}>
        <Canvas shadows="percentage" dpr={1} frameloop={measuring?'always':'demand'}
          gl={{antialias:true,powerPreference:'high-performance'}} camera={{near:.005,far:24}}
          onCreated={({gl})=>{
            gl.toneMapping=AgXToneMapping
            gl.toneMappingExposure=1.16
            gl.shadowMap.type=PCFShadowMap
            gl.shadowMap.autoUpdate=false
          }} fallback={<div className="placeholder">需要启用 WebGL 2。</div>}>
          <Environment files="/scenery/airfield.hdr" background backgroundIntensity={night?.018:.79}
            environmentIntensity={night?.085:.48} backgroundRotation={[0,2.45,0]} environmentRotation={[0,2.45,0]}/>
          <Seat lookup={lookup} label={label} shot={shot} zoom={zoom} home={()=>focus(views.回正)}/>
          {children}
          {measuring && <Probe night={night} done={done}/>}
        </Canvas>
      </Suspense>
      <span aria-hidden="true" className="air-aim"/>
    </section>
    <footer>
      <div className="tools">{Object.keys(views).map(name=>
        <button key={name} className="text" onClick={()=>focus(views[name])}>{name}</button>)}</div>
      <div className="inline">
        <button className="tool" aria-label="拉远" onClick={()=>zoom.current?.(.15)}><Minus/></button>
        <button className="tool" aria-label="放大" onClick={()=>zoom.current?.(-.15)}><Plus/></button>
        <button className="tool" aria-label="性能测量" title="性能测量" onClick={()=>metrics.current?.showModal()}><Timer/></button>
      </div>
    </footer>
    <dialog ref={metrics} aria-label="性能测量">
      <div className="row"><h2>性能测量</h2><button aria-label="关闭" className="tool" onClick={()=>metrics.current?.close()}><X/></button></div>
      {measuring?<p>正在测量。保持窗口可见，不改变光照和尺寸。</p>:<>
        {typeof report==='string'?<p>{report}</p>:report && <dl className="readings" data-p95={report.p95} data-duration={report.ms}>
          <dt>{report.night?'夜间':'日间'} · 绘制缓冲区</dt><dd>{report.width} × {report.height}</dd>
          <dt>平均帧率</dt><dd>{report.fps.toFixed(1)} fps</dd>
          <dt>帧间隔 P95</dt><dd>{report.p95.toFixed(2)} ms</dd>
          <dt>最长帧</dt><dd>{report.max.toFixed(2)} ms</dd>
          <dt>样本数</dt><dd>{report.samples.toLocaleString()}</dd>
          <dt>绘制调用 / 纹理数</dt><dd>{report.calls} / {report.textures}</dd>
          <dt>三角面数</dt><dd>{report.triangles.toLocaleString()}</dd>
        </dl>}
        <button className="primary" onClick={()=>{measure(true);metrics.current?.close()}}>开始测量 60 秒</button>
      </>}
    </dialog>
  </div>
}
