import { useEffect, useLayoutEffect, useMemo } from 'react'
import { Line, useGLTF } from '@react-three/drei'
import { useThree, type ThreeEvent } from '@react-three/fiber'
import { Mesh, MeshStandardMaterial, Vector3, MathUtils, type Object3D } from 'three'
import { components, type AirPart } from './airframeParts'
import { surfaceAngles, type Inputs } from './principles'

export type Demonstration = {
  part?:AirPart
  pick?:(part:AirPart)=>void
  xray?:boolean
  inputs?:Inputs
  motion?:boolean
}

export const offset=3.66

// 路径按手册图 7-1 简化，节点指示传动转折处，不表示实际索具走线。
const cables:{color:string;points:[number,number,number][]}[]=[
  ...[-1,1].map(sign=>({color:'#ffbe54',points:[
    [-.19,1.23,2.22],[-.19,.79,1.93],[sign*.43,.79,2.02],[sign*.44,2.07,2.2],
    [sign*3.86,2.15,2.46],[sign*3.86,2.13,3.22]
  ] as [number,number,number][]})),
  {color:'#62d4ff',points:[[-.19,1.23,2.22],[-.19,.76,1.93],[0,.735,3.6],[0,.88,7.02],[0,.98,7.24]]},
  {color:'#ff8485',points:[[-.3,.83,1.89],[.16,.73,2.07],[.11,.77,4.22],[.06,.92,6.87],[0,1.18,7.47]]}
]

export function Airframe({part,pick,xray,inputs,motion}:Demonstration) {
  const {scene}=useGLTF('/c172/skyhawk.glb')
  const invalidate=useThree(s=>s.invalidate)
  const {root,faces,hinges}=useMemo(()=>{
    const root=scene.clone()
    const faces:{base:MeshStandardMaterial;paint:MeshStandardMaterial;node:string}[]=[]
    const hinges:{obj:Object3D;axis:Vector3}[]=[]
    for (const group of root.children) {
      group.traverse(child=>{
        if (child.userData.axis) hinges.push({obj:child,axis:new Vector3(...child.userData.axis)})
        if (!(child instanceof Mesh)) return
        const base=child.material as MeshStandardMaterial
        child.castShadow=base.name!=='Glass'
        child.receiveShadow=true
        child.material=base.clone()
        faces.push({base,paint:child.material,node:child.name==='TrimTab'?child.name:group.name})
      })
    }
    return {root,faces,hinges}
  },[scene])
  useEffect(()=>()=>faces.forEach(f=>f.paint.dispose()),[faces])
  useLayoutEffect(()=>{
    const angles=inputs && surfaceAngles(inputs)
    for (const {obj,axis} of hinges) {
      if (!angles || !Object.hasOwn(angles,obj.name)) { obj.rotation.set(0,0,0); continue }
      obj.setRotationFromAxisAngle(axis,MathUtils.degToRad(angles[obj.name as keyof typeof angles]))
    }
    for (const {base,paint,node} of faces) {
      const angle=angles?.[node as keyof typeof angles]
      const lit=part?.nodes.includes(node==='TrimTab'?'ElevatorR':node) || angle
      const hidden=xray && !angle && !['Seats','Propeller'].includes(node)
      paint.opacity=hidden ? .17 : base.opacity
      const transparent=!!hidden || base.transparent
      if (paint.transparent!==transparent) {
        paint.transparent=transparent
        paint.needsUpdate=true
      }
      paint.depthWrite=!paint.transparent
      if (lit) {
        const tab=node==='TrimTab' && angle
        paint.color.set(tab?'#0080c8':'#f6ae42')
        paint.emissive.set(tab?'#004987':'#ad5214')
      } else {
        paint.color.copy(base.color)
        paint.emissive.copy(base.emissive)
      }
    }
    invalidate()
  },[inputs,part,xray,faces,hinges,invalidate])
  function click(e:ThreeEvent<MouseEvent>) {
    if (!pick || e.delta>4) return
    e.stopPropagation()
    let hit=e.object
    while (hit.parent && hit.parent!==root) hit=hit.parent
    const item=components.find(p=>p.nodes.includes(hit.name))
    if (item) pick(item)
  }
  // 相对重心的短幅姿态示意。落地时只偏转舵面，不能把教学动作积分成飞行。
  const pose=motion && inputs
  return <group position-y={1.27}
    rotation={pose?[pose.Pitch*.19,-pose.Rudder*.21,-pose.Roll*.32,'YXZ']:[0,0,0]}>
    <group position={[0,-1.27,-offset]}>
      <primitive object={root} onClick={pick?click:undefined}/>
      {xray && cables.map(({points,color},i)=><group key={i}>
        <Line points={points} color={color} lineWidth={2.8} depthTest={false} transparent renderOrder={8} toneMapped={false}/>
        {points.map((p,j)=><mesh key={j} position={p} renderOrder={9}>
          <sphereGeometry args={[.038,12,8]}/>
          <meshBasicMaterial color={color} toneMapped={false} depthTest={false} transparent/>
        </mesh>)}
      </group>)}
    </group>
  </group>
}
