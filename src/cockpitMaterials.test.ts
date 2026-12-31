import { readFileSync } from 'node:fs'
import { DataTexture, type BufferGeometry, type Mesh, type MeshStandardMaterial, Texture } from 'three'
import { GLTFLoader } from 'three-stdlib'
import { expect, test } from 'vitest'
import { cockpitMaterials } from './cockpitMaterials'

type Part=Mesh<BufferGeometry,MeshStandardMaterial>
const samples=[
  {aircraft:'c172',panels:['Case','SwitchPanel'],knob:'Heading',button:'Bat',metal:'Key',
    untouched:['Screen','MfdScreen','AvionicsInk','TestLamp','Glass','Yoke','KeySlot','KeyRing']},
  {aircraft:'a320',panels:['ElecPlate','VisorPanelFace'],knob:'hdg',button:'bat-1',metal:'TopFastener',
    untouched:['fcu','bat-1Off','ext-pwrAvail','TopBus','ElecLegend','PedestalPanel']},
  {aircraft:'737',panels:['TopPanel','VisorPanelFace'],knob:'heading',button:'cmd-a',metal:'grd-pwr',
    untouched:['headingWindow','ground-available','ground-availableText','cmd-aAnnunciator','StandPanelFace']}
] as const

test.each(samples)('$aircraft 近景区分烤漆、旋钮和金属，保留灯窗、铭牌与缓存',async sample=>{
  // 仅跳过浏览器图片解码，材质、UV、法线及网格关系来自交付 GLB。
  const loader=new GLTFLoader().register(()=>({name:'Images',loadTexture:async()=>new Texture()}))
  const bytes=readFileSync(new URL('../public/'+sample.aircraft+'/cockpit.glb',import.meta.url))
  const {scene}=await loader.parseAsync(new Uint8Array(bytes).buffer,'')
  const root=scene.clone()
  const original=(name:string)=>(scene.getObjectByName(name) as Part)
  const part=(name:string)=>(root.getObjectByName(name) as Part)
  const dispose=cockpitMaterials(root,sample.aircraft)
  for(const name of [...sample.panels,sample.knob,sample.button]) {
    const {geometry,material}=part(name)
    expect(material.roughnessMap,name).toBeInstanceOf(DataTexture)
    const map=material.roughnessMap as DataTexture
    expect(geometry.hasAttribute(map.channel?'uv'+map.channel:'uv'),name).toBe(true)
    expect(new Set((map.image.data as Uint8Array).filter((_,i)=>i%4===1)).size).toBeGreaterThan(1)
    expect(material.normalMap).toBe(original(name).material.normalMap)
    expect(geometry.index?.count).toBe(original(name).geometry.index?.count)
    expect(original(name).material.roughnessMap).toBeNull()
  }
  expect(part(sample.metal).material.metalness).toBeGreaterThan(part(sample.knob).material.metalness)
  expect(part(sample.metal).material.roughness).toBeLessThan(original(sample.metal).material.roughness)
  expect(part(sample.metal).material.metalness).toBeLessThan(original(sample.metal).material.metalness)
  expect(part(sample.knob).material.vertexColors).toBe(true)
  for(const name of sample.untouched) {
    const {material,geometry}=part(name)
    expect(material.roughnessMap,name).toBeNull()
    expect(material.emissive).toEqual(original(name).material.emissive)
    expect(geometry).toBe(original(name).geometry)
  }
  if(sample.aircraft==='c172') {
    const key=part('Key'),source=original('Key')
    const {position,color}=key.geometry.attributes
    expect(key.material.vertexColors).toBe(true)
    expect(key.material.color).toEqual(source.material.color)
    expect(key.material.emissive).toEqual(source.material.emissive)
    expect(source.geometry.hasAttribute('color')).toBe(false)
    expect(position.array).toEqual(source.geometry.attributes.position.array)
    expect(key.geometry.index?.array).toEqual(source.geometry.index?.array)
    // OFF 位漆点直径 1.92 mm，正面和倒角各有一圈顶点。
    const painted=Array.from({length:position.count},(_,i)=>i).filter(i=>
      color.getX(i)!==1||color.getY(i)!==1||color.getZ(i)!==1)
    expect(painted).toHaveLength(32)
    for(const i of painted) {
      expect(Math.hypot(position.getX(i)+.00647,position.getY(i)-.0038)).toBeLessThan(.001)
      expect(position.getZ(i)).toBeGreaterThan(.0192)
      expect(Math.min(color.getX(i),color.getY(i),color.getZ(i))).toBeGreaterThan(1)
    }
    const cap=part('COMInner').material
    expect(cap.color.r).toBeGreaterThan(original('COMInner').material.color.r)
    expect(cap.emissive).toEqual(original('COMInner').material.emissive)
    expect(part('MfdCOMInner').material.color).toEqual(original('MfdCOMInner').material.color)
    for(const name of ['Alt','Bat']) {
      const {color,uv2}=part(name).geometry.attributes
      const seam=Array.from({length:color.count},(_,i)=>i).filter(i=>name==='Alt'?uv2.getX(i)>.99:uv2.getX(i)<.01)
      expect(seam.length).toBeGreaterThan(0)
      expect(Math.max(...seam.map(i=>color.getX(i)))).toBeLessThan(.5)
    }
  }
  if(sample.aircraft==='737') {
    const guard=part('bat-guard')
    expect(guard.material.transparent).toBe(true)
    const {color}=guard.geometry.attributes
    const opacity=Array.from({length:color.count},(_,i)=>color.getW(i))
    expect(Math.min(...opacity)).toBeGreaterThan(0)
    expect(Math.min(...opacity)).toBeLessThan(1)
    expect(Math.max(...opacity)).toBe(1)
    expect(guard.geometry.attributes.position.array).toEqual(original('bat-guard').geometry.attributes.position.array)
    expect(part('exit-guard').material.transparent).toBe(false)
    expect(original('bat-guard').material.transparent).toBe(false)
  }
  const ink=part(sample.untouched[2]).material.map!
  expect(ink.anisotropy).toBeGreaterThan(original(sample.untouched[2]).material.map!.anisotropy)
  const panel=part(sample.panels[0])
  const released:unknown[]=[]
  for(const resource of [panel.material,panel.geometry,panel.material.roughnessMap,ink,original(sample.panels[0]).material,
    panel.material.normalMap,original(sample.untouched[2]).material.map])
    resource!.addEventListener('dispose',()=>released.push(resource))
  if(sample.aircraft==='c172') {
    for(const geometry of [part('Key').geometry,original('Key').geometry])
      geometry.addEventListener('dispose',()=>released.push(geometry))
  }
  dispose()
  expect(released).toHaveLength(sample.aircraft==='c172'?5:4)
  if(sample.aircraft==='c172') expect(released).toContain(part('Key').geometry)
  expect(released).toContain(panel.geometry)
  expect(released).toContain(panel.material)
  expect(released).toContain(panel.material.roughnessMap)
  expect(released).toContain(ink)
})
