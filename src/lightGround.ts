import { items } from './catalog'
import { details, devices, explain } from './guide'
import type { GroundRound, GroundStep } from './ground'
import { readings, type Control, type Panel } from './panel'

export const lightSamples=['备用供电','LAND','TAXI','全关','加温']
const extra:Control[]=['Bus1','Bus2','FuelPump','Beacon','NavLight','Strobe','FloodLeft','FloodRight','DomeSwitch']

export function lightStep(round:GroundRound,p:Panel):GroundStep {
  const c=p.controls, r=readings(p), n=round.picks.length
  const move=(id:Control,title:string,help:string)=>({title,help,target:explain(id)})
  const read=(title:string,help:string):GroundStep=>({
    title,help,screen:'display',row:680,target:{...details.find(d=>d.readout===680)!,view:'display'}
  })
  if (p.engine!=='stopped' || c.Key) return {title:'回到停机示例',help:'重新开始，保持发动机停转，比较电池放电。'}
  const other=extra.find(id=>c[id])
  if (other) return move(other,'先关 '+items[other].mark,items[other].name+'接入主电源后会增加负载。只比较 LAND、TAXI 和 PITOT HEAT。')
  if (c.Standby!==1) return move('Standby','恢复备用电池','将 STBY BATT 拨回 ARM，断开主电源时仍能看左屏。')
  if (!n && c.Bat) return move('Bat','先断开 BAT','先观察备用供电。保持 LAND 在 ON，关掉主电池。')
  if (r.pfd!=='on') return {title:'等左屏完成自检',help:'自检中没有可用的电流读数。',target:devices[4]}
  if (c.Pitot && n!==4) return move('Pitot','关闭空速管加温',n===5?'看主电池电流是否回到灯全关时的值。':'绿色拨杆控制左翼下的加温元件。先单独比较灯光。')
  if (c.Taxi && n!==2) return move('Taxi','关掉 TAXI',n<2?'相邻的 TAXI 只照近处，不能代替 LAND。':'看左翼近处光束熄灭，留下未加温时的对照。')
  if (c.Landing && n>=2) return move('Landing','关掉 LAND','两路同在左翼前缘。先关远光束，单看 TAXI 的照区。')
  if (n<2 && !c.Landing) return move('Landing','打开 LAND','上排第二个白色开关。看左翼前缘是否出现远光束。')
  if (!n) return read('开关开着，灯为何不亮？','LAND 在 ON，左翼却是暗的。点左屏 AMPS，看 M 和 S 哪一列有读数。')
  if (!c.Bat) return move('Bat','接通主电池','备用电池能维持左屏，不能点亮 LAND。接通红色 BAT，观察左翼前方。')
  if (n===1) return read('记录 LAND 电流','左翼的白光照向远处。点左屏 AMPS，M 为负表示主电池放电。')
  if (n===2) return c.Taxi ? read('记录 TAXI 电流','近处光束更宽。再点左屏 AMPS，与 LAND 比较。') :
    move('Taxi','打开 TAXI','在 LAND 右边找到 TAXI。单看近处照区。')
  if (n===3) return read('记录全关电流','灯光和加温都关着。点左屏 AMPS，记录基础负载。')
  if (n===4) return c.Pitot ? read('记录加温电流','点左屏 AMPS，比较加温前后 M 的负值。只能判断用电，不能推断温度。') :
    move('Pitot','打开空速管加温','下排绿色 PITOT HEAT 控制左翼下的加温元件。旁边的电泵不能代替它。')
  return {complete:true,title:'灯光与加温对照完成',help:'LAND 照远，TAXI 照近。加温时主电池放电增大，关闭后回到基础负载。示例不计分。'}
}

export function lightTransition(round:GroundRound,before:Panel,after:Panel):GroundRound {
  const a=before.controls,c=after.controls
  const n=round.picks.length
  // 历史样本只允许跨过题内的接回 BAT、切灯与加温动作。
  if (n && (a.Standby!==c.Standby || c.Key || !c.Bat && a.Bat ||
      extra.some(id=>a[id]!==c[id]) || n===1 && !c.Landing ||
      n>2 && c.Landing || n>3 && c.Taxi || n<4 && c.Pitot))
    return {scene:round.scene,picks:[],message:'条件改变，读数已过期。请重新比较。'}
  return round.message && a!==c ? {...round,message:undefined} : round
}
