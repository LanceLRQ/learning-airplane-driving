import { capability, details, devices, operation } from './devices'

// 图号、分项和输入是三种检索口径。沿用座舱的能力判定，避免把同一旋钮按课或屏幕重复计数。
const labels={
  基础可操作:'可操作',部分可用:'有限演示',仅行程:'仅行程',动态读数:'动态读数',仅辨认:'仅辨认',选装未装:'未装'
} as const
export const levels=Object.values(labels)
export const coverage=[...devices,...details].map(device=>{
  const level=labels[capability(device)]
  const classroom=level==='动态读数'?'可读':level
  return {device,level,classroom,game:'游戏待核',groundOnlyRecognition:level==='有限演示' && capability(device,null)==='仅辨认'} as const
})

export const scopeCounts=levels.map(level=>{
  const rows=coverage.filter(e=>e.level===level)
  const groups=rows.filter(e=>devices.includes(e.device)).length
  const inputs=Object.values(operation).filter(value=>labels[value]===level).length
  return {level,groups,details:rows.length-groups,inputs}
})

const garmin='https://static.garmin.com/pumac/190-02177-03_a.pdf#page='
const checks=[
  {
    title:'地面供电',scene:'mfd-off',device:'航电汇流条 2',mark:'AVIONICS · BUS 2',
    start:'停机位，发动机停转。BAT 和 BUS 1 已开，BUS 2 关闭。',
    counter:['只等右屏亮起，保持开关不动。','左屏有电，右屏仍黑。主电池 -6 A。'],
    success:['接通白色右片 BUS 2，等自检结束。','右屏显示 VOLTS、AMPS。主电池 -10 A。'],
    verify:'同一停机位分两次录下 BUS 2 断开和接通时的双屏、COM2 与电流。若出现资料页，按本局提示核对 ENT。课堂电流与自检时长只作示例。',
    source:{url:'https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=263',label:'Cessna 172S NAV III · 172SPHBUS-02 修订 2 · 图 7-7 · PDF 263 / 印刷 7-49'}
  },{
    title:'COM 换频',scene:'com2',device:'通信换频',mark:'COM ↔',
    start:'双屏就绪。COM2 现用 123.450，待用 119.800 MHz。',
    counter:['用 COM 小旋钮选下排，调右侧待用栏，直到显示 120.825。网页间隔为 25 kHz。','下排左 123.450，右 120.825。目标还在待用栏。'],
    success:['调好待用后，短按 COM 双箭头。','下排左 120.825，右 123.450。COM1 现用仍为 118.300。'],
    verify:'先看本局 Channel Spacing（25 或 8.33 kHz），换成本局有效频率。先只调待用，再短按交换。拍下选中行、频率间隔和两栏变化。另查 MIC、监听、RX 与音量，排除自动调频。',
    source:{url:garmin+'141',label:'Garmin G1000 NXi Cessna NAV III · 190-02177-03 Rev. A · PDF 141–142 / 印刷 121–122'}
  },{
    title:'取消临时直飞',scene:'leg',device:'页面菜单',mark:'D→ · MENU',
    start:'先读 SIMC → ABC。按 D→，FMS 内圈先退一格再进一格选 SIMB，按两次 ENT 激活并读回。',
    counter:['重新按 D→，用 CLR 关窗。','顶栏仍是 D→ SIMB，临时直飞继续生效。'],
    success:['再按 D→、MENU，核对 Cancel Direct-To NAV 后按 ENT。','最近航段为 ABC → MABIX。FPL 仍按 SIMC、ABC、MABIX 排列。'],
    verify:'用本局三个有效航点和一个计划外目标。固定位置，对照关窗和取消后的顶栏、活动段与 FPL。记录有无确认页。另试空计划，不能预设一定回到原段。',
    source:{url:garmin+'217',label:'Garmin G1000 NXi Cessna NAV III · 190-02177-03 Rev. A · PDF 217 / 印刷 197'}
  },{
    title:'AP 断开',scene:'disconnect',device:'自动驾驶断开键',mark:'AP DISC',
    start:'独立空中样例。左屏顶栏显示 ROL、绿色 AP 和 PIT。',
    counter:['只按屏框上的 FD。','绿色 AP 和指引都还在。'],
    success:['按左握把 AP DISC，见琥珀提示时再按一次确认。','模式栏中央空白，ROL、PIT 和指引保留。'],
    verify:'在稳定、AP 已接通的空中场景对照 FD 和盘上红键。另测屏框 AP 与绑定输入，记录闪烁、声音、确认前后的模式栏及指引。静音和等待消隐不能证明主动确认。',
    source:{url:garmin+'451',label:'Garmin G1000 NXi Cessna NAV III · 190-02177-03 Rev. A · PDF 451 / 印刷 431'}
  }
] as const

export function verificationCases() {
  return checks.flatMap(({counter,success,...topic})=>[counter,success].map(([action,feedback],i)=>({
    ...topic,kind:i?'网页成功':'网页反例',action,feedback,game:'游戏待核'
  })))
}
