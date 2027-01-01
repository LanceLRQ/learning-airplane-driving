import type { Item } from './companion/exchange'
import type { Aircraft } from './homeStudy'

const radio={
  prompt:'先看机长调谐板的灯条。当时选的是 VHF 2 吗？若是，对照两窗和音频板的接收灯。',
  setup:'网页频率固定，和游戏数值可能不同。对照目标在哪一栏、接收是否已开。进舱先见 VHF 1 的 118.100 / 119.450，手动选中 VHF 2 后再核对两窗。保留 VHF 1 发话。',
  bookmark:'进入带练会更新 737 的续学书签。',
  choices:[
    {label:'目标仅在 STANDBY，接收未开',group:'C',href:'#/cockpit/737/learn/avionics/radio-A',
      title:'目标 124.250 · VHF 2 现用 / 待用 121.900 / 124.250',
      detail:'换到现用后加听，再读 ACTIVE 和接收状态。'},
    {label:'目标已在 ACTIVE，接收未开',group:'D',href:'#/cockpit/737/learn/avionics/radio-B',
      title:'目标 123.850 · VHF 2 现用 / 待用 123.850 / 121.900',
      detail:'保留现用频率，只练接收，避免把目标换走。'},
    {label:'两窗都不是目标，接收已开',group:'E',href:'#/cockpit/737/learn/avionics/radio-C',
      title:'目标 124.250 · VHF 2 现用 / 待用 121.900 / 123.225',
      detail:'保留接收，调好待用频率再交换，读回现用频率。'},
    {label:'都不符合／没看清',title:'无法确定起点',
      detail:'回伴学核对 RTP 选台和 ACP 接收灯。现用已对且接收已开时，先核对音量和信号。只记得无声，无法判断是否需要换频。'}
  ]
}

export function practiceStarts(aircraft:Aircraft,{chapter,step,issue}:Item) {
  if(aircraft==='737' && chapter==='radio' && issue==='state' && (step===undefined || step===1 || step===2)) return radio
}
