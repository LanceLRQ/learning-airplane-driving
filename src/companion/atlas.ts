import { matchesClassroom, type ClassroomLevel } from '../classroom'
import { coverage, levels } from '../cockpitCoverage'
import { details, findDevices, type Device } from '../devices'
import type { DetailSpot } from './figures'

export type AtlasEntry = typeof coverage[number] & {
  spot?:DetailSpot
  position:string
  purpose:string
  feedback:string
}

// 与冷舱伴学共用定位图。图框可能覆盖一组开关，文字再指出具体哪一片。
const startup:Record<string,[DetailSpot,string,string,string]> = {
  主电源:['battery','左屏左下方，备用电池拨杆下方的红色双联开关。','左片 ALT 控制发电机，右片 BAT 接通主电池。','核对两片的位置。接通 BAT 后，主母线 M 应有电压。'],
  主电池:['battery','红色 MASTER 的右半片 BAT。','给主母线、起动机和电泵供电。','接通后看 VOLTS 左列 M。左屏也能靠备用电池点亮。'],
  发电机:['battery','红色 MASTER 的左半片 ALT。','发动机运转后，发电机才能供电并给电池充电。','对照启动前后的 VOLTS、AMPS 和 LOW VOLTS 告警。'],
  备用电池:['standby','红色 MASTER 正上方的 STBY BATT 小拨杆。','ARM 允许备用电池单独给必要设备供电。','主电源关闭时，拨到 ARM 后左屏可点亮。看必要母线 E 电压和备用电池 S 电流。'],
  测试指示灯:['standby','STBY BATT 拨杆右侧的小圆灯。','课堂图中绿灯表示拨杆在 TEST 位，仅凭灯亮过无法判断容量。','游戏按本局检查单保持 TEST 并观察绿灯，松开后核对回 OFF。'],
  航电电源:['avionics','红色 MASTER 右边的白色双联开关。','BUS 1 和 BUS 2 分别给两路航电设备供电。','核对两片位置。两路接通后观察右屏自检。'],
  '航电汇流条 1':['avionics','白色 AVIONICS 开关的左半片。','供前部和主屏风扇，也给主屏和发动机数据等提供另一供电路径。','单看主屏亮着不能确定 BUS 1 接通。'],
  '航电汇流条 2':['avionics','白色 AVIONICS 开关的右半片。','供右屏、应答机、NAV 2、COM 2、音频板及选装自动驾驶。','主电源接通时，看右屏自检和发动机栏的位置。'],
  导航源:['cdi','左屏首页下沿第 6 键。','选择罗盘使用的导航源。','按 CDI 循环选择 GPS、VOR1、VOR2。选择 VOR 时，青框跟到对应行。手动切换青框不切源。'],
  航道:['crs','右框中部 CRS / BARO 的小内圈。','转动选择 VOR 航道，按压向台归中。','核对有效台标、偏差杆和 TO / FROM。没有有效信号时不能归中。'],
  气压设定:['height','左屏右框 CRS / BARO 的大外圈。','调整气压基准。','气压窗在高度带下方。STD 时读标准状态，退出 STD 后核对数值和 IN 或 hPa 单位。静压不变时，调高气压设定，白字指示高度增大。'],
  预选高度:['height','左屏左下角 ALT 旋钮。','外圈调千英尺，内圈调百英尺。','顶部青字改变，中间白字不变。'],
  预选航向:['hsi','左屏左框 HDG 旋钮。','转动预选航向，按下同步。','青色游标回到罗盘正上方，机头航向不变。'],
  右屏激活航段:['actLeg','右屏飞行计划页下沿第 10 键，地图页同位置为 Detail。','高亮航段终点，按 ACT Leg 进入确认。','若灰显，在有效终点按 MENU 找 Activate Leg。核对两端后 ENT 激活或 CLR 放弃。两路都不可用时跳过。直飞会改变引导方式。'],
  飞行程序:['proc','左屏右框，FPL 右侧、MENU 下方。','辨认离场、进场和进近，选择进近。','核对机场、进近和过渡点。Load 只接在计划后，Activate 同时激活。'],
  右屏飞行程序:['mfdProc','右屏右框，FPL 右侧、MENU 下方。','预览、装入或激活进近。离场和进场只辨认。','已装入时可按 PROC 选 Activate Approach。对照左屏目标和右屏品红线。'],
  飞行计划:['fpl','左屏右框，D→ 和 CLR 之间。','打开飞行计划，默认有光标。','外圈选行，内圈输入，ENT 立即插入。选中终点后可按 MENU 选 Activate Leg。按 CLR 看到 Remove? 后可再按 CLR 放弃。'],
  右屏飞行计划:['mfdFpl','右屏右框，D→ 和 CLR 之间。','显示活动飞行计划，按 FMS 中心开光标。','青色三角指插入位置，品红箭头指活动段。高亮终点可按 ACT Leg，或在 MENU 选 Activate Leg。录入时用 ENT 逐点确认，两屏同步。'],
  直飞:['direct','左屏 RANGE 下方第一排左键，MENU 左侧。','用高亮标识或手输航点预览直飞。','一次 ENT 高亮 Activate?，再次 ENT 才激活。看左屏目标和右屏品红路线。'],
  页面菜单:['pfdMenu','左屏 RANGE 下方第一排右键。','在直飞窗内打开取消菜单，或在 FPL 选 Activate Leg。','选 Cancel Direct-To NAV 按 ENT，有计划时核对最近航段。'],
  右屏直飞:['mfdDirect','右屏 RANGE 下方第一排左键。','从 NRST 机场栏或手输航点预览直飞。','一次 ENT 高亮 Activate?，再次 ENT 激活。CLR 退出，已生效的目标保留。'],
  最近机场:['nrst','左屏下沿第 11 键，标签 NRST 或 Nearest。','打开附近的机场和频率列表，再按一次关闭。','看机场标识和 COM 两列。若显示 Back，先退出子页。'],
  飞行管理旋钮:['fms','左屏右下角，标有 PUSH CRSR。','在最近机场列表里移动光标，或在直飞窗输入航点。','列表中选标识或频率。直飞窗内圈选字、外圈移位，按中心开关光标。'],
  清除:['clr','左屏 FMS 上方左键。','退出最近机场资料或列表。','资料页按一次回列表，再按一次收起，电台频率不变。'],
  确认:['ent','左屏 FMS 上方右键。','接受当前高亮项。','标识打开机场资料，频率装入青框所在台的待用。'],
  主飞行显示器:['pfd','左座驾驶盘正上方的大屏。','显示姿态、空速和高度。单屏启动时左侧还显示发动机仪表。','自检完成后查找 RPM。黑屏、空白或红叉都不能当作零。'],
  右屏飞行管理旋钮:['mfdFms','右屏右下角 PUSH CRSR。','切换页面组、翻页和输入航点。','关闭光标，外圈换到 NRST，内圈选 Nearest Airports，按中心激活光标。直飞窗内圈选字、外圈移位，同名城市转内圈核对。'],
  右屏页面菜单:['menu','右屏 RANGE 下方第一排右键。','打开当前页面的菜单。','在 FPL 选 Activate Leg，直飞窗可取消引导，地图页可选 Declutter，机场页可选机场或频率窗口。'],
  右屏确认:['mfdEnt','右屏 FMS 上方右键。','确认高亮选项。','先选目标 COM，频率行按 ENT 后先读待用。若出现 Load Frequency，选目标格再确认。'],
  右屏清除:['mfdClr','右屏 FMS 上方左键。','短按取消，长按回地图。','取消装载后原频率不变，长按返回 Navigation Map。'],
  右屏机场栏:['apt','右屏下沿第 5 键。图为地图页，仅对照键位。','在最近机场页把光标移到机场栏。','转内圈或按 ENT 换行，频率栏跟着更新。'],
  右屏频率栏:['freq','右屏下沿第 7 键。图为地图页，仅对照键位。','在最近机场页把光标移到频率栏。','高亮 COM 数字，ENT 后读选中台待用栏。若出现装载窗口再选择并确认。'],
  地图量程:['range','右屏右框中部，标有 PUSH PAN。','转动缩放地图。按下切换指针。','移动指针后地图平移，再按回中。NM 表示海里。'],
  地图细节:['detail','右屏地图页下沿第 10 键，上方显示 Detail。','循环调整地图信息密度。','从 All 逐档简化，观察道路、空域和机场符号的变化。'],
  多功能显示器:['two','音频面板右侧的大屏。','显示地图，正常双屏布局下也显示发动机仪表。','右屏就绪后，在地图左边找 RPM 和 OIL PRES。'],
  停车刹车:['brake','左座驾驶盘下方、脚蹬上方的黑色手柄。','松开脚刹后仍保持飞机静止。','看手柄是否拉出后朝下，或游戏是否提示已锁定。'],
  襟翼手柄:['flaps','红色混合比手柄右侧的白色小柄，旁边有档位刻度。','选择襟翼档位。','比较白柄所在档位和左边的实际位置指针。手柄已动时指针可能还没到。'],
  升降舵配平:['trim','中央台左侧的黑色竖轮，旁边标有 TAKEOFF。','用来减轻持续推拉驾驶盘的手力。','观察轮旁的配平指示。起飞前按游戏清单核对位置。'],
  方向舵脚蹬:['heel','驾驶盘下方，左右脚蹬下部的横条。','操纵方向舵，滑行时也联动前轮。','低速向前滑动时小量输入，看机头是否转向同一侧。'],
  左侧脚刹:['toe','左脚蹬上部的格纹踏面。','用脚尖控制左主轮制动。','与右侧同时均匀制动时速度应下降。只压左侧会有向左偏的趋势。'],
  右侧脚刹:['rightToe','右脚蹬上部的格纹踏面。','用脚尖控制右主轮制动。','与左侧同时均匀制动时速度应下降。只压右侧会有向右偏的趋势。'],
  断路器:['breakers','点火钥匙右边的多排黑色圆帽。','保护对应设备的电路。','检查是否有单独突出的圆帽。'],
  点火钥匙:['key','仪表板左下方，断路器左侧。','选择点火档位，START 让起动机带转。','松开后看钥匙是否回到 BOTH，转速能否持续。'],
  混合比:['mix','面板下沿，黑色油门右侧的大红柄。','调节燃油与空气的比例。推入调富，拉到底切断供油。','冷机预注时，开泵推富后看 FFLOW 上升，拉到底后看流量回落。'],
  燃油切断阀:['shutoff','中央台下部，白色选油器上方的小红钮。','控制燃油通路的通断。推入打开，拉出关闭。','看小红钮是否推到底。面板上的大红柄另管混合比。'],
  选油器:['selector','两座之间的地板上，小红钮下方的白色旋柄。','选择左油箱、双油箱或右油箱供油。','核对指向 LEFT、BOTH 还是 RIGHT。冷舱练习使用 BOTH。'],
  油门:['throttle','面板下沿，红色混合比左侧的大黑柄。','调节发动机进气量。','发动机运转后，微调黑柄并观察 RPM 的变化。'],
  电动燃油泵:['pump','灯光开关下排，绿色加温开关左侧的白色拨杆。','冷机预注时将燃油送往发动机。','开泵后还要看油路和混合比。推富时观察 FFLOW 是否上升。'],
  防撞信标灯:['beacon','灯光开关上排最左侧。','提示周围人员发动机即将启动。','有主电源且 BCN 接通时，从游戏外部视角查看垂尾顶的红灯。'],
  航行灯:['nav','灯光开关上排，TAXI 与 STROBE 之间。','显示飞机的位置和方向。','有主电源且 NAV 接通时，从机外看左红、右绿的翼尖灯和白色尾灯。'],
  空速管加温:['heat','燃油泵右侧的绿色开关。','主电源给左翼下的空速管加温元件供电。','核对 ON 或 OFF。停机用主电池时，课堂示例在加温后 AMPS 的 M 列更负，只表示放电增大。'],
  发动机转速:['revs','发动机栏顶部。单屏时看左屏，正常双屏时看右屏。','RPM 表示发动机每分钟的转数。起动机带转也会让它上升。','松开钥匙后看转速能否持续，随后还要核对滑油压力。'],
  燃油流量:['flow','发动机栏 RPM 下方、OIL PRES 上方。','FFLOW 显示每小时流过的燃油量，单位 GPH。它不能说明润滑压力。','预注时流量可上升，此时转速仍为零。'],
  滑油压力:['oil','发动机栏 FFLOW 下方、OIL TEMP 上方。','OIL PRES 显示发动机的润滑油压力，单位 PSI。燃油流量另看 FFLOW。','点火后看压力是否上升并进入绿区。异常或读不清就停止本轮游戏。'],
  发动机菜单:['eisMenu','发动机栏下方第 1 键。','切换发动机相关软键。','核对 System 与 Back 标签。'],
  发动机系统页:['system','先按 Engine，再找 System。','查看滑油和燃油计算数据。','出现 Fuel Calc 后看 FFLOW、GAL Used、GAL REM。'],
  滑油温度:['eisStrip','发动机栏的油压下方。','显示滑油温度。','常规栏看 OIL TEMP，系统页读 Oil °F。'],
  排气温度:['eisStrip','常规栏的油温下方。','EGT 表示排气温度。','区别于气缸头温度 CHT，课堂只示意单个 EGT。'],
  左油箱油量:['eisStrip','发动机栏下部 FUEL QTY 的 L 标记。','查看左箱指示。','与 R 指示分开读。图仅用于定位，横线代表无数据。'],
  右油箱油量:['eisStrip','发动机栏下部 FUEL QTY 的 R 标记。','查看右箱指示。','与 L 指示分开读。图仅用于定位，横线代表无数据。'],
  发动机工时:['eisStrip','常规栏的油量和电气区之间。','读累计工时。','末位表示十分之一小时。图中 ENG HRS 的横线表示没有工时数据。'],
  累计已用油量:['system','Engine → System，Fuel Calc 下方。','读累计已用的美制加仑数。','FFLOW 是流量，GAL Used 才是累计量。'],
  计算剩余油量:['system','Engine → System，GAL Used 下方。','读累计器计算的剩余量。','与两箱指示合计不同，先核对累计器起始量。'],
  母线电压:['power','发动机栏下方的 VOLTS，左列 M、右列 E。','M 表示主母线电压，E 表示必要母线电压。','对比启动前后的两列电压，再核对电池电流和低压告警。'],
  电池电流:['power','发动机栏 VOLTS 下方的 AMPS，左列 M、右列 S。','M 表示主电池电流，S 表示备用电池电流。','正值表示充电，负值表示放电，接近零时净电流很小。']
}

const areas:Partial<Record<NonNullable<Device['view']>,string>> = {
  altimeter:'双屏下方三只圆表的最右边',breakers:'点火钥匙右侧断路器排',home:'左座前方',power:'左屏左下方',display:'左屏边框',lower:'左屏下方',ignition:'左座仪表板下方',
  map:'左座驾驶盘下缘',air:'副驾驶位前方',center:'两块大屏之间',engine:'中央面板下部',
  console:'两座之间的中央台',pedals:'左座脚舱',copilot:'副驾驶位',mfd:'右屏边框',overhead:'前排上方',dome:'后排上方'
}

// 跳过仅适用于网页三维座舱的鼠标动作。
const descriptions:Record<string,string> = {
  暖风:'成对拉钮的左侧，控制暖风开度。',
  座舱进气:'暖风右侧的黑色拉钮，调节舱外进气。',
  升降舵配平:'左侧带凹槽的竖轮。看旁边指针与 NOSE UP 和 DOWN 的相对位置。',
  左座驾驶盘:'转动和推拉分别控制滚转与俯仰。',
  右座驾驶盘:'与左座驾驶盘相连，两侧同步运动。',
  通信音量:'右上角的 VOL 旋钮调整青框所在台的接收音量。待用栏短暂显示百分比。'
}

const atlas=coverage.map((entry):AtlasEntry=>{
  const {device}=entry
  const info=startup[device.name]
  if (info) {
    const [spot,position,purpose,feedback]=info
    return {...entry,spot,position,purpose,feedback}
  }
  const position=device.view ? areas[device.view]! : '本机未安装'
  return {...entry,position,purpose:descriptions[device.name] ?? device.note,feedback:''}
})

const candidates=new Map([
  ['ADF',['自动定向接收机']],['BOTH',['选油器','点火钥匙']],['ARM',['备用电池']],['黑油门',['油门']],
  ['红钮',['混合比','燃油切断阀']],['油压',['滑油压力','燃油流量']],['电瓶',['主电池','备用电池']],
  ['大红杆',['混合比']],['大红柄',['混合比']],['红色大手柄',['混合比']],
  ['混合比手柄',['混合比']],['红色混合比手柄',['混合比']],
  ['小红钮',['燃油切断阀']],['断油手柄',['燃油切断阀']],['断油阀',['燃油切断阀']],
  ['主电瓶',['主电池']],['备用电瓶',['备用电池']],['AVIONICS',['航电电源']]
])

export function searchAtlas(query:string,level?:ClassroomLevel):AtlasEntry[] {
  const term=query.trim().toUpperCase().replace(/^图\s*(\d{1,2})$/,(_,n:string)=>n.padStart(2,'0'))
  const entries=level?atlas.filter(e=>matchesClassroom(e.classroom,level)):atlas
  if (!term) return entries
  if (term==='可读' || term==='未证实') return entries.filter(e=>matchesClassroom(e.classroom,term))
  if (term==='待核' || term==='游戏待核') return entries.filter(e=>e.game==='游戏待核')
  if (levels.some(level=>level===term)) return entries.filter(e=>e.level===term)
  const alias=/^红色?的?(那个|把手|手柄|杆|柄|钮|旋钮)?$/.test(term) ? '红钮' : term
  const priority=candidates.get(alias) ?? []
  const matches=findDevices(term)
  const first=priority.flatMap(name=>entries.filter(entry=>entry.device.name===name))
  const rest=entries.filter(entry=>matches.includes(entry.device) && !first.includes(entry))
  if (!/^\d\d$/.test(term)) {
    const rank=({device}:AtlasEntry)=>device.name===term || device.mark===term ? 0 : details.includes(device) ? 1 : 2
    rest.sort((a,b)=>rank(a)-rank(b))
  }
  return [...first,...rest]
}
