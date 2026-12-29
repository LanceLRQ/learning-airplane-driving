import { capture, type Screen } from './assessment'
import { readings, type Panel } from './panelState'
import type { PrinciplePath } from './Principle'
import type { View } from './seatViews'

const meters=[
  {id:'rpm',label:'RPM',row:170},
  {id:'volts',label:'VOLTS',row:604},
  {id:'amps',label:'AMPS',row:680}
]

export function powerPoint(p:Panel,screen:Screen,row:number):string|undefined {
  if (row===0) return screen==='display'?'pfd':'mfd'
  if (row===37 && screen==='mfd' && readings(p).mfd==='boot') return 'mfd'
  const meter=meters.find(m=>m.row===row)
  if (meter && capture(p,screen,row,0).row===row) return meter.id
}

export function powerPath(p:Panel):PrinciplePath<View> {
  const c=p.controls
  const {power,pfd,mfd,eis,charging,amps}=readings(p)
  const target:Screen=eis.mfd?'mfd':'display'
  const bus=(selected:number,live:boolean)=>live?'有电':selected?'接通但无电':'断开'
  const status=(screen:typeof pfd,engine:boolean)=>screen==='off'?'未通电':screen==='boot'?'自检中':
    engine?'就绪 · 显示发动机栏':'已就绪'
  const alt=!c.Alt?'OFF':!eis[target]?'ON · 等待读表':charging?'ON · 发电中':
    p.engine==='running'?'ON · 转速不足':'ON · 等发动机持续运转'
  const note=!eis[target] ? pfd==='boot'?'等待自检结束，再看发动机栏。':'两屏未通电，暂时无法读表。' :
    amps===null?'备用电池通过必要母线给左屏供电。M 列横线表示没有读数。':
    amps>0?'发电机正在供电。AMPS 的 M 列为正，主电池在充电。':
    (c.Alt?'ALT 已接通，发电条件还未满足。':'ALT 已断开。')+'AMPS 的 M 列为负，主电池在放电。'
  return {
    question:'谁在供电，主电池在充电吗？',
    nodes:[
      {id:'bat',label:'BAT / STBY BATT',target:'power',state:power.essential?'on':'off',
        detail:(c.Bat?'ON':'OFF')+' / '+(c.Standby===1?'ARM':c.Standby===-1?'TEST':'OFF')},
      {id:'alt',label:'ALT',target:'power',state:!c.Alt?'off':!eis[target] || !charging?'wait':'on',detail:alt},
      {id:'bus',label:'BUS 1 / 2',target:'power',state:power.av1 && power.av2?'on':c.Bus1 || c.Bus2?'wait':'off',
        detail:'1 '+bus(c.Bus1,power.av1)+' · 2 '+bus(c.Bus2,power.av2)},
      {id:'pfd',label:'PFD',target:'display',state:pfd==='boot'?'wait':pfd,detail:'左屏'+status(pfd,eis.display)},
      {id:'mfd',label:'MFD',target:'mfd',state:mfd==='boot'?'wait':mfd,detail:'右屏'+status(mfd,eis.mfd)},
      ...meters.map(({id,label,row})=>{
        const pick=capture(p,target,row,0)
        return {id,label,target,state:pick.row===row?'on':'off',detail:pick.value} as const
      })
    ],
    note:note+(pfd==='on' && power.main && (!power.av1 || !power.av2)?'左屏仍可由必要母线供电。':'')
  }
}
