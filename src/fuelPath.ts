import { readings, supplied, type Panel } from './panelState'

export function fuelPath(p:Panel) {
  const c=p.controls
  const pump=!!(c.FuelPump && c.Bat)
  const power=c.FuelPump && !c.Bat ? (p.engine==='running'?'发动机运转，电泵无电':'电泵无电') :
    p.engine==='running' ? (pump?'发动机和电泵':'发动机运转') : pump?'电泵接通':'电泵关闭'
  return {
    tank:['LEFT','BOTH','RIGHT'][c.FuelSelector+1],open:!!c.FuelShutoff,
    pump,power,feed:supplied(c),flow:readings(p).flow
  }
}
