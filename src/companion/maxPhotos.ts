import type { PhotoFrame, PhotoRow } from './guidePhotos'

function max(file:string,box:PhotoFrame['box'],caption:string):PhotoFrame {
  return {file:'air-737-'+file,box,caption}
}

export const maxPhotos:Record<string,PhotoRow[]>={
  seat:[
    ['checklists',{
      area:max('tab',[18,24,57,35],'看左侧窗框，只用来认方位。游戏检查单没有对应的座舱按键。'),
      detail:max('tablet',[36,18,25,65],'框内是机长侧台和转向手轮，只作方位对照。网页未复现游戏 EFB，请在游戏里打开 Aircraft 应用。'),
      result:max('cdu',[8,12,28,66],'前电子台左边这台是 CDU。检查单请回到游戏 EFB，核对机型与阶段。')
    }],
    ['du',{
      area:max('alloff',[7,41,82,25],'冷舱从左向右数四块横屏。先认驾驶盘后方的两块。'),
      detail:max('du',[8,42,39,23],'通电后，左外屏读姿态，紧挨着的内屏左半看航线，右半看双发。'),
      result:max('du',[53,42,35,22],'副驾驶一侧的内屏左半是系统或发动机页，最右的外屏也有姿态。')
    }],
    ['mcp',{
      area:max('seat',[58,34,33,13],'从主屏向上看，遮光板中央一排数字窗属于 MCP。'),
      detail:max('mcp',[14,38,58,26],'中间四窗从左到右为速度、航向、高度和垂直速度，图中垂直速度窗空白。面板两端另有 COURSE。'),
      result:max('head',[34,30,40,60],'再抬头看顶板。左下是燃油泵，中间是供电，右边找气源。')
    }],
    ['wheel',{
      area:max('seat',[7,72,46,27],'向下看机长驾驶盘，右边是两座之间的中央台。'),
      detail:max('yoke',[36,22,18,40],'沿驾驶盘左握把找红色断开钮。这里先认位置。'),
      result:max('console',[34,12,33,87],'顺着中央台从前往后看，依次找双 CDU、推力座和后电子台上的电台。')
    }]
  ],
  power:[
    ['bat',{
      area:max('roof',[45,20,12,16],'抬头看前顶板左半部。电表下方靠左是 BAT 护盖。'),
      detail:max('off',[39,45,13,36],'找到护盖下的 BAT 拨杆，选 ON 后合上护盖。'),
      result:max('bats',[40,11,14,25],'合盖后看左列 DC VOLTS，图中是 24。两路交流供电另查。')
    }],
    ['ground-available',{
      area:max('roof',[46,52,12,11],'沿电表所在列往下，找到两排发电机开关上方的 GRD PWR。'),
      detail:max('absent',[44,21,12,11],'灯窗未亮时，在游戏里核对地勤 GPU 是否已接好。'),
      result:max('avail',[44,21,12,11],'蓝色 GRD POWER AVAILABLE 已亮。保留这台 GPU，再向 ON 瞬拨接入。')
    }],
    ['grd-pwr',{
      area:max('roof',[46,53,12,11],'抬头找电源区中央的 GRD PWR 瞬时拨杆。'),
      detail:max('avail',[43,30,14,27],'朝下方 ON 瞬拨，再松手。留意两侧琥珀色灯窗。'),
      result:max('bus',[26,58,48,20],'拨杆回中后，对照左右两列。TRANSFER BUS OFF 和 SOURCE OFF 都已熄灭。')
    }],
    ['transfer-bus',{
      area:max('roof',[44,61,15,10],'在 GRD PWR 下方，找 BUS TRANSFER 两侧的灯窗。'),
      detail:max('bus',[26,58,48,12],'逐一读两侧最上排 TRANSFER BUS OFF，再低头看机长主屏。'),
      result:max('pfd',[40,13,44,44],'核对 PFD 中的姿态和右侧高度带，确认屏幕实际受电。')
    }]
  ],
  apu:[
    ['apu',{
      area:max('roof',[51,81,5,9],'顶板下沿，两个 ENGINE START 旋钮左边是 APU 拨杆。'),
      detail:max('master',[32,35,9,24],'A、B 组朝 START 瞬拨，松手后看拨杆回到 ON。C 组已运行，先查离线灯。'),
      result:max('apu',[45,93,6,6],'启动中 LOW OIL PRESSURE 亮。等它熄灭，再看上方 APU GEN OFF BUS 蓝灯。')
    }],
    ['apu-gen',{
      area:max('generator',[41,85,18,10],'从 GRD PWR 往下找到四枚发电拨杆，APU GEN 用中间两枚。'),
      detail:max('generator',[46,83,8,11],'确认 APU 已运行。A、C 组将灯下两枚 APU GEN 分别瞬拨至 ON。B 组只接左侧。'),
      result:max('aux',[41,76,18,12],'图示 A 组，两侧来源灯和汇流条灯都灭。B 组右侧 SOURCE OFF 亮，TRANSFER BUS OFF 灭。再核对主屏。')
    }],
    ['apu-off-bus',{
      area:max('generator',[41,62,18,30],'图示 A 组，上方是外电可用，下方中间是 APU 发电机离线。B 组没有地勤外电。'),
      detail:max('generator',[47,82,6,6],'只认正中的 APU GEN OFF BUS。两边的蓝灯对应两台发动机发电机。'),
      result:max('aux',[47,62,6,26],'交接后下方 APU GEN OFF BUS 熄灭。图示 A 组保留 GPU，上方 GRD POWER AVAILABLE 仍亮。B 组上方灯灭。')
    }]
  ],
  air:[
    ['apu-bleed',{
      area:max('offbleed',[51,28,21,38],'顶板右侧，沿 DUCT PRESS 圆表往下找三枚引气拨杆。'),
      detail:max('offbleed',[57,55,7,10],'图示 D 组，正中 APU BLEED 还在 OFF。确认 APU 已运行后选 ON。C、E 组保留 ON。'),
      result:max('pressure',[56,30,9,12],'本例气路已连通。DUCT PRESS 左针 L 为 38，右针 R 为 34 PSI。')
    }],
    ['isolation',{
      area:max('valve',[51,39,21,10],'在 L PACK 与 R PACK 之间找 ISOLATION VALVE。'),
      detail:max('valve',[56,28,11,21],'本例在 AUTO，左管 38、右管 0 PSI。将表下方正中的隔离阀拨向 OPEN。'),
      result:max('pressure',[56,28,11,21],'隔离阀在 OPEN。表上右针离开零位，右管升到 34 PSI。')
    }],
    ['packs',{
      area:max('pressure',[51,28,21,21],'找管压表下方的两只 PACK。温度表和取样旋钮在这块面板的更上方。'),
      detail:max('pressure',[51,39,21,10],'两端 L PACK 和 R PACK 均在 AUTO。中间是隔离阀，图中已连通。'),
      result:max('temperature',[38,32,55,34],'右侧选 R PACK，左表读约 14°C。旋钮只选取样点，右管是否有压要另看 DUCT PRESS。')
    }]
  ],
  pumps:[
    ['fuel',{
      area:max('fuelhead',[34,69,14,24],'顶板左下角找 FUEL PUMPS。机长内屏先核对两边主箱有油、中央箱空。'),
      detail:max('pumps',[53,59,8,21],'示例漏开 2 号箱 FWD。右边一对拨杆中，左边这枚上方的 LOW PRESSURE 亮。'),
      result:max('fuel',[32,59,36,23],'主箱四泵选 ON 后，下排四盏低压灯都灭。上方两只 CTR 保留 OFF。')
    }],
    ['hyd',{
      area:max('fuelhead',[60,38,8,11],'顶板气源区左边，找 HYD PUMPS 的两组框线。'),
      detail:max('hyd',[31,37.5,19,11],'沿 A 框找从左数第二枚 ELEC 2。右边相邻的 ELEC 1 属于 B 系统。'),
      result:max('hyd',[31,33,9.5,8],'A 侧 ELEC 2 上方低压灯灭，左边 ENG 1 的低压灯仍亮。')
    }],
    ['mfd',{
      area:max('panel',[57,26,10,15],'低头看两台 CDU 之间的小面板，MFD 键在右上方。'),
      detail:max('panel',[61.5,31,4,6],'按 SYS。旁边的 ENG 用来查发动机。'),
      result:max('sys',[18,12,28,28],'到副驾驶内屏 SYS 页看 PRESS，A 为 3000，B 为 0。上排 QTY 是油量。')
    }]
  ],
  start:[
    ['beacon',{
      area:max('head',[63,72,7,10],'顶板下沿的灯光拨杆中，找到 POSITION 右边的 ANTI COLL。'),
      detail:max('start',[87,37,7.7,15],'看 ANTI COLL 拨杆朝向 ON，再核实主箱四泵和气源。'),
      result:max('readyair',[51,28,21,21],'本题启动前两侧 PACK 都在 OFF。上方管压表左、右两针都有压力。')
    }],
    ['engine-start',{
      area:max('head',[54,76,10,13],'顶板下沿找 ENGINE START，两只旋钮分别对应 1 号和 2 号。'),
      detail:max('grd',[62,38,12,24],'示例选右边 2 号，向左转到 GRD。中间的小拨杆用来选点火。'),
      result:max('spool',[65,45,17,21],'机长内屏右列 N2 已到 26.5，START VALVE OPEN 仍在，FF 为 0.00。本帧 MOTORING 已消失。图中转速仅是课堂样本。')
    }],
    ['start-levers',{
      area:max('console',[49,58,9,9],'从顶板转向推力座。两支黑色启动手柄在白色推力手柄后方。'),
      detail:max('idle',[46,36,15,23],'同一侧的 2 号手柄已从 CUTOFF 提到 IDLE。左侧 1 号仍在 CUTOFF。'),
      result:max('first',[65,15,17,51],'右列 2 号已稳定，FF 为 0.28，EGT 为 435，N2 为 65.4。启动活门提示已消失。')
    }],
    ['engine',{
      area:max('du',[28,41,43,24],'对照两块内屏。机长侧看双发，副驾驶侧用 ENG 页查滑油压力。'),
      detail:max('running',[52,14,30,52],'另一侧也稳定后，左右两列 N2 都是 65.4，FF 都是 0.28。接着在双 CDU 之间按 ENG。'),
      result:max('engine',[19,41,27,26],'副驾驶内屏 ENG 页看 OIL PRESS，两列都是 45 PSI。')
    }]
  ],
  recover:[
    ['duct',{
      area:max('left',[51,28,21,38],'1 号未转题。看右侧气源区的管压表，再沿气路线往下找 APU BLEED。'),
      detail:max('left',[56,30,9,12],'左针 L 在零位，右针 R 有压。确认 APU 已运行，再查中间的 APU BLEED。'),
      result:max('leftair',[56,30,9,12],'接通 APU 引气后，左管从 0 回到 38 PSI，右管为 36 PSI。再读 1 号 N2。')
    }],
    ['isolation',{
      area:max('cut',[51,28,21,21],'2 号未转题。管压表下方的隔离阀在 CLOSE。'),
      detail:max('cut',[56,28,11,21],'左管 38、右管 0 PSI。本题两侧 PACK OFF，从 CLOSE 到 AUTO 即可跨供。'),
      result:max('rightair',[56,28,11,21],'连通后右管从 0 回到 34 PSI。再到机长内屏看右列 2 号 N2。')
    }]
  ],
  post:[
    ['gen',{
      area:max('posthead',[47,66,11,10],'回到顶板发电区。两台发动机用最外侧的 GEN 1 与 GEN 2。'),
      detail:max('enggen',[41,82,18,12],'两端 GEN OFF BUS 蓝灯还亮。分别朝 ON 瞬拨同侧灯下方的拨杆。'),
      result:max('loaded',[41,82,18,6],'接手供电后，两端 GEN OFF BUS 都灭。再看机长内屏双发是否仍稳定。')
    }],
    ['eng-bleed',{
      area:max('posthead',[67,36,7,19],'顶板气源区最下排，1 和 2 在两端，APU BLEED 居中。'),
      detail:max('after',[51,55,21,11],'两侧发动机引气 ON，中央 APU 引气 OFF。按本题停 APU，复核隔离阀与两侧 PACK。'),
      result:max('after',[51,28,21,21],'隔离和两侧 PACK 均为 AUTO。APU 退出后管压仍有左 38、右 36 PSI。')
    }],
    ['hyd-display',{
      area:max('after',[29,31,20,18],'顶板 HYD PUMPS 四只泵上方的低压灯都灭。低头找双 CDU 中间的 MFD。'),
      detail:max('panel',[61.5,31,4,6],'按右边的 SYS，切到液压页。'),
      result:max('both',[18,12,28,28],'副驾驶内屏 SYS 页，HYDRAULIC 的 PRESS 一行是 A 3000、B 2980。')
    }]
  ],
  turn:[
    ['parking-brake',{
      area:max('park',[34,56,13,23],'在推力座左侧，沿配平轮内缘往后找驻车手柄。'),
      detail:max('park',[36,58,10,17],'认准 PARKING BRAKE PULL。图中手柄已拉起。'),
      result:max('park',[37,73,5,8],'手柄底座旁的 PARK 红灯亮。')
    }],
    ['grd-pwr',{
      area:max('turnhead',[49,53,7,10],'在发电拨杆上一排找 GRD PWR。先看可用灯，未连接且本题允许时才请求 GPU。'),
      detail:max('turnpower',[47,62,6,14],'上方蓝灯表示可用。向 ON 瞬拨，图中拨杆已回中。'),
      result:max('turnpower',[41,76,18,12],'两侧来源和汇流条断电灯都灭，两个 GEN OFF BUS 亮。再查机长主屏仍有显示。')
    }],
    ['start-levers',{
      area:max('park',[42,66,13,14],'回到推力座后方，找到 1、2 号黑色启动手柄。'),
      detail:max('coal',[37,41,25,20],'两支手柄已退到 CUTOFF。关车后先看 FF，再等转速回落。'),
      result:max('stopped',[52,14,30,52],'机长内屏双发 FF、N1、N2 都已归零。再看左边的 PFD，核对仍有姿态。')
    }]
  ],
  secure:[
    ['packs',{
      area:max('secured',[34,37,40,56],'先在有电时核对驻车灯与停转。再到顶板右侧找空调和液压，左下找燃油泵。'),
      detail:max('securedair',[29,38,43,11],'两侧 PACK 都在 OFF。左边液压区中间两枚电泵关，外侧两枚发动机泵仍在 ON。'),
      result:max('securedfuel',[32,59,36,23],'燃油区下排四只主箱泵已关，上方四盏 LOW PRESSURE 都亮。')
    }],
    ['bat',{
      area:max('secured',[46,28,11,35],'沿顶板供电区由下往上找 GRD PWR 和 BAT。本题向 OFF 瞬拨后撤去 GPU。游戏按本局地勤服务与 EFB 目标核对。'),
      detail:max('off',[39,45,13,36],'打开护盖，确认 BAT 已在 OFF。'),
      result:max('alloff',[7,41,82,25],'四块屏都暗了。低头复核驻车手柄，断电后灯灭不代表手柄放下。')
    }]
  ],
  plan:[
    ['rte',{
      area:max('cdu',[8,12,28,66],'前电子台两台 CDU 并排。本题左 CDU 已有练习计划，通电自检后可读。'),
      detail:max('rte',[39,48,7,8],'在显示屏下第一排找 RTE，右边紧挨 DEP ARR。'),
      result:max('rte',[54,16,10,7],'A 组在右上角 FLT NO 下读到 LAB21。B 组请核对自己的任务单。')
    }],
    ['legs',{
      area:max('cdu',[10,43,24,11],'左 CDU 键盘上方，第二排功能键中找 LEGS。'),
      detail:max('legs',[39,54,7,8],'按 RTE 下方的 LEGS。先读 ACT 页，A 组第二个点是 RINAX。'),
      result:max('original',[17,31,27,35],'机长内屏左侧 ND，从下往上读原航线，LUMAB、RINAX、VESIK。')
    }],
    ['scratchpad',{
      area:max('pad',[32,17,5,6],'左 CDU 屏幕左边是行键。框中是 A 组用的 2L，暂存行在屏幕最下方。'),
      detail:max('pad',[37,41,26,6],'核对底行 NEROT。A 组按左侧从上数第二枚行键 2L 送入。'),
      result:max('temp',[36,7,31,54],'页首改为 MOD，第二点变成 NEROT。右下方 EXEC 键上方黄条亮，修改还没执行。')
    }],
    ['erase',{
      area:max('temp',[32,34,15,11],'在 MOD LEGS 左下方找 ERASE，下面一行才是暂存行。'),
      detail:max('temp',[32,38,14,5],'按 ERASE 左边的第六枚行键 6L，撤回本次修改。'),
      result:max('legs',[37,8,26,20],'页首恢复 ACT，第二点回到 RINAX。对照 ND 上仍然生效的原航线。')
    }],
    ['exec',{
      area:max('active',[36,7,28,22],'这是执行后的 ACT LEGS 页。看左边三行，第二点应为 NEROT。'),
      detail:max('temp',[61,53,6,9],'执行前核对 MOD 页和黄条，再按第二排最右侧的 EXEC。'),
      result:max('route',[19,31,28,35],'再看 ND，沿线从下往上是 LUMAB、NEROT、VESIK。第二点已换成 NEROT。')
    }]
  ],
  radio:[
    ['rtp',{
      area:max('aft',[28,19,15,13],'推力座后方，找后电子台左上角的 RTP 双频率窗。'),
      detail:max('radio',[44,27,44,17],'A 组已选 VHF 2。右边 STANDBY 为 124.250，按两窗间的双箭头换频。'),
      result:max('tuned',[12,19,44,40],'左边 ACTIVE 现为 124.250。下方 VHF 2 灯条亮。')
    }],
    ['acp',{
      area:max('aft',[28,42,15,16],'沿左列往下找 ACP，先认上方按键，再认下方两排旋钮。'),
      detail:max('listen',[28,14,8,31],'VHF 2 键下的接收钮已亮。保留接收，点读检查音量。灯灭才需要按下开启。'),
      result:max('listen',[21,14,16,31],'VHF 2 键下的旋钮中心白灯亮，上排发话灯仍在 VHF 1。再查课堂试音文字。')
    }]
  ],
  code:[
    ['xpdr',{
      area:max('aft',[43,42,14,11],'后电子台正中找 ATC。左边是数字键，右侧有四位代码窗。'),
      detail:max('code',[11,32,36,27],'A 组用两排数字键依次输入 0、6、1、2，保留开头的零。'),
      result:max('code',[47,28,24,47],'代码窗显示 0612，下方拨杆指向 1。B 组保留原码并切到 2。')
    }],
    ['xpdr',{
      area:max('aft',[48,42,9,11],'在 ATC 代码窗下方找选机拨杆，右边较大的是方式旋钮。'),
      detail:max('xmode',[48,28,36,47],'B 组已选 2，右侧旋钮指向 XPNDR。经 ALT OFF 转到 STBY。'),
      result:max('unit',[48,28,36,47],'核对拨杆仍指向 2，右侧旋钮黑线指向左边的 STBY。代码仍为 0612。')
    }]
  ],
  manual:[
    ['fd',{
      area:max('manualmcp',[7,54,8,11],'MCP 左下角找机长 F/D，避开面板另一端的副驾驶开关。'),
      detail:max('manual',[8,59,10,20],'机长 F/D 已开。本题另设航向 090°，选择 HDG SEL 与 ALT HLD。'),
      result:max('guide',[47,14,21,32],'主屏上方显示 FD，姿态区有粉色指引杆。此时仍由你手飞。')
    }],
    ['cmd',{
      area:max('manualmcp',[74,38,11,13],'在 MCP 右侧 A/P ENGAGE 区域找并排的两枚 CMD。'),
      detail:max('engage',[65,21,11,25],'按左边的 CMD A，图中 A 通道的绿色灯条已亮。'),
      result:max('cmd',[47,14,21,14],'PFD 中间的 FD 已改为 CMD。上行仍是 HDG SEL 和 ALT HOLD。')
    }]
  ],
  nav:[
    ['lnav',{
      area:max('hdg',[19,23,30,53],'先看机长内屏左半的 ND，图中有效点为 LUMAB。'),
      detail:max('beforelnav',[46,40,6,10],'HEADING 窗右边是 LNAV。本图带练开局尚未预位。独立 A 已预位，独立 B 已跟随，先读 PFD。'),
      result:max('armed',[48,14,10,10],'横向栏上行是绿色 HDG SEL，下行白色 LNAV 表示正在等待切入。')
    }],
    ['heading',{
      area:max('armlnav',[36,39,10,20],'回到 MCP 中间的 HEADING 窗和下方航向旋钮。'),
      detail:max('heading',[71,27,17,37],'图中航向窗仍是 088。转内钮到 090° 后推进。'),
      result:max('nav',[48,14,10,10],'LNAV 升到绿色当前栏，下面的白字消失。再核对主屏下方实际航向 090°。')
    }]
  ],
  vertical:[
    ['altitude',{
      area:max('beforelnav',[51,39,10,19],'MCP 中间偏右，找到 ALTITUDE 窗和同列的高度旋钮。'),
      detail:max('climbset',[6,21,27,45],'转动高度旋钮，核对窗口预选 10300 ft。'),
      result:max('preset',[57,14,16,34],'PFD 右上角粉色预选 10300，右侧黑框实际 10000 ft。纵向仍是 ALT HOLD。')
    }],
    ['vs',{
      area:max('climbset',[30,20,33,61],'高度窗右侧依次找 VERT SPEED 窗、下方的 V/S 键和滚轮。'),
      detail:max('vs',[30,20,33,61],'按 V/S，向标有 UP 的一端滚动，窗口应为 +200 ft/min。'),
      result:max('climb',[57,14,20,15],'主屏右上栏变成 V/S。刚设定时右边实际升降率还是 0，目标在 MCP 窗内。')
    }],
    ['alt-hld',{
      area:max('climb',[56,13,21,36],'跟踪 PFD 右上角的纵向模式和右侧高度带。本题从 V/S 开始逐次推进。'),
      detail:max('acq',[57,14,20,34],'先读到 ALT ACQ，实际高度 10200 ft，仍以 +200 ft/min 接近目标。'),
      result:max('hold',[57,14,20,34],'再推进，模式变成 ALT HOLD，实际和预选都为 10300 ft，升降率归零。')
    }]
  ],
  speed:[
    ['at-arm',{
      area:max('speedmcp',[14,38,18,20],'MCP 左侧，A/T ARM 开关在 IAS/MACH 速度窗左边。'),
      detail:max('throttle',[19,21,43,43],'速度窗为 IAS 242。A/T 已拨到 ARM，开关旁的绿灯亮。'),
      result:max('auto',[39,14,10,10],'主屏最左栏显示白色 ARM。此刻还没进入调速模式。')
    }],
    ['speed',{
      area:max('speedmcp',[20,54,7,11],'沿速度窗向下找 SPEED，左边紧邻 N1 键。'),
      detail:max('speedwindow',[33,63,12,17],'按 SPEED，图中按键上方的绿条已亮。推进后再查主屏。'),
      result:max('speed',[35,14,15,34],'左上栏出现 MCP SPD。沿左侧速度带往下读，黑框实际速度为 242 kt。')
    }]
  ],
  ap:[
    ['ap-disc',{
      area:max('restored',[47,21,12,8],'断开前先在主屏确认 CMD，再低头看驾驶盘左侧握把。'),
      detail:max('yoke',[45,44,10,12],'按左握把侧面的红色自动驾驶断开钮。'),
      result:max('ap',[39,14,20,14],'主屏中央从 CMD 回到 FD。左栏仍有 MCP SPD，自动调速保留。')
    }],
    ['disconnect-lights',{
      area:max('ap',[67,0,13,6],'看 PFD 上方三盏灯，左边 A/P 亮红色。静态图只显示亮起的一帧。'),
      detail:max('aplamp',[36,37,15,16],'先点读左侧 A/P 闪灯，再切回自动操作，按同一盏灯确认。'),
      result:max('apclear',[36,37,15,16],'A/P 灯熄灭。再读主屏，仍应是 FD。确认提醒不会重新接通。')
    }]
  ],
  at:[
    ['at-disc',{
      area:max('restored',[39,14,20,14],'先确认主屏有 MCP SPD 和 CMD。低头看两座之间的白色推力手柄。'),
      detail:max('thrustbtn',[45,43,10,15],'示例按 1 号推力手柄外侧的黑色圆钮，退出自动油门。'),
      result:max('at',[39,14,20,14],'左栏的 MCP SPD 消失，中央 CMD 仍在。只退出了自动调速。')
    }],
    ['disconnect-lights',{
      area:max('at',[67,0,13,6],'看机长主屏上沿，三盏灯中间的 A/T 亮红色。'),
      detail:max('atlamp',[50,37,15,16],'点读中间的 A/T 闪灯，再切回自动操作，按这盏灯确认。'),
      result:max('apclear',[50,37,15,16],'中间的 A/T 灯已灭。回看主屏，左栏仍空，CMD 保留。')
    }]
  ],
  bar:[
    ['disengage',{
      area:max('bar',[65,62,22,26],'在 A/P ENGAGE 下方找 DISENGAGE 横杆。本题横杆已放下，露出黄色条。'),
      detail:max('bar',[76,23,10,24],'试按右边的 CMD B。图中 B 通道灯没亮。'),
      result:max('ap',[49,21,8,7],'主屏仍显示 FD。核实上方 A/P 闪灯后按灯确认，接通请求受阻。')
    }],
    ['cmd',{
      area:max('reset',[65,62,22,20],'回到 CMD 下方。图中白色横杆已抬回，遮住了黄色条。'),
      detail:max('reset',[76,23,10,24],'抬回横杆后重新按 CMD B，核对 B 键绿灯亮。'),
      result:max('restored',[49,21,8,7],'主屏中央改为 CMD，确认自动驾驶已接通。')
    }]
  ]
}
