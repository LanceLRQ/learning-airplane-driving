import { useHeadTurn } from './useHeadTurn'
import { useThree } from '@react-three/fiber'
import {
  useEffect, useEffectEvent, useLayoutEffect, useRef, useState,
  type HTMLAttributes, type SetStateAction,
} from 'react'

// 眼点以左座为原点，坐标单位米。镜头绕眼点转，横移只发生在换座或探身时。
const at = (yaw: number, pitch: number, fov: number, x=0, y=0, z=0, lean=0) =>
  ({ yaw, pitch, fov, x, y, z, lean })
type Pose = ReturnType<typeof at> & { shoulder?:number; base?: {y:number; z:number; dz:number; fov:number} }
export const rest = at(-.157, -.222, 58)
export const views = {
  home: rest,
  power: at(.32, -.29, 32, -.065, -.07, -.16, 1),
  display: at(0, -.065, 32, 0, -.07, -.16, 1),
  lower: at(.21, -.41, 32, 0, -.07, -.16, 1),
  ignition: at(.096, -.092, 31, -.174, -.314, -.204, .75),
  breakers: at(0, .119, 32, -.054, -.398, -.21, 1),
  map: at(.068, .444, 28, -.03, -.414, -.19, .9),
  air: at(-.112, .079, 29, .445, -.387, -.182, .72),
  center: at(0, .025, 37, .173, -.135, -.181, .86),
  altimeter: at(-.204, 0, 21, .181, -.249, -.23, 1.35),
  engine: at(-.093, -.31, 36, .172, -.19, -.153, .85),
  console: at(-.061, -.9, 52, .154, -.226, -.182, .7),
  pedals: at(.106, -.421, 47, 0, -.355, -.105, .62),
  copilot: at(.135, -.205, 58, .346),
  mfd: at(0, -.065, 32, .346, -.07, -.16, 1),
  overhead: at(-.14, 1.27, 71, .106, -.029, -.014),
  left: at(1.53, -.26, 79, .065),
  right: at(-1.53, -.26, 79, .27),
  front: at(-.03, -.145, 32, 0, .125, -.188),
  chair: at(-2.195, -.553, 65, 0, 0, -.128),
  rear: at(-Math.PI, -.652, 67.35, .173, .03, .335),
  dome: at(-Math.PI, .705, 70, .173, .03, .335)
}
export type View = keyof typeof views
export const viewNames: Record<View, string> = {
  home: '驾驶位', power: '电源面板', display: '主飞行显示器', lower: '开关排',
  ignition:'点火与断路器', breakers:'断路器排', map:'驾驶盘下方', air:'座舱通风', center:'音频面板',
  altimeter:'备用高度表', engine: '发动机控制', console: '中央台', pedals: '脚舱', copilot: '副驾驶位',
  mfd: '多功能显示器', overhead: '前顶灯', left: '左舱门', right: '右舱门',
  front: '前风挡', chair: '副座座椅', rear: '后排座椅', dome: '后舱顶灯'
}

export type PracticeView={view:View|'free';pose?:Pose;yoke:boolean}

export function validView(camera:PracticeView) {
  if (!camera || typeof camera.yoke!=='boolean' || typeof camera.view!=='string') return false
  if (camera.view!=='free' && !Object.hasOwn(views,camera.view)) return false
  const p=camera.pose
  if (!p) return p===undefined && camera.view!=='free'
  return [p.x,p.y,p.z,p.fov,p.yaw,p.pitch,p.lean].every(Number.isFinite) &&
    Math.abs(p.x)<=1 && Math.abs(p.y)<=1 && Math.abs(p.z)<=1 && p.fov>=20 && p.fov<=90 &&
    (p.shoulder===undefined || p.shoulder===1 || p.shoulder===-1) &&
    (!p.base || [p.base.y,p.base.z,p.base.dz,p.base.fov].every(Number.isFinite))
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const angle = (r: number) => Math.atan2(Math.sin(r), Math.cos(r))
export const verticalFov = (s: Pose) => s.fov
export function eye(s: Pose): [number, number, number] {
  // 经过椅背时抬头绕到肩带外侧。两端的位移和速度都回到零。
  if (s.z <= .06 || s.z >= views.rear.z) return [s.x, s.y, s.z]
  const arc = Math.sin(Math.PI * (s.z-.06)/(views.rear.z-.06)) ** 2
  return [s.x + (s.shoulder ?? 1)*.15*arc, s.y + .115*arc, s.z]
}

export function turn(s: Pose, dx: number, dy: number): Pose {
  return {
    ...s,
    yaw: angle(s.yaw - dx * .003),
    pitch: clamp(s.pitch - dy * .003, -1.55, 1.55),
  }
}

// 从脚舱切向后舱时先抬头越过椅背，避免插值途中钻进头枕。
function clearSeat(y: number, z: number) {
  return Math.max(y, -.033 - 3.5 * Math.max(0, .1 - z))
}

export function leanBy(s: Pose, delta: number): Pose {
  const lean = clamp(s.lean+delta, 0, 1.4)
  if (s.lean === lean) return s
  // 用原始眼点算绝对位移，达到机械限位再退回也不会累积偏差。
  const dz = s.z >= views.rear.z ? .16 : -.16
  const base = s.base ?? {y:s.y+.07*s.lean, z:s.z-dz*s.lean, dz, fov:s.fov+26*s.lean}
  // 滚轮打断换座时，只有中线能退过椅背。每偏离 10 mm 留 4 mm 纵向余量，
  // 再次转向后排时可沿斜线回到中线，避免在 Z=100 mm 处瞬间横移。
  const offset = Math.abs(s.x - views.rear.x)
  const limit = offset < .001 ? .409 : .1 - .4 * offset
  const z = clamp(base.z+base.dz*lean, -.236, limit)
  return {
    ...s, base, lean, z, y:clearSeat(Math.max(-.44, base.y-.07*lean),z),
    fov:clamp(base.fov-26*lean, 21,84)
  }
}

export function interpolate(a: Pose, b: Pose, t: number) {
  const mix = (v: number,w: number) => v + (w-v)*t
  const z = mix(a.z,b.z)
  // 横移以中线为基准。绕行方向由前舱视角决定，动作中途改选机位仍沿原侧退出。
  const front = a.z < b.z ? a : b
  const shoulder = a.z > .06 && a.z < views.rear.z ? a.shoulder ?? 1 : front.yaw > 0 ? -1 : 1
  let x = mix(a.x,b.x)
  if (b.z > .1 && a.z <= .1) x = a.x + (b.x-a.x)*Math.min(1,(z-a.z)/(.1-a.z || 1e-6))
  if (a.z > .1 && b.z <= .1) x = b.x + (a.x-b.x)*Math.min(1,(z-b.z)/(.1-b.z || 1e-6))
  const pose = at(angle(a.yaw + angle(b.yaw-a.yaw)*t), mix(a.pitch,b.pitch),
    mix(a.fov,b.fov), x, clearSeat(mix(a.y,b.y), z), z, mix(a.lean,b.lean))
  return { ...pose, shoulder }
}

export function Seat({ pose }: { pose: Pose }) {
  const camera = useThree(s => s.camera)
  const invalidate = useThree(s => s.invalidate)
  useLayoutEffect(() => {
    camera.position.set(...eye(pose))
    camera.rotation.set(pose.pitch, pose.yaw, 0, 'YXZ')
    if ('fov' in camera) {
      camera.fov = verticalFov(pose)
      camera.updateProjectionMatrix()
    }
    invalidate()
  }, [camera, invalidate, pose])
  return null
}

export function useSeat() {
  const [pose, updatePose] = useState<Pose>(rest)
  const [view, setView] = useState<keyof typeof views | 'free'>('home')
  const { smooth, stop, glide } = useHeadTurn()
  const look = useRef(false)
  const space = useRef(false)
  const owner = useRef<{ id: number; x: number; y: number; view: HTMLElement; pose: Pose } | null>(null)
  const frame = useRef(0)

  function setPose(next: SetStateAction<Pose>, name:typeof view='free') {
    stop()
    cancelAnimationFrame(frame.current)
    frame.current = 0
    setView(name)
    updatePose(next)
  }

  function focus(where: keyof typeof views) {
    setView(where)
    const target: Pose = views[where]
    cancelAnimationFrame(frame.current)
    stop()
    if (!smooth) {
      frame.current = 0
      updatePose(target)
      return
    }
    const start = performance.now()
    const crossSeats = (target.z > .1) !== (pose.z > .1)
    const duration = 240 + 76*Math.abs(angle(target.yaw-pose.yaw)) + (crossSeats ? 180 : 0)
    function step(now: number) {
      const t = clamp((now - start) / duration, 0, 1)
      if (t === 1) {
        frame.current = 0
        return updatePose(target)
      }
      const k = t * t * (3 - 2 * t)
      updatePose(interpolate(pose, target, k))
      frame.current = requestAnimationFrame(step)
    }
    frame.current = requestAnimationFrame(step)
  }

  useLayoutEffect(() => {
    if (!smooth && frame.current && view !== 'free') setPose(views[view], view)
  }, [smooth])

  const reset = () => focus('home')
  const lean = (by: number) => setPose(s => leanBy(s, by))

  const down = useEffectEvent((e: KeyboardEvent) => {
    if (owner.current || e.altKey || e.ctrlKey || e.metaKey) return
    if (e.key === ' ') space.current = true
    if (e.target !== document.body && !(e.target instanceof HTMLCanvasElement)
      && !(e.target instanceof HTMLElement && e.target.tagName === 'SECTION')) return
    const step = e.shiftKey ? 2 : 20
    switch (e.key) {
      case ' ': break
      case 'ArrowLeft': setPose(s => turn(s, -step, 0)); break
      case 'ArrowRight': setPose(s => turn(s, step, 0)); break
      case 'ArrowUp': setPose(s => turn(s, 0, -step)); break
      case 'ArrowDown': setPose(s => turn(s, 0, step)); break
      case '=': case '+': lean(0.1); break
      case '-': lean(-0.1); break
      case 'Home': reset(); break
      default: return
    }
    e.preventDefault()
  })

  useEffect(() => {
    function up(e: KeyboardEvent) {
      if (e.key === ' ') space.current = false
    }
    function release(e: PointerEvent) {
      if (owner.current?.id !== e.pointerId) return
      if (e.type === 'pointercancel') stop()
      owner.current = null
    }
    function blur() {
      stop()
      const drag = owner.current
      if (drag?.view.hasPointerCapture(drag.id)) drag.view.releasePointerCapture(drag.id)
      owner.current = null
      space.current = false
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('pointerup', release, true)
    window.addEventListener('pointercancel', release, true)
    window.addEventListener('blur', blur)
    return () => {
      cancelAnimationFrame(frame.current)
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('pointerup', release, true)
      window.removeEventListener('pointercancel', release, true)
      window.removeEventListener('blur', blur)
    }
  }, [])

  const bind: HTMLAttributes<HTMLElement> = {
    tabIndex: 0,
    onContextMenu: e => e.preventDefault(),
    onPointerDownCapture(e) {
      if (e.target !== e.currentTarget && !(e.target instanceof HTMLCanvasElement)) return
      if (owner.current) return e.stopPropagation()
      if (e.button !== 0 && e.button !== 2) return
      stop()
      if (frame.current) setPose(pose)
      e.currentTarget.focus({preventScroll:true})
      owner.current = { id: e.pointerId, x: e.clientX, y: e.clientY, view: e.currentTarget, pose }
      // 松手后还有 click，下一次普通主键按下时才解除屏蔽。
      look.current = e.button === 2 || space.current
      if (!look.current) return
      e.currentTarget.setPointerCapture(e.pointerId)
      e.stopPropagation()
    },
    onPointerMove(e) {
      const drag = owner.current
      if (!look.current || drag?.id !== e.pointerId) return
      const dx = e.clientX - drag.x
      const dy = e.clientY - drag.y
      drag.x = e.clientX
      drag.y = e.clientY
      const from = drag.pose
      drag.pose = turn(from, dx, dy)
      setView('free')
      glide(Math.hypot(dx, dy), t => updatePose(turn(from, dx*t, dy*t)))
    },
    onLostPointerCapture(e) {
      if (owner.current?.id === e.pointerId) owner.current = null
    },
    onWheel(e) {
      if (owner.current || e.ctrlKey || e.metaKey) return
      if (e.target !== e.currentTarget && !(e.target instanceof HTMLCanvasElement)) return
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? e.currentTarget.clientHeight : 1
      lean(-e.deltaY * unit / 450)
    },
  }
  return { pose, lean, look, bind, reset, focus, view, setPose }
}
