import { Mesh, type BufferGeometry, type MeshStandardMaterial, type Texture } from 'three'
import type { Display } from '../../CockpitDisplay'

// 按这块玻璃实际收到的画面调节。仅备用供电、自检或模式窗留白时，各窗不一定同亮。
export function displayGlass(m:MeshStandardMaterial,name:string,map:Texture|undefined,light:Display['light']) {
  const main=/^(right-)?(pfd|nd)$/.test(name)
  const digits=!main&&name!=='isfd'&&!name.endsWith('cdu')
  if(!!m.emissiveMap!==!!map) m.needsUpdate=true
  m.emissiveMap=map??null
  m.emissive.setHex(0xffffff)
  m.emissiveIntensity=map?(light==='night'?.78:light==='dusk'?1.34:1.82)*(digits?1.19:main?1:1.08):0
  // 共用场景的机场反射。黑玻璃略偏冷，点亮后散射高光，避免遮住读数。
  m.color.setHex(map?0x080e15:main?0x3e4d59:0x2b3740)
  m.metalness=map?.38:.86
  m.roughness=map?(main?.3:.39):.1
}

export function legendLight(obj:Mesh<BufferGeometry,MeshStandardMaterial>,lit:boolean,light:Display['light'],panel:number) {
  const m=obj.material
  // 面板刻字直接挂在安装组，键帽印字还会跟随一层活动件。
  const mount=(obj.parent instanceof Mesh?obj.parent.parent:obj.parent)?.name
  const local=mount==='Stand'||mount==='Aft'
  const strength=obj.name.endsWith('wheelMark')?0:local?.83*(1+panel*.36):
    mount==='Overhead'?.95:mount==='Visor'?1.16:mount==='Forward'?1.05:.78
  m.color.setHex(0xf5f1e7)
  m.emissive.setHex(local?0xffb467:mount==='Overhead'?0xffc284:0xffd297)
  m.emissiveIntensity=lit?strength*(light==='night'?1.08:light==='dusk'?.53:.16):0
}
