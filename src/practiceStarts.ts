import type { Item } from './companion/exchange'
import type { Aircraft } from './homeStudy'
import { panelExercises } from './panelExercises'

type Starts={
  button?:string
  shortPractice?:boolean
  prompt:string
  setup:string
  bookmark?:string
  originalGroup?:string
  choices:{label:string;group?:string;href?:string;title:string;detail:string}[]
}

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

const listen={
  shortPractice:true,
  prompt:'先确认左 RMP 已选 VHF 2 且目标频率在 ACTIVE，再看左 ACP 的 VHF 2 旋钮。',
  setup:'两组课堂起点的 VHF 2 现用 / 待用均为 124.100 / 125.700。',
  choices:[
    {label:'VHF 2 接收关闭',href:panelExercises.a320.href,title:'打开 VHF 2 接收',
      detail:'保留 VHF 1 发话。核对左 ACP 的 VHF 2 旋钮，别按上排发射键。'},
    {label:'VHF 2 接收已开，音量为零',href:panelExercises.a320.href+'/volume',title:'只调高 VHF 2 音量',
      detail:'保留 VHF 1 发话。核对左 ACP 的 VHF 2 旋钮，保持接收开启。'},
    {label:'只记得无声、没看清选台、频率不对或其他情况',title:'无法确定起点',
      detail:'仅凭无声无法判断接收状态。回原步核对选台和 ACTIVE。'}
  ]
}

const mfd={
  prompt:'网页对照从停机开始。当时右屏显示什么？',
  setup:'网页中左屏已亮，BAT 和 BUS 1 已开。',
  choices:[
    {label:'左屏亮、右屏纯黑，已核对 BAT 和 BUS 1 开、BUS 2 关',group:'A',href:'#/cockpit/contrast/mfd/a',
      title:'右屏黑，BUS 2 关',
      detail:'先指认 BAT 和 BUS 2，再点读右屏。只补开 BUS 2，等地图出现后在右屏复读 VOLTS。'},
    {label:'右屏显示 SYSTEM SELF TEST，BUS 2 开',group:'B',href:'#/cockpit/contrast/mfd/b',
      title:'右屏正在自检，BUS 2 开',
      detail:'先点读自检字样，再指认 BUS 2。保持供电，等地图出现后在右屏复读 VOLTS，无需重新断电。'},
    {label:'右屏有确认提示或已显示地图',title:'右屏已过自检',
      detail:'回伴学核对启动页。有确认提示就按本局提示操作，已有地图就不用再按。'},
    {label:'双屏都黑、两路已开仍黑、供电或亮度不明／没看清',title:'无法确定起点',
      detail:'回伴学核对主电源、两路航电和屏幕亮度。仅凭黑屏无法判断故障。'}
  ]
}

const power={
  prompt:'当时有其他电源供电吗？核对 EXT PWR 键面，SD 可读时再看 ELEC 的供电来源。',
  setup:'AVAIL 只表示外电可用。PFD 自检只说明屏幕受电。',
  bookmark:'进入带练会更新 A320neo 的续学书签。',
  choices:[
    {label:'已确认冷舱无其他供电，外电 AVAIL',group:'A',href:'#/cockpit/a320/learn/power/available',
      title:'BAT 1、2 OFF · 外电可用，尚未供电',
      detail:'选用外电后核对键面 ON，再看 ELEC 上的 EXT PWR 供电连线。'},
    {label:'确认冷舱且地面电源尚未接入',group:'B',href:'#/cockpit/a320/learn/power/absent',
      title:'BAT 1、2 OFF · EXT PWR 灯灭',
      detail:'请求 GPU，看到 AVAIL 后再选用外电，核对 ON 和 ELEC 上的供电来源。'},
    {label:'已有供电，ELEC 显示 APU GEN 供电，同时外电 AVAIL',group:'C',href:'#/cockpit/a320/learn/power/apu',
      title:'BAT 1、2 AUTO · APU GEN 供电',
      detail:'保持 APU 供电，对照 EXT PWR 的 AVAIL 和 ELEC 上的 APU GEN 供电连线。'},
    {label:'都不符合／没看清',title:'无法确定起点',
      detail:'只见 AVAIL、只记得黑屏或观察相互矛盾时，回伴学核对。若已显示 ON 且由外电供电，保持原状。'}
  ]
}

export function practiceStarts(aircraft:Aircraft,{chapter,step,issue}:Item):Starts|undefined {
  if(issue!=='state') return
  if(aircraft==='737' && chapter==='radio' && (step===undefined || step===1 || step===2)) return radio
  if(aircraft==='a320' && chapter==='radio' && step===2) return listen
  if(aircraft==='a320' && chapter==='power' && (step===undefined || step===2 || step===3)) return power
  if(aircraft!=='c172') return
  if(chapter==='5' && (step===undefined || step===5 || step===6))
    return {...mfd,button:step===undefined?'对照起点 · 右屏':undefined,prompt:'伴学「供电」在发动机运转后检查，'+mfd.prompt}
  if(chapter==='workshop/mfd-a' || chapter==='workshop/mfd-b')
    return {...mfd,originalGroup:chapter==='workshop/mfd-a'?'A':'B'}
}
