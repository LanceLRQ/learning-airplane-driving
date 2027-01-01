import { examHash } from '../taskBookmark'
import { communicationChapters, diagnosticGroups, diagnosticHash, turnaroundHash, type DiagnosticId } from '../courseRoutes'
import type { groundFlow } from '../turnaround'
import { startChecks, type Instruction } from './course'
import { stepNumber } from './sharing'

type Stage=typeof groundFlow[number]['id']
type Communication=keyof typeof communicationChapters
export type WorkshopTarget='workshop'|typeof communicationChapters[Communication]['chapter']|`workshop/${DiagnosticId}`|`workshop/turnaround/${Stage}`
type Step=Instruction & {mark:string;check:string}
type Guide={action:string;observe:string;compact:string;checklist:string;replace?:string;steps:Step[]}
type Segment=Guide & {id:Stage|DiagnosticId|Communication;title:string;target:Exclude<WorkshopTarget,'workshop'>}
type Card={id:DiagnosticId|'turnaround'|Communication;title:string;origin:string;segments:Segment[]}

const readPower:Step={
  spot:'eisStrip',photos:{eisStrip:'c172-volts'},mark:'VOLTS',title:'读回母线电压',position:'右屏地图左边的发动机栏下部。',
  action:'若启动资料页要求确认，读完后按右下 ENT。看到地图再读 VOLTS 的 M、E 两列。',
  why:'屏幕得电后还要自检。电压能说明主母线和必要母线是否有供电。',
  feedback:'两屏就绪，在右屏读出有效电压。停机用电时，主电池电流可能为负。',
  check:'有横线或红叉就暂停。若显示的是飞行姿态而非地图，先查 DISPLAY BACKUP 备份显示。'
}

const frequency='120.825 MHz 是课堂示例。先查本局 Channel Spacing（25 或 8.33 kHz），再查可用的天气频率。'
const listen:Step={
  spot:'monitor2',mark:'COM 2 / MIC 1',title:'加听第二台',position:'两屏之间的音频板，第二排右键 COM 2。左键是 MIC 2。',
  action:'保留 MIC 1 发话。COM 2 没亮才按一下。松开发话键 PTT，选中各行检查 VOL 音量。',
  why:'RX 表示收到信号，监听灯和音量决定能否听到。MIC 另选发话台。',
  feedback:'COM 2 灯亮，两台音量都高于零。再读下排左侧现用频率，接收时对照 RX 与播报。',
  check:'有 RX 却无声，检查监听、机内 VOL 和游戏音量。没有 RX 就核对频率与覆盖。静音可看灯及可用字幕。'
}
const selectCom2='先看青框。只有在上排时才按一次 COM 小旋钮，已在下排就不要再按。'
const swap:Step={
  spot:'com2Swap',mark:'COM ↔',title:'交换现用与待用',position:'两屏右上角的 COM 区，右框双层旋钮上方有双箭头键。',
  action:selectCom2+'确认下排右栏是目标频率后，短按一次 ↔。目标已在左栏就跳过交换。',
  why:'按小旋钮会切换调谐行。交换键只交换青框所在行的两栏。',
  feedback:'下排左侧变为目标频率，右侧变为原现用。上排 COM1 两栏不变。',
  check:'交换错行先在原行换回。若显示 VOL，等频率重现再核对，别反复按。'
}
const readRoute:Step={
  spot:'navMode',mark:'NAV / GPS / AP',title:'选导航模式并复读',position:'找装有 AP 键组的屏框，在 HDG 下方找 NAV，避开左上调台旋钮。',
  action:'确认来源为 GPS、航段有效，仍是 HDG 且没有预位时按 NAV。在左屏上方依次看左栏和中央。',
  why:'HDG 跟随航向游标。NAV 选择按当前来源跟踪，白字仅表示等待截获。',
  feedback:'罗盘来源仍为 GPS。左栏绿色 GPS 表示已跟随，中央绿色 AP 才说明自动驾驶仍接通。',
  check:'若仍是绿 HDG 和白 GPS，检查偏差与截获条件。中央空白时可能只有飞行指引。条件不符先暂停游戏复查。'
}
const routeReplace='用本局有效的活动航段替换 SIMA → SIMC。只在游戏中已接通 AP、接近航线的稳定巡航情景练。'
function altitude(up:boolean):Guide {
  const rate=up?'+300':'−300'
  return {
    action:up?'从 3800 ft 看青色预选 4000 ft。先读 PIT 与 ALTS，再选 VS，调到 +300 FPM。':
      '先比较青色预选 4000 ft 与 ALT 保持的 4200 ft。选 VS，调到 −300 FPM。',
    observe:'截获前读回预选、绿色 VS '+rate+' FPM、白色 ALTS，再看中央绿色 AP。',
    compact:up?'核对 ALT SEL 高于当前，读 PIT 和白色 ALTS · 选 VS，用 NOSE + 调正值 · 截获前看绿色 VS、绿色 AP，留意空速与动力':
      '核对 ALT SEL 低于当前，读 ALT 保持高度 · 选 VS，用 NOSE − 调负值 · 截获前看绿色 VS、白色 ALTS 和绿色 AP，留意空速与动力',
    checklist:up?'ALT SEL 高于当前 · 截获前 VS 为正，ALTS 白，AP 绿 · 核对空速与动力':
      'ALT SEL 低于当前 · 截获前 VS 为负，ALTS 白，AP 绿 · 核对空速与动力',
    replace:'只在游戏中 AP 已接通的稳定巡航情景练。按本局高度选一个稍'+(up?'高':'低')+'的目标，示例值只作对照。',
    steps:[
      {spot:'height',mark:'ALT SEL',title:'比较预选与当前高度',position:'左屏右侧高度带，青字在上，白字在中间。左下角 ALT 是预选旋钮。',
        action:'读两个高度，再看左屏顶部右侧纵向模式。'+(up?'找绿色 PIT 和白色 ALTS。':'找绿色 ALT 和旁边的保持高度。'),
        why:up?'PIT 保持俯仰，ALTS 预位只准备截获。':'ALT 保持原高度。只转旋钮不会改变保持参考。',
        feedback:up?'当前约 3800 ft，预选 4000 ft，仍在 PIT。':'预选 4000 ft，ALT 仍保持 4200 ft。',
        check:'若青字和白字相同，先换有高度差的样例。按 ALT 键会选高度保持。'},
      {spot:'vsMode',mark:'VS / NOSE '+(up?'+':'−'),title:'设置垂直速度',position:'屏框 APR 下方是 VS，下一排是 NOSE 加减键。',
        action:'在有 AP 键组的屏框按 VS，回左屏读 FPM 参考。用 NOSE '+(up?'+（UP）调高':'−（DN）调低')+'到 '+rate+' FPM。留意空速和动力。',
        why:'VS 按每分钟英尺数给出垂直指令。油门仍需手动管理。',
        feedback:'读青色目标、绿色 VS '+rate+' FPM 和白色 ALTS，复核中央 AP。看高度趋势是否'+(up?'向上。':'向下。'),
        check:'方向反了就核对模式和单位。NOSE UP/DN 在 FLC 调空速参考（KT），先按一次读变化，再决定方向。已进入绿色 ALTS 或 ALT，回到原空中样例重看截获前的 VS，别把保持当作爬降。'}
    ]
  }
}

const short:Record<DiagnosticId,Guide>={
  'mfd-a':{
    action:'停机位，左屏亮、右屏全黑。先查红色主电源，再查白色航电开关。只接通缺的 BUS 2。',
    observe:'右屏自检后进入地图，在左下读出 VOLTS。红叉或横线就暂停。',
    compact:'停机位，MFD 全黑 · 确认 BAT、BUS 1 已开，只接通缺的 BUS 2 · 自检后在地图左侧读 VOLTS 两列，红叉或横线就停',
    checklist:'停机位 MFD 全黑 · BAT、BUS 1 已开，BUS 2 补开 · 地图 VOLTS 两列可读，异常就停',steps:[
      {spot:'battery',photos:{battery:'c172-bus2-off'},mark:'MASTER / BAT',title:'先确认主电源',position:'左屏左下方，红色双联开关右片。',
        action:'确认发动机已停，BAT 和白色 BUS 1 已开，右屏连自检字样都没有。',
        why:'左屏也可由备用电池供电，左亮不能证明主电源已接。',
        feedback:'右片 BAT 在 ON，右屏纯黑。',check:'BAT 未开先回冷舱通电段。若已有自检字样，改查 B 组。'},
      {spot:'avionics',photos:{avionics:'c172-bus2-off'},mark:'AVIONICS / BUS 2',title:'恢复右屏供电',position:'红色 MASTER 右侧，白色双联开关右片。',
        action:'读 BUS 2 的档位。从 OFF 拨到 ON。',why:'本网页第二路航电给右屏、COM2、音频板和选装 AP 供电。',
        feedback:'右屏出现开机或自检画面。',check:'仍黑就复核上游电源、亮度与机型配置。已开不用反复断电。'},readPower]
  },
  'mfd-b':{
    action:'停机位，先辨认右屏中央是否已有 SYSTEM SELF TEST，再看 BUS 2。保持供电。',
    observe:'自检结束后看地图左边的 VOLTS。单看亮屏还不能读表。红叉或横线就暂停。',
    compact:'停机位，MFD 已有 SYSTEM SELF TEST · 保持 BUS 2 供电，等自检结束 · 进入地图读 VOLTS 两列，红叉或横线就停',
    checklist:'停机位 MFD 自检中 · BUS 2 保持 ON · 地图 VOLTS 两列可读，异常就停',steps:[
      {spot:'two',photos:{two:'c172-self'},mark:'MFD',title:'辨认自检画面',position:'右侧多功能显示器的中央。',
        action:'开机时先找 SYSTEM SELF TEST 或本局启动提示。',why:'出现启动文字说明右屏已经得电。',
        feedback:'课堂先显示自检文字，仪表还没就绪。',check:'若全黑先查 A 组。错过初态，下次启动时再看，不用断电重试。'},
      {spot:'avionics',photos:{avionics:'c172-bus2-on'},mark:'AVIONICS / BUS 2',title:'保持供电',position:'主电源旁的白色双联开关右片。',
        action:'核对 BUS 2 仍在 ON，等自检完成。',why:'切断这一路会中止启动。',
        feedback:'右屏进入资料页或地图。',check:'若停在资料页，先读页面上的确认提示。'},readPower]
  },
  'com2-a':{
    action:'双屏就绪，COM 2 监听灯已亮。目标 120.825 在下排右栏。青框已在下排，直接短按 COM ↔。',
    compact:'双屏就绪，COM 2 监听灯已亮 · 青框在下排、目标在右才短按 COM ↔ · 核对左栏现用、接收时的 RX 和 VOL，保留 MIC 1',
    checklist:'双屏就绪，COM 2 灯亮 · 青框下排、目标在右才换频 · 左栏现用，RX、VOL 已核，MIC 1 保留',
    observe:'读下排左栏现用、COM 2 灯和接收时的 RX。保留 MIC 1。',replace:frequency,steps:[
      {spot:'com2Swap',mark:'COM2',title:'分清下排两栏',position:'屏幕右上角，COM1 在上，COM2 在下。',
        action:'读下排右侧待用，再看两屏间第二排右键 COM 2 的灯。',why:'开着监听也听不到待用频率。',
        feedback:'示例左侧仍为 123.450，右侧 120.825，监听灯亮。',check:'目标已在左侧却没开监听，改查 B 组。'},swap,listen]
  },
  'com2-b':{
    action:'双屏就绪，目标 120.825 已在下排左栏。先查 COM 2 监听灯，灯灭才按。',
    compact:'双屏就绪，目标已在下排左栏，不换频 · COM 2 监听灯灭才按，核对 VOL 和接收时的 RX · 保留 MIC 1 发话',
    checklist:'COM2 已现用，不换频 · COM 2 灯亮，VOL 非零，接收时有 RX · 保留 MIC 1',
    observe:'复读 COM2 现用与亮起的监听灯，保留 MIC 1。RX 只代表收到信号。',replace:frequency,steps:[
      {spot:'com2',mark:'COM2 / RX',title:'确认已经现用',position:'屏幕右上角下排左栏及旁边的 RX。',
        action:'读出现用频率，再找音频板第二排右键的灯，不要交换。',
        why:'频率正确时，仍可能没有把声音送入耳机。',feedback:'示例现用已是 120.825，COM 2 灯灭，即使有 RX 也可能无声。',
        check:'若目标还在待用，先查 A 组。'},listen]
  },
  'route-a':{
    action:'核对活动航段。若罗盘显示 VOR1，先用 CDI 选 GPS。仍是 HDG 且未预位才按 NAV。',
    compact:'确认航段有效 · 罗盘 VOR1 时用 CDI 改选 GPS · 仍为 HDG 且未预位才按 NAV · 左栏 GPS 由白转绿，核对中央绿色 AP',
    checklist:'有效航段 · CDI 选 GPS · 仍为 HDG 且 GPS 未预位才按 NAV · 左栏 GPS 绿，中央 AP 绿',
    observe:'读回罗盘 GPS、左栏绿色 GPS 与中央绿色 AP。',replace:routeReplace,steps:[
      {spot:'cdi',mark:'CDI',title:'改正导航源',position:'左屏顶栏看航段，下半部罗盘旁看来源。CDI 在首页下沿。',
        action:'读 SIMA → SIMC、VOR1 和绿色 HDG。按 CDI 循环到 GPS 即停。',
        why:'计划已有航段时，罗盘仍可能取用无线电导航台。',feedback:'罗盘旁变为品红 GPS，顶栏航段不变。',
        check:'若无活动段，按 FPL 核对品红箭头和两端。若已选 GPS，改查 B 组。'},readRoute]
  },
  'route-b':{
    action:'核对活动航段、罗盘 GPS 和绿色 HDG。保留导航源，未预位才按 NAV。',
    compact:'核对活动航段，罗盘已选 GPS，保持来源 · 仍为 HDG 且未预位才按 NAV · 白色 GPS 等待，绿色 GPS 跟随，核对绿色 AP',
    checklist:'航段有效，GPS 来源不变 · 仍为 HDG 且 GPS 未预位才按 NAV · GPS 白为等待，绿为跟随，AP 绿',
    observe:'白色 GPS 仍在等。复读绿色 GPS、中央绿色 AP 和罗盘来源。',replace:routeReplace,steps:[
      {spot:'hsi',mark:'GPS / HDG',title:'对照来源与模式',position:'看左屏顶栏和下方罗盘，再看顶部左侧横向模式。',
        action:'核对 SIMA → SIMC、罗盘 GPS 与绿色 HDG。',why:'已选 GPS 仅说明导航数据的来源，HDG 仍按航向飞。',
        feedback:'活动航段有效，来源正确，横向还没有跟随 GPS。',check:'若来源为 VOR1，先查 A 组。已见白色 GPS 时先观察，别重复按 NAV。'},readRoute]
  },
  'altitude-a':altitude(true),'altitude-b':altitude(false)
}

const setupReplace='天气台 120.825 MHz、气压 29.96 inHg、机场 SIMB 都换成本局值，核对单位。'
const ground:(Guide & {id:Stage;title:string})[]=[
  {id:'cold',title:'冷舱检查',
    action:'选常温低海拔停机位，冷机、无外电。锁驻车，选 BOTH，推入小红钮，拉出大红柄。',
    observe:'飞机停稳，螺旋桨静止。点火、主备电源、电泵和两路航电都关。未停稳不要启动。',
    compact:'冷机无外电，锁 PARK BRAKE，未停稳勿启动 · 选 BOTH，推入断油阀，MIXTURE 拉到底，油门略开 · 点火、主备电源、电泵和航电均关',
    checklist:'冷机无外电，PARK BRAKE 锁定 · BOTH，断油阀开，MIXTURE 切断 · 点火、电源、电泵和航电均关',steps:[
      {spot:'cold',mark:'C172 / G1000',title:'从普通停机位入座',position:'自由飞行的选机页和机场停机位。',
        action:'选默认轮式双屏版，确认两箱有油。按游戏提示绕机、移除固定物和保护罩，入座后解除操纵锁。',
        why:'跑道起点或自动启动可能已代做冷舱操作。',feedback:'两屏熄灭，发动机停转。',
        check:'若已启动，核对起点和辅助设置。热机、高原或改装机请停用本卡。'},
      {spot:'brake',mark:'PARK BRAKE',title:'锁住停车刹车',position:'左座脚蹬上方的黑色手柄。',
        action:'按住脚刹，按本局提示拉出并锁住手柄，再松脚刹。',why:'启动后螺旋桨会产生推力。',
        feedback:'驻车处于锁定位，飞机不移动。',check:'若又释放，到控制设置检查刹车轴和重复绑定，未停稳不要启动。'},
      {spot:'selector',mark:'FUEL SELECTOR',title:'选两侧油箱',position:'座椅之间地板上的白色手柄。',
        action:'转到中间的 BOTH。',why:'选择供油来自哪些油箱。',feedback:'白柄对准 BOTH。',
        check:'认准地板上的 LEFT、BOTH、RIGHT。点火钥匙也有 BOTH。'},
      {spot:'shutoff',mark:'FUEL SHUTOFF',title:'打开燃油通路',position:'白色选油器上方的小红钮。',
        action:'把小红钮推到底。',why:'断油阀关着时，选好油箱也无法持续供油。',
        feedback:'小红钮推入，油路打开。',check:'别动仪表板上与黑油门并排的大红柄。'},
      {spot:'mix',mark:'MIXTURE / THROTTLE',title:'分清红黑两柄',position:'面板下沿，左黑右红。',
        action:'把红色混合比拉到底。黑油门先拉到底，再略推入一点。',why:'预注前先切断混合比，给冷启动留小油门。',
        feedback:'大红柄在 IDLE CUTOFF，黑柄略开。',check:'若杆位自己变动，先查自动混合比和外设轴。'},
      {spot:'battery',mark:'MASTER / STBY BATT',title:'检查点火与电源',position:'仪表板左下角点火钥匙，往上找红色双联开关和备用电池拨杆。',
        action:'确认钥匙 OFF，MASTER 的 ALT、BAT 均关，STBY BATT 在中间 OFF。',why:'先确认断电起点，才能单独检查备用电源。',
        feedback:'钥匙在最左，电源都关。',check:'有屏幕还亮就查外电和备用电池。'},
      {spot:'avionics',mark:'AVIONICS / FUEL PUMP',title:'卸下用电负载',position:'红色主开关右边是白色航电开关，再往右看上下两排开关。',
        action:'关 BUS 1 和 BUS 2，确认下排左端电泵关闭。检查灯光、加温均关。',why:'航电等到启动后供电正常再接。',
        feedback:'两片白开关和电泵都在 OFF。',check:'若看不全，向下移动座舱视角，按游戏悬停名称逐个查。'}
    ]},
  {id:'start',title:'启动',
    action:'先通读，备好两路输入。测试备用电池、通电，冷机开泵推富。流量稳定就拉回切断、关泵，无流量也拉回关泵并停。桨前净空再转 START，点火即松手并推富。',
    observe:'钥匙回 BOTH，RPM 持续，立即看 OIL PRES 升入绿区。异常或看不清就停。',
    compact:'冷机测试备用电池后通电 · 开泵推富 · '+startChecks,
    checklist:'冷机通电，开泵推富 · '+startChecks,steps:[
      {spot:'standby',mark:'STBY BATT',title:'测试备用电池',position:'红色 MASTER 正上方拨杆，旁边有圆形测试灯。',
        action:'主电源仍关。按本局提示保持 TEST，看灯后松开，再拨 ARM。',why:'网页绿灯只反映 TEST 档位。游戏按本局检查单观察测试结果，ARM 让备用电源待命。',
        feedback:'测试时绿灯亮，ARM 后左屏启动。',check:'灯不亮或左屏无响应先停下，核对拨杆档位和本局检查单。'},
      {spot:'reserve',mark:'VOLTS / AMPS',title:'确认备用供电',position:'左屏左下角，电压看 E，电流看 S。',
        action:'等自检结束，读必要母线电压和备用电池电流。',why:'主电源尚未接入，备用电池单独带负载。',
        feedback:'E 有电压，S 显示放电。',check:'若读数无效，检查 ARM。红叉和横线不能当零。'},
      {spot:'battery',mark:'MASTER / BCN',title:'接主电源与信标灯',position:'红色主开关右片 BAT、左片 ALT。灯光排最左是 BCN。',
        action:'确认桨前净空，接通 BAT 和 ALT，开 BCN。保持两路航电关闭，核对两箱有油。',
        why:'主电池给电泵和起动机供电，防撞灯提醒周围即将启动。',feedback:'主母线 M 有电压，RPM 显示有效的零。',
        check:'若主母线无电或桨前有障碍，先停下。'},
      {spot:'pump',mark:'FUEL PUMP / MIXTURE',title:'给冷机预注',position:'灯光下排左端电泵，面板下沿右侧大红柄。',
        action:'检查黑油门略开。确认冷机后开泵，红柄向里推到全富，随即看流量。',why:'电泵在发动机停转时建立燃油流量。',
        feedback:'FUEL PUMP 在 ON，左屏 FFLOW 上升。',check:'看不到流量也先拉回切断、关泵，复核油路和主电源，勿反复预注。'},
      {spot:'flow',mark:'FFLOW',title:'流量稳定就结束预注',position:'左屏转速表下方，单位 GPH。',
        action:'流量一稳定就把红柄拉到底，关电泵。再查桨前净空。',why:'结束短时预注，避免持续供油。',
        feedback:'大红柄已拉出，泵关，RPM 仍为零。',check:'若红柄自动回位，先检查混合比辅助。'},
      {spot:'pair',mark:'START / BOTH / MIXTURE',title:'点火后立即接上供油',position:'钥匙在面板左下角，混合比是黑油门右侧大红柄。',
        action:'先安排两只手的按键或外设。钥匙顺时针转到 START，看到点火时 RPM 明显跃升就松手，同时平顺推富红柄。',
        why:'起动机只负责带转，点火后发动机要持续得到燃油。',feedback:'钥匙回 BOTH，转速跃升后仍维持。',
        check:'只带转、没点着也要松手并停下。若松手回零，查供油、钥匙回位和混合比绑定。'},
      {spot:'oil',mark:'RPM / OIL PRES',title:'当场查油压',position:'左屏左上是转速，沿发动机栏向下看 FFLOW 下方。',
        action:'轻调黑油门稳住转速，同时立即检查滑油压力。',why:'只看转速无法判断润滑情况。',
        feedback:'转速持续，滑油压力上升并进入绿区。',check:'异常或看不清就结束本轮游戏练习，不要等回到平板再查。'}
    ]},
  {id:'running',title:'启动后判读',
    action:'接着刚才的运转状态，复读转速、滑油压力、电压和电流。异常先停，供电正常再开两路航电。',
    compact:'松匙后 RPM 持续，OIL PRES 入绿 · 查 VOLTS、AMPS 和 LOW VOLTS，异常就停 · 依次接 BUS 1、BUS 2，右屏复读转速与油压',
    checklist:'RPM 持续，OIL PRES 绿 · VOLTS、AMPS 正常才接两路 AVIONICS · 右屏复核，异常就停',
    observe:'双屏就绪，右屏地图左侧可以再次读到转速和油压。',steps:[
      {spot:'revs',mark:'RPM / OIL PRES',title:'确认持续运转',position:'左屏左上转速弧及下面的滑油压力条。',
        action:'钥匙回 BOTH 后读出稳定转速，确认油压在绿区。',why:'带转也会有 RPM，松手后才知道能否维持。',
        feedback:'转速持续非零，课堂可参考约 1000 RPM。',check:'若转速回零或油压异常，先停止本轮。不要把 OIL TEMP 温度当压力。'},
      {spot:'power',mark:'VOLTS / AMPS',title:'检查发电与充电',position:'左屏发动机栏下部。电压 M、E 分别是主母线和必要母线。电流 M、S 分别看主备电池。',
        action:'读出两路电压，再看电流正负和 LOW VOLTS 告警。',why:'接入更多负载前先确认发电正常。',
        feedback:'电压比启动前升高，课堂主电池 M 电流为正。备用电池要另读 S，游戏以本局回充和告警显示为准。',check:'持续放电就复查 MASTER 的 ALT 和 BAT，先不接航电。'},
      {spot:'avionics',mark:'AVIONICS',title:'接通两路航电',position:'红色主开关旁边的白色双联开关。',
        action:'先接左片 BUS 1，再接右片 BUS 2。自检后如有资料页，按页面提示用 ENT 确认。',
        why:'第二路接通后右屏才能启动。',feedback:'地图显示，发动机栏从左屏移到右屏左侧。复读 RPM 和 OIL PRES。',
        check:'右屏仍黑或卡在自检，查「右屏黑了」A、B 两组。'}
    ]},
  {id:'setup',title:'航电准备',replace:setupReplace,
    action:'保持驻车。用 COM2 加听，保留 MIC 1。分别校准两块高度表，再选附近机场直飞。',
    compact:'驻车，不接 AP · 把 COM2 目标调至现用，灯灭才加听，保留 MIC 1 · 按单位分别校 BARO 和备用表 · NRST 选机场，激活 D→ 后读回顶栏',
    checklist:'驻车，AP 关 · COM2 现用且监听，MIC 1 保留 · BARO 与备用表同压 · D→ 顶栏为所选机场',
    observe:'现用正确、监听灯亮、两表同压，左屏顶栏出现新目标。地面不接通 AP。',steps:[
      {spot:'com2',mark:'COM / PUSH 1–2',title:'调第二台待用',position:'屏幕右上角，COM 双层旋钮在交换键下方。',
        action:'按左屏下沿 NRST，转右下角 FMS 找本局附近机场的天气频率，记下后退出。'+selectCom2+'确认选中下排后，转外圈调整数，转内圈调小数。',
        why:'先调待用，现用频率在交换前保持不变。',feedback:'课堂 COM2 右栏从 119.800 调到 120.825。',
        check:'若目标已在左栏，直接查监听。误调上排就按原值恢复。'},swap,listen,
      {spot:'baro',mark:'CRS / BARO',title:'校主屏高度表',position:'左屏右框中部双层旋钮，气压窗在高度带下方。',
        action:'看清单位，按本局气压转 BARO 大外圈。课堂把 IN 调到 29.96。',why:'高度表需要气压基准。',
        feedback:'气压窗显示目标值，白色指示高度随之改变。',check:'若只见航道改变，换外圈。单位不同可在 PFD Opt 的 ALT Units 核对。'},
      {spot:'standbyAlt',mark:'ALTIMETER / IN HG',title:'另校备用高度表',position:'下方三个圆表的最右一块，左下是气压旋钮。',
        action:'转独立旋钮，在右侧小窗核对相同气压。',why:'主表设置不会自动替代备用表的调整。',
        feedback:'课堂两表都为 29.96 inHg。',check:'先核单位，不能把 hPa 的数字直接填进英寸汞柱窗。'},
      {spot:'direct',mark:'NRST / D→ / ENT',title:'激活直飞目标',position:'左屏下沿 NRST，右下角 FMS，右框 RANGE 下方 D→，FMS 上方 ENT。',
        action:'按 NRST，转 FMS 选附近机场标识。按 D→，核对目标，按 ENT 进入 Activate?，再按 ENT 激活。',
        why:'预览和激活分两步，光标高亮只说明正在选择。',feedback:'课堂顶栏变为 D→ SIMB，游戏里核对所选机场标识。',
        check:'若选中频率，短按 CLR 退出后改选机场标识。目标不符就退回重选。'}
    ]},
  {id:'cross',title:'交叉检查',replace:setupReplace,
    action:'沿用刚才的设定，按顺序读第二台、两块高度表和当前 GPS 目标。已正确就不用重拨。',
    compact:'保留设定，核对 COM2 现用、接收时的 RX、监听和 MIC 1 · 比较 BARO 与备用表的单位、气压和高度 · 对照 GPS 顶栏目标与地图',
    checklist:'COM2 现用、RX 和监听已核，MIC 1 保留 · BARO 与备用表同压 · GPS 顶栏目标与地图一致',
    observe:'分别核对现用与 RX、监听灯、两表气压和活动目标。',steps:[
      {spot:'com2',mark:'COM2 / RX',title:'复核收听',position:'屏幕右上角下排左侧和两屏间音频板。',
        action:'读出现用，查接收时的 RX，再看 COM 2 灯、音量和 MIC 1。',why:'调台、收到信号、监听和发话是不同状态。',
        feedback:'课堂现用 120.825，接收时显示 RX，COM 2 灯亮，MIC 1 保留。',check:'目标在右栏时，先确认青框在下排再交换。已现用却无声就检查监听、音量和本局信号。'},
      {spot:'standbyAlt',mark:'BARO / ALTIMETER',title:'核对主表与备用表',position:'左屏高度带下方与右侧圆表小窗。',
        action:'逐一读出气压、单位，再比较指示高度。',why:'同一地点、同一气压基准的两表应可相互核对。',
        feedback:'课堂两表都为 29.96 inHg。',check:'差别明显先核对单位、备用表小窗和主屏是否仍为 STD 标准气压。'},
      {spot:'direct',mark:'GPS / D→',title:'确认当前引导',position:'左屏顶部中央的活动目标及右屏地图品红线。',
        action:'关掉遮挡读数的窗口，读出目标，对照刚选的机场。',why:'左屏当前引导比候选列表更能说明激活结果。',
        feedback:'课堂为 D→ SIMB，游戏中核实本局目标。',check:'仍是原目标就回看是否只停在 Activate?。地图看不全可转 RANGE 缩放。'}
    ]},
  {id:'park',title:'停妥关车',
    action:'锁驻车，收油门，关用电设备与两路航电。大红柄拉到底，趁左屏还亮看转速。',
    compact:'锁 PARK BRAKE，收油门，关负载和航电 · MIXTURE 拉到底 · 有电时读到 0 RPM 且桨停再关钥匙和主备电源 · 选油器置 LEFT 或 RIGHT',
    checklist:'驻车锁定，慢车，航电关 · MIXTURE 切断 · 有效 0 RPM 且桨停再关点火与电源 · LEFT 或 RIGHT',
    observe:'读到 0 RPM、螺旋桨停转，再关钥匙和主备电源。最后检查停放状态。',steps:[
      {spot:'throttle',mark:'PARK BRAKE / THROTTLE',title:'停稳并收油门',position:'左座脚蹬上方的驻车手柄，面板下沿黑色油门。',
        action:'确认驻车已锁，拉回黑柄至慢车。',why:'先减小推力，保持停稳。',feedback:'转速降低，飞机静止。',
        check:'若转速没有降低，检查油门轴和辅助设置。'},
      {spot:'avionics',mark:'AVIONICS',title:'卸载并关闭航电',position:'左屏下方开关排和白色双联航电开关。',
        action:'关灯光、加温和电泵，关 BUS 1、BUS 2，主备电源暂留。',why:'先卸下用电负载，保留左屏观察发动机。',
        feedback:'右屏熄灭，发动机栏回到左屏。',check:'两屏都黑不能判断停转。先核对是否提前关错了红色主开关。'},
      {spot:'mix',mark:'MIXTURE',title:'切断混合比',position:'黑油门右侧的大红柄。',
        action:'朝座椅方向拉到底，置于 IDLE CUTOFF。',why:'切断混合比结束持续供油，地板上的小红阀保持打开。',
        feedback:'发动机转速开始下降。',check:'若仍在运转，查红柄是否到位及混合比辅助。'},
      {spot:'zero',mark:'RPM',title:'趁有电确认停转',position:'左屏左上转速弧，另看机头。',
        action:'读出有效的零转速，并核对螺旋桨停转。',why:'黑屏、静音或桨影都不能单独证明已停转。',
        feedback:'指示为 0 RPM，螺旋桨静止。',check:'若是红叉或横线，读数不可用，不要据此确认。'},
      {spot:'keyOff',mark:'MAGNETOS / MASTER / STBY BATT',title:'关闭点火和电源',position:'左下角钥匙、红色双联主电源及上方的小拨杆。',
        action:'钥匙由 BOTH 转到 OFF，再关 ALT、BAT，最后把 STBY BATT 拨回 OFF。',
        why:'点火和主备供电要分开核对。',feedback:'钥匙与三个电源开关均在 OFF，两屏熄灭。',
        check:'左屏仍亮时检查 STBY BATT 是否还在 ARM。'},
      {spot:'selector',mark:'FUEL SELECTOR',title:'完成停放',position:'座椅之间地板上的白色选油器。',
        action:'按本局装配检查操纵锁，白柄从 BOTH 选 LEFT 或 RIGHT。',
        why:'停放时分开两侧油箱。',feedback:'驻车锁定，白柄只指向一侧，断油阀仍推入。',
        check:'操纵锁或选油器若不可操作，按本局界面记录差异，不猜测完成。'}
    ]}
]

export const workshopCards:Card[]=diagnosticGroups.flatMap(group=>group.ids.map((id,i)=>{
  const title=group.title+' · '+(i?'B':'A')
  return {id,title,origin:diagnosticHash(id),segments:[{...short[id],id,title,target:`workshop/${id}` as const}]}
}))
workshopCards.push({id:'turnaround',title:'从冷舱自己做一遍',origin:turnaroundHash,
  segments:ground.map(s=>({...s,target:`workshop/turnaround/${s.id}`}))})

for(const id of ['comA','comB'] as const) {
  const {chapter:target,radio,mic}=communicationChapters[id]
  const a=id==='comA', row=a?'下排':'上排', other=a?'上排':'下排'
  const rx='COM'+radio, tx='COM'+mic, original=a?'118.300':'123.450', active=a?'123.450':'118.300'
  const title=`通信 ${a?'A':'B'} 卷 · 保留 ${tx} 发话，用 ${rx} 加听`
  const tuning='整卷需换频。只练监听时，目标已现用就跳过换频。'
  const transmission=`按住 PTT 看 ${tx} TX，松开后 TX 消失。发话台不符就停。`
  const segment:Segment={
    id,title,target,replace:frequency+'按本局绑定核对 PTT。网页只演示发话状态，不录音。',
    action:`双屏就绪。先核对 MIC ${mic} 和 ${tx} 原现用。${tuning}需换频时在${row}调 ${rx} 待用，短按 ↔ 交换。右列 COM ${radio} 灯灭才加听。`,
    observe:`核对天气频率在左栏、VOL 非零、两台监听灯亮。${transmission}`,
    compact:`保留 ${tx} 原现用与 MIC ${mic} · ${tuning}青框在${row}，${rx} 右栏调好才交换 · 左栏核对目标、RX 与 VOL，双台监听 · ${transmission}`,
    checklist:`MIC ${mic} 和 ${tx} 原现用不变 · ${tuning}${rx} 目标已现用，VOL 非零，双台监听 · ${transmission}`,
    steps:[
      {spot:a?'radioA':'radioB',mark:'COM / PUSH 1–2',title:`调 ${rx} 待用`,position:'屏幕右上角，左栏现用，右栏待用。双层旋钮在 ↔ 键下方。',
        action:`先看音频板左列 MIC ${mic} 和${other} ${tx} 现用 ${original}。`+(a?
          '青框在上排才按一次 COM 小旋钮切到下排。从 119.800 起，外圈和内圈各加一格。':
          '青框已在上排，不按小旋钮。从 121.850 起，外圈和内圈各减一格。'),
        why:'青框选择调谐行，外圈调 MHz，内圈调小数。发话台由 MIC 决定。',
        feedback:`${row}右栏为 120.825，左栏仍为 ${active}。绿色现用值在${other}。`,
        check:`若显示 VOL，等频率重现。只练监听与发话时 ${rx} 已预置为现用，直接查监听。`},
      {spot:a?'radioSwapA':'radioSwapB',mark:'COM ↔',title:`交换 ${rx} 两栏`,position:'屏幕右框，VOL 下方的双箭头键。',
        action:`确认青框在${row}、右栏为目标天气频率，短按一次 ↔。`,
        why:'待用频率尚不能接收。交换只影响青框所在行，整卷需要实际换频。',
        feedback:`${rx} 现用 120.825，右栏变为 ${active}。${tx} 现用仍为 ${original}。`,
        check:'错行就先在原行换回。目标已在左栏时不要重复交换。'},
      {spot:a?'radioListenA':'radioListenB',mark:`COM ${radio} / MIC ${mic}`,title:`加听 ${rx}`,position:`两屏间音频板，第${radio===1?'一':'二'}排右键 COM ${radio}。`,
        action:`保留左列 MIC ${mic}。右列 COM ${radio} 灯灭才按一次。检查 ${rx} 的 VOL 高于零。`,
        why:'RX 只说明收到信号。接收还要开监听并调高机内音量。',
        feedback:`两排右键都亮，${rx} 左栏旁见 RX。网页静音时仍可看天气字幕。`,
        check:`别按同排左键。若选错发话台，先松开 PTT，选回 MIC ${mic}，再核对两盏监听灯。`},
      {spot:'ptt',mark:'MIC / PTT',title:`按住 PTT 用 ${tx} 发话`,position:'任一驾驶盘右握把上方的 PTT 键。',
        action:`核对 MIC ${mic} 灯亮、${tx} 现用 ${original}，再按住 PTT 看${other}。`,
        why:'两座共用音频板选定的发话台。按住期间课堂暂停天气播报。',
        feedback:`${other}显示 ${tx} TX，侧栏显示发话中。`,
        check:`如果 TX 出现在天气台，松开后改回 MIC ${mic}，检查双台监听，再发话。`},
      {spot:'ptt',mark:'PTT / TX',title:'松开并核对接收',position:`驾驶盘右握把和屏幕右上角${other}的 ${tx}。`,
        action:'主动松开 PTT，读回发话台和结束状态，再交卷。',
        why:'只有当前设置下的一次完整按下与松开，才能确认发话结束。',
        feedback:`${tx} 的 TX 消失，侧栏显示已松开。核对 ${rx} 天气接收恢复。`,
        check:'失焦或交卷时自动释放不计入完成。改变发话台、监听或天气台音量过零后要重新按住并松开。'}
    ]
  }
  workshopCards.push({id,title,origin:examHash('c172',id),segments:[segment]})
}

export const workshopCardIds=()=>workshopCards.map(card=>card.id)

export function workshopLocation(path:string) {
  const [target,raw,extra]=path.split('/step/')
  if (extra!==undefined) return
  for (const card of workshopCards) {
    const segment=path==='workshop/'+card.id ? card.segments[0] : card.segments.find(s=>s.target===target)
    if (segment) return {card,segment,target:segment.target,step:stepNumber(raw,segment.steps.length)}
  }
}

export type Progress={night:boolean;large:boolean;done:string[]}
export type RecordState={progress:Progress;raw:string|null;warning:string}
export const workshopKey='learning-airplane-driving:companion:c172-g1000:workshop:v1'
const targets=workshopCards.flatMap(c=>c.segments.map(s=>s.target))

export function readWorkshop(source?:string):RecordState {
  const progress={night:false,large:false,done:[]}
  let raw
  try {
    raw=source??localStorage.getItem(workshopKey)
    if (raw===null) return {progress,raw,warning:''}
    const saved=JSON.parse(raw)
    if (typeof saved?.night==='boolean' && typeof saved.large==='boolean' && Array.isArray(saved.done) &&
        new Set(saved.done).size===saved.done.length && saved.done.every((id:string)=>targets.some(target=>target===id)))
      return {progress:saved,raw,warning:''}
  } catch {
    if (raw===undefined) return {progress,raw:null,warning:'存储不可用，综合伴学记录仅本次有效。'}
  }
  return {progress,raw:null,warning:'综合伴学记录损坏，原数据已保留。本页核对仅本次有效。'}
}
