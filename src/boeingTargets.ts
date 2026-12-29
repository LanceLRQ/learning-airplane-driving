import type { LocateTarget } from './locateTraining'

export const boeingTargets:LocateTarget[]=[
  {id:'bat',card:'bat',name:'电瓶拨杆',mark:'BAT',region:'顶板电气区',setup:'冷舱，护盖已打开，电瓶断开。',
    goal:'点拨电瓶杆到 ON，保持护盖打开。',symptom:'请直接拨动开关接通电瓶，保持护盖打开。'},
  {id:'ground-available',card:'ground-available',name:'地面电源可用灯',mark:'GRD POWER AVAILABLE',region:'顶板电气区',setup:'APU 供电，地勤已接好外电。',
    goal:'点读可用灯，保持当前供电。',symptom:'保持当前供电，指出能确认外电可用的指示灯。'},
  {id:'grd-pwr',card:'grd-pwr',name:'地面电源开关',mark:'GRD PWR',region:'顶板电气区',setup:'APU 供电，外电已可用。',
    goal:'选「向 ON 拨」，按住拨杆再松开。',symptom:'请求接入外电。选「向 ON 拨」，按住拨杆再松开。'},
  {id:'apu-gen',card:'apu-gen',name:'左侧辅助动力发电机开关',mark:'APU GEN',region:'顶板电气区',setup:'APU 已向两侧供电。',
    goal:'指出左侧开关，保持供电不变。',symptom:'请指出控制辅助动力装置发电机向左侧供电的开关。'},
  {id:'duct',card:'duct',name:'双针管压表',mark:'DUCT PRESS',region:'顶板气源区',setup:'APU 供气，隔离活门打开。',
    goal:'点读双针管压表。',symptom:'需要核对两侧引气管道的压力。请点读同一块表上的两侧读数。'},
  {id:'engine-start',card:'engine-start',name:'一号发动机启动选择器',mark:'ENGINE START 1',region:'顶板启动区',setup:'双发停转，APU 已供气。',
    goal:'将一号选择器左转一格至 GRD。',symptom:'需要让一号发动机开始地面带转。将对应选择器左转一格。'},
  {id:'start-levers',card:'start-levers',name:'一号发动机启动手柄',mark:'ENGINE START LEVERS',region:'中央台推力座',setup:'双发停转，两只手柄均在 CUTOFF。',
    goal:'指出一号启动手柄，不提柄。',symptom:'请指出控制一号发动机供油的启动手柄，保持燃油切断。'},
  {id:'fma',card:'fma',name:'当前横向引导栏',mark:'FMA',region:'机长主飞行显示器上沿',setup:'空中仪表样例，自动驾驶已接通。',
    goal:'点读机长侧当前横向模式。',symptom:'要确认飞机现在按哪种方式控制横向航迹，请点读机长侧正在生效的模式。'}
]
