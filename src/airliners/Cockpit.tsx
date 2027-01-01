import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { renderScale, useCockpitDisplay } from '../CockpitDisplay'
import { detour } from './eyePath'
import { knobWheel } from '../knobWheel'
import { useHeadTurn } from '../useHeadTurn'
import { CockpitCanvas } from '../CockpitCanvas'
import { AgXToneMapping, MathUtils, PCFShadowMap, PerspectiveCamera, Quaternion, Raycaster, Vector2, Vector3 } from 'three'
import { Minus, Plus, Timer, X } from 'lucide-react'
import { Probe, Result, type Measurement } from '../Probe'
import './cockpit.css'

type Point=[number,number,number]
export type View={eye:Point;target:Point;up?:Point;fov:number;node?:string;offset?:Point}
export type Dial={label:string;turn:(step:1|-1)=>void;press?:(action:'push'|'pull')=>void}
type Spot={name:string;x:number;y:number;offset:number}
type Props={
  label:string
  busy?:boolean
  views:Record<string,View>
  night:boolean
  targets:(string|View)[]
  onTarget?:(index:number)=>void
  hit:(name:string,uv?:Vector2)=>void
  dial?:(name:string)=>Dial|undefined
  drag?:(name:string)=>((step:1|-1)=>void)|undefined
  hold?:(name:string)=>((released:boolean,scrolled:boolean)=>void)|undefined
  lookup:boolean
  aim?:View
  children:ReactNode
}
type SeatProps=Pick<Props,'label'|'lookup'> & {
  interactive:boolean
  show:(spot?:Spot)=>void
  shot:{current:Pick<Props,'targets'|'onTarget'|'hit'|'hold'|'dial'|'drag'> & {view:View;spot?:Spot;sync?:()=>void;index:number;previous?:()=>void;save?:()=>void}}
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
function Seat({label,shot,home,zoom,lookup,interactive,show}:SeatProps) {
  const {gl,scene,invalidate,size}=useThree()
  const {interrupted}=useCockpitDisplay()
  const camera=useThree(s=>s.camera) as PerspectiveCamera
  const reset=useRef(home)
  useLayoutEffect(()=>{reset.current=home})
  const destination=useRef(new PerspectiveCamera())
  const moving=useRef(false)
  const via=useRef<Vector3 | undefined>(undefined)
  const lean=useRef<{eye:Vector3;fov:number;aim?:{point:Vector3;limit:number}} | undefined>(undefined)
  const loaded=useRef(false)
  const {smooth,stop,glide}=useHeadTurn()
  const animate=useRef(smooth)
  useLayoutEffect(()=>{
    animate.current=smooth
    if(!smooth && moving.current) {
      moving.current=false
      settle(camera,destination.current)
      invalidate()
    }
  },[smooth,camera,invalidate])
  useLayoutEffect(()=>{
    const request=shot.current
    function sync() {
      stop()
      const view=request.view
      const c=destination.current
      c.position.fromArray(view.eye)
      c.up.fromArray(view.up ?? [0,1,0])
      const part=view.node && scene.getObjectByName(view.node)
      if(part) c.lookAt(part.localToWorld(new Vector3(...(view.offset??[0,0,0]))))
      else c.lookAt(...view.target)
      c.fov=Math.min(92,2*Math.atan(Math.tan(view.fov*Math.PI/360)*Math.max(1,1.35*size.height/size.width))*180/Math.PI)
      camera.up.copy(c.up)
      moving.current=loaded.current && animate.current
      lean.current=undefined
      via.current=moving.current?detour(scene,camera.position,c.position):undefined
      if(!moving.current) settle(camera,c)
      loaded.current=true
      invalidate()
    }
    request.sync=sync
    sync()
    return ()=>{request.sync=undefined}
  },[camera,scene,shot,invalidate,size.width,size.height,stop])

  // 点查可以临时转头和靠近。退出时恢复进入点查那一刻的眼点、朝向和变焦。
  useLayoutEffect(()=>{
    if(!lookup) return
    stop()
    const request=shot.current
    function capture() {
      const saved=(moving.current?destination.current:camera).clone()
      const {view,index}=request
      const savedLean=lean.current
      return ()=>{
        moving.current=false
        stop()
        lean.current=savedLean
        request.index=index
        request.view=view
        camera.up.copy(saved.up)
        settle(camera,saved)
        invalidate()
      }
    }
    const restore=capture()
    request.previous=restore
    request.save=()=>{request.previous=capture()}
    return ()=>{
      request.save=undefined
      request.previous=undefined
      restore()
    }
  },[lookup,camera,invalidate,shot,stop])

  useFrame((_,dt)=>{
    if(interrupted || !moving.current) return
    const c=destination.current
    const blend=1-Math.exp(-15*Math.min(.045,dt))
    camera.position.lerp(via.current??c.position,blend)
    if(via.current && camera.position.distanceTo(via.current)<.003) via.current=undefined
    camera.quaternion.slerp(c.quaternion,blend)
    camera.fov+=(c.fov-camera.fov)*blend
    if(camera.position.distanceTo(c.position)<.0005 && camera.quaternion.angleTo(c.quaternion)<.001 && Math.abs(camera.fov-c.fov)<.05) {
      moving.current=false
      settle(camera,c)
    } else camera.updateProjectionMatrix()
    invalidate()
  })

  // 视区改变后机位会重新投影，旧的抓取和推拉按钮随原坐标一起失效。
  useEffect(()=>{
    const canvas=gl.domElement
    canvas.setAttribute('aria-label',label)
    canvas.tabIndex=0
    const ray=new Raycaster()
    let held:ReturnType<NonNullable<Props['hold']>>
    let scrolled=false
    function release(confirmed:boolean) {
      held?.(confirmed,scrolled)
      scrolled=false
      held=undefined
    }
    function pick(x:number,y:number) {
      if(moving.current) return
      camera.updateMatrixWorld()
      // 连续拨动时，机构已变位，下一帧绘制前也要按新位置拾取。
      scene.updateMatrixWorld()
      ray.setFromCamera(new Vector2(x,y),camera)
      return ray.intersectObjects(scene.children,true).find(i=>i.object.visible)
    }
    function pointerPick(e:PointerEvent) {
      const r=canvas.getBoundingClientRect()
      return pick((e.clientX-r.left)*2/r.width-1,1-(e.clientY-r.top)*2/r.height)
    }
    let pendingLayer=0
    function stopHover() {
      clearTimeout(pendingLayer)
    }
    function hide() {
      stopHover()
      if(!shot.current.spot && !canvas.style.cursor) return
      canvas.style.cursor=''
      show()
    }
    function hover(e:PointerEvent) {
      stopHover()
      if(!shot.current.dial || e.buttons || lookup || interrupted) return
      const spot=shot.current.spot
      const x=e.offsetX,y=e.offsetY
      const name=pointerPick(e)?.object.name??''
      const dial=shot.current.dial(name)
      const gap=Math.max(64,Math.min(88,canvas.clientHeight*.09))
      const next={name,x,y,offset:y+gap+24<canvas.clientHeight?gap:-gap}
      // 同一旋钮的刻线和帽体共用锚点。到推拉键的路径会穿过 ALT 外环，
      // 仅保持按钮位置，真正按下仍按当前射线选层。
      if(spot) {
        const active=shot.current.dial(spot.name)
        if(dial && active?.label===dial.label) return
        const toward=(y-spot.y)*Math.sign(spot.offset)
        if(active?.press && toward>0 && toward<=Math.abs(spot.offset)+22 &&
          Math.abs(x-spot.x)<Math.min(80,toward+5)) {
          // 停在外环仍须换层。指针继续行进或进入按钮时取消等待。
          if(dial) pendingLayer=window.setTimeout(()=>show(next),160)
          return
        }
      }
      if(!dial) return hide()
      canvas.style.cursor='ns-resize'
      show(next)
    }
    function turn(dx:number,dy:number) {
      moving.current=false
      camera.rotateY(dx*camera.fov/60)
      camera.rotateX(dy*camera.fov/60)
      invalidate()
    }
    function magnify(delta:number) {
      hide()
      stop()
      moving.current=false
      // 只沿当前准星前探，转头后按新方向重测距离。拉远时退回基准眼点，仍看向同一处。
      const {eye,fov}=lean.current??{eye:camera.position.clone(),fov:camera.fov}
      let aim=lean.current?.aim
      const amount=()=>MathUtils.clamp(2*(1-camera.fov/fov),0,1)
      const before=amount()
      camera.fov=MathUtils.clamp(camera.fov*Math.exp(delta),8,94)
      const after=amount()
      if(after!==before) {
        camera.updateMatrixWorld()
        ray.setFromCamera(new Vector2(),camera)
        const direction=ray.ray.direction
        const toward=(point:Vector3)=>point.clone().sub(camera.position).normalize()
        if(!aim || toward(aim.point).distanceTo(direction)>1e-6) {
          const hit=ray.intersectObject(scene,true)[0]
          aim=hit && {point:hit.point,limit:Math.min(.18*hit.distance,.10)}
        }
        if(after<before) {
          camera.position.lerp(eye,1-after/before)
          if(aim) camera.quaternion.premultiply(new Quaternion().setFromUnitVectors(direction,toward(aim.point)))
        } else if(aim) camera.position.addScaledVector(direction,(after-before)*aim.limit)
      }
      lean.current={eye,fov,aim:after?aim:undefined}
      camera.updateProjectionMatrix()
      invalidate()
    }
    zoom.current=magnify
    let grip:{steps:number;wheel:ReturnType<typeof knobWheel>}|undefined
    function wheel(e:WheelEvent) {
      // 微滚不补短按。按住的拨杆由各自的释放规则处理。
      if(held) scrolled=true
      if(drag && !held) stationary=false
      if(grip) {
        if(e.ctrlKey||e.metaKey) return
        e.preventDefault()
        const step=grip.wheel(e)
        if(step) shot.current.dial?.(origin)?.turn(step)
        return
      }
      if(drag || e.ctrlKey || e.metaKey) return
      e.preventDefault()
      const scale=e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1
      magnify(MathUtils.clamp(e.deltaY*scale*.002,-.23,.23))
    }
    let lever:ReturnType<NonNullable<Props['drag']>>
    let origin=''
    let drag:PointerEvent|undefined
    const orientation=camera.quaternion.clone()
    let rotating=false
    let stationary=false
    function cancel() {
      lever=undefined
      grip=undefined
      release(false)
      if(drag) stop()
      drag=undefined
      rotating=false
    }
    function blur(e?:Event) {
      const next=e instanceof FocusEvent?e.relatedTarget:null
      if(!(next instanceof HTMLElement && next.closest('.air-dial'))) hide()
      stop()
      if(drag && canvas.hasPointerCapture(drag.pointerId)) canvas.releasePointerCapture(drag.pointerId)
      cancel()
    }
    function down(e:PointerEvent) {
      if(!e.isPrimary || drag || held) return
      stop()
      canvas.focus({preventScroll:true})
      canvas.setPointerCapture(e.pointerId)
      stationary=!moving.current
      drag=e
      hide()
      if(!stationary || e.button!==0) return
      const name=pointerPick(e)?.object.name??''
      origin=name
      held=shot.current.hold?.(name)
      if(!held && !lookup && shot.current.dial?.(name)) grip={steps:0,wheel:knobWheel()}
      if(!held && !grip && !lookup) lever=shot.current.drag?.(name)
    }
    function move(e:PointerEvent) {
      if(!drag) return hover(e)
      if(drag.pointerId!==e.pointerId) return
      if(held || grip || lever) {
        const r=canvas.getBoundingClientRect()
        if(e.clientX<r.left||e.clientX>=r.right||e.clientY<r.top||e.clientY>=r.bottom) return blur()
      }
      const dx=e.clientX-drag.clientX,dy=e.clientY-drag.clientY
      if(!rotating && !grip?.steps && Math.hypot(dx,dy)<5) return
      if(grip) {
        stationary=false
        const steps=Math.round(-dy/9)
        const step=steps>grip.steps?1:-1
        for(let i=0;i<Math.abs(steps-grip.steps);i++) shot.current.dial?.(origin)?.turn(step)
        grip.steps=steps
        return
      }
      if(held || lever) {stationary=false;return}
      if(rotating) camera.quaternion.copy(orientation)
      rotating=true
      const start=camera.quaternion.clone()
      turn(dx*.002,dy*.002)
      orientation.copy(camera.quaternion)
      glide(Math.hypot(dx,dy),t=>{
        camera.quaternion.copy(start).slerp(orientation,t)
        invalidate()
      })
      drag=e
    }
    function up(e:PointerEvent) {
      if(!drag || drag.pointerId!==e.pointerId) return
      if(stationary && !rotating && e.button===0 && Math.hypot(e.clientX-drag.clientX,e.clientY-drag.clientY)<5) {
        if(held) release(true)
        else {
          const first=pointerPick(e)
          const name=first?.object.name??''
          const dial=grip && shot.current.dial?.(origin)
          if(name===origin || dial && dial.label===shot.current.dial?.(name)?.label)
            shot.current.hit(origin,first?.uv)
        }
      } else if(lever && e.button===0) {
        const up=drag.clientY-e.clientY
        if(Math.abs(up)>=9 && Math.abs(up)>Math.abs(e.clientX-drag.clientX)) lever(up>0?1:-1)
      } else release(false)
      lever=undefined
      grip=undefined
      drag=undefined
      rotating=false
    }
    function keyUp(e:KeyboardEvent) {
      if(e.key==='Enter'&&!drag) release(true)
    }
    function key(e:KeyboardEvent) {
      if(e.altKey||e.metaKey||e.ctrlKey) return
      if(e.key==='Enter'&&e.repeat) return
      if(e.key!=='Tab') hide()
      if(drag || held) blur()
      stop()
      const step=e.shiftKey?.003:.035
      switch(e.key) {
        case 'ArrowUp':turn(0,step);break
        case 'ArrowDown':turn(0,-step);break
        case 'ArrowRight':turn(-step,0);break
        case 'ArrowLeft':turn(step,0);break
        case '+':case '=':magnify(-.14);break
        case '-':magnify(.14);break
        case 'Home':reset.current();shot.current.index=-1;break
        case 'Enter':
          // 快速确认时先完成转场，再从终点沿准星拾取。鼠标仍需点在静止的实物上。
          if(moving.current) {
            moving.current=false
            settle(camera,destination.current)
            invalidate()
          }
          {
            const first=pick(0,0)
            const name=first?.object.name??''
            held=shot.current.hold?.(name)
            if(!held) shot.current.hit(name,first?.uv)
          }
          break
        case ']':case '[':{
          shot.current.save?.()
          const {targets,index}=shot.current
          const next=e.key===']'?index+1:Math.max(index,0)-1
          shot.current.index=(next+targets.length)%targets.length
          const target=targets[shot.current.index]
          shot.current.onTarget?.(shot.current.index)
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
    function restored() {
      gl.shadowMap.needsUpdate=true
      invalidate()
    }
    canvas.addEventListener('webglcontextlost',blur)
    canvas.addEventListener('webglcontextrestored',restored)
    const menu=(e:MouseEvent)=>e.preventDefault()
    canvas.addEventListener('pointerleave',stopHover)
    canvas.addEventListener('pointerdown',down)
    canvas.addEventListener('pointermove',move)
    canvas.addEventListener('pointerup',up)
    canvas.addEventListener('lostpointercapture',cancel)
    canvas.addEventListener('pointercancel',cancel)
    canvas.addEventListener('blur',blur)
    window.addEventListener('blur',blur)
    canvas.addEventListener('keydown',key)
    canvas.addEventListener('keyup',keyUp)
    canvas.addEventListener('wheel',wheel,{passive:false})
    canvas.addEventListener('contextmenu',menu)
    return ()=>{
      blur()
      zoom.current=null
      canvas.removeEventListener('webglcontextlost',blur)
      canvas.removeEventListener('webglcontextrestored',restored)
      canvas.removeEventListener('pointerleave',stopHover)
      canvas.removeEventListener('pointerdown',down)
      canvas.removeEventListener('pointermove',move)
      canvas.removeEventListener('pointerup',up)
      canvas.removeEventListener('lostpointercapture',cancel)
      canvas.removeEventListener('pointercancel',cancel)
      canvas.removeEventListener('blur',blur)
      window.removeEventListener('blur',blur)
      canvas.removeEventListener('keydown',key)
      canvas.removeEventListener('keyup',keyUp)
      canvas.removeEventListener('wheel',wheel)
      canvas.removeEventListener('contextmenu',menu)
    }
  },[gl,label,camera,invalidate,scene,zoom,shot,stop,glide,lookup,interactive,interrupted,show,size.width,size.height])
  return null
}

// 侧栏按钮可能在退出查阅后复用，先交还焦点，再由课程处理返回或 Escape。
function lookupButton(button:HTMLButtonElement|null) {
  if(!button) return
  const main=button.closest('main')!
  const back=main.querySelector('.air-rail > .row > button')
  function resume() {
    main.querySelector('canvas')?.focus({preventScroll:true})
  }
  function key(e:KeyboardEvent) {
    if(e.key==='Escape' && (e.target===button || e.target instanceof Element && e.target.closest('.air-rail'))) resume()
  }
  back?.addEventListener('click',resume)
  main.addEventListener('keydown',key)
  return ()=>{
    back?.removeEventListener('click',resume)
    main.removeEventListener('keydown',key)
  }
}

export default function Cockpit({label,busy,views,night,targets,onTarget,hit,hold,dial,drag,children,lookup,aim}:Props) {
  // R3F 独立提交。按键的目标序列与动作必须和外层已经显示的模式同时切换。
  const [spot,show]=useState<Spot>()
  const control=spot && dial?.(spot.name)
  function closeDial(from:HTMLElement) {
    show(undefined)
    from.closest('section')?.querySelector('canvas')?.focus({preventScroll:true})
  }
  const shot=useRef<SeatProps['shot']['current']>({view:views.回正,hit,hold,dial,drag,targets,index:-1})
  useLayoutEffect(()=>{
    const current=shot.current
    current.spot=spot
    current.hit=hit
    current.onTarget=onTarget
    current.hold=hold
    current.dial=dial
    current.drag=drag
    if(current.targets!==targets) {
      current.targets=targets
      current.index=-1
    }
  },[hit,hold,dial,drag,targets,onTarget,spot])
  const focus=useCallback((view:View)=>{
    show(undefined)
    shot.current.save?.()
    shot.current.view=view
    shot.current.sync?.()
  },[])
  useLayoutEffect(()=>{
    if(aim) focus(aim)
  },[aim,focus])
  const zoom=useRef<((delta:number)=>void)|null>(null)
  const {quality,interrupted,watchViewport}=useCockpitDisplay()
  const [measuring,measure]=useState(false)
  const [report,setReport]=useState<Measurement|string>()
  const metrics=useRef<HTMLDialogElement>(null)
  const done=useCallback((r:Measurement|string)=>{
    measure(false)
    setReport(r)
  },[])
  return <div className="viewport air-view" inert={busy||interrupted}>
    <section onPointerLeave={()=>show(undefined)} ref={watchViewport} aria-label="机长视区" aria-busy={busy}>
        <CockpitCanvas night={night} airliner shadows="percentage" dpr={renderScale[quality].dpr} frameloop={measuring?'always':'demand'}
          gl={{antialias:true,powerPreference:'high-performance'}} camera={{near:.005,far:24}}
          onCreated={({gl})=>{
            gl.toneMapping=AgXToneMapping
            gl.toneMappingExposure=1.16
            gl.shadowMap.type=PCFShadowMap
            gl.shadowMap.autoUpdate=false
          }} fallback={<div className="placeholder">需要启用 WebGL 2。</div>}>
          <Seat show={show} interactive={!!dial||!!hold||!!drag} lookup={lookup} label={label} shot={shot} zoom={zoom} home={()=>focus(views.回正)}/>
          {children}
          {measuring && <Probe done={done}/>}
        </CockpitCanvas>
      {spot && control && !lookup && <div className="air-dial"
        style={{left:'clamp(84px, '+spot.x+'px, 100% - 84px)',top:spot.y+spot.offset}}
        onKeyDown={e=>{if(e.key==='Escape') closeDial(e.currentTarget)}}
        onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget)) show(undefined)}}>
        <span>{control.label}</span>
        {control.press && (['push','pull'] as const).map(action=>{
          const title=action==='push'?'推入':'拉出'
          return <button key={action} aria-label={control.label+' '+title} onClick={e=>{
            closeDial(e.currentTarget)
            control.press?.(action)
          }}>{title}</button>
        })}
      </div>}
      <span aria-hidden="true" className="air-aim"/>
    </section>
    <footer>
      <div className="tools">{lookup&&<button ref={lookupButton} className="text" onClick={()=>shot.current.previous?.()}>上个视角</button>}
        {Object.keys(views).map(name=>
        <button key={name} className="text" onClick={()=>focus(views[name])}>{name}</button>)}</div>
      <div className="inline">
        <button className="tool" aria-label="拉远" onClick={()=>zoom.current?.(.15)}><Minus/></button>
        <button className="tool" aria-label="放大" onClick={()=>zoom.current?.(-.15)}><Plus/></button>
        <button className="tool" aria-label="性能测量" title="性能测量" onClick={()=>metrics.current?.showModal()}><Timer/></button>
      </div>
    </footer>
    <dialog ref={metrics} aria-label="性能测量">
      <div className="row"><h2>性能测量</h2><button aria-label="关闭" className="tool" onClick={()=>metrics.current?.close()}><X/></button></div>
      {measuring?<p>正在测量。保持窗口可见，不改变光照、画质和尺寸。</p>:<>
        {typeof report==='string'?<p>{report}</p>:report && <Result value={report}/>}
        <button className="primary" onClick={()=>{measure(true);metrics.current?.close()}}>开始测量 60 秒</button>
      </>}
    </dialog>
  </div>
}
