import { audioButtons, items } from './catalog'
import type { Afcs, AfcsInput } from './autopilot'
import type { Control } from './panel'
import type { View } from './Seat'

// 按 172S NAV III 图 7-2 的原始顺序。坐标为毫米，活动件用相对支点的局部坐标。
type Entry = {
  name:string
  mark:string
  note:string
  scope?:string
  aliases?:string
  controls?: Control[]
  view?: View
  point?: [number,number,number]
  node?: string
  readout?: number
}

const entries: Entry[] = [
  { name:'主电源',mark:'MASTER · ALT / BAT',aliases:'电瓶 总电门',view:'power',point:[-213,-180,-612],
    controls:['Alt','Bat'],note:'左屏左下的红色双联开关。左半控制发电机，右半接通主电池。接通 ALT 或断开 BAT，看另一片是否跟随。' },
  { name:'备用电池',mark:'STBY BATT',view:'power',node:'Standby',point:[0,0,15],controls:['Standby'],
    note:'MASTER 上方的红色拨杆。ARM 可给主屏供电。按住 Shift 点按测试，松开回到 OFF。',scope:'绿灯跟随 TEST 档位，未模拟电池容量。' },
  { name:'测试指示灯',mark:'TEST',view:'power',node:'TestLamp',point:[0,0,0],
    note:'备用电池开关右侧的绿色灯。保持 TEST 时亮起，松手熄灭。',scope:'只反映拨杆位置，不能判断容量。' },
  { name:'航电电源',mark:'AVIONICS · BUS 1 / 2',view:'power',point:[-178,-180,-612],controls:['Bus1','Bus2'],
    note:'MASTER 右侧的白色双联开关。断开 BUS 2，观察发动机仪表移到哪块屏幕。',scope:'BUS 1 给主屏另一路电源并带动前部风扇。开启声音可听风扇示意。屏幕是否自检完成还要看显示内容。' },
  { name:'主飞行显示器',mark:'PFD',aliases:'G1000 主屏 主飞显',view:'display',point:[0,-100,-620],
    controls:['Heading','Course','Baro','Altitude','NAV','COM','NAVVolume','COMVolume'],
    note:'左侧大屏右边的高度带，中间白字随 BARO 变化。顶部青字是预选高度。转 HDG 看青色航向标记。副屏不可用时，左边缘显示发动机数据。',scope:'两屏共用电台与飞行仪表设置。左屏可按 NRST 查机场，用 FMS 选频、输入航点或选标识直飞。按 FPL 编辑计划或用 MENU 激活航段。PROC 可预览、装入和激活课堂进近。自动驾驶带练可操作 AP、FD、HDG 和 ALT，爬降课另有 VS、FLC 与 NOSE 双键，导航与进近课另有 NAV 和 APR。游戏中键组分布待核对。' },
  { name:'备用空速表',mark:'AIRSPEED · KNOTS',view:'engine',point:[89,-249,-616],
    note:'三个圆表中最左边的一个。刻度单位是节，表示飞机相对空气的速度。',scope:'课堂空速指针固定，背光可调。游戏仪表配置待核对。' },
  { name:'音频面板',mark:'AUDIO · DISPLAY BACKUP',view:'center',point:[173,-181,-608],controls:['Backup','Mic1','Listen1','Mic2','Listen2','NavListen1','NavListen2'],
    note:'两屏之间的窄面板。按下方红键切换显示备份，再按一次恢复。前两排左列 MIC 选发话台，右列 COM 加听。下方 NAV 1 和 NAV 2 分别监听导航台。',scope:'手册与航电指南列出的音频型号不同。游戏型号待核对，MIC 3 铭牌不代表装有第三台电台。' },
  { name:'备用姿态仪',mark:'ATTITUDE',aliases:'人工地平仪',view:'engine',point:[175,-249,-616],
    note:'中间的圆表。蓝天与棕色地面之间的分界线可用来判断俯仰和坡度。',scope:'课堂用三只圆表，姿态固定，背光可调。游戏仪表配置待核对。' },
  { name:'备用高度表',mark:'ALTIMETER',aliases:'校表 航电考核',controls:['StandbyBaro'],view:'altimeter',point:[261,-249,-616],
    note:'最右圆表独立设压。转左下旋钮，读右侧气压窗。短针指千英尺，长针指百英尺，每小格 20 英尺。停电时仍可读。',scope:'校表 A、B 组要分别调两表。短练保留备用表的 29.86 inHg。看到 NEG，长针越过零位一格读作 −20 ft。游戏仪表配置未实测。' },
  { name:'多功能显示器',mark:'MFD · EIS',aliases:'G1000 副屏 转速 RPM 燃油流量 机油 滑油压力 油压 OIL 电压 电流 发动机',
    view:'mfd',point:[346,-100,-620],controls:['Range'],
    note:'右屏左侧显示转速、流量、油压和电气读数。转 RANGE 调整虚构航图量程。在「发动机与油量」对照两箱指示和 Engine → System 的计算余量。',scope:'两屏共用电台与飞行仪表设置。右屏 FMS 可选 NRST 页查频，在直飞窗口输入航点，用 FPL 编辑计划或用 ACT Leg 或 MENU → Activate Leg 激活航段。PROC 可预览、装入和激活课堂进近。自动驾驶带练可操作 AP、FD、HDG 和 ALT，爬降课另有 VS、FLC 与 NOSE 双键，导航与进近课另有 NAV 和 APR。游戏布局待核对。' },
  { name:'应急定位发射机',mark:'ELT',view:'copilot',point:[519,-45,-612],
    note:'副屏右上侧的红色遥控件，用于应急定位设备。这里仅供辨认。' },
  { name:'小时计',mark:'HOURS · HOBBS',aliases:'计时器',view:'copilot',point:[561,-52,-619],
    note:'ELT 右侧的数字窗表示累计工作小时。末位为十分之一小时，本模型显示固定样本。' },
  { name:'自动定向接收机',mark:'KR 87 · ADF',note:'这是手册中的选装设备。本机在对应区域采用储物盒，未安装该接收机。' },
  { name:'驾驶盘通话键',controls:['PttL','PttR'],mark:'MIC / PTT',aliases:'发话键',view:'copilot',node:'RightYoke',point:[99,71,60],
    note:'驾驶盘右侧握把上的话筒键用于按住发话。两座共用发话台。按住看 TX，松开恢复接收。课堂不采集语音。',scope:'游戏中按键位置和绑定待核对。' },
  { name:'储物盒',mark:'GLOVE BOX',view:'copilot',point:[501,-228,-612],
    note:'副屏下方带锁扣的储物空间，位于副驾驶盘后侧。盒盖仅供辨认。' },
  { name:'暖风',mark:'CABIN HT',view:'air',node:'CabinHeat',point:[0,0,16],controls:['CabinHeat'],
    note:'副座前方成对拉钮的左侧。向下拖动拉出，演示暖风开度。',scope:'只演示拉钮行程，不计算舱温。' },
  { name:'座舱进气',mark:'CABIN AIR',view:'air',node:'CabinAir',point:[0,0,16],controls:['CabinAir'],
    note:'暖风右侧的黑色拉钮。向下拖动拉出，演示舱外进气开度。',scope:'只演示拉钮行程，不计算气流。' },
  { name:'襟翼手柄',mark:'WING FLAPS',view:'engine',node:'Flaps',point:[-6,0,35],controls:['Flaps'],
    note:'上下移动混合比右边的白柄选择档位，左侧小指针表示实际位置。断电时手柄仍能动，电动机构会停下。' },
  { name:'混合比',mark:'MIXTURE',aliases:'富油 贫油 红钮 快释 细调 调富 红色拉杆',view:'engine',node:'Mixture',point:[0,0,22],controls:['Mixture'],
    note:'黑色油门右边的红色大旋钮。开泵后向上拖动推入，观察 FFLOW。向下拉到底切断供油。',scope:'手册中按端钮快释，顺时针旋入细调。网页合并为推拉，仅区分供油与切断。游戏独立操作待核对。' },
  { name:'手持话筒',mark:'HAND MIC',aliases:'麦克风 手咪',view:'console',point:[204,-493,-522],
    note:'配平轮右侧带卷线的手持话筒，侧面有发话按钮。仅供辨认。' },
  { name:'燃油切断阀',mark:'FUEL SHUTOFF',aliases:'油路 红钮 地板红钮',view:'console',node:'FuelShutoff',point:[0,0,32],controls:['FuelShutoff'],
    note:'中央台下部的小红钮。拉出关闭供油通路，推入打开。在燃油卡核对通路。下方的白柄另外负责选油。' },
  { name:'选油器',mark:'FUEL SELECTOR',aliases:'油箱 白色旋柄 地板白柄',view:'console',node:'FuelSelector',point:[0,20,-17],controls:['FuelSelector'],
    note:'两座之间的白色旋柄。左右拖动，对照 LEFT、BOTH 和 RIGHT 核对油箱。',scope:'两侧均有燃油，未计算各箱消耗。' },
  { name:'附件电源',mark:'POWER OUTLET · 12V',aliases:'插座',view:'console',point:[171,-609,-554],
    note:'中央台正面的带盖电源插座。仅供辨认。' },
  { name:'外部音频输入',mark:'AUX AUDIO',aliases:'插孔',view:'console',point:[143,-611,-560],
    note:'12V 附件插座旁的小圆孔，用来接入外部音源。仅供辨认。' },
  { name:'升降舵配平',mark:'ELEV TRIM',view:'console',point:[126,-498,-530],controls:['TrimWheel'],
    note:'中央台左侧带凹槽的竖轮。上拖向 NOSE DOWN，指针上移，右升降舵后缘的配平片上偏。下拖相反。',scope:'停机时只动配平片，不模拟气流和操纵力。' },
  { name:'油门',mark:'THROTTLE',aliases:'节流阀 摩擦锁 摩擦环 FRICTION 黑色手柄 大黑柄',view:'engine',node:'Throttle',point:[0,0,20],controls:['Throttle'],
    note:'混合比左边的黑色大旋钮。向上拖动推入，发动机运转后可在 RPM 表看到响应。',scope:'手册中基座摩擦环顺时针增加阻力。网页只操作油门推拉，摩擦锁无独立输入，游戏支持待核对。' },
  { name:'复飞按钮',mark:'GA · GO AROUND',view:'engine',point:[138,-375,-615],
    note:'课堂把 GA 放在油门左下，用于辨认飞行指引的复飞模式按钮。',scope:'图 7-2 的引线指向油门左上。游戏中的实体键位置与鼠标操作待核对。' },
  { name:'备用静压源',mark:'ALT STATIC',aliases:'红钮',view:'engine',node:'AltStatic',point:[0,0,5],controls:['AltStatic'],
    note:'黑色油门左上方的小红拉钮。课堂只演示拉出和推入，不计算静压误差。拉钮不会改变两只高度表的读数。' },
  { name:'地图灯',mark:'MAP LIGHT',view:'map',node:'YokeMapKnob',point:[0,-1,0],controls:['YokeMapKnob'],
    note:'左座驾驶盘下缘的调光轮。接通 NAV 后调亮，光源随驾驶盘移动。隐藏驾驶盘时请先恢复显示。' },
  { name:'停车刹车',mark:'PARK BRAKE',aliases:'驻车制动 手刹',view:'pedals',node:'ParkBrake',point:[-47,-3,14],controls:['ParkBrake'],
    note:'左座仪表板下沿的手柄。向下拖动，观察它先拉出再旋转锁定。向上拖动松开，也可单击切换。',scope:'手册要求先踩两侧脚刹。网页锁定动作合并双脚制动，松脚后仍保持。未模拟液压。' },
  { name:'断路器',mark:'CIRCUIT BREAKERS',aliases:'跳开关',view:'breakers',point:[-40,-356,-622],
    note:'钥匙旁排列的多行圆帽。点有字的圆帽查保护对象。无字盖不标设备，未模拟跳闸或复位。' },
  { name:'电气开关排',mark:'LIGHTS · FUEL PUMP · PITOT HEAT',aliases:'电泵',
    view:'lower',point:[-122,-229,-604],controls:['Beacon','Landing','Taxi','NavLight','Strobe','FuelPump','Pitot'],
    note:'上排为机外灯，下排有燃油泵和空速管加温。开启电泵后可结合混合比观察燃油流量。',scope:'机外观察窗按分立灯具示意，灯光和加温需主电源。' },
  { name:'点火钥匙',mark:'MAGNETOS / START',aliases:'磁电机 起动 启动',view:'ignition',point:[-211,-351,-601],controls:['Key'],
    note:'断路器排左侧。单击进档，Shift 加单击退档。在 BOTH 按住钥匙带转，松手回到 BOTH，再看转速能否维持。',scope:'R、L 各选一路磁电机。按 172S NAV III 4-30 示例显示转速下降，游戏降幅和左右差未实测，不评分。' },
  { name:'面板调光',mark:'DIMMING',aliases:'亮度 背光',view:'power',point:[-215,-239,-599],controls:['Dim','DimStandby','DimPedestal','DimAvionics'],
    note:'MASTER 下方四个旋钮。转动后对照开关与断路器、备用仪表、中央台和航电的亮度。航电最低档使用自动亮度。' }
]

export type Device = Entry & { no:string; entryId?:string }
export const devices:Device[] = entries.map((d,i)=>({...d,no:String(i+1).padStart(2,'0')}))

// 同一图号下的控件沿用面板的名称和标识。坐标跟随活动件，标记随拨杆和手柄移动。
function part(no:string, id:Control, view:View, point:Device['point'], note:string, node:string=id, aliases?:string): Device {
  const {name,mark} = items[id]
  return {no,name,mark,view,node,point,controls:[id],note,aliases,entryId:id}
}
function key(mark:string, name:string, x:number, y:number, note:string, aliases?:string): Device {
  const side=mark==='SOFTKEY' || mark==='NRST'?'下沿':x<0?'左侧':'右侧'
  return {no:'05',name,mark,view:'display',point:[x,y,-610],note,aliases,
    scope:mark==='NRST'?'左屏首页的软键。进入应答机子页后，同一键显示 Back。':
      '课堂两块屏框的'+side+'均有此控件，游戏布局待核对。'}
}

// 对照模型三排铭牌和 172S NAV III 图 7-7。列号从左至右，空盖不分配功能。
const circuits: [number,number,string,string,string][] = [
  [1,1,'ALT FLD','发电机励磁','交联母线，通往 ALT 开关。'],
  [1,2,'WARN','告警与监测','交联母线，供失速等告警、主母线电压监测、小时计和起动继电器等。'],
  [1,9,'ADC','大气数据','ADC 大气数据计算机与 AHRS 姿态航向参考系统有必要母线和航电 1 两路供电。'],
  [1,10,'NAV 1','一号导航','NAV 1 和发动机数据单元有必要母线和航电 1 两路供电。'],
  [1,11,'COM 1','一号通信','必要母线，供第一台通信电台。'],
  [1,12,'STBY IND','备用表照明','必要母线，供备用仪表照明。'],
  [2,1,'FUEL PUMP','燃油泵','主电气母线 1，供辅助电动燃油泵。'],
  [2,2,'BCN LT','信标灯','主电气母线 1，供防撞信标灯。'],
  [2,3,'LAND LT','着陆灯','主电气母线 1，供着陆灯。'],
  [2,4,'CABIN','客舱用电','主电气母线 1，供顶灯和 12 V 客舱电源。'],
  [2,5,'FLAPS','襟翼','主电气母线 1，供襟翼电动机构。'],
  [2,9,'COM 2','二号通信','航电 2，供第二台通信电台。'],
  [2,10,'NAV 2','二号导航','航电 2，供第二台导航设备和后部航电冷却风扇。'],
  [2,11,'RS','RS','图 7-7 未能唯一确认 RS 的释义和保护对象。'],
  [2,12,'ADF','自动定向','图 7-7 列为航电 1 选装支路。课堂未安装自动定向接收机。'],
  [3,1,'PITOT HEAT','空速管加温','主电气母线 2，供空速管加温。'],
  [3,2,'NAV LTS','航行灯','主电气母线 2，供航行灯与驾驶盘下地图灯。'],
  [3,3,'TAXI LT','滑行灯','主电气母线 2，供滑行灯。'],
  [3,4,'STROBE','频闪灯','主电气母线 2，供机翼频闪灯。'],
  [3,5,'PANEL LTS','面板灯','主电气母线 2，供仪表板照明。'],
  [3,6,'AVN 2','第二路航电','主电气母线 2，通往 AVIONICS BUS 2 开关。带练中用白色 BUS 2 开关给右屏供电。']
]
export const breakers = circuits.map(([row,col,mark,name,description]):Device=>({
  no:'31',entryId:'breaker-'+row+'-'+col,view:'breakers',point:[-166+(col-1)*19.4,-330-(row-1)*25.6,-613],
  mark,name:name+'断路器',note:'第 '+row+' 排左起第 '+col+' 位。'+description,
  scope:'仅辨认铭牌，未模拟跳闸或复位。'
}))

export const details:Device[] = [
  part('01','Bat','power',[0,0,6],'MASTER 右半片。主电池给母线供电，单独接通也能点亮主屏。'),
  part('01','Alt','power',[0,0,6],'MASTER 左半片。接通后仍要等发动机运转，再看电压和电流变化。'),
  part('04','Bus1','power',[0,0,6],'白色联排开关左半片。给前部和主屏风扇供电。主屏、ADC / AHRS、NAV 1 和发动机数据还可走必要母线。'),
  part('04','Bus2','power',[0,0,6],'白色开关右半片。主电池接通时，观察右屏自检及左屏发动机读数的转移。还管副屏风扇、NAV 2、COM 2、应答机、音频板和选装 AP。断开后左屏仍可由必要母线供电。','Bus2','自动驾驶供电 AP供电'),
  part('05','Heading','display',[0,0,8],'屏框左边的单层旋钮。转动后看罗盘外侧青色游标。只有接通 AP 且 HDG 生效，样例才会跟随。按下旋钮，游标同步到当前航向。'),
  part('05','Course','display',[0,0,7],'CRS / BARO 的内圈。转动选择 VOR 航道，观察罗盘内的偏差杆与向背台标记。接收到有效台时按下，向台归中。','CourseInner'),
  part('05','Baro','display',[-7,0,7],'CRS / BARO 靠近面板的大外圈。向上调高气压，主屏高度带中间的指示也升高。备用表单独调整。','Course','校表 主表指示 航电考核'),
  part('05','Altitude','display',[0,0,7],'左下角同轴旋钮，外圈按千英尺调整，内圈按百英尺调整。预选值显示在高度带上方。','AltitudeInner'),
  part('05','NAV','display',[0,0,7],'左侧双层旋钮，按小旋钮选 NAV1 或 NAV2。外圈调 MHz，内圈每格 0.05 MHz。青框指向左侧待用，绿色现用表示导航源。','NAVInner','NAV1 NAV2 调谐 导航电台 NAV PUSH 1–2'),
  part('05','COM','display',[0,0,7],'右侧 COM 小旋钮按下选台。青框指向待用值，外圈调 MHz，内圈按课堂固定的 25 kHz 调节。游戏先查 Channel Spacing。绿色仍指发话台。','COMInner','PUSH 1–2 PUSH 1-2 COM1 COM2 通信选台 调谐 电台'),
  part('05','NAVVolume','display',[0,0,7],'左上角 VOL/ID 控制青框所在台的音量。按下切换识别音。ID 只表示已选，台标在现用值右侧，监听还要选音频板的 NAV 1 或 NAV 2。','NAVVolume','VOL/ID 识别音 摩尔斯 摩斯 Morse 台标'),
  part('05','COMVolume','display',[0,0,7],'右上角 VOL 调整青框所在台的接收音量，百分比短暂替代待用值。课堂频率 120.825 有天气示例。'),
  part('07','Backup','center',[0,0,3],'音频面板下方的红键。两屏工作时按下，可比较备用显示和常规双屏布局。'),
  part('10','Range','mfd',[0,0,7],'右屏右侧中部。转动切换七档量程，按下 PUSH PAN 后移动指针，再按回中。','MfdRange'),
  part('32','Beacon','power',[0,-5,15],'上排最左侧。主电气母线 1 供电，垂尾顶红色信标用静态星芒表示。'),
  part('32','Landing','power',[0,-5,15],'BCN 右侧。主电气母线 1 供电，左翼前缘的白色着陆灯照向远处。'),
  part('32','Taxi','power',[0,-5,15],'上排正中。主电气母线 2 供电，左翼前缘的白色滑行灯照亮近处。'),
  part('32','NavLight','power',[0,-5,15],'上排右数第二个。主电气母线 2 供电，左红右绿尾白。接通后可试左座驾驶盘下的地图灯。'),
  part('32','Strobe','power',[0,-5,15],'上排最右侧。主电气母线 2 供电，两侧翼尖的白色频闪灯用静态星芒表示。'),
  part('32','FuelPump','power',[0,-5,15],'下排白色拨杆。电泵工作时，燃油通路和混合比会影响流量读数。','FuelPump','电泵'),
  part('32','Pitot','power',[0,-5,15],'下排绿色拨杆。主电气母线 2 供左翼下的空速管加温。只演示用电，不模拟温度和结冰。'),
  part('34','Dim','power',[0,0,12],'左上旋钮，调节开关排和断路器铭牌的背光。'),
  part('34','DimStandby','power',[0,0,12],'右上旋钮，调节备用仪表和磁罗盘照明。'),
  part('34','DimPedestal','ignition',[0,0,12],'左下旋钮，调节中央台铭牌照明。和黑色配平轮分开。'),
  part('34','DimAvionics','ignition',[0,0,12],'右下旋钮，调节屏幕和航电按键的亮度。最低档采用自动亮度。'),
  part('A1','FloodLeft','overhead',[0,0,0],'左座上方的照明按钮。课堂仅演示开关，未模拟前灯调光和转向。'),
  part('A2','FloodRight','overhead',[0,0,0],'右座上方的照明按钮。两侧独立开关，未模拟前灯调光和转向。'),
  part('A3','DomeSwitch','dome',[0,0,0],'后排头顶的按钮。主电池供电时点亮后舱及翼下照明。'),
  {no:'A4',name:'左座驾驶盘',mark:'YOKE',view:'home',node:'Yoke',point:[0,0,42],controls:['Roll','Pitch'],
    note:'左右拖动可转盘，上下拖动可推拉。副驾驶盘同步，松手回中。'},
  {no:'A5',name:'右座驾驶盘',mark:'YOKE',view:'copilot',node:'RightYoke',point:[0,0,42],controls:['Roll','Pitch'],
    note:'与左座相连。分别试试转动和推拉，再试试同时沿两个方向拖动。'},
  part('A6','Rudder','pedals',[0,85,38],'踩住下部横杆。两侧脚蹬相向运动，副座同步。','PedalL'),
  part('A7','BrakeL','pedals',[0,51,-14],'左脚蹬上方的大踏面。两座同侧联动，按住制动同侧主轮，松脚后看停车刹车是否保持。'),
  part('A8','BrakeR','pedals',[0,51,-14],'右脚蹬上方的大踏面。两座同侧联动，按住制动同侧主轮，松脚后看停车刹车是否保持。'),
  {...key('NAV ↔','导航换频',-119,-30,'左上角 VOL 下方的双箭头。短按交换该行左侧待用与右侧现用。换频不会切换导航源。','NAV 换频 NAV换频 双箭头'),
    controls:['NAV']},
  {...key('COM ↔','通信换频',119,-30,'右上角 VOL 下方的双箭头。短按交换青框所在行的现用和待用频率。课堂不模拟长按应急功能。','COM 换频 COM换频 双箭头'),
    controls:['COM']},
  key('AP','自动驾驶',-134,-104,'在装有 AP 键组的屏框找 AP。课堂带练按一次接通，再按一次断开。看左屏模式栏中央的绿色 AP。地面只辨认。'),
  key('FD','飞行指引',-119,-104,'自动驾驶带练中开关飞行指引。品红指引杆给出姿态参考。AP 接通时不能关闭指引。地面只辨认。'),
  key('HDG','航向模式',-134,-115,'自动驾驶带练中按键选择 HDG，再按返回 ROL。上方旋钮设置或同步目标。地面只辨认。'),
  key('ALT','高度保持',-119,-115,'自动驾驶带练中按键保持当前高度，再按返回 PIT。下方旋钮只改预选。地面只辨认。'),
  key('NAV','导航模式',-134,-126,'导航与进近课中按 NAV 选择横向跟随。先用 CDI 选源。白色 GPS 表示预位，绿色才生效。地面只辨认。'),
  key('VNV','垂直导航',-119,-126,'选择垂直导航模式。'),
  key('APR','进近模式',-134,-137,'导航与进近课中，激活虚构 LPV 后按 APR。分别看 GPS 横向和 GP 纵向，白色预位、绿色生效。地面只辨认。'),
  key('BC','反航道模式',-119,-137,'选择反航道模式。'),
  key('VS','垂直速度模式',-134,-148,'爬降课中按 VS，以当前垂直速度为参考，单位为英尺每分。地面只辨认。'),
  key('FLC','高度改变模式',-119,-148,'爬降课中按 FLC，以当前指示空速为参考，单位为节。油门需手调。地面只辨认。'),
  key('NOSE +','抬头调整',-134,-158,'课堂 NOSE UP。先认模式和单位。VS 加 100 fpm，FLC 减 1 kt，PIT 抬头 0.5°。地面只辨认。','NOSE UP'),
  key('NOSE −','低头调整',-119,-158,'课堂 NOSE DN。先认模式和单位。VS 减 100 fpm，FLC 加 1 kt，PIT 低头 0.5°。地面只辨认。','NOSE DN NOSE DOWN'),
  key('D→ · DIRECT-TO','直飞',119,-134,'左屏 RANGE 下方第一排左键。可带入 NRST 机场标识或用 FMS 手输航点。ENT 停在 Activate?，再按 ENT 激活。CLR 只关窗。'),
  key('MENU','页面菜单',133,-134,'左屏 D→ 旁。直飞生效后，在直飞窗口用 MENU、ENT 取消，若有活动计划则恢复最近航段。FPL 高亮终点后可选 Activate Leg。'),
  key('FPL','飞行计划',119,-145,'左屏 D→ 正下方。按 FPL 默认已有光标。高亮终点按 MENU、ENT，核对后再按 ENT 激活航段。外圈选行，内圈输入，按 ENT 插在高亮行前。CLR 询问删除，ENT 确认或 CLR 放弃。'),
  key('PROC','飞行程序',133,-145,'左屏 FPL 右侧。离场和进场仅辨认。选 Select Approach，按 ENT 逐项确认，Load? 装入，Activate? 同时激活。已装入时可选 Activate Approach。','程序辨认 离场 进场 进近 Approach'),
  key('CLR','清除',119,-156,'左屏 FMS 上方左键。机场资料中按下回到列表，列表中按下关闭窗口，电台不变。'),
  key('ENT','确认',133,-156,'左屏 FMS 上方右键。确认机场标识可查资料，确认频率只装入青框所在台的待用栏。'),
  key('FMS','飞行管理旋钮',126,-180,'左屏右下角双层旋钮。最近机场窗口中，转动内外圈逐格选标识或频率，按中心切换光标。直飞窗内圈选字，外圈移位，城市同名时转内圈核对。','PUSH CRSR 光标 输入航点 同名 IDENT CITY FACILITY'),
  key('SOFTKEY','屏幕软键',25.275,-187,'主屏下沿第 8 键 XPDR 打开应答机菜单，再按 Code 输入四位码。第四位后先读有效码，已回模式页可直接选模式。编辑中可退格或返回。Ident 短时识别。左屏第 11 键可查最近机场。','应答机 XPDR Code IDENT STBY BKSP'),
  {no:'10',view:'mfd',readout:170,entryId:'rpm',name:'发动机转速',mark:'RPM',aliases:'航电考核 发动机读数 单屏转速',note:'看指针和数字。起动机也能让读数离开零，松开钥匙后再看能否维持。'},
  {no:'10',view:'mfd',readout:281,entryId:'fuel-flow',name:'燃油流量',mark:'FFLOW · GPH',note:'表示每小时通过的燃油量。与油箱里还剩多少燃油分开看。'},
  {no:'10',view:'mfd',readout:366,entryId:'oil-pressure',name:'滑油压力',mark:'OIL PRES · PSI',aliases:'油压 机油',note:'这里是压力。下方 OIL TEMP 是温度。System 页改看 Oil PSI。'},
  {no:'10',view:'mfd',readout:604,entryId:'volts',name:'母线电压',mark:'M BUS E · VOLTS',note:'左列为主母线，右列为必要母线。观察带转、停转与发电机工作时的差别。'},
  {no:'10',view:'mfd',readout:680,entryId:'amps',aliases:'充电 放电',name:'电池电流',mark:'M BATT S · AMPS',note:'左列为主电池，右列为备用电池。正号表示充电，负号表示放电。'},
  {no:'A4',view:'home',node:'Yoke',point:[-89.6,71,61.3],name:'自动驾驶断开键',mark:'AP DISC',aliases:'断开自动驾驶',
    note:'左座驾驶盘左握把上的红键。自动驾驶带练中按下可断开 AP，提示闪烁时按下可确认。地面只辨认。',scope:'游戏中按键位置和绑定待核对。'},
  {no:'A4',view:'home',node:'Yoke',point:[-105,71,61],name:'电动配平键',mark:'TRIM',aliases:'配平开关',
    note:'左座驾驶盘左握把上，红键旁的双片开关用于电动配平。课堂请用中央台配平轮观察指针。',scope:'双片只供辨认，不改变配平或 AP 状态。游戏中按键位置和绑定待核对。'},
  ...audioButtons.map(([id,x,y]):Device=>({
    no:'07',entryId:id,name:items[id].name,mark:items[id].mark,controls:[id],view:'center',point:[x,y,-609.5],
    note:id.startsWith('Nav')?'音频板右列，按下加听对应的导航电台，再按取消。核对 ID、现用旁的台标与本台音量。不会切换发话台或导航源。':
      id.startsWith('Mic')?'左列选发话台，同时选中同一行的接收。看灯与绿色现用值，按住驾驶盘 PTT 才出现 TX。':
      '右列加听或取消加听。已选发话台保持接收。RX 表示有信号，听不到时检查选台和音量。'
  })),
  part('14','PttL','home',[99,71,60],devices[13].note,'Yoke','左座 PTT'),
  part('14','PttR','copilot',[99,71,60],devices[13].note,'RightYoke','右座 PTT'),
  ...breakers,
  {no:'09',view:'altimeter',mark:'IN HG',name:items.StandbyBaro.name,controls:['StandbyBaro'],point:[236,-277,-606.5],
    note:'最右圆表的左下旋钮。按给定气压核对右侧小窗。若备用表已调好，先查左屏是否显示 STD BARO。'},
  {no:'05',view:'display',mark:'PFD Opt',name:'主屏选项',aliases:'STD Baro ALT Units HPA 标准气压',point:[-42.125,-186.7,-610],
    note:'左屏首页下沿第 4 键。ALT Units 只切换 IN 或 HPA。按 STD Baro 进入标准气压，再按恢复原设定。',
    scope:'校表课要另调预选高度。短练退出 STD 后核对 29.86 inHg 和白字 −20 ft，保留顶部青色预选 3500 ft。'},
  key('CDI','导航源',-8.425,-186.7,'左屏首页下沿第 6 键。循环选 GPS、VOR1、VOR2。核对罗盘右侧来源，再看偏差。选到 VOR 时青框跟到对应行。','HSI GPS VOR1 VOR2 偏差 选源 向台归中 航电考核'),
  key('NRST','最近机场',75.825,-186.7,'左屏下沿第 11 键。按下打开最近机场，再按收起。转 FMS 选中 COM 频率，按 ENT 装入待用。','Nearest 左屏查频 查台 航电考核'),
  {no:'10',view:'mfd',mark:'FMS',name:'右屏飞行管理旋钮',aliases:'PUSH CRSR NRST 右屏查频 航电考核 输入航点 同名 IDENT CITY FACILITY',point:[472,-180,-598],
    note:'右屏右下角。退出光标后，大圈换到 NRST 组，小圈找 Nearest Airports，按中心开关光标。有光标时内圈选机场，外圈换栏。直飞窗内圈选字，外圈移位，城市同名时转内圈核对。'},
  {no:'10',view:'mfd',mark:'MENU',name:'右屏页面菜单',point:[479,-134,-610],
    note:'RANGE 下方第一排右键。在 FPL 选 Activate Leg，直飞窗可取消引导，地图页可选 Declutter，机场页可选机场栏或频率栏。转 FMS 选择，按 ENT 确认。'},
  {no:'10',view:'mfd',mark:'ENT',name:'右屏确认',point:[479,-156,-610],
    note:'右屏 FMS 上方右键。先选目标 COM，在 FREQ 按 ENT 后看待用栏。若出现 Load Frequency，转 FMS 选电台与目的格，再按 ENT 写入。'},
  {no:'10',view:'mfd',mark:'CLR',name:'右屏清除',point:[465,-156,-610],
    note:'右屏 FMS 上方左键。短按取消当前选择，长按回导航地图。'},
  {no:'10',view:'mfd',mark:'APT',name:'右屏机场栏',point:[320.725,-186.7,-610],
    note:'最近机场页下沿第 5 键。激活机场栏，转 FMS 选择机场。其他页面的键位功能随屏底文字变化。'},
  {no:'10',view:'mfd',mark:'FREQ',name:'右屏频率栏',point:[354.425,-186.7,-610],
    note:'最近机场页下沿第 7 键。高亮所选机场的频率，按 ENT 后读待用栏或确认装载窗口。仅在该页可用。'},
  {no:'10',view:'mfd',mark:'Detail',name:'地图细节',aliases:'Declutter 图层 简图',point:[404.975,-186.7,-610],
    note:'右屏地图下沿第 10 键。反复按，在 All、-3、-2、-1 间循环，逐档简化道路、空域和机场信息。'},
  {no:'10',view:'mfd',mark:'Engine',name:'发动机菜单',aliases:'EIS',point:[253.325,-186.7,-610],
    note:'右屏下沿第 1 键。按下后看 System。单屏或显示备份时，左屏也可在同一位置打开。'},
  {no:'10',view:'mfd',mark:'System',name:'发动机系统页',aliases:'Fuel Calc',point:[287.025,-186.7,-610],
    note:'先按 Engine，再按下沿第 3 键 System。看 Fuel Calc 下的流量和累计量。按第 11 键 Back 返回。'},
  {no:'10',view:'mfd',readout:418,name:'滑油温度',mark:'OIL TEMP',aliases:'油温 油温表 Oil °F',note:'油压下方。运转样例用华氏度。System 页改看 Oil °F。'},
  {no:'10',view:'mfd',readout:442,name:'排气温度',mark:'EGT',aliases:'排温',note:'常规栏油温下方。仅演示单个排气温度，未模拟气缸头温度 CHT。'},
  {no:'10',view:'mfd',readout:498,name:'左油箱油量',mark:'FUEL QTY L',aliases:'左油量 GAL 分箱油量 左箱 航电考核',note:'在 FUEL QTY 下读 L，表示左箱油量。两侧数字是指示值的教学辅助。'},
  {no:'10',view:'mfd',readout:499,name:'右油箱油量',mark:'FUEL QTY R',aliases:'右油量 GAL 分箱油量 右箱 航电考核',note:'在 FUEL QTY 下读 R，表示右箱油量。两箱指示与累计器独立。'},
  {no:'10',view:'mfd',readout:532,name:'发动机工时',mark:'ENG HRS',aliases:'小时',note:'常规栏的油量与电气区之间，单位为小时。'},
  {no:'10',view:'mfd',readout:396,name:'累计已用油量',mark:'GAL Used',aliases:'Fuel Calc',note:'按 Engine → System，在 Fuel Calc 下读已用量。按流量随时间累计。'},
  {no:'10',view:'mfd',readout:430,name:'计算剩余油量',mark:'GAL REM',aliases:'计算余量 Fuel Calc 航电考核',note:'按 Engine → System，在 GAL Used 下读余量。它取决于累计器起始量，不能代替分箱指示。'},
  {no:'10',view:'mfd',mark:'ACT Leg',name:'右屏激活航段',aliases:'Activate Leg 恢复航段',point:[404.975,-186.7,-610],
    note:'右屏 FPL 页下沿第 10 键，与地图页的 Detail 共用。按 FMS 中心，再转外圈高亮航段终点。若 ACT Leg 灰显，在有效终点按 MENU 查 Activate Leg。两路都不可用时跳过。打开确认窗后核对两端，ENT 激活或 CLR 放弃。'},
  {no:'10',view:'mfd',mark:'PROC',name:'右屏飞行程序',aliases:'程序辨认 离场 进场 进近 Approach',point:[479,-145,-610],
    note:'右屏 FPL 右侧。离场和进场仅辨认。选 Select Approach 预览样例。Load? 只装入，外圈选 Activate? 同时激活。已装入时可选 Activate Approach。'},
  {no:'10',view:'mfd',mark:'FPL',name:'右屏飞行计划',point:[465,-145,-610],
    note:'右屏 D→ 正下方。按 FPL 后按 FMS 中心开光标。高亮航段终点后可按 ACT Leg 或 MENU、ENT。外圈选行，内圈输入，ENT 插入。CLR 询问删除，ENT 确认或 CLR 放弃。'},
  {no:'10',view:'mfd',mark:'D→ · DIRECT-TO',name:'右屏直飞',point:[465,-134,-610],
    note:'右屏 RANGE 下方第一排左键。可带入 NRST 机场标识或用 FMS 手输航点。ENT 停在 Activate?，再按 ENT 激活。用 D→、MENU、ENT 取消。'}
]

// 按可完成的基础动作分级。一个图号可包含反馈不同的多个输入。
export const operation:Record<Control,'基础可操作'|'部分可用'|'仅行程'> = {
  Bat:'基础可操作',Alt:'基础可操作',Standby:'部分可用',Bus1:'部分可用',Bus2:'部分可用',Key:'部分可用',
  Beacon:'部分可用',Landing:'部分可用',Taxi:'部分可用',NavLight:'部分可用',Strobe:'部分可用',Pitot:'部分可用',FuelPump:'基础可操作',
  Dim:'基础可操作',DimStandby:'基础可操作',DimPedestal:'基础可操作',DimAvionics:'基础可操作',YokeMapKnob:'基础可操作',
  FloodLeft:'部分可用',FloodRight:'部分可用',DomeSwitch:'基础可操作',CabinHeat:'仅行程',CabinAir:'仅行程',
  Throttle:'基础可操作',Mixture:'部分可用',FuelShutoff:'基础可操作',FuelSelector:'部分可用',ParkBrake:'部分可用',
  Flaps:'基础可操作',TrimWheel:'部分可用',AltStatic:'仅行程',Roll:'基础可操作',Pitch:'基础可操作',Rudder:'基础可操作',
  BrakeL:'部分可用',BrakeR:'部分可用',Backup:'基础可操作',Heading:'基础可操作',Course:'部分可用',Baro:'基础可操作',StandbyBaro:'基础可操作',
  Altitude:'基础可操作',Range:'部分可用',NAV:'基础可操作',COM:'基础可操作',NAVVolume:'基础可操作',COMVolume:'基础可操作',
  NavListen1:'基础可操作',NavListen2:'基础可操作',Mic1:'基础可操作',Mic2:'基础可操作',Listen1:'基础可操作',Listen2:'基础可操作',PttL:'部分可用',PttR:'部分可用'
}

const basicKeys=['AP','FD','HDG','ALT'] as const
const climbKeys=[...basicKeys,'VS','FLC','NOSE +','NOSE −'] as const
const trackKeys=[...basicKeys,'NAV','APR'] as const

export function pilotKeys(afcs:Afcs|null):readonly AfcsInput['key'][] {
  return !afcs?[]:afcs.track?trackKeys:afcs.verticalSpeed!==null?climbKeys:basicKeys
}

// 静态图鉴汇总所有课。座舱传入当前情景，地面为空。
export function capability(d:Device,pilot:Afcs|null|boolean=true) {
  if (d.mark==='AP DISC') return pilot?'部分可用':'仅辨认'
  if (!d.view) return '选装未装'
  if (d.readout || d.no==='03') return '动态读数'
  if (!d.controls && pilot && (pilot===true?[...climbKeys,...trackKeys]:pilotKeys(pilot)).some(key=>key===d.mark)) return '部分可用'
  if (d.mark==='PROC' || d.mark==='FPL' || d.mark==='D→ · DIRECT-TO' || d.mark==='MENU') return '部分可用'
  if (d.mark==='CDI') return '基础可操作'
  if (['Engine','System','Back'].includes(d.mark)) return '部分可用'
  if (['SOFTKEY','PFD Opt','NRST','FMS','ENT','CLR'].includes(d.mark) && d.view==='display') return '部分可用'
  if (d.no==='10' && ['FMS','ENT','CLR','APT','FREQ','Detail','ACT Leg'].includes(d.mark)) return '部分可用'
  if (!d.controls) return '仅辨认'
  const first=operation[d.controls[0]]
  return d.mark==='AUDIO · DISPLAY BACKUP' || d.controls.some(id=>operation[id]!==first) ? '部分可用' : first
}

// 在按当前机位和屏幕状态派生副本前固定身份。临时软键、内话键等目录外条目没有收藏入口。
for(const d of devices) d.entryId=d.no
for(const d of details) d.entryId??=d.no+':'+d.mark

export function deviceId(d:Device) {
  return d.entryId??''
}

const candidates=new Map([
  ['ADF',['自动定向接收机']],['BOTH',['选油器','点火钥匙']],['ARM',['备用电池']],['黑油门',['油门']],
  ['红钮',['混合比','燃油切断阀']],['油压',['滑油压力','燃油流量']],['电瓶',['主电池','备用电池']],
  ['大红杆',['混合比']],['大红柄',['混合比']],['红色大手柄',['混合比']],
  ['混合比手柄',['混合比']],['红色混合比手柄',['混合比']],
  ['小红钮',['燃油切断阀']],['断油手柄',['燃油切断阀']],['断油阀',['燃油切断阀']],
  ['黑屏',['主飞行显示器','多功能显示器','航电汇流条 2']],['右屏不亮',['航电汇流条 2','多功能显示器']],
  ['副屏不亮',['航电汇流条 2','多功能显示器']],['右屏黑屏',['航电汇流条 2','多功能显示器']],
  ['带转',['点火钥匙','发动机转速']],['自持',['发动机转速','点火钥匙']],['预注',['电动燃油泵','混合比','燃油流量']],
  ['主电瓶',['主电池']],['备用电瓶',['备用电池']],['AVIONICS',['航电电源']]
])

export function findDevices(query:string) {
  const term=query.trim().toUpperCase().replace(/^图\s*(\d{1,2})$/,(_,n:string)=>n.padStart(2,'0'))
  if (!term || /^\d\d$/.test(term)) return [...devices,...details].filter(d=>!term || d.no===term)
  const alias=/^红色?的?(那个|把手|手柄|杆|柄|钮|旋钮)?$/.test(term) ? '红钮' : term
  const priority=candidates.get(alias) ?? []
  const all=[...details,...devices]
  const first=priority.map(name=>all.find(d=>d.name===name)!)
  const rest=all.filter(d=>!first.includes(d) && [d.no,d.name,d.mark,d.aliases,
    ...(d.controls ?? []).flatMap(k=>[items[k].name,items[k].mark])]
    .join(' ').toUpperCase().includes(term))
  const rank=(d:Device)=>d.name===term || d.mark===term ? 0 : 1
  return [...first,...rest.sort((a,b)=>rank(a)-rank(b))]
}

export function explain(id:Control) {
  return details.find(d=>d.controls?.includes(id)) ?? devices.find(d=>d.controls?.includes(id))
}
