import type { Spot } from './course'

export type DetailSpot=Exclude<Spot,'pair'>
type Box=[number,number,number,number]
type Figure = {
  file:string
  name:string
  mark:string
  alt:string
  box:Box
  focus:[number,number,number]
  side?:'above'|'left'
}

// 标记框为原图百分比。取景保留参照物，依次为水平中心、垂直中心和相对宽度。
export const figures:Record<DetailSpot,Figure> = {
  nrst:{file:'display-detail',name:'最近机场',mark:'NRST',alt:'主屏右下方 NRST 标签与正下方的实体软键，从右数第二个',
    box:[75.6,86.2,5.7,12.7],focus:[78.4,78.4,2.3],side:'left'},
  fms:{file:'display-detail',name:'飞行管理旋钮',mark:'FMS',alt:'左屏右下角双层旋钮，下方标有 PUSH CRSR',
    box:[91.3,85.3,8.6,14.6],focus:[78.4,78.4,2.3],side:'left'},
  clr:{file:'display-detail',name:'清除',mark:'CLR',alt:'左屏右侧 FMS 旋钮上方最下一排的左键',
    box:[90.7,77.7,4.8,4.4],focus:[78.4,78.4,2.3],side:'left'},
  ent:{file:'display-detail',name:'确认',mark:'ENT',alt:'左屏右侧 FMS 旋钮上方最下一排的右键',
    box:[95.6,77.7,4.4,4.4],focus:[78.4,78.4,2.3],side:'above'},
  height:{file:'display-detail',name:'指示高度',mark:'指示高度',alt:'主屏右侧高度带的黑色读数窗，青色预选高度在带子上方',
    box:[73.3,20.5,10.2,34.6],focus:[63.6,45.3,1.35],side:'left'},
  vsi:{file:'display-detail',name:'升降率',mark:'VSI',alt:'高度带紧右侧的窄刻度是升降率指示，零线在中间，上正下负',
    box:[82.95,22.1,5.2,33.65],focus:[73,44,1.9]},
  hsi:{file:'display-detail',name:'航向指示',mark:'HSI',alt:'主屏下方罗盘及正上方的当前航向读数窗，左上角另有青色预选航向',
    box:[39.4,51.1,19.8,34.9],focus:[50,56,1.14],side:'above'},
  ias:{file:'display-detail',name:'指示空速',mark:'KIAS',alt:'主屏左边竖向空速带和黑色读数窗，图中是停机示例',
    box:[15.4,15.6,9.9,39.6],focus:[36,46,1.3]},
  attitude:{file:'display-detail',name:'姿态指示',mark:'姿态',alt:'主屏中央蓝天和棕色地面之间的地平线、飞机符号和俯仰刻度',
    box:[34,14.6,30.8,36.6],focus:[50,49,1.02]},
  trim:{file:'trim-detail',name:'升降舵配平轮',mark:'ELEV TRIM',alt:'脚舱右侧中央台的黑色竖轮，左边刻度旁有 TAKEOFF 标记',
    box:[42.7,32.2,11.1,17.3],focus:[50,49,1.01],side:'left'},
  flaps:{file:'flap-detail',name:'襟翼手柄',mark:'WING FLAPS',alt:'红色混合比手柄右侧的白色襟翼手柄和左边的位置指示',
    box:[35.7,38.1,25.5,44.8],focus:[49,51,1.02],side:'above'},
  cold:{file:'cold',name:'驾驶位',mark:'G1000',alt:'冷舱左座前方，两块并排的大屏都未点亮',
    box:[27,30,56,28],focus:[50,46,1.03],side:'above'},
  nose:{file:'nose',name:'机头',mark:'进气口',alt:'从机头正前方观察，螺旋桨两侧是没有装罩的黑色进气口',
    box:[41.1,48.3,17.8,10],focus:[50,51,1.78],side:'above'},
  prop:{file:'nose',name:'机头净空',mark:'螺旋桨',alt:'从机头正面看螺旋桨两端扫过的范围，游戏里还要检查周围有无人员和障碍物',
    box:[28.4,20,43.2,68],focus:[50,54,1.03]},
  door:{file:'door',name:'左舱门',mark:'左舱门',alt:'飞机左侧，机翼撑杆后面和驾驶位相邻的前舱门',
    box:[17.6,32.3,15.4,34],focus:[32,48,1.54]},
  pfd:{file:'cold',name:'左侧主屏',mark:'PFD',alt:'左座驾驶盘上方熄灭的主飞行显示器',
    box:[28,30,26,28],focus:[40,46,1.52]},
  brake:{file:'brake',name:'停车刹车',mark:'PARK BRAKE',alt:'左座脚蹬上方拉出的黑色停车刹车手柄',
    box:[40,13,13,36],focus:[52,36,1.37]},
  heel:{file:'brake',name:'方向舵脚蹬',mark:'RUDDER',alt:'驾驶盘下左座脚舱，左右脚蹬下部的两段横向防滑条',
    box:[37.5,59.5,27,9],focus:[51,56,1.56],side:'above'},
  toe:{file:'brake',name:'左侧脚刹',mark:'L BRAKE',alt:'左脚蹬横条上方的凸格大踏面，脚尖向前压下',
    box:[38.2,44.7,9.6,16],focus:[49,53,1.75]},
  rightToe:{file:'brake',name:'右侧脚刹',mark:'R BRAKE',alt:'右脚蹬横条上方的凸格大踏面，脚尖向前压下',
    box:[54.3,45.6,9.6,16],focus:[52,53,1.75],side:'left'},
  keyOff:{file:'key',name:'点火关闭',mark:'OFF',alt:'仪表板左下角的点火钥匙，关闭位 OFF 在最左侧',
    box:[43,34,16.5,25],focus:[50,48,1.58],side:'left'},
  breakers:{file:'key',name:'断路器',mark:'CB',alt:'点火钥匙右边多排黑色圆形断路器',
    box:[59,32,40,38],focus:[65,47,1.32],side:'left'},
  avionics:{file:'bank',name:'航电开关',mark:'AVIONICS',alt:'红色主电源旁白色双联航电开关',
    box:[54.6,27,8.5,19],focus:[56,40,1.69],side:'left'},
  selector:{file:'floor',name:'选油器',mark:'BOTH',alt:'两座之间地板上标有 LEFT、BOTH、RIGHT 的白色选油器',
    box:[42.5,66.8,16,17],focus:[50,70,1.63]},
  shutoff:{file:'floor',name:'断油阀',mark:'FUEL SHUTOFF',alt:'白色选油器正上方的小红色燃油切断手柄',
    box:[50.8,45.8,7.4,12],focus:[47,54,1.55],side:'left'},
  throttle:{file:'mix',name:'油门',mark:'THROTTLE',alt:'面板下沿，混合比手柄左边的黑色大手柄',
    box:[35.6,50.3,12,28],focus:[47,57,1.45],side:'left'},
  mix:{file:'mix',name:'混合比',mark:'MIXTURE',alt:'面板下沿和黑色油门并排的大红色混合比手柄',
    box:[49,49,12,28],focus:[52,55,1.36]},
  standby:{file:'bank',name:'备用电池',mark:'STBY BATT',alt:'红色主电源上方的备用电池小拨杆与旁边的测试灯',
    box:[45.2,12.7,15.5,13.8],focus:[51,28,1.79]},
  single:{file:'standby',name:'备用供电',mark:'EIS',alt:'备用电池供电示例，主屏左侧的发动机和电气读数',
    box:[24.3,25,10.4,50.1],focus:[43,50,1.29]},
  reserve:{file:'standby',name:'备用电池读数',mark:'VOLTS / AMPS',alt:'备用供电时，主母线读数留空，必要母线有电压，备用电池电流为负',
    box:[24.3,62.7,10.4,12.2],focus:[40,60,1.66]},
  battery:{file:'bank',name:'主电源',mark:'MASTER',alt:'左侧面板的红色主电源开关，左边 ALT，右边 BAT',
    box:[46,27,9,19],focus:[55,40,1.58]},
  beacon:{file:'beacon-on',name:'防撞灯',mark:'BCN',alt:'开关排上排最左的防撞信标灯开关已拨到 ON',
    box:[36.7,28.2,5.8,13],focus:[46,42,1.95]},
  lights:{file:'pump',name:'外部灯光',mark:'LIGHTS',alt:'主屏下方的五个外部灯光开关，最左为 BCN',
    box:[36.5,26,21,15.6],focus:[47,39,1.85],side:'above'},
  pump:{file:'pump',name:'燃油泵',mark:'FUEL PUMP',alt:'开关排下排左边的白色电动燃油泵开关，旁边为绿色加温开关',
    box:[36.7,41,5.8,14.5],focus:[47,46,1.95]},
  heat:{file:'pump',name:'空速管加温',mark:'PITOT HEAT',alt:'燃油泵右侧绿色的空速管加温开关',
    box:[41.3,41.5,5.7,14.8],focus:[47,46,1.95]},
  nav:{file:'nav-on',name:'航行灯',mark:'NAV',alt:'TAXI 和 STROBE 之间的 NAV，示例为夜间练习使用的开启位',
    box:[47.9,29.5,5.2,13],focus:[49,40,2.05]},
  flow:{file:'flow',name:'燃油流量',mark:'FFLOW',alt:'预注示例，主屏左侧 RPM 下面的燃油流量条',
    box:[24.3,39,10.4,6.5],focus:[39,44,1.95]},
  key:{file:'start',name:'点火钥匙',mark:'START',alt:'仪表板左下角、断路器左边的钥匙与 START 档位',
    box:[43,34,16.5,25],focus:[50,48,1.58],side:'left'},
  zero:{file:'zero',name:'看 RPM',mark:'RPM',alt:'主屏左上方转速表已能读取，显示零转速',
    box:[24.4,25.3,10.2,14.6],focus:[42,40,1.46]},
  revs:{file:'initrun',name:'转速',mark:'RPM',alt:'发动机运转、航电未开时，主屏左上方的转速指示',
    box:[24.3,25.3,10.3,14.5],focus:[42,40,1.5]},
  oil:{file:'initrun',name:'滑油压力',mark:'OIL PRES',alt:'主屏发动机仪表区，燃油流量下方的滑油压力指示',
    box:[24.3,45,10.4,6.6],focus:[40,47,1.72]},
  power:{file:'initrun',name:'供电读数',mark:'VOLTS / AMPS',alt:'接通两路航电前，主屏发动机仪表区下方的电压和电流',
    box:[24.3,62.7,10.4,12.2],focus:[40,60,1.66]},
  alert:{file:'initrun',name:'主屏告警',mark:'告警区',alt:'主飞行显示器右下部的告警区域，图中正常供电，未显示 LOW VOLTS',
    box:[65.1,62.8,10.3,8.2],focus:[60,57,1.49],side:'left'},
  mfd:{file:'running',name:'右屏转速',mark:'RPM',alt:'双屏就绪后，转速表出现在地图左侧',
    box:[24.3,25.3,10.3,14.5],focus:[42,40,1.5]},
  two:{file:'double',name:'双屏位置',mark:'MFD',alt:'双屏就绪后，发动机仪表移到右侧多功能显示器的左边',
    box:[60,29.5,23,28],focus:[56,47,1.17],side:'left'}
}

export const spotName=(spot:Spot)=>spot==='pair'?'两处位置':figures[spot].name

// 读表使用点亮的双屏全景，其余全景隐藏驾驶盘。地板和机外等不在图内的部位只显示周边。
const key:Box=[20.5,76,5.1,7], mix:Box=[58.5,73,7.6,14]
export const panelAreas:Partial<Record<Spot,Box[]>>={
  height:[[46.6,36.7,3.7,10.1]],vsi:[[49.5,37,1.55,9.2]],hsi:[[37.7,45.2,5.9,9.7]],
  ias:[[30.4,35.5,3.5,11]],attitude:[[34,35.4,12.8,10.3]],
  flaps:[[63.5,71,6.1,7.7]],
  keyOff:[key],key:[key],mix:[mix],pair:[key,mix],throttle:[[54,73,6,14]],
  standby:[[18.3,46.8,5.8,6.8]],battery:[[19,53.2,3.9,7.6]],avionics:[[22.9,53.2,3.9,7.6]],
  lights:[[26.9,59.4,9.6,7.7]],beacon:[[26.4,60,3.3,6.8]],nav:[[31.8,60,3.2,6.8]],
  pump:[[26.4,66.6,3.1,6.7]],heat:[[28.5,66.6,3.2,6.7]],
  breakers:[[25.7,72,25.9,13.4]],brake:[[25.1,87.4,12,7.5]]
}
