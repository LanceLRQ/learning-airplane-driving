import { useGLTF } from '@react-three/drei'
import { useThree, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useEffectEvent, useLayoutEffect, useMemo, type RefObject } from 'react'
import { Mesh, MeshStandardMaterial, type Object3D } from 'three'
import { controls, dimmerAngle, parts } from './parts'
import { Instruments } from './Instruments'
import { light, type Panel } from './panel'

type Props = {
  p: Panel
  rpm: number
  yoke: boolean
  look: RefObject<boolean>
  press: (key: 'ALT' | 'BAT') => void
  setDim: (value: number) => void
  onControl: (message: string) => void
  ready: () => void
}

function prepare(scene: Object3D) {
  const root = scene.clone(true)
  const m = parts(root)
  if (!(m.Legend.material instanceof MeshStandardMaterial) || !m.Legend.material.map)
    throw new Error('未找到铭牌贴图')
  const legend = m.Legend.material.clone()
  m.Legend.material = legend
  legend.emissive.set('#ffda98')
  legend.emissiveMap = legend.map
  legend.map!.anisotropy = 8
  const glass = new MeshStandardMaterial({
    color: '#142128', roughness: .15, metalness: .36,
    transparent: true, opacity: .125, depthWrite: false
  })
  m.Glass.material = glass

  const grip: Mesh[] = []
  root.traverse(obj => {
    if (!(obj instanceof Mesh)) return
    if (obj.name.startsWith('Yoke')) grip.push(obj)
    if (obj === m.Legend || obj === m.Glass || obj === m.Screen) return
    obj.castShadow = true
    obj.receiveShadow = true
  })
  // 刻字贴片不挡住按钮，也不应成为可点击的第二层。
  m.Legend.raycast = () => {}
  return { root, m, grip, legend, glass }
}

export function Cabin({ p, rpm, yoke, look, press, setDim, onControl, ready }: Props) {
  const { scene } = useGLTF('/c172/left-seat.glb', false, false)
  const { root, m, grip, legend, glass } = useMemo(() => prepare(scene), [scene])
  const canvas = useThree(s => s.gl.domElement)
  const invalidate = useThree(s => s.invalidate)
  const input = useMemo(() => controls(m), [m])

  useLayoutEffect(() => {
    m.Bat.rotation.x = p.bat ? -.3 : 0
    m.Alt.rotation.x = p.alt ? -.3 : 0
    m.Dim.rotation.z = dimmerAngle(p.dim)
    legend.emissiveIntensity = light(p) * 1.25
  }, [p, m, legend])

  useLayoutEffect(() => {
    for (const obj of grip) {
      obj.visible = yoke
      obj.raycast = yoke ? Mesh.prototype.raycast : () => {}
    }
  }, [grip, yoke])

  function apply(result?: string) {
    if (!result) return
    if (result === 'BAT' || result === 'ALT') return press(result)
    invalidate()
    onControl(result)
  }

  const release = useEffectEvent((e: FocusEvent | PointerEvent) => {
    apply(input.cancel('pointerId' in e ? e.pointerId : undefined))
  })

  useEffect(() => {
    canvas.setAttribute('aria-label', '左座模型')
    ready()
    window.addEventListener('blur', release)
    window.addEventListener('pointercancel', release)
    canvas.addEventListener('lostpointercapture', release)
    return () => {
      canvas.removeAttribute('aria-label')
      window.removeEventListener('blur', release)
      window.removeEventListener('pointercancel', release)
      canvas.removeEventListener('lostpointercapture', release)
      canvas.style.cursor = ''
      legend.dispose()
      glass.dispose()
    }
  }, [canvas, ready, legend, glass])

  function down(e: ThreeEvent<PointerEvent>) {
    e.stopPropagation()
    if (look.current || e.button !== 0 || !input.cursor(e.object)) return
    // 只有旋钮需要在射线移出模型时继续接收拖动。点击必须使用松手时的真实交点。
    const target = e.object === m.Dim ? e.target as Element : canvas
    target.setPointerCapture(e.pointerId)
    apply(input.down(e, p.dim))
  }

  function move(e: ThreeEvent<PointerEvent>) {
    e.stopPropagation()
    const dim = input.move(e)
    canvas.style.cursor = dim === undefined ? input.cursor(e.object) : 'ns-resize'
    if (dim !== undefined) setDim(dim)
  }

  function up(e: ThreeEvent<PointerEvent>) {
    e.stopPropagation()
    if (!look.current) apply(input.up(e))
  }

  return <>
    <primitive object={root} dispose={null}
      onPointerDown={down} onPointerMove={move} onPointerUp={up}
      onPointerOut={() => { canvas.style.cursor = '' }}/>
    <Instruments screen={m.Screen} p={p} rpm={rpm}/>
  </>
}
