import { pickPart } from './cockpit'
import type { Motion } from './motion'
import { systemLabels, type SystemAction, type Systems } from './systems'

// 键盘与鼠标共用三维拾取。顺序按面板固定，不随任务进度提示下一件。
const priority=['bat-guard','grd-pwr','ground-available','pfd','apu','apu-gen-1','apu-gen-2','apu-off-bus',
  'transfer-1','transfer-2','source-1','source-2','apu-bleed','duct-press','isolation','pack-1','pack-2',
  'air-temp','temp-source','nd','mfd-sys','right-nd'] satisfies SystemAction[]
export const systemNodes:SystemAction[]=[...new Set<SystemAction>([
  ...priority,...(Object.keys(systemLabels) as SystemAction[]).filter(id=>id!=='advance'&&id!=='gpu')
])]

export function systemAction(name:string):SystemAction|undefined {
  const {node}=pickPart(name)
  if(node==='grd-on') return 'grd-pwr'
  if(node==='duct-left'||node==='duct-right') return 'duct-press'
  if(node==='air-temp-needle') return 'air-temp'
  return systemNodes.find(id=>id===node)
}

export function systemMotion(s:Systems):Motion {
  const positions:Motion={'bat-guard':Number(s.guardOpen),bat:Number(!s.battery),
    'pack-1':s.air['pack-1']-1,'pack-2':s.air['pack-2']-1,isolation:s.air.isolation-1,'temp-source':s.air['temp-source']}
  for(const [id,on] of Object.entries(s.switches)) positions[id]=Number(on)
  return positions
}
