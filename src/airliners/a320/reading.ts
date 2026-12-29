import { isEngines } from './engines'
import { isModes, modeReadings } from './modes'
import { powerIndications, type PowerState } from './power'
import { systemIndications, type Systems } from './systems'

// 跟随当前画面（含回放）。只有下屏显示 ELEC 时才能从这里读交流来源。
export function currentReading(id:string|undefined,power:PowerState,systems?:Systems) {
  const p=powerIndications(power)
  const s=systems&&systemIndications(systems)
  switch(id) {
    case 'bat-1':return (power.bat1?'AUTO，OFF 灭':'白色 OFF 亮')+' · 左窗 26.5 V'
    case 'bat-2':return (power.bat2?'AUTO，OFF 灭':'白色 OFF 亮')+' · 右窗 26.4 V'
    case 'ext-pwr':return p.external==='ON'?'蓝色 ON · 已选用':p.external?'绿色 AVAIL · 可用，未选用':'灯灭 · 外电不可用'
    case 'pfd':return !p.pfd?'无显示':s?.readable?'姿态与高度带可见':'SELF TEST · 自检中'
    case 'sd':{
      const page=s?s.sd:p.sd
      if(!page) return '无显示，当前读不到交流来源'
      if(page==='SELF TEST') return 'SELF TEST · 自检中'
      return page==='ELEC'?'ELEC · 交流来源 '+p.source:page+' 页 · 需在 ELEC 页核对交流来源'
    }
    case 'apu-master':return (systems?.master??power.apu)?'蓝色 ON':'ON 灭'
    case 'apu-start':return (s?s.start:power.apu?'AVAIL':null)??'ON、AVAIL 均灭'
    case 'apu-bleed':return s?.bleedOn?'蓝色 ON':'ON 灭'
  }
  if(systems&&isEngines(systems)) {
    if(id==='eng-mode') return systems.ignition?'IGN/START':'NORM'
    if(id==='eng-1'||id==='eng-2') return (id==='eng-1'?systems.left:systems.right).master?'ON':'OFF'
  }
  if(systems&&isModes(systems)) {
    const m=modeReadings(systems)
    if(id==='hdg'&&m) return m.headingUnit+' 窗 · '+m.headingWindow
    if(id==='fma'&&m) return '横向 '+m.lateral+(m.lateralArmed?' · 预位 '+m.lateralArmed:'')
  }
}
