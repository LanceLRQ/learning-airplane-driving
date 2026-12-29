import { modeDisplay, type Modes } from './modes'
import { powerIndications, type PowerState } from './power'
import { systemIndications, type Systems } from './systems'

export function currentReading(id:string|undefined,power:PowerState,systems?:Systems,modes?:Modes) {
  const p=powerIndications(power)
  const s=systems&&systemIndications(systems)
  switch(id) {
    case 'bat-guard':return power.guardOpen?'护盖已翻开':'护盖已合上'
    case 'bat':return !power.guardOpen?'护盖遮挡，当前看不到拨杆':power.battery?'ON':'OFF'
    case 'grd-pwr':return '拨杆在中位 · 接入情况需另看两侧指示'
    case 'ground-available':return p.available?'蓝灯亮 · 可用，仍需核实有无带载':'蓝灯灭 · 外电不可用'
    case 'meters':return p.dc?'BAT '+p.dc+' V · GRD PWR '+(p.ac?p.ac+' V / 400 Hz':'无读数'):'电表无显示'
    case 'transfer-bus':
    case 'source-off':{
      if(!p.standby) return '指示电路未受电，灯灭不能判断供电情况'
      const lamp=id==='source-off'?'source-':'transfer-'
      const light=(side:number)=>(s?s.lamps[lamp+side]:p.transferOff)?'亮':'灭'
      return '左'+light(1)+' · 右'+light(2)
    }
    case 'apu-off-bus':return p.apuOffBus?'蓝灯亮':'灯灭'
    case 'pfd':return !p.pfd?'无显示':systems?.selfTest?'DISPLAY TEST · 自检中':'姿态与高度带可见'
    case 'duct':if(s) return s.duct?'左 '+s.duct[0]+' · 右 '+s.duct[1]+' PSI':'未受电，当前读不到管压'
      break
    case 'engine-start':
    case 'start-levers':
      if(systems?.left&&systems.right) {
        const pos=(side:typeof systems.left)=>id==='engine-start'?(side.grd?'GRD':'OFF'):(side.idle?'IDLE':'CUTOFF')
        return '1 号 '+pos(systems.left)+' · 2 号 '+pos(systems.right)
      }
  }
  if(modes&&s?.readable) {
    const m=modeDisplay(modes)
    if(id==='heading') return 'HEADING 窗 · '+m.heading+'°'
    if(id==='fma') return '横向 '+(m.roll||'空白')+(m.armedRoll?' · 预位 '+m.armedRoll:'')
  }
}
