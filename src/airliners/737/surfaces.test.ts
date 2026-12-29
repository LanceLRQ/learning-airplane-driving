import { readFileSync } from 'node:fs'
import { type BufferGeometry, type Mesh, MeshStandardMaterial, Texture } from 'three'
import { GLTFLoader } from 'three-stdlib'
import { expect, test } from 'vitest'
import { displayGlass, legendLight } from './surfaces'

test('受电看每块玻璃的实际显示内容，熄屏保留反光，亮屏与小窗另调',()=>{
  const m=new MeshStandardMaterial()
  const map=new Texture()
  displayGlass(m,'pfd',undefined,'day')
  const cold=m.roughness
  expect(m.emissiveIntensity).toBe(0)
  for(const name of ['pfd','right-pfd','nd','right-nd','cdu','right-cdu','meters','isfd','xpdr','headingWindow']) {
    displayGlass(m,name,map,'day')
    expect(m.emissiveMap).toBe(map)
    expect(m.roughness,name).toBeGreaterThan(cold)
    const day=m.emissiveIntensity
    displayGlass(m,name,map,'night')
    expect(m.emissiveIntensity).toBeGreaterThan(0)
    expect(m.emissiveIntensity).toBeLessThan(day)
    displayGlass(m,name,undefined,'night')
    expect(m.emissiveMap).toBeNull()
    expect(m.emissiveIntensity).toBe(0)
  }
  displayGlass(m,'pfd',map,'dusk')
  const main=m.emissiveIntensity
  displayGlass(m,'headingWindow',map,'dusk')
  expect(m.emissiveIntensity).not.toBe(main)
})

test('印刷检查单不发光，双侧键帽与顶板分区，后电子台调光仅在受电后生效',async()=>{
  const bytes=readFileSync(new URL('../../../public/737/cockpit.glb',import.meta.url))
  const loader=new GLTFLoader().register(()=>({name:'Images',loadTexture:async()=>new Texture()}))
  const {scene}=await loader.parseAsync(new Uint8Array(bytes).buffer,'')
  const sample=(name:string,panel=0,lit=true)=>{
    const obj=scene.getObjectByName(name) as Mesh<BufferGeometry,MeshStandardMaterial>
    expect(obj.material.name).toBe('Legend')
    legendLight(obj,lit,'night',panel)
    return obj.material.emissiveIntensity
  }
  expect(sample('wheelMark')).toBe(0)
  expect(sample('right-wheelMark')).toBe(0)
  const overhead=sample('batLabel')
  expect(overhead).toBeGreaterThan(0)
  expect(sample('batLabel',1)).toBe(overhead)
  expect(sample('batLabel',1,false)).toBe(0)
  expect(sample('cdu-ALegend')).toBe(sample('right-cdu-ALegend'))
  expect(sample('cdu-ALegend')).not.toBe(overhead)
  expect(sample('cmd-aLegend0')).toBe(sample('cmd-bLegend0'))
  expect(sample('cmd-aLegend0')).not.toBe(sample('cdu-ALegend'))
  expect(sample('AftLegend',1)).toBeGreaterThan(sample('AftLegend'))
  expect(sample('StandLegend',1,false)).toBe(0)
})
