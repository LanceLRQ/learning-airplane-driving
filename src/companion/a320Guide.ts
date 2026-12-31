import { controls } from '../airliners/a320'

type Segment={
  id:string
  title:string
  goal:string
  related:string[]
  compact:string
  checklist:string
  steps:[control:string,operation:string,feedback:string,principle:string,recovery:string][]
}

// 术语、位置与原文页码由机型索引提供。这些段落只记学员自查，示例均为网页固定片段。
export const a320Guide:Segment[]=[
  {id:'seat',title:'坐进左座',goal:'网页从左座开始。游戏选 iniBuilds 默认 A320neo；若从机外起步，先看轮挡与罩盖，再按本局绑定入舱。先找六个区域，这一段不用拨动任何开关。',
    compact:'从左座认 PFD、ND 和中央 E/WD、SD · 沿风挡找 FCU、顶板 IDG 保护盖，再看推力杆与侧杆 · 游戏 EFB 找检查单，勿断开 IDG',
    checklist:'PFD / ND · E/WD / SD · FCU、顶板、中央台、侧台定位 · IDG 只看不动 · EFB 检查单',
    related:['nd','sd','efis','generators','thrust','sidestick','efb','mcdu'],steps:[
    ['pfd','面向风挡，认出左边的主飞行屏。','通电后，PFD 中间是姿态，两旁是速度和高度。相邻的 ND 显示导航。','先分清姿态和路线，才能找到后面要读的模式栏。','冷舱屏幕可能全黑，先按外框定位。右座也有一套，注意侧别。'],
    ['ewd','视线右移到正中上下叠放的两块屏，再抬头看顶板。','上屏 E/WD 排两列发动机数据，下屏 SD 可换系统页。','顶板用来选设备，中央仪表用来判断设备是否工作。','顶板的灯常常只说明选了什么。回到对应系统页看结果。'],
    ['fcu','沿风挡下缘找有数字窗的一排旋钮，在游戏里核对交互设置。','机长侧 EFIS 旁是 FCU。数字窗下方的旋钮有转动、推入和拉出。','旋转和沿轴向推拉是不同输入。网页先选动作，再点实物。','游戏只响应转动时，核对交互方式和按键绑定。不要用操作次数猜模式。'],
    ['idg','在网页「认识座舱」看 IDG 保护盖，再向下找中央台的推力杆、左侧台的侧杆。','保护盖、盖下按钮、相邻 GEN 按钮可分别辨认。','保护盖会挡住下方按钮。网页只在认识座舱中演示机构。','在游戏中本段只辨认 IDG，不执行断开。需要重新找方向时先回正。'],
    ['checklists','打开游戏 EFB 的 Aircraft 应用，找当前机型检查单。','游戏界面、侧窗机载平板与中央台 MCDU 是三个位置。','游戏检查单用于核对当前版本，机载平板管机上资料与地勤，MCDU 用于航电输入。','检查机型包、开发者和辅助设置，勿照搬 A32NX 或 A321LR 的步骤。']
  ]},
  {id:'power',title:'冷舱与外电',goal:'先看 EXT PWR。AVAIL 只表示外电可用。下屏已亮时先看 ELEC 的供电连线，已有 APU 供电就按本段要求保留。',
    compact:'BAT 1、2 只按亮 OFF 的键，分别读电压 · 外电题见 AVAIL 再选 ON，已有 APU 供电则保留 · 看 PFD 自检，到 ELEC 查实际来源',
    checklist:'BAT 1、2 AUTO · AVAIL 仅可用 · ELEC 核对 EXT PWR 或 APU GEN',
    related:['bat-2','efb','pfd','sd','elec','ecam','apu-gen'],steps:[
    ['bat-1','分别检查 BAT 1 和 BAT 2。白色 OFF 亮时才按对应键，已在 AUTO 就保持。','两处 OFF 熄灭。分别点左窗读 BAT 1 的 26.5 V、右窗读 BAT 2 的 26.4 V；都是固定样例。','电瓶给直流侧提供条件。电压读数不能证明整架飞机已获交流供电。','若只有一只 OFF 熄灭，回到另一只检查。不要把读电压当成按键。'],
    ['gpu','看 EXT PWR 的 AVAIL。已亮就保留 GPU，缺外电且本题允许请求时，再查看地面服务。','顶板 EXT PWR 的 AVAIL 亮起时，机外电源可供选用。','设备接到飞机，和飞机选用它，是两个环节。','找不到地勤时先核对机位和游戏机型。网页无外电启动题改走电瓶与 APU。'],
    ['ext-pwr','已有供电时先读 ELEC。C 组保留 APU 供电。需外电且 AVAIL 亮时按 EXT PWR（A、B 组）。三组都点键上方铭牌读灯态，再点读 PFD 和中央下屏 ELEC。','A、B 组读 ON 和 EXT PWR，C 组读 AVAIL 和 APU GEN。机长 PFD 的 SELF TEST 只说明屏幕受电。','显示自检证明屏幕受电，ELEC 才能辨认电源。上电对照固定显示自检与 ELEC；地面能源课用「推进模拟」结束自检。','已有 APU 供电时也可能有 AVAIL。比较绿色连线，别因外电可用就认定已在用。']
  ]},
  {id:'apu',title:'辅助动力与气源',goal:'先看 START 是否显示 AVAIL，再查 ELEC 电源和 BLEED 管压。听到运转声也要分开核对供电和供气。',
    compact:'未运转才开 MASTER SW、选 START，等 AVAIL · 查 APU GEN，交接题退出外电后再看 ELEC · 仅需供电时保留引气关闭，供气题查 APU BLEED 和管压',
    checklist:'AVAIL · ELEC 核对交接 · 仅供电题不引气，供气题 APU BLEED ON、有压',
    related:['bat-1','bat-2','ext-pwr','elec','ecam','sd','ewd'],steps:[
    ['apu-master','先辨认起点。C 组 APU 已运转，保留供电，直接看第 4 步。外电已接入时先点读 ELEC 页（A 组）。尚未启动时看 MASTER SW，蓝色 ON 未亮才按（A、B 组）。','核对主控的蓝色 ON。','主控为启动创造条件，辅助动力尚未必运转。','按键无反馈时先看两只 BAT 与外电供电情况。'],
    ['apu-start','确认 MASTER SW 已开、APU 尚未启动，再选 START（A、B 组）。已有交流供电且显示可读时，可在 SD 的 APU 页观察启动中的 N 与 EGT。','只有双电瓶时下屏尚黑，先看顶板 START 的 ON。推进后核对 AVAIL，再推进结束显示自检。','N 和 EGT 能帮助区分启动过程和可用状态。','下屏可读后再切 APU 页，检查稳定值。无需在黑屏上寻找过程读数。'],
    ['apu-gen','启动后检查 APU GEN 未选 OFF（A、B 组）。A 组先点读外电供电的 ELEC 页，再退出外电选用。A、B 组都要在 APU 供电后点读 APU 和 ELEC 页。','确认 APU GEN 接向交流母线。外电若仍连接，可能只显示 AVAIL。','APU 运转与发电机接入是独立条件。','失电时先恢复可用的供电，检查 APU GEN 有没有选 OFF，再试交接。'],
    ['apu-bleed','按供气目标操作。仅交接时 A 组核对电源即可，B 组引气保持关闭。需要供气时 C 组检查 APU BLEED，未开才按，再点读 BLEED 页和上屏备忘。','B 组已有供电但无引气。C 组可看到气路压力和 APU BLEED。','发电和压缩空气各有通路，启动装置需要后者。','见 APU AVAIL 仍没气时，核对引气选择和下屏气路。切页不会打开引气。']
  ]},
  {id:'services',title:'燃油、液压和灯光',goal:'在已通电、发动机未启动的练习中，把顶板的选择和中央仪表逐项对应。',
    compact:'按题选翼泵，查 FUEL 和 FOB · 开黄电泵，核对 HYD 黄路压力后退出 · 查看 NAV & LOGO、BEACON 灯效，调 DOME，查 SEAT BELTS 备忘',
    checklist:'FUEL 翼泵、FOB · HYD 黄路有压后退出黄电泵 · NAV & LOGO、BEACON、DOME 灯效 · SEAT BELTS 备忘',
    related:['fuel-transfer','elec-pump','hyd','beacon','sd','ewd','ecam'],steps:[
    ['fuel-pumps','找左右翼各两只油泵，按题目选用，打开 FUEL 页。','逐侧看 OFF 灯、泵符号和油量，再核对上屏 FOB。','泵的选择和总油量表达不同信息。','跳过一只时对照左右编号。中央 XFR 为转输设备，不能代替翼泵。'],
    ['elec-pump-yellow','在地面能源的液压题辨认黄电泵，选用后到 HYD 页比较三路。','看 YELLOW 支路是否建立压力，和 BLUE、GREEN 分开。','有电、选了泵、系统有压力需要分别验证。','同样写 ELEC PUMP 的还有蓝系统。先核对颜色，结束示例后退出黄电泵。'],
    ['nav-logo','按灯光题目标操作 NAV & LOGO 和 BEACON。','比较拨杆位置与灯效。网页航行灯只演示 OFF 和 2。','这里的 NAV 指外部航行灯。航线跟随看主屏顶端。','灯效不明显时先核对供电和开关位置。两种 NAV 不共用操作。'],
    ['int-lt','在夜间调 DOME，再选 SEAT BELTS。','比较顶灯照明与上屏的安全带备忘。','座舱照明与提示旅客的标志属于不同设备。','网页夜间按钮改变环境。要操作顶灯还需找到 DOME。']
  ]},
  {id:'prepare',title:'启动前交叉核对',goal:'回到冷舱整套练习。由 APU 供电供气，门关、停稳，推力杆在慢车。',
    compact:'读 PARK BRK、双杆 IDLE，三只 IR 选 NAV · APU 供能后撤 GPU，核对 DOOR/OXY · 查翼泵、灯和标志，逐页读 ELEC、BLEED、FUEL',
    checklist:'PARK BRK、双杆 IDLE · IR 全 NAV · APU 供能、GPU 已撤、门关 · 灯与标志、ELEC、BLEED、FUEL 已核',
    related:['thrust','ewd','gpu','ext-pwr','sd','apu-master','apu-start','apu-gen','apu-bleed','fuel-pumps','nav-logo','beacon','int-lt','elec'],steps:[
    ['park-brk','核对驻车制动和两根推力杆，分别点读 IDLE。','上屏有 PARK BRK，两只手柄都在慢车。','固定停机位课程把驻车和推力杆位置作为起始条件。','只读一根会漏掉另一侧。网页不模拟推出和滑行。'],
    ['adirs','对照顶板编号，将三只 IR 选择器置于 NAV。','从左至右核对 IR 1、IR 3 与 IR 2 的指针。','这里的 NAV 是惯性基准工作的选择。','不要用指针位置判定对准已完成，网页没有模拟对准过程。'],
    ['efb','核实 APU 供能后撤走 GPU，检查机载 EFB 地面页。','对照 SD 的 DOOR/OXY 页确认课堂门位，再核实机外电源已撤。','地勤与机上显示各给一部分证据。','外电 ON 已灭仍可能连接。确认地面服务状态，不把退出选用当成撤走。'],
    ['ecam','核对翼泵、航行灯、防撞灯和旅客标志，依次读 ELEC、BLEED 与 FUEL。','确认电源、供气和燃油条件；网页要求逐页点读下屏。','页键只调出内容，不能替代状态检查。','改过电源或泵之后，回对应页重新核对。']
  ]},
  {id:'start',title:'双发启动与排错',goal:'按游戏当前检查单操作。网页示例逐台观察右发和左发，不按等待秒数评分。',
    compact:'核对启动条件，BLEED 缺气先暂停 · 选 IGN/START，示例开 ENG 2 MASTER，读 N2、EGT、FF，稳定再启 1 · 查双侧 AVAIL 和 ENG 页',
    checklist:'BLEED 缺气暂停 · IGN/START · 示例 ENG 2 核对 N2、EGT、FF，稳定再启 1 · ENG 双侧核实',
    related:['ewd','engine-avail','sd','ecam','apu-bleed','apu-start'],steps:[
    ['eng-mode','在两只 ENG MASTER 之间将 ENG MODE 旋至 IGN/START。','看选择器指针，核对上屏的点火备忘。','选择启动方式和请求某侧发动机启动是两步。','若气源可用仍无响应，先看选择器是否还在 NORM。'],
    ['eng-2','核对启动前条件后，按示例选 ENG 2 MASTER，观察上屏右列。','课堂依次可见 N2 带转、EGT 升高、FF 出现。','主开关位置表示请求，转速、排温和流量才显示进展。','网页缺气反例中先核对 BLEED，恢复后将未成的请求关回再试。游戏以当前提示为准。'],
    ['eng-1','右侧稳定后操作 ENG 1 MASTER，左列也逐幅核实。','比较两列 AVAIL 出现及消退后的读数，再看下屏 ENG 的两侧数据。','面向机头左列为 1，右列为 2。单侧成功无法证明双发稳定。','若只见一侧 FF，找对应编号和气源。读得太早就在稳定后重新读。']
  ]},
  {id:'after',title:'启动后检查',goal:'双发已稳定。在停机位核对电源交接、操纵构型和状态页。',
    compact:'双发稳定回 NORM，按题退辅助供能和黄电泵，查电气、引气与液压 · 示例预位 SPEED BRAKE，核对 1+F、俯仰 UP 1 · RUD TRIM 复位，读 STS',
    checklist:'双发稳定回 NORM，复查 ELEC、BLEED、HYD · 示例 SPEED BRAKE 预位、1+F、UP 1 · RUD TRIM 已复位，STS 已读',
    related:['eng-mode','apu-bleed','apu-master','elec-pump-yellow','ecam','elec','sd','ewd','hyd','flaps','rud-trim'],steps:[
    ['generators','将模式回到 NORM，依题退出辅助引气、APU 和黄电泵。','在 ELEC、BLEED 和 HYD 核对左右供能与三路液压。','切走原有能源后，应重新确认实际供能设备。','还见 APU GEN 时回查双发是否稳定、两侧发电指示是否吻合。'],
    ['speed-brake','网页示例提起 SPEED BRAKE 预位，襟翼选 1。','看手柄位置和上屏构型提示，课堂对应 1+F。','预位和实际展开不同。襟翼与扰流板也分属不同机构。','先辨别推力杆左侧的 SPEED BRAKE 与右侧 FLAPS。游戏设置按本局任务。'],
    ['trim','按本题把俯仰配平调至 UP 1，再到方向舵配平按 RESET 并读窗。','核对轮边指示、RUD TRIM 数字窗及 STS 调出的状态页。','俯仰配平与方向舵配平围绕不同的轴，复位键只管其中一项。','网页 UP 1 为样例。不要把它当成其他载荷下的固定值。']
  ]},
  {id:'init',title:'航班资料与输入',goal:'独立航电样例。机上平板给虚构任务单，课堂的机场、离场与代码不要求在游戏库中存在。',
    compact:'看 EFB 任务单，核对 A/C STATUS 数据库和 PFD 的 QNH · INIT 查 FROM/TO，暂存航班号后用左 3 键写入，复读 FLT NBR',
    checklist:'EFB 任务单 · A/C STATUS 数据库、PFD 气压 · INIT 的 FROM/TO、FLT NBR 相符',
    related:['mcdu','pfd','baro','lsk','mcdu-clr'],steps:[
    ['efb','看机载平板，记下本题的起讫、航班号和气压。','A 组航班 SK241，B 组 AB508。两组其余数据也不同。','平板提供对照，网页任务单不会自动填写 MCDU。','若看见游戏检查单，先回到座舱左窗边找机载平板。'],
    ['mcdu-status','看 A/C STATUS 的当前数据库，再点读 PFD 右下 QNH。','若已切页，从 DATA 再按左侧第 4 键回状态页。','数据库与气压来自不同显示，需要各自在场核对。','不要读到另一套备用资料。网页使用 SIM 01 或 SIM 02。'],
    ['init','按 INIT 核对 FROM/TO，输入航班号，先看暂存行，再用左侧第 3 键写入。','底行暂存字符清空后，核查 FLT NBR 的有效值。','字符出现在底行只完成输入，行选键决定写入位置。','出现 NOT ALLOWED 先按 CLR 清消息，再退错字。误改 R1 的机场对要重新核对离场。']
  ]},
  {id:'plan',title:'撤销和修改离场',goal:'机位固定，网页已选 36 跑道。把临时预览、放弃和正式确认分开练习。',
    compact:'从 F-PLN 进 DEPARTURES，比较临时计划和 ND · L6 选 *ERASE 核对恢复 · 重选题定 SID，核对后 R6 选 INSERT*，看有效航线与 ND',
    checklist:'F-PLN 临时预览 · L6 *ERASE 恢复原计划 · SID 核实后 R6 INSERT* · 有效计划与 ND 一致',
    related:['efb','mcdu','mcdu-clr'],steps:[
    ['f-pln','按 F-PLN，点出发地左侧 L1，再从 LAT REV 的 L1 进入 DEPARTURES。','用对应左行键预选另一项。看黄色临时计划与 ND 预览。','临时修改先供比较，当前有效计划仍在。','若已有 TMPY F-PLN，先核对现有修改。底行有字符时先检查要不要清掉。'],
    ['lsk','读临时页后按 L6 的 *ERASE，核实撤销结果。','恢复原计划，ND 的有效目标没有被改写。','放弃整次计划修改与 CLR 退字符用途不同。','仍见临时标志时回到 F-PLN，确认左下角行键对应 *ERASE。'],
    ['nd','重选任务单 SID，核对临时页后按 R6 的 INSERT*。','分别看生效的 F-PLN 和 ND。A 组 RIVER2 指向 RIVER，B 组 NORTH3 指向 NORTH。','两处一致才说明录入结果已生效。','网页漏读临时页可重置练习，再做一次预览和确认。游戏只输入任务指定的 SID。']
  ]},
  {id:'radio',title:'电台换频',goal:'按任务单改变指定电台的现用频率。另一台现用保持不变。',
    compact:'左 RMP 选指定 VHF，核实两窗 · 外圈调整数、内圈调小数，核对 STBY/CRS 后按双箭头 · ACTIVE 为目标，右窗保留旧频率',
    checklist:'RMP 指定 VHF · STBY/CRS 核对后交换 · ACTIVE 达标，另一台不变',
    related:['efb','acp'],steps:[
    ['rmp','看左 RMP 的绿灯，选择任务指定的 VHF1 或 VHF2。','核对左窗 ACTIVE 与右窗 STBY/CRS 当前各是多少。','两个窗属于当前选中的电台。','换错电台时先恢复那一台的原现用，再切回指定电台。'],
    ['rmp','转双层旋钮。外圈改整数，内圈改小数；核实后按双箭头。','网页 A 组 VHF1 左窗 125.025，B 组 VHF2 左窗 124.100，旧现用留在右窗。','旋钮改的是待用值，交换之后才变成现用值。','如果数字仍在右窗，检查是否尚未交换。课堂用 25 kHz 栅格。另练加听时，在左 ACP 核对接收和音量，保留 VHF 1 发话。游戏中的旋钮手势待核。']
  ]},
  {id:'code',title:'应答机码与模式',goal:'仅在虚构的网页情景对照代码。游戏内用本局给定的数据。',
    compact:'手动换码先用 ATC CLR 清码，再输入任务给定的四位数，保留前导零 · 调左上 ATC 旋钮，核对码窗和模式，勿动 TCAS',
    checklist:'ATC CLR 后手输四位，保留前导零 · 码窗与任务单一致 · 课堂 A 组 AUTO，B 组 STBY',
    related:['efb','tcas'],steps:[
    ['xpdr','手动换码先用 ATC CLR 清旧码，再输入任务单的四位代码。','A 组保留前导零，显示 0426。B 组显示 5031。','网页采用 0 到 7，输入满四位才替换旧码。','未输完用 ATC CLR 退一位，已提交则重新清码再输入。游戏 ATC 菜单可能代填，此时核对当前码与模式。'],
    ['xpdr','转左上 ATC 模式旋钮，并重新点读码窗。','A 组要求 AUTO，B 组要求 STBY。','代码与工作模式是两个独立设置。','若代码正确仍不符，辨别右下的 TCAS 选择器，回到左上检查指针。']
  ]},
  {id:'heading',title:'航向与 NAV 预位',goal:'进入固定空中仪表题。核对 AP、横向控制来源和交汇条件，网页不模拟实际飞行。',
    compact:'核对 AP 和 HDG 参考系 · 设交汇航向，拉出选 HDG，推入请求 NAV，已预位只修航向 · 看 FMA 第三列，交汇后 NAV 由蓝转绿',
    checklist:'AP、交汇航向已核 · HDG 当前、NAV 蓝色预位 · 交汇后 FMA 第三列 NAV 绿色',
    related:['ap','fcu','pfd','reference'],steps:[
    ['hdg','在航向课转到交汇目标，拉出选 HDG，再推入请求 NAV。','A 组交汇航向 242°，B 组 118°。独立 A 题起点已在 HDG 并预位 NAV，只需修正所选航向。','旋转改变目标，推拉改变控制方式。','只看预选窗无法判断是否已沿航线飞。核对参考系是 HDG 还是 TRK。'],
    ['fma','看 PFD 顶端第三列，先点读上行与预位行，再播放仪表。','原先绿色 HDG、蓝色 NAV，交汇后 NAV 转为当前模式。','蓝字表示等待条件，绿色当前模式才是正在使用的引导。','没有截获时核对 AP、方向和预位。网页偏一度也会停住，不会靠多等几秒通过。']
  ]},
  {id:'profile',title:'高度、下降与截获',goal:'从已具备 NAV 的片段，比较同一个目标高度下的两种纵向控制。',
    compact:'确认 NAV 生效，按步进设 ALT，拉出看 OP CLB 或 OP DES · 保持目标推入，看推力和 CLB 或 DES · 先读 ALT* 截获，再读 ALT 保持',
    checklist:'NAV 生效 · ALT 目标不变，核对开放与管理爬降 · FMA 从 ALT* 截获到 ALT 保持，实高相符',
    related:['fcu','pfd','hdg','athr'],steps:[
    ['alt','核对步进，旋转 ALT 设目标，拉出请求开放爬降。','A 组 8200 ft 读 OP CLB，B 组 8800 ft 读 OP DES。','预选高度只是目标，第二列显示实际纵向模式。','一格跨得太多时先检查 100 / 1000 环。网页手势和游戏可能不同。'],
    ['fma','保持数字，推入 ALT，点读第一列推力与第二列纵向。','爬升示例 THR CLB 和 CLB，下降示例 THR IDLE 和 DES。下行蓝色 ALT。','管理模式还需航段和阶段条件，推入本身不能证明已进入。','未切换时检查 NAV 是否已生效、目标是否符合本题爬降方向。'],
    ['fma','播放到 ALT* 停住读第二列，再播放到 ALT 保持。','星号出现表示截获过程，消失后再确认目标高度。','正在趋近目标和已经保持不是同一状态。','误过观察点可撤销回到前一帧，或从原起点重做。']
  ]},
  {id:'level',title:'垂直速度与调平',goal:'在单独的垂直速度题，辨认单位和最右旋钮的推入含义。',
    compact:'确认 FCU 是 HDG 和 V/S，看到 FPA 先切回 · 按题旋转并拉出 V/S，核对第二列和正负号 · 推入调平，读 V/S 0',
    checklist:'FCU 为 HDG、V/S，勿套用 FPA · V/S 正负与 ft/min 已核 · 调平后 V/S 0',
    related:['fcu','fma','pfd'],steps:[
    ['reference','先看 FCU 参考系，需要时切回 HDG 和 V/S。','同一排窗口可切换到 TRK 与 FPA。','V/S 是垂直速度，FPA 是角度，不能把数字照搬。','若有角度小数，先核对窗口上方标识，再改参考系。'],
    ['vs','旋转并拉出 V/S，核对第二列，再推入调平。','A 组从 +200、B 组从 −200 ft/min 调平到 V/S 0。','这里的推入请求调平，不能沿用高度旋钮的含义。','若看到预选值却无相应模式，检查是否完成拉出并读到第二列。']
  ]},
  {id:'speed',title:'速度管理与自动推力',goal:'比较速度带目标、推力工作方式和接通状态，先从双杆在 MCT 的片段开始。',
    compact:'先看 FMA 左右列 · 拉出 SPD 选速再推回管理，速度带由青色转品红 · 示例双杆从 MCT 收到 CL，左列读 SPEED，右列 A/THR 由蓝转白',
    checklist:'SPD 选择青色、管理品红 · 示例双杆 MCT 至 CL · FMA 左列 SPEED，右列 A/THR 白色',
    related:['fcu','pfd','fma','thrust'],steps:[
    ['speed','先读第一列和右列，再拉出 SPD 选择给定速度，最后推回管理。','两次都看速度带，选择为青色，管理为品红色。','目标数值可以相同，颜色能帮助识别来源。','速度带和 FCU 预选窗不一致时，检查是否只做了旋转。'],
    ['athr','在网页用任一推力手柄将双杆从 MCT 收到 CL，重读两列。','左列从 MAN MCT 到 SPEED，右列 A/THR 从蓝色到白色。','右列的预位与工作要结合推力杆位置和第一列看。','按钮灯不能代替右列的颜色。网页双杆联动，游戏请核对本机绑定。']
  ]},
  {id:'handover',title:'区分指引与接管',goal:'从只有双侧指引开始。独立题先交回手动并保留两侧 FD，再做本段。',
    compact:'先核对双侧 FD，按题接通 AP 和 A/THR，读 FMA 右列 · 用侧杆红钮退 AP，确认自动推力保留 · 用推力杆红钮退 A/THR，再关左 FD，保留右侧',
    checklist:'双 FD 起步 · AP 编号与白色 A/THR 已核 · 侧杆退 AP，推力杆退 A/THR · 仅留右 FD',
    related:['fcu','pfd','fma','athr','fd','efis'],steps:[
    ['ap','先点读右列，再按题目接通 AP1 或 AP2 以及 A/THR。','确认对应的 AP 编号、1 FD 2 和白色 A/THR。','指引给目标，AP 跟随指引，自动推力另管推力。','若只见 1 FD 2，检查 AP 和自动推力各自是否接通。'],
    ['sidestick','用机长侧杆的红钮退出自动驾驶，再读右列。','AP 编号消失，自动推力和双侧指引仍在。','侧杆的红钮只处理自动驾驶。','若 A/THR 先消失，检查是否点到推力杆按钮，恢复后重试。'],
    ['thrust','用推力杆外侧红钮退出自动推力，按机长 EFIS 的 FD，再读右列。','自动推力退出，左侧指引关闭，课堂保留右 FD。','退出自动推力和关闭指引是两次独立选择。','需要核对断开路径时，分别使用两种红钮并在之间读右列。']
  ]},
  {id:'parking',title:'短停保留供能',goal:'回到固定停机位，不从空中片段直接关车。短停要保留机上供能。',
    compact:'核对 PARK BRK、收襟翼、解扰流板预位 · APU 供能就绪才关双发，双侧 FF 归零、转速回落再关翼泵、防撞灯和标志 · 查 ELEC、BLEED，保留电瓶、IR 和航行灯',
    checklist:'PARK BRK · APU 供能就绪才关双发 · FF 归零、转速回落再关翼泵、防撞灯和标志 · 保留 APU GEN、双 BAT、IR、航行灯',
    related:['flaps','speed-brake','apu-master','apu-start','apu-bleed','apu-gen','ewd','eng-2','fuel-pumps','beacon','int-lt','elec','ecam','bat-1','bat-2','adirs','nav-logo'],steps:[
    ['park-brk','核实停稳、驻车，襟翼收回，解除扰流板预位。重新建立 APU 供能条件。','上屏核实 PARK BRK 和 APU 备忘，顶板核对白色 OFF 与选择灯。','替代供电准备好，关车后才有连续可读的显示。','若只有 APU AVAIL，还要检查发电选择和本题要求的引气。'],
    ['eng-1','依游戏检查单关闭两侧主开关，在网页逐幅核对上屏。','两侧 FF 归零后还要等转速回落，再退出翼泵、防撞灯和旅客标志。','流量归零与转子停稳之间可能仍有过渡。','只检查左发会漏掉右发，分别比较两列。网页数值与时长是样本。'],
    ['sd','核对 ELEC、BLEED 和上屏。保留两电瓶、三只 IR 和航行灯。','短停示例由 APU GEN 供电，双侧 FF 为零，驻车显示保留。','短停与完整离机的终态不同。','若已黑屏，恢复可用的供电再核实，不能从黑屏推断双发已停。']
  ]},
  {id:'secure',title:'离机收尾',goal:'从已核实的短停继续。游戏机位有差异时按本机型的检查单处理。',
    compact:'保持驻车，先看 E/WD 和 ELEC，核实双发已停再关三只 IR、灯与标志 · 按题退出 APU BLEED、APU 和双电瓶 · 确认无外电、两处 BAT OFF 和屏幕熄灭',
    checklist:'驻车保持 · 断电前核实 E/WD 和 ELEC · 三只 IR、灯、标志、APU BLEED、APU、双 BAT 关闭 · 无外电、屏暗',
    related:['park-brk','ewd','sd','elec','ecam','bat-1','apu-bleed','apu-master','int-lt','beacon','nav-logo','ext-pwr'],steps:[
    ['adirs','保留驻车，在断电前核对 E/WD 和 ELEC，再退出三只 IR、灯和标志。','检查两侧参数与电源交接记录，再核对三只旋钮都指 OFF。','断电后显示证据可能不再可读，要先完成核对。','中间的 IR 3 也要看。保留 IR 与航行灯的是短停题。'],
    ['bat-2','按本题退出辅助引气、辅助动力和两电瓶，核实没有机外供电。','核对 BAT 1 和 BAT 2 的 OFF、暗下的显示和仍在保持的驻车制动。','只有确认设备的位置和之前的读数，才能区分正常收尾与失电。','网页不模拟完整冷却和等待，游戏按本局检查单核对，切勿套用课堂时序。']
  ]}
]

export function guideControls(chapter:Segment) {
  return [...chapter.steps.map(([control])=>control),...chapter.related]
}

export function guideLocation(path:string) {
  const match=/^guide\/([a-z]+)(?:\/(\d+)(?:\/([\w-]+))?)?$/.exec(path)
  if(!match) return
  const chapter=a320Guide.find(c=>c.id===match[1])
  const step=Number(match[2]??1)
  const item=match[3]
  if(!chapter?.steps[step-1]||item && !controls.some(c=>c.id===item)) return
  return {chapter,step,item}
}
