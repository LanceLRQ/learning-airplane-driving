import { Suspense, useLayoutEffect, useState } from 'react'
import { Canvas, useThree, type CanvasProps } from '@react-three/fiber'
import { Airfield } from './Lighting'

type Phase='assets'|'frame'|'ready'

function FirstFrame({phase}:{phase:(value:Phase)=>void}) {
  const {scene,camera,invalidate}=useThree()
  useLayoutEffect(()=>{
    phase('frame')
    const previous=scene.onAfterRender
    scene.onAfterRender=function(...args) {
      previous.apply(this,args)
      if(args[2]!==camera) return
      scene.onAfterRender=previous
      phase('ready')
    }
    invalidate()
    return ()=>{scene.onAfterRender=previous}
  },[scene,camera,invalidate,phase])
  return null
}

export function CockpitCanvas({night,airliner,children,...props}:CanvasProps & {night:boolean;airliner?:boolean}) {
  const [phase,setPhase]=useState<Phase>('assets')
  return <>
    <Canvas {...props}>
      <Suspense fallback={null}>
        <Airfield night={night} airliner={airliner}/>
        <Suspense fallback={null}>
          {children}
          <FirstFrame phase={setPhase}/>
        </Suspense>
      </Suspense>
    </Canvas>
    {phase!=='ready' && <div className="placeholder cockpit-loading" role="status">
      {phase==='assets'?'正在读取座舱模型和环境贴图':'正在准备首帧纹理与着色'}
    </div>}
  </>
}
