import { format } from './catalog'
import { resolveDevice, type Device } from './guide'
import { capture } from './assessment'
import type { Goal } from './lessons'
import { readings, supplied, type Panel } from './panel'

export type Guidance='按需求助'|'提示区域'|'全程指引'
export type Cue={gesture:'tap'|'hold'|'release'|'up'|'down'|'left'|'right'|'check'|'back';label:string}

// 这里只解释网页输入。展示动作不会向座舱发送任何命令。
export function cue(goal:Goal,p:Panel):Cue|undefined {
  if (!goal.target) return
  if (goal.kind==='find' || goal.kind==='answer') return {gesture:'tap',label:'单击辨认'}
  if (goal.kind==='confirm') return {gesture:'check',label:'观察后核对'}
  const step=goal.id.slice(2)
  if (['release','lamp','abort'].includes(step) || step==='standby-off' && p.controls.Standby===-1)
    return {gesture:'release',label:'立即松手'}
  if (['start','hold'].includes(step)) return {gesture:'hold',label:'按住，点火即松'}
  if (step==='test') return p.controls.Standby===1 ?
    {gesture:'tap',label:'先拨回 OFF'} : {gesture:'hold',label:'Shift + 按住'}
  if (step==='both') return p.controls.FuelSelector<0 ?
    {gesture:'right',label:'向右拖到 BOTH'} : {gesture:'left',label:'向左拖到 BOTH'}
  if (step==='key-off') return {gesture:'back',label:'Shift + 单击退一档'}
  if (step==='key' || step==='both-key') return {gesture:'tap',label:'单击前进一档'}
  if (step==='throttle') return p.controls.Throttle>.25 ?
    {gesture:'down',label:'向下微调'} : {gesture:'up',label:'向上微调'}
  if (['prime','feed','valve'].includes(step)) return {gesture:'up',label:'向上推入'}
  if (['cut','stop','repeat-prime','brake'].includes(step)) return {gesture:'down',label:'向下拉出'}
  if (['running','coast','pfd-boot','flow','dual','oil','volts','amps'].includes(step))
    return {gesture:'check',label:'观察变化'}
  return {gesture:'tap',label:'单击切换'}
}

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

export function knowledge(d:Device,p:Panel) {
  const c=p.controls,r=readings(p)
  const id=d.controls?.length===1?d.controls[0]:undefined
  const position=id ? format(id,c[id]) : ''
  if (d.readout) {
    const screen=resolveDevice(d,p).view==='mfd'?'mfd':'display'
    const sample=capture(p,screen,d.readout,0)
    const mistake=d.readout===366?'油压反映的是润滑。区分滑油压力、燃油流量和剩余油量。':
      d.readout===281?'预注时电泵也能让流量表出现数字，发动机可能还没转。':
      d.readout===170?'起动机也会带动螺旋桨。松开钥匙后再看转速是否保持。':
      d.readout===604?'电压告诉你母线有无供电。电池是在充电还是放电，还要看电流方向。':
      '读电流要区分左右两列。左侧 M 是主电池，右侧 S 是备用电池，横线表示不可读。'
    return {value:sample.value,mistake}
  }
  if (d.no==='01') return {value:position || (r.charging?'发电机供电':c.Bat?'主电池供电':'未接通'),
    mistake:'ALT 接通后还要有发动机带动。看主电池电流的正负，判断正在充电还是放电。'}
  if (d.no==='02' || d.no==='03') return {value:position || (r.testLamp?'亮':'灭'),
    mistake:'TEST 是短时测试位，松手后会回 OFF。ARM 才允许备用电池在主供电中断时接手。'}
  if (d.no==='04') return {value:position || [c.Bus1,c.Bus2].map(v=>v?'ON':'OFF').join(' / '),
    mistake:'只接通主电源，主屏也能亮。还要单独检查两路航电，特别是控制副屏的 BUS 2。'}
  if (d.mark==='PFD' || d.mark==='MFD · EIS') {
    const screen=d.mark==='PFD'?r.pfd:r.mfd
    return {value:screen==='on'?'屏幕已就绪':screen==='boot'?'正在自检':'屏幕无电',
      mistake:'黑屏时读数不可用。只有仪表完成自检后，才有可能实际读到零。'}
  }
  if (d.mark==='ATTITUDE') return {value:'机械备份',mistake:'抬头不保证高度上升。判断升降还要看高度变化和升降率。'}
  if (id==='Beacon') return {value:position,mistake:'BCN 是机外防撞信标灯。航行灯 NAV 和滑行灯 TAXI 各有独立开关。'}
  if (id==='Mixture' || id==='Throttle') return {value:position,
    mistake:'黑杆调功率，红杆控制混合比。只推黑杆，无法弥补红杆拉到底导致的供油中断。'}
  if (id==='FuelPump' || id==='FuelSelector' || id==='FuelShutoff') return {value:position,
    mistake:'选油器只决定油箱来源。还要看切断阀、混合比和泵，才能知道燃油有没有流动。'}
  if (id==='Key') return {value:position,
    mistake:'START 必须按住，松手回到 BOTH。带转时的读数和松手后能维持的读数要分开看。'}
  if (id==='ParkBrake') return {value:position,mistake:'脚刹松开会复位。停车刹车手柄拉出并锁定后，才能在松脚时保持制动。'}
  return {value:position,mistake:''}
}
