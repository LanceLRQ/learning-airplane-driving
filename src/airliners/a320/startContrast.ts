import { resolvePart } from './cockpit'
import { energyPoint } from './energyPath'
import { initialEngines, operateEngines, type Engines } from './engines'

export function airbusStart(group:'a'|'b') {
  const air=initialEngines('air')
  return group==='a'?air:operateEngines(operateEngines(air,'eng-2'),'apu-bleed')
}

export function airbusPoint(s:Engines,name:string,uv?:{x:number;y:number}) {
  const point=energyPoint(s,name,uv)
  if(point==='BLEED'||point==='memo') return point
  // 上屏 768 × 768。仅右发 N2 这一行，避开上方 EGT 和下方 FF。
  if(point==='right'&&uv&&uv.x*768>=486&&uv.x*768<666&&uv.y*768>=357&&uv.y*768<416) return point
  const part=resolvePart(name)
  if((part?.node==='eng-2'||part?.node==='eng-1')&&!name.endsWith('Label')) return part.node
  if(name==='apu-bleed') return name
}
