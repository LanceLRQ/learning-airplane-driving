import { controls } from '../airliners/737'

type Segment={
  id:string;title:string;goal:string;related:string[]
  compact:string
  checklist:string
  steps:[id:string,operation:string,feedback:string,principle:string,recovery:string][]
}

// 每一行都能回到机型索引核对位置、双语说明和资料。数字与状态变化只描述课堂样例。
export const maxGuide:Segment[]=[
  {id:'seat',related:['tablet','seat','pfd','nd','cdu'],title:'坐进左座',goal:'选 MSFS 2024 默认 737 MAX 8。核对本局版本、机位、辅助与交互方式。先认位置，不动开关。',
    compact:'游戏 EFB 找本机检查单 · 从驾驶盘后认四块横屏，沿风挡找 MCP 和顶板 · 低头找两台 CDU、推力座后电台和应答机，再向左看侧窗',
    checklist:'EFB 机型检查单 · 四块横屏、MCP 与顶板 · 驾驶盘、CDU、电台和侧窗定位，不动开关',
    steps:[
    ['checklists','在游戏 EFB 的 Aircraft 应用找本机检查单。','核对机型名称和当前阶段。记下游戏构建及飞机包版本。','游戏平板、驾驶舱侧板与飞行管理终端各有用途。','菜单或型号不同，先核实是否选了其他厂商的机型。'],
    ['du','面朝风挡。先找驾驶盘后的两块横屏，再向右找另两块。','外侧读姿态，内侧找导航、发动机和系统数据。','屏面分区与显示内容取决于电源和当前页面。','冷舱先认边框。被驾驶盘挡住时，前倾再放大。'],
    ['mcp','从屏幕往上找遮光板，再抬头看顶板。','窗边一排数字窗属于 MCP。供电、油泵和引气开关在更上方。','预选、系统供给和飞行结果分区显示。','先回正，再沿风挡上缘抬头，不要把两侧 EFIS 当作 MCP。'],
    ['wheel','低头找到驾驶盘，向右看两座之间，向左看侧窗。','前电子台两台 CDU，推力座后面还有电台和应答机。','全局找区，近看铭牌，最后核对左右侧。','网页用方括号依次瞄准，Enter 操作，Home 回正。认识座舱只试机构。']
  ]},
  {id:'power',related:['bat-guard','meters','source-off','pfd','apu-off-bus'],title:'冷舱与外电',goal:'先找蓝色 GRD POWER AVAILABLE。外电可用时先辨认原有电源，按题选择后再看两侧灯窗和 PFD。',
    compact:'按题选 BAT ON 合盖，读直流电表 · 外电题见 GRD POWER AVAILABLE 才瞬拨 GRD PWR 至 ON，无外电走 APU · 查两路来源、汇流条灯和 PFD',
    checklist:'BAT ON 合盖 · GRD POWER AVAILABLE 仅可用，无外电走 APU · 两侧 TRANSFER BUS OFF 灭，PFD 有显示',
    steps:[
    ['bat','看 BAT 与护盖，按练习要求选 ON 并合盖。','护盖合上，电表有直流读数。','电瓶状态与两路交流供电分开判断。','若拨杆不动，先看盖子。此题合盖会带到 ON，不据此断定外电必须靠 BAT。'],
    ['ground-available','先看 GRD PWR 上方的可用灯。已亮就保留 GPU。灯灭且本题允许请求时，再请求地勤。','看蓝色 GRD POWER AVAILABLE。','它说明有外电可选，不能证明已经接入。','系统 B 无地勤电源，改用 APU。游戏先核对本局的机位与地勤服务。'],
    ['grd-pwr','确认需要选用且外电可用，往 ON 瞬拨后松开。系统课可在自检时推进一帧。','杆回中。对照两侧 SOURCE OFF 与 TRANSFER BUS OFF。','瞬时开关发请求，供电结果需要另查。','若 APU 原已供电，先查 APU GEN OFF BUS 和交接前后的来源。'],
    ['transfer-bus','左右灯窗各读一次，再看机长 PFD 的姿态和高度带。','两盏 TRANSFER BUS OFF 均灭，主屏有仪表。','没有指示电源时灯也可能灭。','主屏不亮时检查电源选择和自检。网页上电课省略自检，系统课保留。']
  ]},
  {id:'apu',related:['apu-low','source-off','transfer-bus','bus-transfer','ground-available','pfd'],title:'辅助动力与发电交接',goal:'先看 APU 是否运转，再看 APU GEN OFF BUS。交接后分别查两侧 SOURCE OFF 和 TRANSFER BUS OFF，别靠开关回位声判断。',
    compact:'核对电瓶与燃油，APU 未运转才拨 START，松手回 ON · 本课双侧交接选两只 APU GEN，单侧题只接左侧且不引气 · 对照 OFF BUS、两侧来源和汇流条灯',
    checklist:'电瓶、燃油就绪 · 运转后按题接双侧或只接左侧 · APU GEN OFF BUS 灭，再查两路受电',
    steps:[
    ['apu','已运行时直接看第 2 步（C 组）。尚未启动时先确认电瓶与本题燃油条件，再拨到 START 并松手（A、B 组）。','回到 ON。观察 LOW OIL PRESSURE 和 APU GEN OFF BUS 的变化。','控制杆位置只能说明请求。网页用推进模拟跨到下一组读数。','若仍在 ON 且没有启动反馈，检查供电并重新发起。不要照搬样本时长。'],
    ['apu-gen','双侧交接题向 ON 瞬拨中间两枚 APU GEN（A、C 组）。单侧题 B 组只接左侧，右侧保持 OFF，引气保持关闭。','B 组右侧 SOURCE OFF 亮，TRANSFER BUS OFF 灭。A、C 组两侧来源灯灭。再对照 APU GEN OFF BUS 和 PFD。','本题 BUS TRANSFER 在 AUTO，一侧来源未选时仍可能两路受电。','B 组右侧来源灯也灭时，检查右侧 APU GEN 是否误接。'],
    ['apu-off-bus','看发电拨杆上方共用的蓝灯，再对照外电可用灯。','课堂交接后蓝色离线灯灭，外电可用灯仍可能亮。','发电机接入与地勤撤走是两件事。','先确认 APU 已运行。停机状态下不能靠暗灯判断接入。']
  ]},
  {id:'air',related:['air-temp','temp-source','duct','eng-bleed'],title:'供气、隔离与空调',goal:'在独立的气源题里，对照左有压、右无压和两侧都有压力。',
    compact:'APU 运转后按题开引气，先读 DUCT PRESS 左针 · 右管无压对照隔离阀 AUTO 与 OPEN · 空调题双 PACK 选 AUTO，取样 R PACK，复查温度和右压',
    checklist:'APU 运转、APU BLEED ON · DUCT PRESS 左右针与隔离阀相符 · 空调题双 PACK AUTO，R PACK 温度已核',
    steps:[
    ['apu-bleed','先读管压，确认 APU 已运行。系统 D 组打开 APU BLEED 至 ON。C、E 组已开，保留原位。','看 DUCT PRESS 两针，先读左管。','引气供给和发电接入需要各自核对。','如果 APU GEN 已接入但两针归零，检查气源开关和仪表供电。'],
    ['isolation','顺着面板气路线看隔离阀。右侧供气不足时比较 AUTO 与 OPEN。','连通后，在本题左侧有气的条件下，右针离零。','AUTO 的阀位随构型而变。','两侧 PACK 在 AUTO、发动机 BLEED 开时，本样本可能隔离两边。'],
    ['packs','在空调题给两侧 PACK 选 AUTO，把 AIR TEMP SOURCE 指向 R PACK。','看温度表变化，再核对右管压力。','取样旋钮只改变显示对象。','若读到左侧温度，先核实取样点。进入启动题要另外核对两个 PACK 的档位。']
  ]},
  {id:'pumps',related:['fuel-qty','center-fuel','hyd-display'],title:'燃油与液压',goal:'翼箱有油，中央箱空。对照单路液压与启动后两路液压。',
    compact:'读 FUEL QTY，开主箱四泵并查低压灯，中央箱空就保持 CTR 关闭 · 液压题用 A ELEC 2 给 A 路建压 · 选 SYS 比较两列 HYD PRESS',
    checklist:'主箱有油、四泵低压灯已核 · 中央箱空，CTR OFF · 液压题仅 A 路建压，SYS 查 A、B 两列',
    steps:[
    ['fuel','读机长内屏 FUEL QTY。对照 1、2 号主箱的 FWD 和 AFT 四只开关，补齐漏选。','点读对应 LOW PRESSURE。中央箱为零，课堂保留两只 CTR 关闭。','箱内有油不表示泵有压力。','低压灯仍亮时确认交流供给，再按左右箱和前后泵逐一核对。'],
    ['hyd','按系统框线找 A ELEC 2 与 B ELEC 1。液压题只给 A 系统建压。','看 A 侧两盏低压灯，分别对照电泵和发动机泵。','泵的编号与 A、B 系统名称不能互换。','若 B 侧读数变化，核实电泵所在的系统框。'],
    ['mfd','在两台 CDU 之间按 SYS，到副驾驶内屏读 HYD PRESS。','比较 A 与 B 两列压力。','系统压力能由不同泵提供。','若出现 OIL PRESS，先从 ENG 换到 SYS，区分压力与油量。']
  ]},
  {id:'start',related:['fuel','apu-bleed','isolation','duct','packs','start-valve','mfd'],title:'分侧启动',goal:'仅在停稳的课堂样本练习。按本题准备主箱四泵、APU 引气、连通气路与双侧 PACK OFF。',
    compact:'ANTI COLL 开，无管压暂停 · GRD 待 MOTORING 消失才提同侧 IDLE，早提无流量回 CUTOFF · FF、EGT、N2 稳定再启另一侧，核 OIL PRESS',
    checklist:'无管压暂停 · GRD，MOTORING 消失才提同侧 IDLE · 早提无流量回 CUTOFF · 稳定再启另一侧，核双侧 OIL PRESS',
    steps:[
    ['beacon','核对 ANTI COLL、燃油泵和气源。','开关在 ON，左右管压均可读。','启动前先分清供气与供油。','灯位不能证明发动机已工作。若缺管压，回查引气和隔离。'],
    ['engine-start','选一侧，左转到 GRD。观察机长内屏同侧参数，再推进一帧。','START VALVE OPEN、N2 上升。课堂中等 MOTORING 消失。','预转时尚未建立燃油流量。','若转速为零，先确认旋钮侧别和同侧管压。'],
    ['start-levers','本题预转完成后，把相同编号的手柄从 CUTOFF 移到 IDLE。','FF 建立，EGT 和转速上升。推进后看稳定值及活门提示。','手柄到位与发动机工作分开判断。','提前提柄且没有流量，先回 CUTOFF。重新核对预转，按本题条件再试。'],
    ['engine','等第一侧稳定后，再启动另一侧。点读双发后按 MFD 的 ENG，读副驾驶内屏。','两侧稳定、启动活门提示消失，OIL PRESS 两列有读数。','只看一台会漏掉另一侧。','页面不对先查 ENG 与 SYS。转速、温度和时间只供课堂辨认。']
  ]},
  {id:'recover',related:['engine','engine-start','start-levers','apu-bleed','mfd'],title:'一侧不转',goal:'先比较两根针，再判断启动请求送到了哪一侧。',
    compact:'已提柄先退回 CUTOFF · 左侧不转看 APU BLEED，左有压右不转查 ISOLATION VALVE · 复核同侧管压和 N2，再完成启动，读双发和 ENG 滑油压力',
    checklist:'已提柄先回 CUTOFF · 左查 APU BLEED，右查隔离阀 · 同侧管压、N2 恢复再启，核双发及 OIL PRESS',
    steps:[
    ['duct','对照发动机编号与 L、R 管压。左侧未转题先查 APU 引气。','若右侧已运转，右针可能有压而左针为零。','隔离时另一侧有气仍不能保证本侧预转。','本题查 APU 与引气。游戏低温启动另核构建、外温、预转及 FF、EGT 趋势。SU7.2 修订未给等待时间。'],
    ['isolation','右侧未转题先看左针。左管已有压力时，查看 ISOLATION VALVE。','从 CLOSE 解除隔离，核对右针和 2 号 N2，再完成同侧启动。','启动请求可以已经存在，缺的是气路。','若手柄已提起，先退回。恢复后重读管压、双发和 ENG 滑油压力。']
  ]},
  {id:'post',related:['engine','apu','apu-bleed','packs','isolation','duct','hyd','mfd'],title:'启动后检查',goal:'两台均稳定。核实两路发电、两侧气源和液压。',
    compact:'双发稳定后接 GEN 1、2，核实离线灯 · 查发动机引气，退 APU BLEED 并停 APU，隔离阀和双 PACK 回 AUTO · 冷却后查管压，核实各泵与 SYS 两路液压',
    checklist:'双发稳定 · 两侧 GEN OFF BUS 灭 · APU 及引气退出，隔离阀和双 PACK AUTO · 双侧管压及 HYD PRESS 已核',
    steps:[
    ['gen','分别向 ON 瞬拨最外侧的 GEN 1 和 GEN 2。','点读两盏 GEN OFF BUS，再查机长内屏双发。','显示一直亮也可能已经换源。','离线灯不灭时检查同侧发动机是否稳定，再分清内外两组拨杆。'],
    ['eng-bleed','核对两侧 BLEED，退出 APU BLEED 并停 APU。把隔离和两侧 PACK 置 AUTO。','冷却样本结束后再查双侧管压。','辅助气源退出后仍有管压，才能对照新的供给。','若一侧为零，检查同侧发动机和引气。不要从发电机灯判断气源。'],
    ['hyd-display','检查两路各自的发动机泵和电泵，选 SYS。','点读 A、B 两列 HYD PRESS。','上一段 ENG 页的 OIL PRESS 是滑油压力。','先核实显示页，再看各系统低压灯和泵位。']
  ]},
  {id:'turn',related:['pfd','ground-available','transfer-bus','source-off','engine','beacon'],title:'停稳与短停',goal:'飞机已停稳，本题脚蹬已踩下。关车后仍需有电核对结果。',
    compact:'踩脚蹬，拉 PARKING BRAKE，查红灯 · 外电可用后选 GRD PWR，确认带载再分侧退 CUTOFF，关防撞灯 · FF 先归零，等双侧 N1、N2 归零再核 PFD',
    checklist:'PARKING BRAKE 红灯亮 · 外电带载后分侧 CUTOFF · 双发 FF、N1、N2 归零，PFD 仍有姿态',
    steps:[
    ['parking-brake','拉起 PARKING BRAKE，点读手柄底座旁的灯。','核对手柄和红灯。','手柄位置和有电的指示都要看。','若灯灭，先查电瓶，再核实手柄。'],
    ['grd-pwr','先读 GRD POWER AVAILABLE。已亮就保留 GPU，再向 ON 瞬拨 GRD PWR。','对照来源灯、汇流条灯和主屏。','最后一侧发动机关断前，核实外电已接手带载。','无外电时在本题请求地勤，不能只凭可用灯判断带载。'],
    ['start-levers','分侧退到 CUTOFF，按题关防撞灯。推进到停稳，重新点读双发和 PFD。','FF 先归零，N1、N2 随后归零，主屏仍有姿态。','无流量时转子仍可能在转。','关车前的读数不能证明已停。若曾失电，再次读到停转只证明当前状态。网页考核可回到失电前重做交接。']
  ]},
  {id:'secure',related:['pfd','engine','parking-brake','hyd','fuel','grd-pwr','bat-guard'],title:'结束使用',goal:'从已核实的短停继续，保留驻车。游戏收尾按本机型本局检查单核对。',
    compact:'有电时查驻车灯、双发停转和 PFD，再关双 PACK、液压电泵与燃油泵，保留发动机泵 · GRD PWR 瞬拨 OFF 后撤 GPU，开盖关 BAT，查暗屏和驻车手柄',
    checklist:'驻车、双发停转、PFD 已核 · PACK、电泵、燃油泵关，发动机泵 ON · GRD PWR OFF、GPU 已撤、BAT OFF，驻车保持',
    steps:[
    ['packs','先在有电时确认驻车灯、双发停转与 PFD。关双侧 PACK、液压电泵和燃油泵。','两侧空调 OFF，课堂保留发动机液压泵开关在 ON。','先保存能读到的停转证据，再撤电。','若误关发动机泵，按 A、B 框线逐项核实。'],
    ['bat','向 OFF 瞬拨 GRD PWR 后撤走 GPU。翻开护盖，关 BAT。','看已暗的屏幕和驻车手柄位置。','断电后灯灭不能说明机械位置变化。','若主屏还亮，先查是否仍有其他电源。']
  ]},
  {id:'plan',related:['cdu','nd','lsk'],title:'核对与修改航段',goal:'网页航点均为虚构。A 冷舱已预装 LAB21，B 已预装 LAB42。游戏先核对本局是否载入计划、位置和导航资料。',
    compact:'CDU 受电后查 RTE 航班号及 ACT LEGS · 用行键送入航点，核对 MOD 和 EXEC 灯 · A 组先 ERASE 再重录，两组按 EXEC 后读 ACT 与 ND',
    checklist:'RTE 航班号、ACT LEGS 已核 · A 组先 ERASE 再改 · MOD 核实后 EXEC，ACT 与 ND 一致',
    steps:[
    ['rte','确认仪表受电，在左 CDU 按 RTE 看 FLT NO。','读航班号，NEXT PAGE 可换到下一页。','航班号与活动航段回答不同问题。','屏面黑时检查外电和自检。不要在侧窗平板上找 CDU 行键。'],
    ['legs','按 LEGS，逐行核实原计划。A 对照第二点 RINAX，B 对照首点 VOTEL。','页首 ACT，机长 ND 显示有效航线。','先记住未改动的顺序，便于核实撤销。','如果显示 MOD，先判断是否还有待处理的修改。'],
    ['scratchpad','A 键入 NEROT，B 键入 LUMAB。点读最下方，再用 A 的 2L 或 B 的 1L 送入。','点读 MOD 页并核实 EXEC 灯条。','暂存行先收字符，行键决定修改位置。','按错先用 CLR 清消息，再退格。DEL 在本题不作退格。'],
    ['erase','A 第一次在 MOD LEGS 按 ERASE 旁的 6L，再点读 ACT。','第二点恢复 RINAX。机长 ND 未换成待执行航线。','撤回处理整笔未执行修改。','若已经执行，先恢复原计划，或重置该题。B 可直接执行。'],
    ['exec','A 再输入一次并重新点读暂存与 MOD。核对后按 EXEC。两组都点读 ACT LEGS 和 ND。','本题有效顺序为 LUMAB、NEROT、VESIK。','有效页和地图要互相印证。','若灯仍亮，检查暂存字符或消息。切换页面不会替你执行。']
  ]},
  {id:'radio',related:['ptt'],title:'调台、换频与监听',goal:'本课保留 VHF 1 发话，另听 VHF 2。游戏频道按本局替换。',
    compact:'选 VHF 2，ACTIVE 已对就保留，否则调 STANDBY 并换频 · ACP 接收灯灭才按 VHF 2 接收钮，核对音量和试音 · 发话仍用 VHF 1',
    checklist:'VHF 2 的 ACTIVE 正确就不换 · 接收灯灭才按，音量可听 · VHF 1 发话',
    steps:[
    ['rtp','选 VHF 2，先对照 ACTIVE 和 STANDBY。需要时转外圈整兆赫、内圈小数，到待用目标后换频。','点读 VHF 2 灯条和 ACTIVE。独立 A 或带练 C 换至 124.250，独立 B 或带练 D 已在 123.850。','调谐对象决定哪台被改，待用数字还没生效。','若已在现用窗，避免再次换频。双圈题从 123.225 调到 124.250。'],
    ['acp','先看 VHF 2 接收灯。灯灭才按接收钮，已开就保留，用点读核对音量。双圈题 E 已开启接收。','接收灯亮并有课堂试音文字，发话仍在第一台。','调台、收听、发话分别选择。','灯灭表示接收关闭，灯亮但音量为零时调高音量。网页全局静音仍可用试音文字核对。']
  ]},
  {id:'code',related:[],title:'应答机代码与方式',goal:'停机位虚构代码 0612。分清机号、四位数字和工作方式。',
    compact:'课堂 A 组选 ATC 1 并输入 0612，B 组保留原码切至 ATC 2 · 核实四位含前导零，转到 STBY，分别读选机拨杆和方式',
    checklist:'课堂 A 为 ATC 1，B 为 ATC 2 · 码窗 0612，含前导零 · 方式 STBY',
    steps:[
    ['xpdr','A 选 ATC 1，用数字键输入 0612。B 保留原码，切到 ATC 2。','不足四位时观察空位，第四位登记后点读代码窗。','代码只用 0 至 7。保留前导零。','未满四位时用 CLR 退格。代码已登记则重新输入四位。'],
    ['xpdr','按本题把方式旋钮转到 STBY，分别点读选机拨杆和方式。','B 从 XPNDR 经 ALT OFF 到 STBY。','代码窗不能证明已经选了哪台或是否发射。','若拨杆被误动，校正后重新读码。IDENT 仅供辨认。']
  ]},
  {id:'manual',related:['mcp','hdg-sel','heading','alt-hld','fma','pfd','disengage'],title:'指引与接通',goal:'进入独立空中样本。先看指引，再看谁控制。地面课与本题各自开始。',
    compact:'只开机长 F/D，课堂设 090°，选 HDG SEL 与 ALT HLD · 看 FD 和指引杆，再按 CMD A · 核实 PFD 上的 CMD、实际航向和两轴模式',
    checklist:'机长 F/D 开 · 示例 090°、HDG SEL、ALT HLD · CMD A 接通，PFD 航向与模式已核',
    steps:[
    ['fd','只开机长 F/D，设 090° 并选 HDG SEL、ALT HLD。','点读 PFD 上的 FD 和指引杆。','有指引时仍可能需要手飞。','没有横向或纵向模式时，先核实指引开关。'],
    ['cmd','按 CMD A，推进并再读 PFD。','核对 AFDS 的 CMD、实际航向及各栏模式。','控制状态与引导内容要分开看。','未接通时查横杆是否放下及两轴模式是否存在。']
  ]},
  {id:'nav',related:['pfd','nd','fma','cmd','hdg-sel'],title:'航线等待与跟随',goal:'本题航段有效，切入线为 090°。先看当前谁引导，再看等待谁。',
    compact:'读 ND 有效点，未预位且未跟随才按 LNAV · 查 PFD 上行 HDG SEL、下行白色 LNAV · 示例设 HEADING 090°，切入后 LNAV 转入当前栏',
    checklist:'ND 有效点已核 · LNAV 已预位或跟随就不重按 · 示例 090° 切入后 LNAV 当前、预位消失',
    steps:[
    ['lnav','点读机长 ND 的有效点。若还没有预位，按 LNAV，再读 PFD 横向栏。独立 A 已预位，B 已跟随。','上行 HDG SEL，下行白色 LNAV。','下行在等待满足切入条件。','若已经跟随，先核对当前航向和起始样本。'],
    ['heading','转 HEADING 内钮到 090°，推进并复读机长 PFD。','LNAV 进入当前栏，预位消失。','选择窗只给目标。实际切入后模式才转换。','若仍在 HDG SEL，核对有效点、预位、实际航向和 CMD。']
  ]},
  {id:'vertical',related:['pfd','fma','lnav','cmd'],title:'预选、升降率与截获',goal:'本题从 10000 ft 开始，目标 10300 ft。独立 B 保留 LNAV。',
    compact:'预选 10300，实高仍为 10000 ft · V/S 调至 +200 ft/min · 看 ALT ACQ 转 ALT HOLD，达标前勿按 ALT HLD',
    checklist:'课堂 V/S +200 ft/min · ALT ACQ 后 ALT HOLD，实高 10300 ft · 勿提前按 ALT HLD',
    steps:[
    ['altitude','预选 10300，点读 PFD。','实际仍为 10000 ft，纵向为 ALT HOLD。','预选值与当前保持值可以不同。','若实际已变化，核对纵向模式。用撤销或重置回到原条件。'],
    ['vs','选 V/S，用滚轮向 UP 调到 +200 ft/min，点读主屏。','看 V/S、目标正负和单位。','此时设置的是每分钟垂直变化量。','方向相反时先纠正正负号，核对目标在上还是在下。'],
    ['alt-hld','逐次推进，每次都读 PFD。','本题依次看到 ALT ACQ 和 ALT HOLD，最后核对 10300 ft。','截获阶段还在接近目标。','过早按 ALT HLD 会保持当下高度。检查实际高度，再决定是否重做。']
  ]},
  {id:'speed',related:['fma','pfd'],title:'预位与调速',goal:'本样本从自动油门退出开始，目标 242 kt。',
    compact:'确认速度窗是 IAS，再按题设 242 · 将 A/T 置 ARM，核对白色 ARM · 按 SPEED，读 PFD 左栏 MCP SPD，核对实际速度',
    checklist:'课堂 IAS 242 · A/T 白色 ARM 仅预位 · SPEED 后 MCP SPD 工作，核对实际速度',
    steps:[
    ['at-arm','确认速度窗为 IAS，设 242。将 A/T 置 ARM 并读 PFD。','主屏左上白色 ARM，开关旁绿灯亮。','预位只表示准备进入工作模式。','若速度窗是小数，先用 C/O 核实单位。'],
    ['speed','按 SPEED，推进并点读 PFD。','左栏出现 MCP SPD，核对实际速度。','调速模式和数字窗都要核对。','若只有预位，检查 SPEED 是否选中。']
  ]},
  {id:'ap',related:['fma','pfd','cmd','fd','speed'],title:'只退自动驾驶',goal:'先点读机长 PFD，核实 CMD、MCP SPD、指引和当前两轴模式。',
    compact:'确认 CMD 与 MCP SPD 均工作，按驾驶盘断开钮 · 看 PFD 上 CMD 消失，保留 FD 和自动调速 · 核对 A/P 闪灯后按灯确认，复读 FD',
    checklist:'CMD、MCP SPD 已接通 · 断开后 CMD 消失，FD、MCP SPD 保留 · A/P 告警已确认',
    steps:[
    ['ap-disc','按驾驶盘握把上的自动驾驶断开钮。','点读 PFD，CMD 消失，机长指引和自动调速保留。','退出自动驾驶与退出自动油门有各自的按钮。','如果调速消失，确认没有误碰推力手柄上的钮。'],
    ['disconnect-lights','用点读核实 A/P 闪灯，再切回自动按灯确认，重新点读 PFD。','告警退去，AFDS 仍为 FD。','消除提醒与重新接通不同。','漏读闪灯时，重建断开前的工作状态，再按本题重试。']
  ]},
  {id:'at',related:['fma','pfd','cmd','fd','at-arm'],title:'只退自动油门',goal:'先点读 PFD，核对两项都已工作。独立 B 保持航线跟随及 10300 ft。',
    compact:'确认 CMD 与自动调速均工作，按推力手柄 A/T 断开钮 · 查 PFD 左栏退出调速，保留 CMD 和指引 · 读 A/T 闪灯并确认，再核对剩余模式',
    checklist:'CMD 与调速均工作 · A/T 断开后退出调速，保留 CMD 与指引 · A/T 告警已确认',
    steps:[
    ['at-disc','按推力手柄外侧的 A/T 断开钮。','点读 PFD，左栏退出调速，CMD 和机长指引仍在。','这次退出的是推力控制。','不要用驾驶盘按钮代替，核对保留的是哪一路。'],
    ['disconnect-lights','用点读核对 A/T 闪灯，切回自动确认告警，再读 PFD。','红灯退去，指引保留，CMD 仍在。','只有对应告警和剩余状态都吻合才算核实。','若误按另一盏灯，回查 A/T 这一侧。']
  ]},
  {id:'bar',related:['pfd','fma','disconnect-lights'],title:'接通被阻止',goal:'独立样本中横杆已经放下。看清请求、告警和最终结果。',
    compact:'横杆放下时试按 CMD B，核实 A/P 闪灯与 PFD 上的 FD，再确认告警 · 抬回横杆，重按 CMD B，看 B 通道灯和 AFDS 的 CMD',
    checklist:'横杆放下，CMD B 未接通，A/P 告警已确认 · 横杆抬回后重选，B 灯亮且 AFDS 显示 CMD',
    steps:[
    ['disengage','试按 CMD B，点读 A/P 闪灯和 PFD，确认提醒。','控制状态仍为 FD。注意接通钮下方的横杆位置。','未接通也可能出现提醒。','别把按过 CMD 当作接通证据。'],
    ['cmd','抬回横杆，重新按 CMD B，再点读主屏。','核对 B 通道灯与 AFDS 的 CMD。','恢复接通条件后仍要重新发出请求。','若仍未接通，检查是否仍有两轴引导与告警。']
  ]}
]

export function guideLocation(path:string) {
  const match=/^guide\/([a-z]+)(?:\/(\d+)(?:\/([\w-]+))?)?$/.exec(path)
  if(!match) return
  const chapter=maxGuide.find(c=>c.id===match[1])
  const step=Number(match[2]??1)
  const item=match[3]
  if(!chapter?.steps[step-1]||item&&!controls.some(c=>c.id===item)) return
  return {chapter,step,item,related:[...chapter.steps.map(([id])=>id),...chapter.related]}
}
