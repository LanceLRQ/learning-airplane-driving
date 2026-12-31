export type SourceCheck={
  aircraft:'c172'|'a320'|'737'
  id:string
  title:string
  verified:string
  scope:string
  lesson:string
  pending:string[]
  sources:[kind:'官方手册依据'|'游戏公开资料核实'|'辅助资料',label:string,url:string][]
}

const garmin='https://static.garmin.com/pumac/190-02177-03_a.pdf#page='
const mirror='https://github.com/microsoft/msfs-avionics-mirror/blob/366be5056166c639a2189e09e5af7143174fd910/src/workingtitle-instruments-g1000/html_ui/'
const airbus='https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page='
const mmel='https://www.boeing.com/content/dam/boeing/boeingdotcom/commercial/mmel/737_MAX_FAA_MMEL_R7a_20261112.pdf#page='
const su2='https://www.flightsimulator.com/msfs2024-sim-update-2/'

const powerDiagram:SourceCheck['sources'][number]=['官方手册依据','实机 Cessna 172S NAV III · 172SPHBUS-02 修订 2 · 图 7-7 · PDF 263 / 印刷 7-49','https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=263']

export const sourceChecks:SourceCheck[]=[
  {aircraft:'c172',id:'mfd-off',title:'双屏供电',
    verified:'停机时只开 BAT 和 BUS 1，左屏亮、右屏黑。接通 BUS 2，右屏自检后可读 VOLTS。',
    scope:'自检时间和电流用固定样例，「右屏黑了」两组自检后自动进入地图，另有「右屏启动」课需按右屏 ENT。实机配电图只说明供电路径，公开航电代码只代表该次快照。',
    lesson:'「右屏黑了」A 组 BAT、BUS 1 已开，BUS 2 关闭。B 组 BUS 2 已开，右屏正在自检。',
    pending:[
      '按本局清单核对 BAT、BUS 1、BUS 2 的档位。两种起点下，PFD 和 MFD 各显示什么？缺少的起点留待下次，不为验证断电。',
      '从右屏全黑到出现自检，再到页面可用，各阶段能看到什么？若有资料页，是否提示按 ENT，确认前后画面有何变化？',
      '分别在 PFD 和 MFD 找 VOLTS、AMPS，记录哪一屏、哪一列可读。有效零、横线和没有显示该栏分别记录。'
    ],
    sources:[
      powerDiagram,
      ['官方手册依据','实机 Garmin G1000 NXi Cessna NAV III · 190-02177-03 Rev. A · 右屏启动确认 · PDF 28–29 / 印刷 8–9',garmin+28],
      ['辅助资料','微软 MSFS 2024 G1000 V2 · 366be505 · 启动确认 StartupLogo.tsx 第 70–77 行',mirror+'Shared/StartupLogo.tsx#L70-L77']
    ]},
  {aircraft:'c172',id:'com2',title:'COM 换频与监听',
    verified:'右栏是待用，短按 COM ↔ 交换所选行。RX 表示收到信号，还要查对应监听灯和音量。按住 PTT 看所选发话台的 TX，松开后 TX 消失。',
    scope:'课堂用 25 kHz 和 120.825 MHz 的示例播报。左列 MIC 选发话台，右列 COM 加听。COM2 无声和通信 A 卷保留 MIC 1，通信 B 卷保留 MIC 2。手册示例面板与本机型号有别。',
    lesson:'「COM2 无声」A 组目标在待用，B 组已在现用。通信原卷 A 调 COM2、保留 MIC 1，B 调 COM1、保留 MIC 2。',
    pending:[
      '记下本局 Channel Spacing（25 或 8.33 kHz）、自动调频设置和可用频道。120.825 MHz 只用于网页示例。',
      '目标仍在待用时，记下选中行、COM ↔ 交换前后的现用与待用值。目标已在现用时，保留频率，直接查看监听。',
      '分别记下 MIC 选择、目标台监听灯和音量。有可接收的信号时再对照 RX 与实际听到的声音。无信号只记面板状态。查 PTT 绑定即可，无需对外发话。'
    ],
    sources:[
      ['官方手册依据','实机 Garmin G1000 NXi Cessna NAV III · 190-02177-03 Rev. A · 换频与 RX · PDF 141–142 / 印刷 121–122',garmin+141],
      ['官方手册依据','实机 Garmin G1000 NXi Cessna NAV III · 190-02177-03 Rev. A · 音频板 · PDF 138 / 印刷 118',garmin+138],
      ['辅助资料','微软 MSFS 2024 G1000 V2 · 366be505 · Channel Spacing 第 30–44 行',mirror+'MFD/Components/UI/SystemSetup/MFDSystemSetupComSpacingGroup.tsx#L30-L44']
    ]},
  {aircraft:'c172',id:'leg',title:'取消临时直飞',
    verified:'CLR 只关窗。按 D→、MENU，选 Cancel Direct-To NAV，再按 ENT。三点计划恢复到最近航段，空计划失去引导。',
    scope:'航点和机位固定，样例恢复到 ABC → MABIX。手册的最近航段规则适用于仍有活动计划时。',
    lesson:'G1000「恢复航段」与航电原卷「恢复导航」。A 卷有三点计划，B 卷为空计划。',
    pending:[
      '选本局可用的练习点，记下临时直飞目标。用 CLR 关窗后重读顶栏，再与 Cancel Direct-To NAV 确认后的顶栏对照。',
      '有活动计划时，抄下取消前后的 FPL 顺序和顶栏航段，标出恢复到哪一段。课堂航点 ABC、MABIX 和固定机位仅供网页复练。',
      '空计划另记取消后的顶栏和地图引导。缺少相应起点时将该组留作待核。'
    ],
    sources:[
      ['官方手册依据','实机 Garmin G1000 NXi Cessna NAV III · 190-02177-03 Rev. A · Cancelling a Direct-to · PDF 217 / 印刷 197',garmin+217]
    ]},
  {aircraft:'c172',id:'disconnect',title:'AP 断开与确认',
    verified:'按驾驶盘 AP DISC，绿色 AP 变为琥珀闪烁。再按一次确认，AP 栏清空，ROL、PIT 和指引保留。',
    scope:'这是手动断开的空中样例。带练要求用盘上红键，独立题也接受屏框 AP 断开。等待消隐不算主动确认。',
    lesson:'「断开与恢复」手动组，对应原卷「断开与确认」A。B 卷另在 AP 接通时选「指引失效」，回看自动断开告警与恢复过程。',
    pending:[
      '仅在另有已获准、已准备好的固定情景时核对。当前冷舱地面任务止于双屏读表，缺少该情景就保留待核。',
      '从相同的 AP 接通状态，分别记录盘上 AP DISC、屏框 AP 和设备绑定的输入。看模式栏何时改变、哪处闪烁、有无提示音。',
      '另记主动确认的输入及前后变化，对照等候时提示自行消隐的情形。分别读 AP 栏和剩余的模式、飞行指引。'
    ],
    sources:[
      ['官方手册依据','实机 Garmin G1000 NXi Cessna NAV III · 190-02177-03 Rev. A · Disengagement · PDF 451 / 印刷 431',garmin+451]
    ]},
  {aircraft:'a320',id:'power',title:'电压窗与外电',
    verified:'点 BAT 1、2 电压窗只读数。EXT PWR 显示 AVAIL 时外电可选，ON 时已选。到下屏 ELEC 核对来源。',
    scope:'上电课固定为 26.5 V 和 26.4 V。C 组外电虽可用，仍由 APU GEN 供电。',
    lesson:'上电对照 · A 外电可用、B 起初无外电、C 由 APU GEN 供电',
    pending:[
      '分别记 BAT 1、BAT 2 按键的白色 OFF 和各自电压窗的读数，注明点的是按键还是读数窗。',
      '先查地勤是否已连接外电，再记 EXT PWR 选用前后的 AVAIL 或 ON、PFD 自检和下屏 ELEC 所示来源。',
      '本局若已有 APU 供电，保留原选择，另记外电 AVAIL 与 ELEC 实际来源。缺少对应机况就留待核。'
    ],
    sources:[
      ['官方手册依据','iniBuilds A320neo 旧版 V2 手册 1.0.4 · 顶板灯色 · PDF 18 / 印刷 17',airbus+18],
      ['官方手册依据','iniBuilds A320neo 旧版 V2 手册 1.0.4 · 电瓶与外电检查 · PDF 101 / 印刷 100',airbus+101]
    ]},
  {aircraft:'a320',id:'apu',title:'APU 可用与引气',
    verified:'APU START 显示 AVAIL 时仍可能没有供气。核对 APU BLEED、下屏 BLEED 管压和上屏备忘，再看同侧 N2。',
    scope:'课堂分步推进。右发排查只核对带转，补足引气后，原先失败的请求需要关回再试。',
    lesson:'APU 可用，右发没转 · A 已请求但缺引气、B 有气但未请求',
    pending:[
      '先看 APU START 的 AVAIL，再分别记 APU BLEED 选择、SD BLEED 管压和 E/WD 备忘。',
      '记录 ENG 2 MASTER 的位置和请求时机。下屏若换页，注明是自动选页还是手动选页。',
      '观察右发 N2 是否开始上升，只有看到稳定读数才另记稳定状态。若本局出现过失败请求，记录恢复供气后的反应。没看到恢复过程，就不判断是否需要重试。'
    ],
    sources:[
      ['官方手册依据','iniBuilds A320neo 旧版 V2 手册 1.0.4 · APU 页与备忘 · PDF 55 / 印刷 54',airbus+55],
      ['官方手册依据','iniBuilds A320neo 旧版 V2 手册 1.0.4 · AVAIL、APU BLEED 与双发 · PDF 70–71 / 印刷 69–70',airbus+70]
    ]},
  {aircraft:'a320',id:'radio',title:'ACP 收发提示',
    verified:'RMP 旋钮改待用频率，交换后才进入 ACTIVE。ACP 的发射键、接收旋钮和音量各有用途。',
    scope:'「认识座舱」只试按发射键。短练保留 VHF 1 发话，左 ACP 分开练接收开关和三档音量。频率正确、接收已开且音量非零时显示课堂试音文字，不实际收发。灯色和手势不评分。',
    lesson:'航电输入 · 交换频率 B 组，左 RMP 选择 VHF2。加听短练从换频后开始，VHF 2 左窗 124.100，右窗 125.700。',
    pending:[
      '记 RMP 选台灯和 STBY/CRS，交换后读回 ACTIVE，再到左 ACP 核对选中的发射通道。',
      '分别记接收旋钮的按压或拉出位置、接收灯位置和颜色。默认机 FAQ 写蓝灯，旧版 V2 手册写白灯。',
      '记录旋钮音量和实际可听性。本局没有可接收信号时，只记录面板状态。'
    ],
    sources:[
      ['游戏公开资料核实','iniBuilds MSFS 2024 默认 A320neo FAQ · 2024-11-15 · CALL/RECEIVE 接收蓝灯','https://forum.inibuilds.com/topic/24063-how-to-transmitreceive-audio-for-atc-audio-control-panel/'],
      ['官方手册依据','iniBuilds A320neo 旧版 V2 手册 1.0.4 · 第 8 项接收白灯 · PDF 40 / 印刷 39',airbus+40]
    ]},
  {aircraft:'a320',id:'code',title:'ATC 清码与输码',
    verified:'新题手输前按 ATC CLR 清旧码，再输四位。保留开头的零，另查左上模式旋钮。',
    scope:'空位用短横线表示。未输完时 CLR 退一位，输满即提交。历史考卷沿用原规则。',
    lesson:'航电输入 · 应答机码 A 组，从 EFB 任务单核对 0426 和 AUTO',
    pending:[
      '默认机 FAQ 要求手输前清旧码，未写明次数。仅在离线模拟中记旧码和每次按 CLR 后的码窗，画面缺失就留空。',
      '手输时观察未满四位按 CLR 是否退格，记前导零、四位何时生效及左上模式旋钮位置。',
      '本局若使用 ATC 菜单代填，另记代填前后的码窗和模式，手输过程仍待单独核对。'
    ],
    sources:[
      ['游戏公开资料核实','iniBuilds MSFS 2024 默认 A320neo FAQ · 2024-11-18 · XPDR / TCAS 首段，手输与代填','https://forum.inibuilds.com/topic/24091-how-to-set-transponder-xpdr-tcas-modes/'],
      ['官方手册依据','iniBuilds A320neo 旧版 V2 手册 1.0.4 · 应答机面板 · PDF 41 / 印刷 40',airbus+41]
    ]},
  {aircraft:'737',id:'power',title:'地勤供电',
    verified:'GRD POWER AVAILABLE 亮表示可选。瞬拨 GRD PWR 至 ON 后，查两侧 SOURCE OFF、TRANSFER BUS OFF 和机长 PFD。',
    scope:'有外电时 BAT 关也能接入。上电课省略显示自检，系统课保留。无指示电源时暗灯不能证明已受电。',
    lesson:'地面供电 · 冷舱',
    pending:[
      '记下机位、BAT 初态、原有电源和 GRD POWER AVAILABLE 灯态。若地勤未接 GPU，单独记下该起点。',
      '对照 GRD PWR 瞬拨至 ON 和松手回中的过程，再分别读左右 SOURCE OFF、TRANSFER BUS OFF。',
      '观察机长 PFD 是否出现自检、何时可读。若原已亮屏或灯窗无指示电源，注明起点。拨杆回中本身不能判定接入失败。'
    ],
    sources:[
      ['游戏公开资料核实','微软 MSFS 2024 SU2 1.4.20.0 · Boeing 737 MAX 8 · GPU 与电瓶关闭',su2],
      ['辅助资料','FAA 737 MAX MMEL 修订 7a · 仅核外电系统名称 · PDF 166 / 印刷 2.24-41-01.1',mmel+166]
    ]},
  {aircraft:'737',id:'start',title:'分侧启动',
    verified:'本题先确认启动手柄在 CUTOFF。同侧有管压并选 GRD 后，见 START VALVE OPEN 和 N2 上升。预转时 FF 仍为零，按题供油后再查 FF 和 EGT。',
    scope:'课堂分步显示 MOTORING 和后续读数。排查题只练恢复带转，完整启动另看同侧稳定值。',
    lesson:'2 号发动机没有带转 · A、B 组',
    pending:[
      '记下本局外温、发动机编号和 DUCT PRESS 左右针。2 号看右针，区分右管无压和右管有压但未选 GRD。',
      '核对同侧启动手柄的 CUTOFF 位和 ENGINE START 选择器。记录选 GRD 后的活门提示 START VALVE OPEN 和预转提示 MOTORING，对照机长内屏同侧 N2 的变化。',
      '对照同号手柄到 IDLE 前后的 FF、EGT 与 N2，另记稳定时的读数。仅见预转或另一侧有压都不足以判稳。不同外温的时长分开记。'
    ],
    sources:[
      ['游戏公开资料核实','微软 MSFS 2024 SU2 1.4.20.0 · Boeing 737 MAX 8 · Bowed Rotor Motoring',su2],
      ['游戏公开资料核实','微软 MSFS 2024 SU7.2 1.9.24.0 · Aircraft · Bleed Air Starters 低温修复，含 B737','https://www.flightsimulator.com/release-notes-sim-update-7-2-1-9-24-0-now-available/'],
      ['辅助资料','FAA 737 MAX MMEL 修订 7a · 仅核启动活门提示名称 · PDF 516 / 印刷 2.80-11-01.1',mmel+516]
    ]},
  {aircraft:'737',id:'transfer',title:'地面发电交接',
    verified:'外电交给 APU GEN 后，可用灯仍可亮。双发稳定后逐侧接 GEN 1、2，同侧 GEN OFF BUS 熄灭，主屏可一直亮。',
    scope:'网页分侧显示来源，两侧转换汇流条共用受电结果。短练补选左侧后，左 SOURCE OFF 熄灭，机长 PFD 仍可读。另查 APU GEN OFF BUS，避免误接外电。',
    lesson:'地面系统 A 组从外电交给 APU GEN，B 组只选左侧。短练起初只选右侧，外电可用但未带载。双发课 E 逐侧接 GEN 1、2。短停交回外电。',
    pending:[
      '从外电带载开始，记下瞬拨 APU GEN 前后的外电可用灯、APU GEN OFF BUS 和左右 SOURCE OFF。',
      '双发稳定后对照 GEN 1、GEN 2 逐侧接入时的同侧 GEN OFF BUS。每次记录左右来源与 TRANSFER BUS OFF，单侧接入时也分别读灯。',
      '短停交回外电时再读两侧灯，记录机长 PFD 在交接中是否持续可读。屏幕一直亮也可能换过来源。'
    ],
    sources:[
      ['游戏公开资料核实','微软 MSFS 2024 1.2.7.0 · Boeing 737 MAX 8 · APU GEN 指示修复','https://www.flightsimulator.com/release-notes-1-2-7-0-available-now-msfs-2024/'],
      ['辅助资料','FAA 737 MAX MMEL 修订 7a · 仅核发电机离线灯名称 · PDF 161–162 / 印刷 2.24-28-01.1、2.24-28-02.1',mmel+161]
    ]},
  {aircraft:'737',id:'radio',title:'VHF 2 收听',
    verified:'在 RTP 核对 VHF 2 的 ACTIVE，再查 ACP 接收灯和音量。接收灯已亮就保留，再按会关闭监听。',
    scope:'保留 VHF 1 发话，只用两组 VHF 2 频率显示课堂试音文字。设备清单和通用图解只供辨认。',
    lesson:'航电输入 · C、D、E 组',
    pending:[
      '在机长侧 RTP 找 VHF 2，读选台灯和左侧 ACTIVE。用本局频道对照，注明是否开启自动调频。',
      'C 组对应换频后加听。D 组对应 ACTIVE 已对、接收未开，保留频率，只按 ACP 下排 VHF 2 接收钮。',
      'E 组对应接收已开，调 STANDBY 并换入 ACTIVE，保留接收灯。三组都保留 VHF 1 发话。',
      '区分接收钮的按压和旋转，转动后看音量、接收灯和 VHF 1 MIC 发话灯。没有可用信号时，只记面板状态，收听效果待核。'
    ],
    sources:[
      ['辅助资料','FAA 737 MAX MMEL 修订 7a · 仅核调谐面板名称 · PDF 113 / 印刷 2.23-12-02.1',mmel+113],
      ['辅助资料','FAA 737 MAX MMEL 修订 7a · 仅核音频面板名称 · PDF 138 / 印刷 2.23-51-02.1',mmel+138],
      ['辅助资料','AviationHunt 第三方 B737 图解 · MIC SELECTOR 与 Receiver Switches','https://www.aviationhunt.com/b737-audio-control-panel/']
    ]}
]

const cold:SourceCheck={
  aircraft:'c172',id:'cold',title:'冷舱到读表 · 五段附表',
  verified:'网页从冷舱机械位置和备用电源开始，经过预注、点火，最后凭松匙后的 RPM、OIL PRES 和两屏电气读数作判断。',
  scope:'网页固定了起点、自检时长和仪表示值。首次需要回看网页时，记下段落、铭牌和当时画面，区分忘记步骤、设备无法同时输入和本局反馈不同。原因不明就留待核对。',
  lesson:'冷舱伴学第 1–5 段，对应第 2 课「读冷舱」、第 3 课「理解电源」、第 4 课「理解供油和点火」、第 5 课「启动后检查」。',
  pending:[
    '冷舱。核对默认轮式 Skyhawk (G1000) 的停机位起点。看 PARK BRAKE、FUEL SELECTOR、FUEL SHUTOFF 和 MIXTURE 的机械位置，再看双屏和螺旋桨。',
    '通电。记下 STBY BATT 在 TEST 时的灯和松手位置。比较 ARM 单独供电与接通 MASTER 后的左屏自检、RPM 和 VOLTS。区分黑屏、横线和有效的零。',
    '启动。对照预注时 FUEL PUMP、MIXTURE 与 FFLOW。先核对起动机与 MIXTURE 的两个绑定。单列点火时松开 START 回 BOTH、同时推入红杆的输入，记下设备能否配合。',
    '判读。回看带转时和点火时的 RPM。松匙后转速能否持续？立即观察的 OIL PRES 是否进入绿区？漏看、读数不可用、读到异常分别注明。',
    '供电。对照 VOLTS、AMPS 和 LOW VOLTS，记录 BUS 1、BUS 2 的位置、右屏自检与确认提示，以及双屏可用后在哪块屏读到 RPM 和 OIL PRES。同一供电条件与「双屏供电」共用这次观察记录。'
  ],
  sources:[
    ['官方手册依据','实机 Cessna 172S NAV III · 172SPHBUS-02 修订 2 · PDF 130–131 / 印刷 4-12 至 4-13','https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=130'],
    ['官方手册依据','实机 Garmin G1000 NXi Cessna NAV III · 190-02177-03 Rev. A · 发动机仪表 · PDF 120 / 印刷 100',garmin+120],
    powerDiagram
  ]
}

// 只关联已核对的图鉴控件和伴学段落。两机共用的缩写和章节名不能跨机型匹配。
const topics:Record<SourceCheck['aircraft'],Record<string,string>>={
  c172:{
    'breaker-3-6':'mfd-off',Bus2:'mfd-off',
    COM:'com2',COMVolume:'com2','07':'com2',Mic1:'com2',Mic2:'com2',Listen1:'com2',Listen2:'com2',
    '14':'com2',PttL:'com2',PttR:'com2',
    '05:COM ↔':'com2','05:MENU':'leg','05:D→ · DIRECT-TO':'leg','A4:AP DISC':'disconnect',
    'workshop/mfd-a':'mfd-off','workshop/mfd-b':'mfd-off','workshop/com2-a':'com2','workshop/com2-b':'com2',
    'workshop/radio-a':'com2','workshop/radio-b':'com2'
  },
  a320:{
    'bat-1':'power','bat-2':'power','ext-pwr':'power','apu-bleed':'apu','apu-start':'apu',
    start:'apu',acp:'radio',rmp:'radio',xpdr:'code'
  },
  '737':{
    'ground-available':'power','grd-pwr':'power','engine-start':'start','start-levers':'start',recover:'start',
    'apu-gen':'transfer','source-off':'transfer',gen:'transfer',apu:'transfer',post:'transfer',turn:'transfer',acp:'radio',rtp:'radio'
  }
}

export function sourceFor(aircraft:SourceCheck['aircraft'],topic:string) {
  if(aircraft==='c172' && topic==='cold') return cold
  const id=topics[aircraft][topic]??topic
  return sourceChecks.find(item=>item.aircraft===aircraft && item.id===id)
}
