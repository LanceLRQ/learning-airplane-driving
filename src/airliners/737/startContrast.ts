import { engineAction } from './enginePanel'
import { initialEngines, operateEngines, type Engines } from './engines'
import { groundPath, groundPoint } from './groundPrinciple'

export function boeingStart(group:'a'|'b') {
  const right=initialEngines('right')
  return group==='a'?right:operateEngines(operateEngines(right,'eng-start-2'),'isolation')
}

export function boeingPoint(s:Engines,name:string,uv?:{x:number;y:number}) {
  const id=engineAction(name)
  if(id==='eng-start-1'||id==='eng-start-2'||id==='isolation') return id
  // 只取机长内屏 2 号 N2 表。左侧地图和 1 号列不作为本侧证据。
  if(id==='nd'&&(!uv||uv.x*1024<780||uv.x*1024>=970||uv.y*768<345||uv.y*768>=468)) return
  if((id==='duct-press'||id==='nd')&&groundPoint(groundPath(s,'air'),id,uv)) return id
}
