import { radioDials } from './avionics'
import { isEngines } from './engines'
import { systemIndications, type Systems } from './systems'

// 按已有阶段给合成声选播放速率。主开关 ON 或 APU GEN 选用都不能代替运行状态。
const engine={off:0,blocked:0,coasting:.27,motoring:.4,light:.76,avail:1,idle:1,stopping:.6}

export function airbusMix(s:Systems,i=systemIndications(s)) {
  const motors=isEngines(s)?s:undefined
  return {apu:s.apuOnline?1:s.starting?.58:0,bleed:i.ductPressure!==null,
    left:motors?engine[motors.left.phase]:0,right:motors?engine[motors.right.phase]:0}
}

export function airbusContact(node:string) {
  if(node.endsWith('Guard')) return 'guard'
  if(radioDials.includes(node)) return 'knob'
  return /^(beacon|nav-logo|seat-belts|dome|eng-[12]|rmp-on)$/.test(node)?'down':'key'
}
