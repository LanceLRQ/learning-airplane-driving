import { airSettings, pumpLabels, systemIndications, type Systems } from './systems'

// 比例只表示课堂合成声的播放速率，不是发动机转速。
const engine={stopped:0,motoring:.38,ready:.52,igniting:.74,running:1,stopping:.59}
const apu={off:0,on:0,starting:.58,running:1,cooling:.44}

export function boeingMix(s:Systems,i=systemIndications(s)) {
  return {apu:apu[s.apu],bleed:!!i.duct?.some(Boolean),packs:i.packs,
    left:s.left?engine[s.left.phase]:0,right:s.right?engine[s.right.phase]:0}
}

export function boeingContact(node:string) {
  if(node==='grd-pwr') return 'back'
  if(node==='bat-guard'||node==='standby-power'||node==='bus-transfer') return 'guard'
  if(/^(apu-)?gen-[12]$/.test(node)) return 'spring'
  return node in airSettings||node in pumpLabels||/^(bat|bleed-[12]|apu|apu-bleed|beacon|start-[12])$/.test(node)?'down':'key'
}
