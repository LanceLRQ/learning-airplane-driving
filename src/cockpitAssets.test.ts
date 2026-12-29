import { beforeEach, expect, it, vi } from 'vitest'
import { useEnvironment, useGLTF } from '@react-three/drei'
import { prepareCockpit } from './cockpitAssets'

vi.mock('@react-three/drei',()=>({
  useGLTF:{preload:vi.fn()},
  useEnvironment:{preload:vi.fn()}
}))

beforeEach(()=>vi.clearAllMocks())
it.each(['c172','a320','737'] as const)('%s 进入座舱立即启动本机 GLB 和共享 HDR',aircraft=>{
  prepareCockpit(aircraft)
  expect(useGLTF.preload).toHaveBeenCalledExactlyOnceWith('/'+aircraft+'/cockpit.glb',false,false)
  expect(useEnvironment.preload).toHaveBeenCalledExactlyOnceWith({files:'/scenery/airfield.hdr'})
})
