import { readFileSync } from 'node:fs'
import { Mesh, type MeshStandardMaterial, Raycaster, ShaderMaterial, Texture, Vector3 } from 'three'
import { GLTFLoader } from 'three-stdlib'
import { expect, test } from 'vitest'
import { createActor } from 'xstate'
import { panel, readings } from './panel'
import { identify, parts, positionParts } from './parts'
import { eye, views } from './Seat'
import { g1000Glass } from './G1000Glass'

const loader=new GLTFLoader().register(({json})=>({
  name:'Images',
  loadTexture:async(index:number)=>Object.assign(new Texture(),{name:json.images[json.textures[index].source].name})
}))
const bytes=readFileSync(new URL('../public/c172/cockpit.glb',import.meta.url))
const {scene}=await loader.parseAsync(new Uint8Array(bytes).buffer,'')

test('G1000 双屏共享一次反射，单独熄屏和调光只改变相应玻璃的反光',()=>{
  const m=parts(scene.clone())
  const {reflection,update}=g1000Glass(m.Glass,m.MfdGlass)
  const actor=createActor(panel,{input:'powered'}).start()
  const optical=(quality:'performance'|'standard'|'high')=>{
    update(readings(actor.getSnapshot().context),quality)
    return (reflection.material as ShaderMaterial).uniforms.strength.value.clone()
  }
  const both=optical('standard')
  expect(both.x).toBe(both.y)
  const target=reflection.getRenderTarget()
  const standard=target.width
  actor.send({type:'SET',id:'Bus2',value:0})
  const single=optical('performance')
  expect(target.width).toBeLessThan(standard)
  expect(single.x).toBe(both.x)
  expect(single.y).toBeGreaterThan(single.x)
  actor.send({type:'SET',id:'DimAvionics',value:.2})
  const dim=optical('high')
  expect(target.width).toBeGreaterThan(standard)
  expect(reflection.getRenderTarget()).toBe(target)
  expect(dim.y).toBe(single.y)
  expect(dim.x).toBeGreaterThan(single.x)
  expect(dim.x).toBeLessThan(dim.y)
  actor.send({type:'SET',id:'Bat',value:0})
  expect(optical('standard').x).toBe(single.y)
  expect(m.Glass.visible || m.MfdGlass.visible).toBe(false)
  expect(scene.getObjectByName('Glass')?.visible).toBe(true)
  reflection.dispose()
  reflection.geometry.dispose()
})

test('钥匙转到五个档位时，钥匙与垂下的环均可在原点火视角拾取',()=>{
  const root=scene.clone()
  const m=parts(root)
  const ring=m.KeyRing
  expect(ring.parent).toBe(m.Key)
  const p=createActor(panel,{input:'cold'}).start().getSnapshot().context
  const origin=new Vector3(...eye(views.ignition))
  for(let Key=0;Key<=4;Key++){
    positionParts(m,{...p,controls:{...p.controls,Key}})
    root.updateMatrixWorld()
    expect(ring.rotation.z+m.Key.rotation.z).toBeCloseTo(0)
    expect(m.Key.rotation.z).toBeCloseTo(-.52*Key)
    for(const [target,point] of [
      [m.Key,m.Key.localToWorld(new Vector3(-.00646,.0038,.01964))],
      [ring,ring.localToWorld(new Vector3(0,-.025,.00085))]
    ] as const){
      const ray=new Raycaster(origin,point.sub(origin).normalize())
      const hit=ray.intersectObject(root,true)[0]
      expect(hit.object===target,`档位 ${Key}，目标 ${target.name}，实际命中 ${hit.object.name}`).toBe(true)
      expect(identify(hit.object,hit.point)?.id).toBe('Key')
    }
  }
})

test('握把、拨杆和皮革内饰保留各自的表面纹理与烘焙接触阴影',()=>{
  const material=(name:string)=>(scene.getObjectByName(name) as Mesh).material as MeshStandardMaterial
  expect(material('SeatInsert').normalMap!.name).not.toBe(material('SeatHide').normalMap!.name)
  expect(material('SeatInsert').map!.name).toBe('Cabin AO')
  expect(material('Yoke').normalMap!.name).not.toBe(material('Boot').normalMap!.name)
  expect(material('Beacon').normalMap).toBeInstanceOf(Texture)
})
