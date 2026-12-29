import { readFileSync } from 'node:fs'
import { type BufferGeometry, type Mesh, type MeshStandardMaterial, Texture } from 'three'
import { GLTFLoader } from 'three-stdlib'
import { expect, test } from 'vitest'
import { panelFinish } from './surfaces'

type Part=Mesh<BufferGeometry,MeshStandardMaterial>
const loader=new GLTFLoader().register(()=>({name:'Images',loadTexture:async()=>new Texture()}))
const bytes=readFileSync(new URL('../../../public/a320/cockpit.glb',import.meta.url))
const {scene}=await loader.parseAsync(new Uint8Array(bytes).buffer,'')
const part=(name:string)=>scene.getObjectByName(name) as Part

test('双侧 MCDU 键帽和侧杆在同一网格上有边缘与凹槽的深浅变化，刻字和红钮独立',()=>{
  for(const side of ['','right-']) {
    for(const name of ['mcdu-init','mcdu-5','sidestick']) {
      const {geometry,material}=part(side+name)
      expect(material.vertexColors,side+name).toBe(true)
      const color=geometry.getAttribute('color')
      expect(color.count).toBe(geometry.getAttribute('position').count)
      expect(new Set(Array.from({length:color.count},(_,i)=>color.getX(i))).size).toBeGreaterThan(2)
    }
    expect(part(side+'mcdu-initLegend').parent).toBe(part(side+'mcdu-init'))
    expect(part(side+'ap-disc').parent).toBe(part(side+'sidestick'))
  }
})

test('MCDU 四个方位键的白框随键帽运动，数字与功能键保留各自字形',()=>{
  for(const side of ['','right-']) {
    for(const key of 'ensw') {
      const label=part(side+'mcdu-'+key+'Legend')
      expect(label.parent).toBe(part(side+'mcdu-'+key))
      expect(label.geometry.attributes.position.count).toBeGreaterThan(4)
      label.geometry.computeBoundingBox()
      const {min,max}=label.geometry.boundingBox!
      expect(max.x+min.x).toBeCloseTo(0,6)
      expect(max.y+min.y).toBeCloseTo(0,6)
      expect(max.z-min.z).toBeCloseTo(0,6)
      expect(max.x-min.x).toBeGreaterThan(.009)
      expect(max.y-min.y).toBeGreaterThan(.009)
    }
    expect(part(side+'mcdu-5Legend').geometry.attributes.position.count).toBe(4)
    expect(part(side+'mcdu-initLegend').geometry.attributes.position.count).toBe(4)
  }
})

test('顶板刻字、遮光板、中央台、键帽透光分开，印刷字和灯窗不受背光控制',()=>{
  const night={light:'night',quality:'standard'} as const
  const glow=(name:string,lit=true)=>{
    const item=part(name)
    item.material=item.material.clone()
    panelFinish(item,lit,night)
    return item.material.emissiveIntensity
  }
  expect(glow('ElecLegend',false)).toBe(0)
  expect(glow('ElecLegend')).toBeGreaterThan(0)
  expect(glow('ElecLegend')).not.toBe(glow('GlareLegend'))
  expect(glow('PedestalLegend')).not.toBe(glow('mcdu-initLegend'))
  expect(glow('right-mcdu-initLegend')).toBe(glow('mcdu-initLegend'))
  for(const name of ['eng-1Legend','park-brkLegend','ShelfLegend','TabletLegend']) expect(glow(name),name).toBe(0)
  for(const name of ['ext-pwrAvail','bat-1Off','Voltage1','ecam-elecLight','ap-1Light']) {
    const item=part(name)
    item.material=item.material.clone()
    item.material.emissiveIntensity=.23
    panelFinish(item,false,night)
    expect(item.material.emissiveIntensity,name).toBe(.23)
  }
})

test('左右屏、FCU 和 MCDU 的玻璃随各自画面独立变化，熄屏不留背光',()=>{
  for(const name of ['pfd','right-pfd','nd','right-nd','fcu','mcdu','right-mcdu']) {
    const item=part(name)
    const mat=item.material=item.material.clone()
    const day={light:'day',quality:'high'} as const
    panelFinish(item,false,day)
    const off=mat.roughness
    expect(mat.emissiveIntensity,name).toBe(0)
    mat.emissiveMap=new Texture()
    panelFinish(item,true,day)
    expect(mat.roughness,name).toBeGreaterThan(off)
    const intensity=mat.emissiveIntensity,sampling=mat.emissiveMap.anisotropy
    panelFinish(item,true,{light:'night',quality:'standard'})
    expect(mat.emissiveIntensity,name).toBeGreaterThan(0)
    expect(mat.emissiveIntensity,name).toBeLessThan(intensity)
    expect(mat.emissiveMap.anisotropy,name).toBeLessThan(sampling)
    mat.emissiveMap=null
    panelFinish(item,true,day)
    expect(mat.roughness,name).toBe(off)
    expect(mat.emissiveIntensity,name).toBe(0)
  }
})
