import { readFileSync } from 'node:fs'
import { type BufferGeometry, type Mesh, type MeshStandardMaterial, Raycaster, Texture, Vector3 } from 'three'
import { GLTFLoader } from 'three-stdlib'
import { expect, test } from 'vitest'
import { closeViews } from './cockpit'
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
    const intensity=mat.emissiveIntensity,sampling=mat.emissiveMap.anisotropy,dayRoughness=mat.roughness
    panelFinish(item,true,{light:'dusk',quality:'standard'})
    const dusk=mat.roughness
    panelFinish(item,true,{light:'night',quality:'standard'})
    expect(mat.roughness,name).toBe(dusk)
    if(name==='fcu') expect(dusk).toBeGreaterThan(dayRoughness)
    else expect(dusk,name).toBe(dayRoughness)
    expect(mat.emissiveIntensity,name).toBeGreaterThan(0)
    expect(mat.emissiveIntensity,name).toBeLessThan(intensity)
    expect(mat.emissiveMap.anisotropy,name).toBeLessThan(sampling)
    mat.emissiveMap=null
    panelFinish(item,true,day)
    expect(mat.roughness,name).toBe(off)
    expect(mat.emissiveIntensity,name).toBe(0)
  }
})

test('FCU 和启动面板的铭牌在近景可读，拨杆两档均不会遮住旁边的开关指示',()=>{
  const model=scene.clone()
  const label=(view:string,mount:string,x:number,y:number,z:number)=>{
    const eye=new Vector3(...closeViews[view].eye)
    const point=model.getObjectByName(mount)!.localToWorld(new Vector3(x/1000,y/1000,(z+.11)/1000))
    const ray=new Raycaster(eye,point.sub(eye).normalize())
    return ray.intersectObject(model,true)[0]?.object.name
  }
  model.updateMatrixWorld(true)
  for(const [x,y] of [[86,-124],[93,-129],[148,-113],[151,-118],[147,-123],[149,-128]])
    expect.soft(label('FCU','Visor',x,y,-558),x+','+y).toBe('GlareLegend')
  for(const angle of [0,-.74]) {
    for(const id of ['eng-1','eng-2']) model.getObjectByName(id)!.rotation.x=angle
    model.updateMatrixWorld(true)
    for(const x of [-45,45]) for(const y of [-461,-475])
      expect.soft(label('启动面板','Pedestal',x,y,0),x+','+y+' @'+angle).toBe('PedestalLegend')
  }
})
