import type { PhotoFrame, PhotoRow } from './guidePhotos'

function air(file:string,box:PhotoFrame['box'],caption:string):PhotoFrame {
  return {file:'air-a320-'+file,box,caption}
}

export const a320Photos:Record<string,PhotoRow[]>={
  seat:[
    ['pfd',{
      area:air('seat',[18,44,34,31],'面向风挡，先找到机长正前方并排的两块屏。'),
      detail:air('coldpanel',[11,30,21,30],'冷舱先认左屏的外框。紧挨右侧的是导航屏 ND。'),
      result:air('front',[12,32,20,27],'通电示意。PFD 中间是蓝褐色姿态球，左边看速度，右边看高度。')
    }],
    ['ewd',{
      area:air('seat',[60,41,14,39],'从 ND 向右找正中央上下叠放的两块屏。'),
      detail:air('dashboard',[38,13,22,38],'上屏 E/WD 里，N1、EGT、N2 和 FF 两边分别是左发和右发。'),
      result:air('dashboard',[39,52,21,34],'下屏 SD 看系统页。这里是 ELEC，抬头可在顶板找到对应的电源按钮。')
    }],
    ['fcu',{
      area:air('seat',[52,26,34,18],'风挡下方，左侧有气压窗的是 EFIS，向右找 FCU。'),
      detail:air('glareshield',[34,33,57,25],'从左到右认速度、航向、高度和垂直速度的窗口与旋钮。'),
      result:air('course',[45,33,10,25],'以 HDG 为例，转动可选到 242。推拉切换引导方式，要另看主屏顶端的模式。')
    }],
    ['idg',{
      area:air('head',[36,49,9,10],'抬头看 ELEC 最左侧的红色小护盖，与上方的 FIRE 区分开。'),
      detail:air('off',[5,55,21,19],'左边是 IDG 1 护盖，右边是 GEN 1。本段只认位置，不断开。'),
      result:air('center',[41,22,18,31],'低头认中央台的双推力杆。再向机长左窗下方看，单独一根的是侧杆。')
    }],
    ['checklists',{
      area:air('left',[39,7,30,35],'先认左窗旁的机载平板，游戏菜单另开。'),
      detail:air('tablet',[19,14,64,73],'只标机载平板的位置。检查单请在游戏 EFB 的 Aircraft 应用中找。'),
      result:air('center',[32,8,13,21],'这里是中央台左 MCDU，供输入航电资料。检查单界面未复现，请在游戏内核对机型。')
    }]
  ],
  power:[
    ['bat-1',{
      area:air('roof',[43,42,14,9],'抬头找顶板 ELEC 区，两个电压窗之间是 BAT 1 和 BAT 2。'),
      detail:air('off',[42,28,16,17],'图中两只白色 OFF 都亮。分别按亮着 OFF 的电瓶键；已有供电的起点先看灯。'),
      result:air('bats',[31,28,38,17],'两个 OFF 都熄灭。分别点左窗读 BAT 1 的 26.5 V，右窗读 BAT 2 的 26.4 V。这时还要单独确认交流供电。')
    }],
    ['gpu',{
      area:air('left',[39,7,30,35],'向左看侧窗下沿，找机载平板 EFB。'),
      detail:air('tablet',[18,15,64,71],'图中标出平板位置。已有 GPU 时保留，缺少时再查本局地面服务。'),
      result:air('bats',[57,54,9,17],'抬头看顶板 EXT PWR。绿色 AVAIL 表示外电可选。')
    }],
    ['ext-pwr',{
      area:air('roof',[45,49,12,9],'顶板 ELEC 下排，找 BUS TIE 和 GEN 2 之间的按钮。'),
      detail:air('bats',[57,54,9,17],'图为外电可用。A、B 组选用后点铭牌读 ON；C 组保留 APU，点铭牌读 AVAIL。'),
      result:air('elec',[36,35,25,36],'图为 A、B 组的下屏 ELEC，沿 EXT PWR 绿线核对 AC 1 和 AC 2。C 组应沿线读到 APU GEN。')
    }]
  ],
  apu:[
    ['apu-master',{
      area:air('roof',[47,74,6,15],'抬头看顶板下沿正中，在两排灯光开关之间找 APU。'),
      detail:air('lights',[45,79,9,17],'A、B 组看 MASTER SW 的 ON，未亮才按，已亮就保留。C 组直接看第 4 步。'),
      result:air('master',[45,80,9,16],'主控下半窗蓝色 ON 表示已选用。若 START 已显示 AVAIL，保留运行状态。')
    }],
    ['apu-start',{
      area:air('roof',[47,80,6,9],'在顶板 APU 小区，沿 MASTER SW 向下找 START。'),
      detail:air('apukeys',[47,54,9,15],'A、B 组尚未启动时选 START。只有电瓶时先看 ON 和 AVAIL，再等下屏完成自检。已有交流供电且显示可读时，可先看 APU 页过程值。'),
      result:air('apu',[38,30,16,42],'APU 页上方出现 AVAIL。下方两表是 N 和 EGT，这一幅为 100% 和 430°C。')
    }],
    ['apu-gen',{
      area:air('roof',[45,50,9,10],'回到顶板 ELEC 区，APU GEN 在 BUS TIE 左边。'),
      detail:air('gen',[33,52,33,21],'检查 APU GEN 没有亮 OFF。A 组先点读外电供电的 ELEC，再退出外电选用。保留地勤连接，右边 EXT PWR 显示 AVAIL。'),
      result:air('aux',[39,41,21,29],'下屏 ELEC 的绿色连线从 APU GEN 通向 AC 1 和 AC 2。')
    }],
    ['apu-bleed',{
      area:air('head',[47,64,6,8],'顶板 AIR COND 下排，找红色 RAM AIR 护盖右边的 APU BLEED。'),
      detail:air('bleed',[45,41,9,15],'B 组引气保持关闭。C 组选 APU BLEED，看蓝色 ON，再用 BLEED 页键查供气。'),
      result:air('air',[45,26,10,41],'C 组下屏 BLEED 示例为 35 PSI，沿绿色气路向下找到 APU。再到上屏核对 APU BLEED。')
    }]
  ],
  services:[
    ['fuel-pumps',{
      area:air('head',[38,34,22,10],'在电瓶电压窗上方找 FUEL，左右两端各有一对翼泵。'),
      detail:air('pumpkeys',[11,1,74,24],'左右各选 1、2 两只翼泵，避开中央 XFR。图中四个 OFF 灯都已熄灭。'),
      result:air('fuel',[36,41,27,30],'下屏 FUEL 左右各有两个绿色泵符号。再看下方油量，示例 FOB 为 6200 kg。')
    }],
    ['elec-pump-yellow',{
      area:air('head',[55,27,7,10],'顶板 HYD 在 FUEL 上方，沿右边 YELLOW 支路找最右一只按钮。'),
      detail:air('pump',[68,57,16,25],'选 ENG 2 PUMP 右边的 ELEC PUMP，核对蓝色 ON。'),
      result:air('hyd',[37,30,25,15],'看 HYD 页三列。此例只有最右边 YELLOW 为 3000 PSI，GREEN 和 BLUE 仍是零。')
    }],
    ['nav-logo',{
      area:air('roof',[41,78,9,10],'顶板下沿的 EXT LT 上排，找 WING 两侧的拨杆。'),
      detail:air('apukeys',[19,37,25,20],'图中两只都在 OFF。按灯光题选择 WING 左边的 BEACON 和右边的 NAV & LOGO。'),
      result:air('lights',[15,81,27,18],'左边 BEACON 指向 ON，右边 NAV & LOGO 指向 2。机外灯效请在游戏里看。')
    }],
    ['int-lt',{
      area:air('head',[52,76,9,14],'在 APU 小区右边找 INT LT，下一排是旅客标志开关。'),
      detail:air('apukeys',[58,33,28,37],'上排倒数第二个是 DOME，下排第一个是 SEAT BELTS。先调顶灯，再选安全带标志。'),
      result:air('labels',[40,40,8,5],'上屏左下方出现绿色 SEAT BELTS。座舱亮度变化另看顶灯。')
    }]
  ],
  prepare:[
    ['park-brk',{
      area:air('center',[42,22,17,62],'沿中央台从双推力杆向后看，在方向舵配平窗后面找 PARK BRK。'),
      detail:air('brake',[44,45,18,20],'先核实驻车手柄位于 ON，再分别点读两根推力杆是否都在 IDLE。'),
      result:air('dashboard',[52,39,7,3],'上屏右下角应有 PARK BRK。两根推力杆仍要逐一核实。')
    }],
    ['adirs',{
      area:air('head',[20,2,16,17],'抬头看顶板左上角 ADIRS，注意旋钮的编号顺序。'),
      detail:air('irOff',[32,8,28,33],'起点三只均在 OFF。从左到右将 IR 1、IR 3 和 IR 2 分别选到 NAV。'),
      result:air('head',[21,9,14,10],'核对三条白色指针都朝上对准 NAV。这里只显示选择位置，未演示对准过程。')
    }],
    ['efb',{
      area:air('left',[39,7,30,35],'核实 APU 供能后，转向机长左窗旁的机载平板。'),
      detail:air('ground',[36,29,40,45],'在 GROUND 页核对门位和地勤。本题撤走 GPU 后读 DISCONNECTED，门位为 CLOSED。'),
      result:air('door',[44,26,12,41],'中央下屏选 DOOR/OXY，沿机身两侧看绿色门框，再与平板门位对照。')
    }],
    ['ecam',{
      area:air('center',[45,20,10,8],'在两台 MCDU 之间找 ECAM 页键，先核对顶板泵与灯光。'),
      detail:air('ecam',[33,41,33,16],'按顺序找第一排的 ELEC、BLEED 和 FUEL。每选一页都要回到下屏读数。'),
      result:air('fuelcheck',[40,54,19,27],'最后一页看 FUEL 的四个绿色泵符号和 FOB 6200 kg。前两页分别核对 APU GEN 和 35 PSI。')
    }]
  ],
  start:[
    ['eng-mode',{
      area:air('center',[45,51,9,10],'看中央台，双推力杆后方两只 ENG MASTER 中间偏下是模式旋钮。'),
      detail:air('start',[43,40,18,18],'图中指针朝上指向 NORM。按题目转向右边的 IGN/START。'),
      result:air('ignition',[52,43,7,4],'上屏右下方出现 IGNITION。此时两台发动机还没开始带转。')
    }],
    ['eng-2',{
      area:air('center',[49,51,5,8],'回到模式旋钮右上方，找右边的 ENG 2 MASTER。'),
      detail:air('ign',[54,23,13,20],'确认 IGN/START 和供气后，选右侧 ENG 2。先观察上屏右列 N2 带转。'),
      result:air('first',[48,16,11,20],'上屏右列出现 AVAIL。此时 EGT 429°C、N2 68.3%、FF 320 kg/h，左发还未启动。')
    }],
    ['eng-1',{
      area:air('center',[44,50,6,8],'回到双推力杆后方，找左边的 ENG 1 MASTER。'),
      detail:air('right',[35,17,32,24],'图中右侧已选，左侧仍在 OFF。右发稳定后，再选左侧 ENG 1。'),
      result:air('engines',[41,22,17,14],'AVAIL 消退后比较两侧。左列 FF 310、右列 320 kg/h，再向下看 ENG 页的两侧滑油压力。')
    }]
  ],
  after:[
    ['generators',{
      area:air('center',[44,51,10,10],'双发稳定后，回到两只 ENG MASTER 中间的模式旋钮。'),
      detail:air('running',[43,40,18,18],'从 IGN/START 转回 NORM。依题退出辅助引气、APU 和黄电泵。'),
      result:air('generator',[36,41,26,31],'ELEC 页核对 GEN 1 连到 AC 1、GEN 2 连到 AC 2。再查 BLEED 和 HYD。')
    }],
    ['speed-brake',{
      area:air('center',[39,57,19,17],'沿推力杆向后看，左侧是减速板手柄，右侧是襟翼手柄。'),
      detail:air('pitch',[30,1,40,31],'左边提起 SPEED BRAKE 预位，右边将 FLAPS 选到 1。图中是选择后的位置。'),
      result:air('config',[40,35,19,11],'上屏左下读 GND SPLRS ARMED，再看右上方的襟翼指示 1+F。')
    }],
    ['trim',{
      area:air('trim',[29,30,11,43],'找左推力杆旁的配平轮。课堂示例调到 UP 1，轮边白色指针与 1 对齐。'),
      detail:air('pitch',[41,21,16,19],'向后找 RUD TRIM。按数字窗下方的 RESET，核对窗口回到 0.0。'),
      result:air('statuspage',[45,26,10,23],'再按 ECAM 的 STS。下屏打开 STATUS 页，示例中央为绿色 NORMAL。')
    }]
  ],
  init:[
    ['efb',{
      area:air('left',[39,7,30,35],'转向机长左窗，找侧杆上方的机载平板。'),
      detail:air('efb',[25,29,51,22],'在 DASHBOARD 的 FLIGHT DETAILS 里找起讫机场。A 组为 XXAA 至 XXBB。'),
      result:air('efb',[58,30,14,20],'A 组右边两行分别是航班号 SK241 和 QNH 1013。输入前先记下本题数据。')
    }],
    ['mcdu-status',{
      area:air('center',[33,8,11,20],'低头找推力杆左前方的 MCDU，先读屏幕上方页名。'),
      detail:air('status',[40,19,16,11],'A/C STATUS 页看 ACTIVE NAV DATA BASE。A 组为 SIM 01，下一行是备用库。'),
      result:air('route',[13,65,10,5],'抬头看机长 PFD 右下角。这里的 QNH 1013 要和任务单核对。')
    }],
    ['init',{
      area:air('status',[48.8,42.5,4.5,5.8],'在左 MCDU 屏幕下面找第一排 INIT 键。按下后先核对 FROM/TO。'),
      detail:air('preflight',[40,37,6,4],'键入航班号，先在底行查错。这里的 SK241 仍是暂存字符，上方 FLT NBR 还是空格。'),
      result:air('init',[36,24,12,6],'用左侧第三键 L3 写入。A 组的 FLT NBR 下应有 SK241，底行清空。')
    }]
  ],
  plan:[
    ['f-pln',{
      area:air('center',[33,9,11,19],'向下看左 MCDU，页面键在屏幕和字母键之间。'),
      detail:air('init',[37,44,5,6],'按第二排最左的 F-PLN。依次用 L1 选出发地和离场，再按对应行键预选。'),
      result:air('temp',[40,17,21,27],'DEPARTURES 页上方的 RIVER2 为黄色，底部有 *ERASE 和 INSERT*。此时只看预览。')
    }],
    ['lsk',{
      area:air('temp',[35,18,6,21],'沿屏幕左边的按键向下数，找到第六个行选键。'),
      detail:air('temp',[35,34,12,6],'按黄色 *ERASE 对应的 L6，撤销整次修改。'),
      result:air('erased',[40,19,20,13],'F-PLN 恢复原计划。A 组仍是绿色 CEDAR1，ND 的有效目标仍应是 CEDAR。')
    }],
    ['nd',{
      area:air('temp',[53,23,12,22],'按任务单重选离场。确认临时页后，找 MCDU 右侧最下面的行选键。'),
      detail:air('temp',[53,38,12,6],'按 INSERT* 对应的 R6。先在生效的 F-PLN 核对 SID，A 组应是 RIVER2。'),
      result:air('route',[46,20,21,39],'再看机长 ND。A 组右上角目标为 RIVER，图中绿色实线经过同名航点。')
    }]
  ],
  radio:[
    ['rmp',{
      area:air('center',[31,26,12,13],'找左 MCDU 后方的 RMP，面板上方有两个频率窗。'),
      detail:air('radio',[41,52,11,9],'选任务指定的电台。A 组看 VHF1 按钮上方的绿灯。'),
      result:air('radio',[43,45,28,11],'换频前先认两窗。这里左窗 ACTIVE 为 122.800，右窗 STBY/CRS 为 124.000。')
    }],
    ['rmp',{
      area:air('center',[36,28,6,8],'仍在左 RMP，找右窗下方的双层调频旋钮。'),
      detail:air('radio',[54,46,17,23],'外圈调整数，内圈调小数。右窗核对好待用频率后，按两窗之间的双箭头。'),
      result:air('tuned',[43,45,28,11],'交换后再读左窗。A 组 VHF1 现用 125.025，原来的 122.800 移到右窗。')
    }]
  ],
  code:[
    ['xpdr',{
      area:air('center',[55,54,11,11],'在中央台右侧找应答机。ATC 数字键和四位码窗在襟翼手柄前方。'),
      detail:air('xpdr',[27,44,16,27],'先按键盘右下 CLR 清旧码，再逐位输入。A 组从 0 开始，键盘下排中间就是 0。'),
      result:air('xcode',[42,44,16,13],'四位输完，A 组码窗读作 0426，第一位的零要保留。此时还要单独选模式。')
    }],
    ['xpdr',{
      area:air('center',[55,54,10,9],'回到应答机左上角，分清 ATC 模式旋钮和右下角的 TCAS。'),
      detail:air('xcode',[19,39,10,13],'看 STBY、AUTO、ON 三个标记。A 组把指针从 STBY 转到 AUTO。'),
      result:air('answer',[19,39,39,18],'左上指针对准 AUTO，右侧码窗仍是 0426。B 组按自己的任务单核对。')
    }]
  ],
  heading:[
    ['hdg',{
      area:air('armedfront',[73,6,8,15],'沿风挡下缘找 FCU，从左数第二只大旋钮是航向旋钮。'),
      detail:air('course',[45,33,10,25],'A 组旋到 242°。拉出选 HDG，推入请求 NAV，再看机长主屏顶端。'),
      result:air('armcourse',[48,20,9,12],'FMA 第三列，上行绿色 HDG 仍在引导航向，下行蓝色 NAV 等待交汇。')
    }],
    ['fma',{
      area:air('armedfront',[12,32,19,6],'机长 PFD 姿态球上方的一排小格就是 FMA。横向引导在第三列。'),
      detail:air('armcourse',[48,20,9,12],'先读第三列上下两行，确认 HDG 生效、NAV 预位，再播放仪表。'),
      result:air('pfd',[48,20,9,12],'交汇后，第三列的 NAV 移到上行并变绿，下方预位行空了。')
    }]
  ],
  profile:[
    ['alt',{
      area:air('seat',[77,26,5,13],'在 FCU 中部的 AP 按钮右边找高度窗，下面是 ALT 旋钮。'),
      detail:air('glareshield',[65,33,11,25],'看 100 / 1000 步进环。A 组从图中的 08000 转到 08200，再拉出 ALT。'),
      result:air('climb',[39,20,11,12],'第二列上行是 OP CLB，下行蓝色 ALT 预位。A 组此时还在向 8200 ft 爬升。')
    }],
    ['fma',{
      area:air('managedfront',[12,32,10,6],'推入 ALT 后回看机长主屏顶端，先找左边两列。'),
      detail:air('climb',[31,20,19,12],'对照推入前的读数。第一列 THR CLB，第二列 OP CLB。'),
      result:air('managed',[31,20,19,12],'推入后，目标仍是 8200 ft。第一列 THR CLB，第二列改为 CLB，下行仍有蓝色 ALT。')
    }],
    ['fma',{
      area:air('capturefront',[16,32,6,6],'播放仪表时盯住 FMA 第二列，再到主屏右侧看当前高度。'),
      detail:air('capture',[39,20,27,36],'A 组在 8150 ft 可见 ALT*。星号表示正在截获，继续播放到星号消失。'),
      result:air('hold',[39,20,27,36],'第二列只剩 ALT。再核对右侧高度带中间的读数，A 组已保持在 8200 ft。')
    }]
  ],
  level:[
    ['reference',{
      area:air('front',[79,7,7,10],'在 FCU 正中找 AP 按钮上方的参考系切换键。'),
      detail:air('reference',[56,37,9,12],'图中是 TRK 和 FPA。按下两组文字中间的小圆键切换。'),
      result:air('glareshield',[56,37,9,5],'窗口中央改为 HDG 和 V/S。现在看垂直速度，单位是 ft/min。')
    }],
    ['vs',{
      area:air('seat',[81,26,6,13],'FCU 最右端是 V/S。按题目转到目标值，拉出旋钮。'),
      detail:air('vsp',[39,20,11,10],'A 组第二列读作 V/S +0200。再推入刚才的 V/S 旋钮请求调平。'),
      result:air('level',[39,20,11,10],'第二列仍是 V/S，后面的目标变成 +0000。')
    }]
  ],
  speed:[
    ['speed',{
      area:air('mct',[31,20,38,17],'先读主屏顶端的 MAN MCT 和蓝色 A/THR。左侧速度带上方的品红色 250 是管理目标。'),
      detail:air('selected',[35,33,10,25],'找 FCU 最左端的 SPD。A 组转到 250，拉出旋钮，看过速度带再推入交回管理。'),
      result:air('speed',[31,31,8,12],'左侧速度带上方的 250 是青色，表示已选择。推回管理后，同一处应变为品红色。')
    }],
    ['athr',{
      area:air('mct',[60,20,9,12],'看主屏 FMA 右下角。推力杆在 MCT 时，蓝色 A/THR 表示预位。'),
      detail:air('leverMct',[39,11,22,45],'回到中央台，找两只配平轮之间的推力杆。将双杆从 MCT 收到 CL，网页里两杆联动。'),
      result:air('pfd',[31,20,38,12],'收至 CL 后，左列变为 SPEED，右下角 A/THR 转为白色，自动推力已工作。')
    }]
  ],
  handover:[
    ['ap',{
      area:air('manualfront',[26,32,5,6],'先看机长主屏顶端，FMA 右列只有 1 FD 2。再到 FCU 中间找三个按钮。'),
      detail:air('manualfcu',[55,48,12,17],'图中尚未接通。按题目在上排选 AP1 或 AP2，再按下排的 A/THR。'),
      result:air('pfd',[60,20,9,12],'从上往下读最右列。A 组为 AP1、1 FD 2 和白色 A/THR。')
    }],
    ['sidestick',{
      area:air('left',[43,57,15,30],'机长左窗下面，找机载平板下方的侧杆。'),
      detail:air('stick',[43,35,9,13],'按侧杆头部的红钮，退出自动驾驶。'),
      result:air('hand',[60,20,9,12],'最右列上方的 AP 编号消失。中间仍有 1 FD 2，下方仍有白色 A/THR。')
    }],
    ['thrust',{
      area:air('flight',[20,66,11,14],'先找好机长 EFIS 左下方的 FD。退出自动推力后才按它关闭机长侧指引。'),
      detail:air('levers',[42,30,6,10],'到中央台按左推力杆外侧红钮，退出自动推力。再按机长 EFIS 的 FD。'),
      result:air('disc',[60,20,9,12],'AP 和 A/THR 都消失了。右列仅剩 - FD 2，表示右侧指引保留。')
    }]
  ],
  parking:[
    ['park-brk',{
      area:air('center',[40,56,20,29],'回到停机位样例，找中央台后部的驻车、减速板和襟翼手柄。'),
      detail:air('brake',[31,1,40,66],'驻车保持 ON。核对左手柄已解除预位、右手柄已收回，再按本题建立 APU 供能条件。'),
      result:air('parked',[51,39,8,6],'上屏右下角有 PARK BRK 和 APU BLEED。此时双发还在工作，另查 APU GEN 的选择。')
    }],
    ['eng-1',{
      area:air('trim',[33,82,18,14],'看双推力杆后方。图中两侧 ENG MASTER 都在 ON，依游戏检查单关闭。'),
      detail:air('down',[42,30,15,7],'刚关车时两列 FF 都是 0，但 N2 还有 33.0%。继续观察两列转速。'),
      result:air('idle',[41,16,17,20],'FF 先归零，继续等转速回落。停转示例中，左、右两列 N1 和 N2 都已回到 0.0。')
    }],
    ['sd',{
      area:air('seat',[60,41,14,39],'看正中的上下两块屏。上屏查停转和驻车，下屏查保留的供能。'),
      detail:air('idle',[40,30,19,16],'上屏两侧 FF 都为 0，右下方仍有 PARK BRK 和 APU BLEED。'),
      result:air('idle',[41,63,18,19],'短停时看下屏 ELEC。两条绿线都来自 APU GEN，再到 BLEED 页核对气源。')
    }]
  ],
  secure:[
    ['adirs',{
      area:air('idle',[38,12,23,74],'先在上屏核实双发已停，在下屏 ELEC 核对 APU 供电，趁显示仍亮时完成读数。'),
      detail:air('head',[20,3,15,16],'保持驻车，抬头看顶板左上角。三只 IR 从 NAV 退到 OFF，灯和标志另查。'),
      result:air('irOff',[32,23,28,18],'从左到右，IR 1、IR 3、IR 2 的三条指针都朝左上方的 OFF。')
    }],
    ['bat-2',{
      area:air('head',[43,42,13,15],'在 ELEC 区定位两只 BAT 和下排 EXT PWR。依题先退出辅助引气和辅助动力。'),
      detail:air('dark',[42,28,24,43],'退出两电瓶，核对两处白色 OFF。右下方 EXT PWR 没有 ON 或 AVAIL。'),
      result:air('coldpanel',[11,29,70,51],'核对主屏与中央两屏已暗，驻车仍保持。停转和供电交接要以断电前的读数为准。')
    }]
  ]
}
