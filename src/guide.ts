import { Raycaster, type Camera, type Object3D, type Vector3 } from 'three'
import { items } from './catalog'
import { readings, type Control, type Panel } from './panel'
import type { View } from './Seat'

// 按 172S NAV III 图 7-2 的原始顺序。坐标为毫米，活动件用相对支点的局部坐标。
type Entry = {
  name:string
  mark:string
  note:string
  aliases?:string
  controls?: Control[]
  view?: View
  point?: [number,number,number]
  node?: string
  readout?: number
}

const entries: Entry[] = [
  { name:'主电源',mark:'MASTER · ALT / BAT',aliases:'电瓶 总电门',view:'power',point:[-213,-180,-612],
    controls:['Alt','Bat'],note:'红色双联开关。左半控制发电机，右半接通主电池。留意两片之间的联锁。' },
  { name:'备用电池',mark:'STBY BATT',view:'power',node:'Standby',point:[0,0,15],controls:['Standby'],
    note:'ARM 允许备用电池为必要设备供电。按住 Shift 点按红色拨杆可测试，松开回到 OFF。' },
  { name:'测试指示灯',mark:'TEST',view:'power',node:'TestLamp',point:[0,0,0],
    note:'备用电池开关右侧的绿色灯。在本机的正常状态演示中，保持 TEST 时亮起。' },
  { name:'航电电源',mark:'AVIONICS · BUS 1 / 2',view:'power',point:[-178,-180,-612],controls:['Bus1','Bus2'],
    note:'白色双联开关分别控制两路航电汇流条。观察 BUS 2 断开时发动机仪表移到哪块屏幕。' },
  { name:'主飞行显示器',mark:'PFD',aliases:'G1000 主屏 主飞显',view:'display',point:[0,-100,-620],
    controls:['Heading','Course','Baro','Altitude','NAV','COM','NAVVolume','COMVolume'],
    note:'左侧大屏集中显示姿态、空速和高度。副屏不可用时，还能在左边缘看到发动机数据。' },
  { name:'备用空速表',mark:'AIRSPEED · KNOTS',view:'engine',point:[89,-249,-616],
    note:'三个圆表中最左边的一个。刻度单位是节，表示飞机相对空气的速度。静态示意。' },
  { name:'音频面板',mark:'AUDIO · DISPLAY BACKUP',view:'center',point:[173,-181,-608],controls:['Backup'],
    note:'两块大屏中间的窄面板。下方红键可切换显示备份，收发话按键仅供辨认。' },
  { name:'备用姿态仪',mark:'ATTITUDE',aliases:'人工地平仪',view:'engine',point:[175,-249,-616],
    note:'蓝天与棕色地面之间的分界线可用来判断俯仰和坡度。静态示意。' },
  { name:'备用高度表',mark:'ALTIMETER',view:'engine',point:[261,-249,-616],
    note:'右侧圆表显示气压高度。右边的小窗是气压设定，本表独立于主屏的 BARO 旋钮。静态示意。' },
  { name:'多功能显示器',mark:'MFD · EIS',aliases:'G1000 副屏 转速 RPM 燃油流量 机油 滑油压力 油压 OIL 电压 电流 发动机',
    view:'mfd',point:[346,-100,-620],controls:['Range'],
    note:'右屏左侧的发动机仪表区显示转速、燃油流量、油压和电气读数。航图为虚构场景，可调整量程。' },
  { name:'应急定位发射机',mark:'ELT',view:'copilot',point:[519,-45,-612],
    note:'副屏右上侧的红色遥控件，用于应急定位设备。这里仅供辨认。' },
  { name:'小时计',mark:'HOURS · HOBBS',aliases:'计时器',view:'copilot',point:[561,-52,-619],
    note:'ELT 右侧的数字窗表示累计工作小时。末位为十分之一小时，本模型显示固定样本。' },
  { name:'自动定向接收机',mark:'KR 87 · ADF',note:'这是手册中的选装设备。本机在对应区域采用储物盒，未安装该接收机。' },
  { name:'驾驶盘通话键',mark:'MIC / PTT',aliases:'发话键',view:'copilot',node:'RightYoke',point:[99,71,60],
    note:'驾驶盘右侧握把上的话筒键用于按住发话，仅供辨认。驾驶盘隐藏时请先恢复显示。' },
  { name:'储物盒',mark:'GLOVE BOX',view:'copilot',point:[501,-228,-612],
    note:'副屏下方带锁扣的储物空间，位于副驾驶盘后侧。盒盖仅供辨认。' },
  { name:'暖风',mark:'CABIN HT',view:'air',node:'CabinHeat',point:[0,0,16],controls:['CabinHeat'],
    note:'副座前方成对拉钮的左侧。向下拖动拉出，演示暖风开度。' },
  { name:'座舱进气',mark:'CABIN AIR',view:'air',node:'CabinAir',point:[0,0,16],controls:['CabinAir'],
    note:'暖风右侧的黑色拉钮。向下拖动拉出，演示舱外进气开度。' },
  { name:'襟翼手柄',mark:'WING FLAPS',view:'engine',node:'Flaps',point:[-6,0,35],controls:['Flaps'],
    note:'右侧白柄选择档位，左侧小指针表示实际位置。断电时手柄仍能动，电动机构会停下。' },
  { name:'混合比',mark:'MIXTURE',aliases:'富油 贫油 红钮',view:'engine',node:'Mixture',point:[0,0,22],controls:['Mixture'],
    note:'黑色油门右边的红色大旋钮。向上拖动推入增加供油，向下拖到底切断混合气。' },
  { name:'手持话筒',mark:'HAND MIC',aliases:'麦克风 手咪',view:'console',point:[204,-493,-522],
    note:'配平轮右侧带卷线的手持话筒，侧面有发话按钮。仅供辨认。' },
  { name:'燃油切断阀',mark:'FUEL SHUTOFF',aliases:'油路 红钮',view:'console',node:'FuelShutoff',point:[0,0,32],controls:['FuelShutoff'],
    note:'中央台下部的小红钮。拉出关闭供油通路，推入打开。下方的白柄另外负责选油。' },
  { name:'选油器',mark:'FUEL SELECTOR',aliases:'油箱',view:'console',node:'FuelSelector',point:[0,20,-17],controls:['FuelSelector'],
    note:'两座之间的白色旋柄。左右拖动选左油箱、两侧或右油箱。演示默认两侧都有燃油。' },
  { name:'附件电源',mark:'POWER OUTLET · 12V',aliases:'插座',view:'console',point:[171,-609,-554],
    note:'中央台正面的带盖电源插座。仅供辨认。' },
  { name:'外部音频输入',mark:'AUX AUDIO',aliases:'插孔',view:'console',point:[143,-611,-560],
    note:'12V 附件插座旁的小圆孔，用来接入外部音源。仅供辨认。' },
  { name:'升降舵配平',mark:'ELEV TRIM',view:'console',point:[126,-498,-530],controls:['TrimWheel'],
    note:'中央台左侧带凹槽的竖轮。上下拖动，观察旁边指针与 NOSE UP 和 DOWN 的相对位置。' },
  { name:'油门',mark:'THROTTLE',aliases:'节流阀',view:'engine',node:'Throttle',point:[0,0,20],controls:['Throttle'],
    note:'混合比左边的黑色大旋钮。向上拖动推入，发动机运转后可在 RPM 表看到响应。' },
  { name:'复飞按钮',mark:'GA · GO AROUND',view:'engine',point:[138,-375,-615],
    note:'油门左下的小黑按钮，与飞行指引的复飞模式有关。仅供辨认。' },
  { name:'备用静压源',mark:'ALT STATIC',aliases:'红钮',view:'engine',node:'AltStatic',point:[0,0,5],controls:['AltStatic'],
    note:'黑色油门左上方的小红拉钮。这里只演示开关行程，不计算静压误差。' },
  { name:'地图灯',mark:'MAP LIGHT',view:'map',node:'YokeMapKnob',point:[0,-1,0],controls:['YokeMapKnob'],
    note:'左座驾驶盘下缘的调光轮。接通 NAV 后调亮，光源随驾驶盘移动。隐藏驾驶盘时请先恢复显示。' },
  { name:'停车刹车',mark:'PARK BRAKE',aliases:'驻车制动 手刹',view:'pedals',node:'ParkBrake',point:[-47,-3,14],controls:['ParkBrake'],
    note:'左座仪表板下沿的手柄。向下拖动，观察它先拉出再旋转锁定。向上拖动松开，也可单击切换。' },
  { name:'断路器',mark:'CIRCUIT BREAKERS',aliases:'跳开关',view:'ignition',point:[-121,-356,-618],
    note:'钥匙旁排列的多行圆帽。用缩写辨认受保护的设备，部分额定值留空，未模拟跳闸。' },
  { name:'电气开关排',mark:'LIGHTS · FUEL PUMP · PITOT HEAT',aliases:'电泵',
    view:'lower',point:[-122,-229,-604],controls:['Beacon','Landing','Taxi','NavLight','Strobe','FuelPump','Pitot'],
    note:'上排为机外灯，下排有燃油泵和空速管加温。开启电泵后可结合混合比观察燃油流量。' },
  { name:'点火钥匙',mark:'MAGNETOS / START',aliases:'磁电机 起动 启动',view:'ignition',point:[-211,-351,-601],controls:['Key'],
    note:'单击进一档，按 Shift 单击退一档。在 BOTH 按住钥匙带转，松手回到 BOTH。' },
  { name:'面板调光',mark:'DIMMING',aliases:'亮度 背光',view:'power',point:[-215,-239,-599],controls:['Dim','DimStandby','DimPedestal','DimAvionics'],
    note:'四个调光旋钮分别负责开关与断路器、备用仪表、中央台和航电。航电最低档使用自动亮度。' }
]

export type Device = Entry & { no:string }
export const devices:Device[] = entries.map((d,i)=>({...d,no:String(i+1).padStart(2,'0')}))

// 同一图号下的控件沿用面板的名称和标识。坐标跟随活动件，标记随拨杆和手柄移动。
function part(no:string, id:Control, view:View, point:Device['point'], note:string, node:string=id, aliases?:string): Device {
  const {name,mark} = items[id]
  return {no,name,mark,view,node,point,controls:[id],note,aliases}
}
function key(mark:string, name:string, x:number, y:number, note:string): Device {
  return {no:'05',name,mark,view:'display',point:[x,y,-610],note:note+'这里仅供辨认。'}
}

export const details:Device[] = [
  part('01','Bat','power',[0,0,6],'MASTER 右半片。主电池给母线供电，单独接通也能点亮主屏。'),
  part('01','Alt','power',[0,0,6],'MASTER 左半片。接通后仍要等发动机运转，再看电压和电流变化。'),
  part('04','Bus1','power',[0,0,6],'白色联排开关的左半片。在本练习中可对照主电池电流观察负载变化。'),
  part('04','Bus2','power',[0,0,6],'白色开关右半片。主电池接通时，观察右屏自检及左屏发动机读数的转移。'),
  part('05','Heading','display',[0,0,8],'主屏左边的单层旋钮。转动后看罗盘外侧蓝色标记，机头朝向不会跟着变化。'),
  part('05','Course','display',[0,0,7],'CRS / BARO 的内圈。转动后查看罗盘内绿色航道指针。','CourseInner'),
  part('05','Baro','display',[-7,0,7],'CRS / BARO 靠近面板的大外圈。调整后留意主屏高度带下方的气压值，当前高度为固定示意。','Course'),
  part('05','Altitude','display',[0,0,7],'左下角同轴旋钮，外圈按千英尺调整，内圈按百英尺调整。预选值显示在高度带上方。','AltitudeInner'),
  part('05','NAV','display',[0,0,7],'左侧双层旋钮，外圈粗调，内圈细调。观察左上角 NAV1 待用频率。','NAVInner'),
  part('05','COM','display',[0,0,7],'右侧双层旋钮。外圈调整数，内圈调小数。观察右上角 COM1 待用频率。','COMInner'),
  part('05','NAVVolume','display',[0,0,7],'左上角 VOL 控制导航接收音量。这里只演示旋钮行程，未接收电台。'),
  part('05','COMVolume','display',[0,0,7],'右上角 VOL 控制通信音量。它不会改变本网页的发动机音效。'),
  part('07','Backup','center',[0,0,3],'音频面板下方的红键。两屏工作时按下，可比较备用显示和常规双屏布局。'),
  part('10','Range','mfd',[0,0,7],'右屏右侧的量程旋钮，调整航图的显示范围。可在七档之间切换。','MfdRange'),
  part('32','Beacon','power',[0,-5,15],'上排最左侧，控制防撞信标灯。可观察开关位置和用电变化。'),
  part('32','Landing','power',[0,-5,15],'BCN 右侧，控制着陆灯。与相邻的 TAXI 滑行灯分开。'),
  part('32','Taxi','power',[0,-5,15],'上排正中，控制滑行灯。可与左边的着陆灯分别开关。'),
  part('32','NavLight','power',[0,-5,15],'上排右数第二个，控制航行灯。接通后还可试左座驾驶盘下的地图灯。'),
  part('32','Strobe','power',[0,-5,15],'上排最右侧的频闪灯开关。这里只演示机械位置。'),
  part('32','FuelPump','power',[0,-5,15],'下排白色拨杆。电泵工作时，燃油通路和混合比会影响流量读数。','FuelPump','电泵'),
  part('32','Pitot','power',[0,-5,15],'下排绿色拨杆，控制空速管加温。可观察用电变化，不模拟结冰。'),
  part('34','Dim','power',[0,0,12],'左上旋钮，调节开关排和断路器铭牌的背光。'),
  part('34','DimStandby','power',[0,0,12],'右上旋钮，调节备用仪表和磁罗盘照明。'),
  part('34','DimPedestal','ignition',[0,0,12],'左下旋钮，调节中央台铭牌照明。和黑色配平轮分开。'),
  part('34','DimAvionics','ignition',[0,0,12],'右下旋钮，调节屏幕和航电按键的亮度。最低档采用自动亮度。'),
  part('A1','FloodLeft','overhead',[0,0,0],'左座上方的照明按钮。夜间可观察前排左侧亮度变化。'),
  part('A2','FloodRight','overhead',[0,0,0],'右座上方的照明按钮。可与左座的灯分别控制。'),
  part('A3','DomeSwitch','dome',[0,0,0],'后排头顶的按钮。主电池供电时点亮后舱及翼下照明。'),
  {no:'A4',name:'左座驾驶盘',mark:'YOKE',view:'home',node:'Yoke',point:[0,0,42],controls:['Roll','Pitch'],
    note:'左右拖动可转盘，上下拖动可推拉。副驾驶盘同步，松手回中。'},
  {no:'A5',name:'右座驾驶盘',mark:'YOKE',view:'copilot',node:'RightYoke',point:[0,0,42],controls:['Roll','Pitch'],
    note:'与左座相连。分别试试转动和推拉，再试试同时沿两个方向拖动。'},
  part('A6','Rudder','pedals',[0,85,38],'踩住下部横杆。两侧脚蹬相向运动，副座同步。','PedalL'),
  part('A7','BrakeL','pedals',[0,51,-14],'左脚蹬上方的大踏面。按住观察踏面单独转动。'),
  part('A8','BrakeR','pedals',[0,51,-14],'右脚蹬上方的大踏面。脚尖刹车与下部的方向舵横杆作用不同。'),
  key('NAV ↔','导航换频',-119,-30,'在现用和待用导航频率之间切换。'),
  key('COM ↔','通信换频',119,-30,'在现用和待用通信频率之间切换。'),
  key('AP','自动驾驶',-134,-104,'控制自动驾驶接通和断开。'),
  key('FD','飞行指引',-119,-104,'控制飞行指引，指引杆给出姿态参考。'),
  key('HDG','航向模式',-134,-115,'选择航向模式。上方的旋钮设置目标航向。'),
  key('ALT','高度保持',-119,-115,'选择高度保持模式。与下方预选高度旋钮区分。'),
  key('NAV','导航模式',-134,-126,'选择导航跟踪模式。与上方的电台调频旋钮区分。'),
  key('VNV','垂直导航',-119,-126,'选择垂直导航模式。'),
  key('APR','进近模式',-134,-137,'选择进近模式。'),
  key('BC','反航道模式',-119,-137,'选择反航道模式。'),
  key('VS','垂直速度模式',-134,-148,'选择以垂直速度为目标的模式。'),
  key('FLC','高度改变模式',-119,-148,'在改变高度时以空速为目标。'),
  key('NOSE +','抬头调整',-134,-158,'调整当前垂直模式下的目标值。'),
  key('NOSE −','低头调整',-119,-158,'与左侧键成对使用，作用取决于垂直模式。'),
  key('D→ · DIRECT-TO','直飞',119,-134,'用于选择直飞的目标航点。'),
  key('MENU','页面菜单',133,-134,'查看当前页面的可用选项。'),
  key('FPL','飞行计划',119,-145,'查看或编辑飞行计划。'),
  key('PROC','飞行程序',133,-145,'查看离场、进场和进近程序。'),
  key('CLR','清除',119,-156,'取消输入或关闭菜单。'),
  key('ENT','确认',133,-156,'接受输入或选中当前条目。'),
  key('FMS','飞行管理旋钮',126,-180,'双层旋钮用于翻页和输入，按下可切换光标。'),
  key('SOFTKEY','屏幕软键',-9,-187,'底部十二个按键的作用取决于屏上相邻的标签。'),
  {no:'10',view:'mfd',readout:170,name:'发动机转速',mark:'RPM',note:'看指针和数字。起动机也能让读数离开零，松开钥匙后再看能否维持。'},
  {no:'10',view:'mfd',readout:281,name:'燃油流量',mark:'FFLOW · GPH',note:'表示每小时通过的燃油量。与油箱里还剩多少燃油分开看。'},
  {no:'10',view:'mfd',readout:366,name:'滑油压力',mark:'OIL PRES · PSI',aliases:'油压 机油',note:'这里是压力。下方 OIL TEMP 是温度，本练习没有模拟油温。'},
  {no:'10',view:'mfd',readout:604,name:'母线电压',mark:'M BUS E · VOLTS',note:'左列为主母线，右列为必要母线。观察带转、停转与发电机工作时的差别。'},
  {no:'10',view:'mfd',readout:680,name:'电池电流',mark:'M BATT S · AMPS',note:'左列为主电池，右列为备用电池。正号表示充电，负号表示放电。'}
]

function eisScreens(p: Panel) {
  const {pfd,mfd} = readings(p)
  return {display:pfd==='on' && (!!p.controls.Backup || mfd!=='on'),mfd:mfd==='on'}
}

export function resolveDevice(d: Device, p: Panel): Device {
  if (!d.readout) return d
  const screens = eisScreens(p)
  if (!screens.display && !screens.mfd) return {...d,view:'display',note:d.note+' 当前屏幕未就绪。'}
  const right = screens.mfd && !(d.view==='display' && screens.display)
  return {...d,view:right?'mfd':'display',node:right?'MfdScreen':'Screen',
    point:[-85.7,(384-d.readout)*158/768,0]}
}

export function explain(id:Control) {
  return details.find(d=>d.controls?.includes(id)) ?? devices.find(d=>d.controls?.includes(id))
}

export const screenNodes = ['Screen','Glass','MfdGlass','MfdScreen']

// 只对已命中的表面做辨认。两块屏框共用布局，文字和小键可以合并在同一网格里。
export function describeHit(obj:Object3D, hit:Vector3, p:Panel, id?:Control):Device|undefined {
  const name = obj.name
  const x = hit.x*1000, y = hit.y*1000, z = hit.z*1000
  const right = x>200
  if (id) {
    const d = explain(id)!
    if (id==='Roll') {
      const local = obj.worldToLocal(hit.clone()).multiplyScalar(1000)
      if (local.x>81 && local.y>53 && local.z>49) return {...devices[13],node:name,view:name==='Yoke'?'home':'copilot'}
      if (name==='RightYoke') return details.find(item=>item.no==='A5')
    }
    if (name.startsWith('Mfd')) return {...d,node:name,view:'mfd'}
    if (name==='Range') return {...d,node:name,view:'display'}
    if (name.startsWith('Copilot')) return {...d,node:name,view:'console'}
    if (name==='PedalR') return {...d,node:name}
    return d
  }
  const dx = x - (right ? 346 : 0)
  if (screenNodes.includes(name)) {
    const view = right ? 'mfd' : 'display'
    if (dx < -66 && eisScreens(p)[view]) {
      const row = 384-(y+100)*768/158
      const item = details.find(d=>d.readout && Math.abs(row-d.readout)<(d.readout===170 ? 92 : 37)
        && (d.readout!==170 || row<244))
      if (item) return {...item,view}
    }
    return devices[right ? 9 : 4]
  }
  if (name==='TestLamp') return devices[2]
  if (name==='HandMic' || name==='HandMicPTT') return devices[19]
  if (name==='PowerOutlet') return devices[22]
  if (name==='AuxAudio' || Math.hypot(x-143,y+611,z+560)<9) return devices[23]
  if (name==='GoAround') return devices[26]
  if (name.endsWith('FMS') || name.endsWith('FMSInner'))
    return {...details.find(d=>d.mark==='FMS')!,node:name,point:[0,0,6],view:right?'mfd':'display'}
  if (Math.abs(z+618)<16) {
    if (Math.abs(x-516)<16 && Math.abs(y+46)<24) return devices[10]
    if (Math.abs(x-561)<22 && Math.abs(y+51)<13) return devices[11]
    if (Math.abs(x-498)<91 && Math.abs(y+251)<46) return devices[14]
    if (Math.abs(x+113)<51 && Math.abs(y+241)<40) return devices[31]
  }
  if (name==='Button' && Math.abs(dx)<145 && y>-192 && Math.abs(z+610)<6) {
    const key = details.find(d=>d.no==='05' && !d.node && d.point &&
      Math.abs(y-d.point[1])<4 && (d.mark==='SOFTKEY' ? Math.abs(dx)<102 : Math.abs(dx-d.point[0])<7))
    if (key) return {...key,view:right?'mfd':'display',point:[x,y,z]}
  }
  if (Math.abs(z+618)<15 && Math.abs(y+249)<40 && x>49 && x<301)
    return devices[x<132 ? 5 : x<218 ? 7 : 8]
  if (Math.abs(z+616)<16 && Math.abs(x-173)<18 && y>-194 && y<-5) return devices[6]
  if (Math.abs(z+620)<14 && y<-310 && y>-400 && x>-182 && x<105) return devices[30]
}

export function findDevices(query:string) {
  const term = query.trim().toUpperCase()
  if (!term || /^\d\d$/.test(term)) return [...devices,...details].filter(d=>!term || d.no===term)
  return [...details,...devices].filter(d=>[d.no,d.name,d.mark,d.aliases,
    ...(d.controls ?? []).flatMap(k=>[items[k].name,items[k].mark])]
    .join(' ').toUpperCase().includes(term))
}

// 只在查找时从眼点投一条射线。第一个实物在目标前方时隐藏标记，避免透视点选。
const ray = new Raycaster()
export function location(device:Device, scene:Object3D, camera:Camera, point:Vector3) {
  if (!device.point) return
  point.set(...device.point).multiplyScalar(.001)
  if (device.node) {
    const obj = scene.getObjectByName(device.node)!
    if (!obj.layers.isEnabled(0)) return
    obj.localToWorld(point)
  }
  ray.ray.origin.copy(camera.position)
  ray.ray.direction.copy(point).sub(camera.position).normalize()
  const hit = ray.intersectObject(scene,true)[0]
  if (!hit || hit.point.distanceTo(point)>.022) return
  point.project(camera)
  if (Math.abs(point.x)<1 && Math.abs(point.y)<1 && Math.abs(point.z)<1) return point
}
