import { capture, type Screen } from './assessment'
import { format } from './catalog'
import { fuelPath } from './fuelPath'
import { greenOil, mixtureOpen, readings, type Panel } from './panelState'
import type { PrinciplePath } from './Principle'
import type { View } from './seatViews'

const meters=[
  {id:'flow',label:'FFLOW',row:281},
  {id:'rpm',label:'RPM',row:170},
  {id:'oil',label:'OIL PRES',row:366}
]

export function enginePoint(p:Panel,screen:Screen,row:number):string|undefined {
  const meter=meters.find(m=>m.row===row)
  if (meter && capture(p,screen,row,0).row===row) return meter.id
}

export function enginePath(p:Panel):PrinciplePath<View> {
  const c=p.controls
  const {tank,open,pump,feed,flow}=fuelPath(p)
  const {eis,pfd,rpm,oil,steady}=readings(p)
  // 双屏备份可分别选页，优先定位能看到油压色区的一侧。
  const target:Screen=eis.mfd && !(eis.display && p.eis.mfd==='system')?'mfd':'display'
  const system=p.eis[target]==='system'
  const green=oil!==null && greenOil(oil)
  let note:string
  if (rpm===null) note=(pfd==='boot'?'屏幕自检中':'屏幕未通电')+'，无法从仪表判断流量、转速和滑油压力。'
  else {
    if (!rpm) note=flow?'预注有流量，FFLOW 显示电泵送油，RPM 仍为零。':'发动机已停转。FFLOW 只显示当前流量，不能判断先前是否预注。'
    else if (p.engine==='cranking') note=c.Key===4 && c.Bat?'起动机带转也有 RPM，松开钥匙再看能否维持。':'起动机已退出，观察 RPM 是否回零。'
    else if (!c.Key) note='点火已关闭，RPM 可能仍有余转。'
    else if (!open || !feed && p.engine!=='firing') note='FFLOW 已归零。断油后仍有余转时，要等 RPM 回零再确认停转。'
    else if (p.engine==='coasting') note='发动机仍有余转。观察 RPM 是否回零。'
    else if (p.engine==='firing') note=feed?'刚刚点火，松开钥匙后还要看 RPM 能否维持。':'短暂点火后还需持续供油。松开钥匙，推入混合比，观察 RPM。'
    else if (c.Key===4) note='钥匙仍在 START。松手回到 BOTH，再看 RPM 能否维持。'
    else if (!steady) note='继续观察 RPM。转速稳定后再核对 FFLOW，确认持续供油。'
    else note='松匙后转速稳定，FFLOW 仍有流量，说明发动机能自持。'+(pump?'':'电泵未工作，发动机驱动泵仍在送油。')
    note+=system?'System 页只显示 Oil PSI 数值，返回常规栏核对 OIL PRES 色区。':
      green?'OIL PRES 显示滑油压力在绿色区。':'OIL PRES 显示滑油压力未在绿色区。'
  }
  return {
    question:'有流量、有转速，发动机能持续运转吗？',
    nodes:[
      {id:'tank',label:'FUEL SELECTOR',target:'console',state:'on',detail:tank+' · 课堂假定两箱有油'},
      {id:'valve',label:'FUEL SHUTOFF',target:'console',state:open?'on':'off',detail:open?'打开':'关闭'},
      {id:'pump',label:'FUEL PUMP',target:'power',state:pump?'on':c.FuelPump?'wait':'off',
        detail:pump?'ON · 电泵接通':c.FuelPump?'ON · 电泵无电':'OFF'},
      {id:'mixture',label:'MIXTURE',target:'engine',state:feed?'on':mixtureOpen(c)?'wait':'off',
        detail:format('Mixture',c.Mixture)+(feed?' · 允许供油':mixtureOpen(c)?' · 上游已断':' · 切断')},
      {id:'key',label:'MAGNETOS',target:'ignition',state:!c.Key?'off':c.Key===4?'wait':'on',
        detail:format('Key',c.Key)+(c.Key===4 && !c.Bat?' · 起动机无电':'')},
      ...meters.map(({id,label,row})=>{
        const pick=capture(p,target,row,0)
        return {id,label,target,state:pick.row!==row?'off':id==='oil' && (!green || system)?'wait':'on',detail:pick.value} as const
      })
    ],
    note
  }
}
