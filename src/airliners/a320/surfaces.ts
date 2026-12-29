import type { BufferGeometry, Mesh, MeshStandardMaterial } from 'three'
import type { Display } from '../../CockpitDisplay'

const transmission:Record<string,number>={Overhead:.84,Visor:1,Pedestal:.72,Aft:.72}

export function panelFinish(part:Mesh<BufferGeometry,MeshStandardMaterial>,lit:boolean,{light,quality}:Display) {
  const {name,material:mat}=part
  const night=light==='night'
  if(mat.name==='Display') {
    // 沿用场景的环境反射。按每块屏实际内容调玻璃，课堂暗屏和关闭的无线电也保留反光。
    const page=mat.emissiveMap
    mat.color.setHex(page?0x050912:0x273440)
    // 黄昏与夜间的暖光正映在 SPD 圆点上，只散开亮屏 FCU 的反光。
    mat.roughness=!page?.095:name==='fcu'&&light!=='day'?.7:.23
    mat.metalness=page?.08:.29
    mat.emissive.setHex(0xffffff)
    mat.emissiveIntensity=page?(night?.92:light==='dusk'?1.34:1.9):0
    const samples=quality==='high'?8:quality==='performance'?2:4
    if(page && page.anisotropy!==samples) {
      page.anisotropy=samples
      page.needsUpdate=true
    }
    return
  }
  // 电压表、OFF、FAULT 和其他状态字窗只读各自的灯信号。
  if(mat.name!=='Legend'||!/(Legend|Label)$/.test(name)) return
  const printed=/(baro|eng-[12]|park-brk|Tablet|efb-power|Shelf|warn|caut)Legend$/.test(name)
  const key=/^(right-)?(mcdu|acp|rmp|xpdr|ecam)-/.test(name)
  const glow=transmission[part.parent!.name]??(key?.95:.63)
  mat.roughness=printed?.43:key?.58:.72
  mat.color.setHex(name.endsWith('baroLegend')?0x19212b:0xf6f2e6)
  mat.emissive.setHex(key?0xffa04c:0xff8f35)
  mat.emissiveIntensity=lit && !printed?glow*(night?1.12:light==='dusk'?.55:.14):0
}
