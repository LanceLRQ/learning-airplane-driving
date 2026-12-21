import { useThree } from '@react-three/fiber'
import {
  useEffect, useEffectEvent, useLayoutEffect, useRef, useState,
  type HTMLAttributes, type SetStateAction,
} from 'react'

export const rest = { yaw: -0.01, pitch: -0.269, lean: 0 }
type Pose = typeof rest & { offsetX?: number }
export const views = {
  home: rest,
  power: { yaw: 0.32, pitch: -0.29, lean: 1, offsetX: -0.065 },
  display: { yaw: 0, pitch: -0.065, lean: 1 },
  lower: { yaw: 0.21, pitch: -0.41, lean: 1 },
}

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
export const verticalFov = (s: Pose) => 50 - 18 * clamp(s.lean, 0, 1)

export function eye(s: Pose): [number, number, number] {
  const t = clamp(s.lean, 0, 1)
  // 左移跟随探身行程，转头时眼点不跟着视线绕行。
  const x = clamp(s.offsetX ?? 0, views.power.offsetX, 0)
  return t === 0 ? [0, 0, 0] : [x * t, -0.07 * t, -0.16 * t]
}

export function turn(s: Pose, dx: number, dy: number): Pose {
  // 左侧有舱门，右侧只建到副屏外缘，因此向右的转角更小。
  return {
    ...s,
    yaw: clamp(s.yaw - dx * 0.003, -0.24, 0.46),
    pitch: clamp(s.pitch - dy * 0.003, -0.55, 0.08),
  }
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
  const look = useRef(false)
  const space = useRef(false)
  const owner = useRef<{ id: number; x: number; y: number; view: HTMLElement } | null>(null)
  const frame = useRef(0)

  function setPose(next: SetStateAction<Pose>) {
    cancelAnimationFrame(frame.current)
    frame.current = 0
    setView('free')
    updatePose(next)
  }

  function focus(where: keyof typeof views) {
    setView(where)
    const target: Pose = views[where]
    cancelAnimationFrame(frame.current)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      frame.current = 0
      updatePose(target)
      return
    }
    const start = performance.now()
    function step(now: number) {
      const t = clamp((now - start) / 260, 0, 1)
      if (t === 1) {
        frame.current = 0
        return updatePose(target)
      }
      const k = t * t * (3 - 2 * t)
      const x = pose.offsetX ?? 0
      updatePose({
        yaw: pose.yaw + (target.yaw - pose.yaw) * k,
        pitch: pose.pitch + (target.pitch - pose.pitch) * k,
        lean: pose.lean + (target.lean - pose.lean) * k,
        offsetX: x + ((target.offsetX ?? 0) - x) * k,
      })
      frame.current = requestAnimationFrame(step)
    }
    frame.current = requestAnimationFrame(step)
  }

  const reset = () => focus('home')
  const lean = (by: number) => setPose(s => ({ ...s, lean: clamp(s.lean + by, 0, 1) }))

  const down = useEffectEvent((e: KeyboardEvent) => {
    if (owner.current || e.altKey || e.ctrlKey || e.metaKey) return
    if (e.target !== document.body && !(e.target instanceof HTMLCanvasElement)
      && !(e.target instanceof HTMLElement && e.target.tagName === 'SECTION')) return
    switch (e.key) {
      case ' ': space.current = true; break
      case 'ArrowLeft': setPose(s => turn(s, -20, 0)); break
      case 'ArrowRight': setPose(s => turn(s, 20, 0)); break
      case 'ArrowUp': setPose(s => turn(s, 0, -20)); break
      case 'ArrowDown': setPose(s => turn(s, 0, 20)); break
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
      if (owner.current?.id === e.pointerId) owner.current = null
    }
    function blur() {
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
      if (frame.current) setPose(pose)
      owner.current = { id: e.pointerId, x: e.clientX, y: e.clientY, view: e.currentTarget }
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
      setPose(s => turn(s, dx, dy))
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
  return { pose, setPose, look, bind, reset, focus, view }
}
