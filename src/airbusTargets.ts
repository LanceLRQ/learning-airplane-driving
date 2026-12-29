import type { LocateTarget } from './locateTraining'

export const airbusTargets:LocateTarget[]=[
  {id:'ext-pwr',card:'ext-pwr',name:'外接电源灯态',mark:'EXT PWR',region:'顶板电气区，外电按钮上方',setup:'APU 正在供电，地面电源已连接',goal:'点铭牌读灯，保持供电来源不变。',symptom:'地面电源是否已选用？点外电键上方的铭牌读灯，保持原来的供电。'},
  {id:'sd',card:'sd',name:'交流电源',mark:'SD · ELEC',region:'中央下屏电气图下方的电源框',setup:'双发停转，屏幕自检已完成',goal:'点读任一交流电源框内的来源名称。',symptom:'双发停转时，谁在供交流电？点出电气图中实际供电的电源名称。'},
  {id:'apu-master',card:'apu-master',name:'辅助动力装置主开关',mark:'APU MASTER SW',region:'顶板灯光开关之间的上键',setup:'外电供电，辅助动力装置关闭',goal:'接通主开关。',symptom:'准备使用辅助动力装置。先接通它的主开关，暂不发出启动请求。'},
  {id:'apu-start',card:'apu-start',name:'辅助动力装置启动键',mark:'APU START',region:'顶板灯光开关之间的下键',setup:'外电供电，辅助动力装置主开关已接通',goal:'按键发出启动请求。',symptom:'辅助动力装置已准备好启动。发出启动请求，留意请求和可用的区别。'},
  {id:'apu-bleed',card:'apu-bleed',name:'辅助动力装置引气',mark:'APU BLEED',region:'顶板气源区，左右发动机引气键之间',setup:'APU 正在运行，尚未引气',goal:'接通辅助动力装置引气。',symptom:'双发启动前，需要从已运行的辅助动力装置取得压缩空气。请选择引气。'},
  {id:'eng-mode',card:'eng-mode',name:'发动机模式选择器',mark:'ENG MODE',region:'中央台启动面板，两个主开关下方',setup:'双发停转，引气已接通，模式在 NORM',goal:'向右转一格，选择 IGN/START。',symptom:'准备启动发动机。向右转一格选择点火启动档，保持两个主开关关闭。'},
  {id:'eng-2',card:'eng-2',name:'二号发动机主开关',mark:'ENG 2 MASTER',region:'中央台启动面板右侧',setup:'双发停转，两个主开关均关闭',goal:'只指出右发主开关，保持原位。',symptom:'准备辨认二号发动机的主开关。点出实物，保持两台发动机停转。'},
  {id:'fma',card:'fma',name:'当前横向引导模式',mark:'FMA',region:'机长主屏顶部第三列的上行',setup:'空中固定片段，自动驾驶已接通',goal:'点读机长侧当前生效的横向模式。',symptom:'飞机此刻按哪种方式控制横向航迹？点出机长侧当前生效的模式，留意与预位模式的区别。'}
]
