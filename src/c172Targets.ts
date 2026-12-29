import type { LocateTarget } from './locateTraining'

export const c172Targets:LocateTarget[]=[
  {id:'bat',card:'Bat',name:'主电池开关',mark:'MASTER · BAT',region:'电源面板红色双联右片',setup:'冷舱，发动机停转',goal:'单独接通主电池。',symptom:'需要接通主电池，同时保留发电机开关的断开位置。'},
  {id:'alt',card:'Alt',name:'发电机开关',mark:'MASTER · ALT',region:'电源面板红色双联左片',setup:'主电池已接通，发动机停转',goal:'接通发电机开关。',symptom:'为发动机运转后的发电做准备，接通发电机开关。'},
  {id:'standby',card:'02',name:'备用电池测试',mark:'STBY BATT',region:'电源面板左上方拨杆',setup:'冷舱，备用电池开关在中位',goal:'按住测试，观察绿灯后松开。',symptom:'需要短暂测试备用电池，按住看指示再松开。'},
  {id:'bus-2',card:'Bus2',name:'航电二号汇流条',mark:'AVIONICS · BUS 2',region:'电源面板白色双开关右片',setup:'主屏已亮，副屏断电',goal:'接通第二路航电，观察副屏自检。',symptom:'主屏已亮。接通第二路航电，让副屏开始自检。'},
  {id:'selector',card:'22',name:'选油器',mark:'FUEL SELECTOR',region:'两座间地板白柄',setup:'停机，两箱共同供油',goal:'向右转一格，选 RIGHT。',symptom:'停放例题要求只选右油箱，向右转一格。'},
  {id:'shutoff',card:'21',name:'燃油切断阀',mark:'FUEL SHUTOFF',region:'中央台地板小红钮',setup:'停机，油路打开',goal:'只指认切断阀，保持原位。',symptom:'需要知道在哪里能切断燃油。只指出位置，保持油路打开。'},
  {id:'mixture',card:'19',name:'混合比',mark:'MIXTURE',region:'发动机控制区红杆',setup:'停机，两杆都在拉出端',goal:'推入到全富端。',symptom:'停机辨认练习，把控制油气比例的杆推到全富端。'},
  {id:'throttle',card:'26',name:'油门',mark:'THROTTLE',region:'发动机控制区黑杆',setup:'停机，两杆都在拉出端',goal:'推入一小段。',symptom:'停机辨认练习，将控制功率的杆推入一小段。'},
  {id:'pump',card:'FuelPump',name:'辅助燃油泵',mark:'FUEL PUMP',region:'电源面板开关排',setup:'主电池已接通，发动机停转',goal:'接通辅助燃油泵。',symptom:'发动机仍在停转，需要接通辅助燃油泵。'},
  {id:'key',card:'33',name:'点火钥匙',mark:'MAGNETOS · START',region:'驾驶盘下方点火区',setup:'已通电，双磁电机接通，未预供油',goal:'按住带转后松开，观察回位。',symptom:'只让起动机带转，按住再松开，观察是否自持。'},
  {id:'oil',card:'oil-pressure',name:'滑油压力',mark:'OIL PRES',region:'副屏左侧发动机栏',setup:'发动机稳定运转，副屏已就绪',goal:'点读滑油压力。',symptom:'从副屏指出可以核对发动机润滑压力的那一行。'},
  {id:'amps',card:'amps',name:'电池电流',mark:'M BATT S · AMPS',region:'副屏左侧电气区，电压下方',setup:'发动机停转，副屏已就绪',goal:'点读电流行，核对左列主电池方向。',symptom:'主电池在充电还是放电？点出副屏上能判断方向的读数。'}
]
