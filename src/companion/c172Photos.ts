import type { Spot } from './course'
import { figures, type DetailSpot } from './figures'
import type { PhotoFrame } from './guidePhotos'

type Cue=PhotoFrame|[PhotoFrame,PhotoFrame]
type Row=[spot:Spot,action:Cue,result:Cue]
export type C172Photo={action:PhotoFrame[];result:PhotoFrame[]}

function frame(file:string,box:PhotoFrame['box'],caption:string):PhotoFrame {
  return {file,box,caption}
}
function at(spot:DetailSpot,caption:string,file=figures[spot].file) {
  return frame(file,figures[spot].box,caption)
}

const brake:Row=['brake',at('toe','先踩脚刹，图中标出左脚刹。'),at('brake','停车刹车已拉出并转向下方，松脚刹后仍要确认停稳。')]
const bothTanks:Row=['selector',frame('floor',[43,69,15,14],'转动两座之间的白柄。'),at('selector','白柄尖端对准中间的 BOTH。')]
const shutoff:Row=['shutoff',at('shutoff','推入选油器上方的小红钮。'),frame('floor',[49,45,12,18],'红钮贴近底座，核对 FUEL SHUTOFF 铭牌。')]
const cold=at('cold','入座后核对两块大屏都已熄灭。')
const nose=at('nose','两个黑色进气口都无遮挡。轮挡和系留绳另在游戏里核对。')
const lamp=frame('test-lit',[53.5,19.5,3.6,5.8],'保持 TEST 时右侧绿灯亮，松手回 OFF。网页只显示测试档位，灯亮不能说明电池容量。')
const standby=at('single','备用供电后左屏亮起，等自检结束再读发动机栏。')
const bank=at('battery','接通红色 MASTER 的 BAT、ALT 两片。','master-on')
const volts=frame('zero',[24.5,62.8,10,6.4],'接入主电源后，M 列也有电压。')
const zero=at('zero','看清有效的 0 RPM。油量仍需在游戏里核对。')
const flow=at('flow','FFLOW 从零升起。流量稳定就结束预注。')
const prime=at('pump','电泵拨到 ON，旁边的绿色加温开关不动。','pump-on')
const rich=at('mix','把红柄平顺推到底，贴近底座。','rich')
const cutoff=at('mix','朝自己拉出红柄，留在切断位。')
const pumpOff=at('pump','电泵朝下，回到 OFF。','beacon-on')
const inputs:[PhotoFrame,PhotoFrame]=[at('key','钥匙顺时针转到 START。'),at('mix','接连点火就松手，同时平顺推富红柄。','rich')]
const fired:[PhotoFrame,PhotoFrame]=[at('key','松手后回到 BOTH。','both'),rich]
const revs=at('revs','松开钥匙后再看 RPM，转速应能维持。')
const oil=at('oil','OIL PRES 指针进入绿区，读数异常或看不清就停止本轮。')
const charging=frame('initrun',[24.4,69.1,10.2,5.7],'看 AMPS 正负，图中主电池 M 为正。')
const alert=at('alert','右下告警区没有持续的 LOW VOLTS。')
const radios=at('avionics','先接左片 BUS 1，再接右片 BUS 2。','radio-on')
const boot=frame('c172-self',[38,40,24,14],'右屏开始自检。此时还不能读表。')
const moved=frame('c172-map',[24,25,10.8,26.5],'右屏地图左侧，复读上方 RPM 和下方 OIL PRES。')
const selfTest=frame('c172-self',[38,40,24,14],'SYSTEM SELF TEST 表示已得电，仪表还没就绪。')
const busOn=frame('c172-bus2-on',[58,29,4.2,17],'BUS 2 已接通，保持供电。右屏自检时还不能取读数，选装 AP 复电后需另行接通。')
const readPower:Row=['eisStrip',frame('c172-volts',[24,25,11,51],'等地图出现，沿地图左侧的发动机栏往下读。'),
  frame('c172-volts',[24.4,62.8,10.2,6.4],'停机用电时，VOLTS 的 M 和 E 两列均有电压。')]
const standbyFreq=at('com2Swap','青框在下排，右栏 120.825 仍是待用。')
const swapKey=frame('com2-detail',[79.2,34,7.8,9],'下排待用正确时，短按双箭头键。')
const monitor=frame('audio-detail',[43,20,14,18],'COM 2 右键绿灯亮，左边 MIC 2 保持熄灭，第一排 MIC 1 仍亮。')
const muted=frame('c172-muted',[49.8,14.8,3.7,4.8],'第二排右键 COM 2 没亮，目标已现用时改查监听。')
const modeBox:PhotoFrame['box']=[37.6,25.1,13,4.5]
const sourceBox:PhotoFrame['box']=[56,63.2,7,4]
const heightBox:PhotoFrame['box']=[64.9,26.6,8.2,20.2]
const apBox:PhotoFrame['box']=[46.6,25,14.6,4.7]
const nav=at('navMode','确认 GPS 来源和有效航段后，若仍在 HDG 且未预位再按 NAV。')
const baro=frame('c172-baro',[65,54.4,7.6,4.2],'左屏高度带下方，主表显示 29.96 IN。')
const backup=frame('c172-backup',[51,46,10,8],'备用表右侧小窗也显示 29.96，单位与主表相同。')
const direct=frame('c172-active',[42,21.8,8.4,3.8],'左屏顶栏已变为 D→ SIMB，按本局选择核对机场标识。')
const activeFreq=frame('c172-active',[59.3,22,7.4,3.7],'下排左栏 120.825 已现用。RX 只表示收到信号。')
const listening=frame('c172-listen',[46.5,10.3,7,9.4],'MIC 1 和 COM 2 同时亮，保留第一台发话。')

// 每段按原课步骤排列。不同状态即使共用一只开关，也分别取景。
function communicationPhotos(a:boolean):Row[] {
  const base=a?'c172-radio-a-':'c172-radio-b-'
  const first=a?'radioA':'radioB',swap=a?'radioSwapA':'radioSwapB',listen=a?'radioListenA':'radioListenB'
  const radio=a?'COM2':'COM1',mic=a?'MIC 1':'MIC 2',tx=a?'COM1':'COM2'
  const onAir=frame(base+'tx',[10.6,a?27.6:34,35,6.5],`按住期间，${tx} 现用旁显示 TX。`)
  return [
    [first,frame(base+'start',[52,42,13,23],a?'切到下排，外圈和内圈各加一格。':'青框已在上排，外圈和内圈各减一格。'),
      frame(base+'standby',[25.4,a?34:27.6,13.1,6.5],radio+' 待用为 120.825。')],
    [swap,at(swap,'在选中的天气台短按 ↔。'),frame(base+'swap',figures[first].box,radio+' 左栏为 120.825。')],
    [listen,at(listen,'灯灭才按右列监听键。'),frame(base+'listen',[76.5,17,17.5,21.5],mic+' 和两排右键的灯都亮。')],
    ['ptt',at('ptt','按住驾驶盘上的 PTT。'),onAir],
    ['ptt',onAir,frame(base+'listen',[10.6,27.6,35,13],`松开后 ${tx} 的 TX 消失，${radio} 仍有 RX。`)]
  ]
}

const photos:Record<string,Row[]>={
  'workshop/radio-a':communicationPhotos(true),
  'workshop/radio-b':communicationPhotos(false),
  '1':[
    ['cold',at('cold','选机页未复现。搜 172，核对 G1000 后按双屏布局认机。'),cold],
    ['cold',at('cold','地图和载荷页未复现。在游戏中选普通停机位并核对燃油与辅助。'),at('prop','图示螺旋桨位置，停机坪与静止状态在游戏中核对。')],
    ['nose',frame('nose',[20,44,60,49],'绕机看轮胎、翼下与尾部，按游戏提示移除固定物。'),nose],
    ['door',at('door','从撑杆后面的左舱门入座。'),at('pfd','左屏在正前方。舱门和操纵锁在游戏中另查。')],
    brake,
    ['keyOff',at('keyOff','认清最左边的 OFF，暂时不要转动。'),frame('key',[43.5,42,11,15.5],'钥匙头指向左上方 OFF。')],
    ['breakers',at('breakers','沿钥匙右侧逐排查圆帽。'),frame('key',[60,36,34,30],'比较相邻圆帽，查有无单独突出的。')],
    ['battery',at('battery','核对红色 ALT 和 BAT 两片都在 OFF。'),at('pfd','两片都关，左屏仍黑。')],
    ['standby',at('standby','拨杆保持中位 OFF。'),frame('bank',[53.5,19.5,3.6,5.8],'右边的圆形测试灯没有亮起。')],
    ['avionics',at('avionics','关闭 MASTER 右边的白色双联开关。'),frame('bank',[55.2,30,6.5,16],'分别看 BUS 1 和 BUS 2，两片都在 OFF。')],
    ['lights',at('lights','沿 LIGHTS 上排从左往右查五个开关。'),frame('pump',[36,31,21.5,11],'本段包括最左边的 BCN 在内，五个拨杆都朝下。')],
    ['pump',at('pump','下排左端，检查白色电泵开关。'),frame('pump',[37.2,44,4,9.8],'白色拨杆朝下，电泵关闭。')],
    ['heat',at('heat','在电泵右侧找绿色加温拨杆。'),frame('pump',[41.8,44,4.5,10],'绿色拨杆也朝下，保持 OFF。')],
    ['pfd',at('pfd','从左座正前方 PFD 看向右侧 MFD。'),cold],
    bothTanks,shutoff,
    ['throttle',at('throttle','先拉回黑柄，再略推入一点。'),frame('mix',[35,49,26,29],'黑柄只略开，右边的红柄仍拉出。')],
    ['mix',cutoff,at('shutoff','对照下方的小红钮，它仍推在里面。')]
  ],
  '2':[
    ['standby',frame('test-lit',[45.2,12.7,15.5,15],'主电源关着，按住 TEST。'),lamp],
    ['standby',at('standby','拨向 TEST 的另一端 ARM。','battery-arm'),standby],
    ['single',at('single','等自检画面消失，查看左列。'),frame('standby',[24.3,25.3,10.3,26.4],'RPM、FFLOW 和 OIL PRES 都能读数。')],
    ['reserve',at('reserve','上半部 VOLTS 先读 E，再比较 M。'),frame('standby',[24.4,62.8,10.2,6.4],'必要母线 E 为 24.5 V，主母线 M 的横线不能读成零。')],
    ['reserve',at('reserve','下半部看 AMPS，右列是备用电池 S。'),[frame('standby',[24.4,69,10.2,6],'备用电池电流为负。'),frame('standby',[65.6,63.7,9.2,5.3],'告警区可见 STBY BATT。')]],
    ['prop',at('prop','从机头向两侧看，检查桨叶扫过的范围。'),frame('nose',[22,14,56,77],'图中只标检查范围。在游戏里确认周围无人、无车辆和设备。')],
    ['battery',bank,volts],
    ['beacon',frame('pump',[36.7,28.2,5.8,13],'从上排最左侧的 BCN 开始。'),at('beacon','拨杆向上，留在 ON。机尾闪灯另在游戏中查看。')],
    ['zero',frame('zero',[24,25,11,39],'在左列先找转速表，再往下找 FUEL QTY。'),zero]
  ],
  '3':[
    ['pair',[at('keyOff','先别转钥匙。设置页未复现，请在游戏中查起动机绑定。'),at('mix','另一手要能独立操作红柄。')],
      [at('key','预览 START 的位置，暂不点火。'),at('mix','确认能同时控制 MIXTURE 后再继续。')]],
    ['pump',at('mix','红柄保持切断，先开电泵。'),prime],
    ['mix',rich,flow],
    ['flow',at('flow','在 RPM 下找 FFLOW，留意数值变化。','zero'),[flow,at('zero','预注时 RPM 仍为零。','flow')]],
    ['mix',cutoff,at('flow','结束预注后核对流量回落。','zero')],
    ['pump',pumpOff,[cutoff,at('prop','再查桨前净空。')]],
    ['key',at('key','从 OFF 顺时针到 START，点火时 RPM 明显跃升就松开。'),at('key','确认松手回 BOTH，随即推富，核对 RPM 能否维持。','both')],
    ['pair',fired,revs],
    ['throttle',at('throttle','红柄保持推入，轻调左侧黑柄。','rich'),revs],
    ['oil',frame('initrun',[24.2,39,10.6,14.6],'从 FFLOW 向下找 PRES。'),oil]
  ],
  '4':[
    ['revs',at('key','松手后确认钥匙回到 BOTH。','both'),revs],
    ['oil',frame('zero',[24.4,45,10.3,6.3],'对照点火前的红色低压指示。'),oil],
    ['oil',revs,oil]
  ],
  '5':[
    ['power',volts,frame('initrun',[24.4,62.8,10.2,6.4],'启动后 M、E 都升到约 28 V。')],
    ['power',frame('zero',[24.4,69.1,10.2,5.7],'对照启动前的负电流。'),charging],
    ['alert',at('power','先核对两路电压与电池电流。'),alert],
    ['nav',frame('beacon-on',[47.9,29.5,5.2,13],'日间可保留 NAV 关闭。'),at('nav','夜间练习示例，NAV 拨到 ON。翼尖灯在游戏中另查。')],
    ['avionics',radios,boot],
    ['two',boot,frame('c172-map',[34,25,41,50],'自检结束后看右屏地图，若有提示按本局页面确认。')],
    ['mfd',frame('initrun',[24,25,10.8,26.5],'回看接航电前左屏的转速与油压。'),moved]
  ],
  'workshop/mfd-a':[
    ['battery',frame('c172-bus2-off',[49.5,28,9.2,18],'先确认 BAT 和 BUS 1 已开。'),frame('c172-dark',[24,19,52,61],'右屏全黑，没有自检字样。')],
    ['avionics',[frame('c172-bus2-off',[58,29,4.2,17],'白色右片 BUS 2 还在 OFF。'),busOn],selfTest],
    readPower
  ],
  'workshop/mfd-b':[
    ['two',frame('c172-self',[24,19,52,61],'查看右屏中央有无启动文字。'),selfTest],
    ['avionics',busOn,frame('c172-volts',[34,25,41,50],'自检结束，地图出现后再读电压。')],
    readPower
  ],
  'workshop/com2-a':[
    ['com2Swap',standbyFreq,monitor],
    ['com2Swap',swapKey,frame('c172-listened',[59.4,22,15.7,3.7],'交换后下排左栏为 120.825，右栏为原现用。')],
    ['monitor2',at('monitor2','COM 2 已经亮，不用再按。'),monitor]
  ],
  'workshop/com2-b':[
    ['com2',frame('c172-muted',[21.5,17,6.2,3.3],'120.825 已在左栏，旁边有 RX，不要交换。'),muted],
    ['monitor2',muted,monitor]
  ],
  'workshop/route-a':[
    ['cdi',[frame('c172-route-a',sourceBox,'来源仍是 VOR1。'),frame('c172-route-a',[45.3,75.7,5.3,9.3],'按 CDI 循环到 GPS。')],
      frame('c172-cdi',sourceBox,'罗盘已选品红 GPS，横向模式另查。')],
    ['navMode',[frame('c172-cdi',modeBox,'上方仍是绿色 HDG。'),nav],frame('c172-nav-a',modeBox,'左栏变为绿色 GPS，中央绿色 AP 仍亮。')]
  ],
  'workshop/route-b':[
    ['hsi',[frame('c172-route-b',[42,21.7,8,3.6],'核对活动航段 SIMA → SIMC。'),frame('c172-route-b',sourceBox,'来源已经是 GPS。')],
      frame('c172-route-b',modeBox,'横向仍是 HDG，尚未跟随 GPS。')],
    ['navMode',nav,frame('c172-nav-b',modeBox,'读绿色 GPS 和中央 AP。若 GPS 仍是白字，就还在等待截获。')]
  ],
  'workshop/altitude-a':[
    ['height',frame('c172-alt-a',heightBox,'青色预选 4000 ft 高于当前 3800 ft。'),frame('c172-alt-a',apBox,'绿色 PIT 仍生效，白色 ALTS 只表示预位。')],
    ['vsMode',[frame('c172-alt-a',[15.4,66.2,4,4.1],'按 VS。'),frame('c172-alt-a',[15.4,70.5,4,4.1],'再用左边的 NOSE + 调高。')],
      frame('c172-vs-a',apBox,'读绿色 VS +300 FPM、白色 ALTS 和中央 AP。')]
  ],
  'workshop/altitude-b':[
    ['height',frame('c172-alt-b',heightBox,'青色预选 4000 ft 低于当前 4200 ft。'),frame('c172-alt-b',apBox,'绿色 ALT 仍保持 4200 ft。')],
    ['vsMode',[frame('c172-alt-b',[15.4,66.2,4,4.1],'按 VS。'),frame('c172-alt-b',[19.2,70.5,4,4.1],'再用右边的 NOSE − 调低。')],
      frame('c172-vs-b',apBox,'读绿色 VS −300 FPM、白色 ALTS 和中央 AP。')]
  ],
  'workshop/turnaround/cold':[
    ['cold',nose,cold],brake,bothTanks,shutoff,
    ['mix',cutoff,frame('mix',[35,49,26,29],'黑柄略开，红柄拉到底。')],
    ['battery',at('keyOff','点火钥匙在 OFF。'),frame('bank',[46,13,12,33],'上方备用电池居中，下方 MASTER 两片都关。')],
    ['avionics',at('avionics','关掉 BUS 1 和 BUS 2。'),frame('pump',[36,26,22,29],'上排灯光和下排电泵、加温都关闭。')]
  ],
  'workshop/turnaround/start':[
    ['standby',[lamp,at('standby','松手后拨到 ARM。','battery-arm')],standby],
    ['reserve',standby,at('reserve','上排 E 有电压，下排 S 为负，备用电池正在放电。')],
    ['battery',[bank,at('beacon','开 BCN，保持两路航电关闭。')],[volts,zero]],
    ['pump',[prime,rich],flow],
    ['flow',[cutoff,pumpOff],zero],
    ['pair',inputs,[at('key','松手回 BOTH，同时推富红柄。','both'),revs]],
    ['oil',at('throttle','轻调黑柄稳住转速。','rich'),oil]
  ],
  'workshop/turnaround/running':[
    ['revs',revs,oil],
    ['power',at('power','比较 M、E 两路电压，再看主电池电流。'),[charging,alert]],
    ['avionics',radios,moved]
  ],
  'workshop/turnaround/setup':[
    ['com2',frame('c172-standby',[77.8,23.7,6.5,13],'选中下排，外圈调整数、内圈调小数。'),frame('c172-standby',[66,22,6.3,3.6],'青框内的待用频率已调到 120.825。')],
    ['com2Swap',swapKey,frame('c172-swap',[59.4,22,15.7,3.7],'下排左栏变为 120.825，右栏变为 123.450。')],
    ['monitor2',frame('c172-swap',[92.5,19.8,3.7,5.3],'COM 2 灯灭时按一次。'),frame('c172-listened',[88.7,15.1,7.7,10],'第一排 MIC 1 和第二排 COM 2 都亮。')],
    ['baro',frame('c172-listened',[77.9,36.9,6.5,10.7],'转 CRS / BARO 的大外圈。'),baro],
    ['standbyAlt',frame('c172-backup',[35.4,63,9,13.2],'单独转备用表左下角的气压旋钮。'),backup],
    ['direct',frame('c172-activate',[47,35,28,33],'核对 SIMB，看到 Activate? 后再按 ENT。'),direct]
  ],
  'workshop/turnaround/cross':[
    ['com2',activeFreq,listening],
    ['standbyAlt',baro,backup],
    ['direct',frame('c172-listen',[78,41,16,20],'沿右屏地图的品红线核对 SIMB。'),direct]
  ],
  'workshop/turnaround/park':[
    ['throttle',[at('brake','先核实驻车。'),at('throttle','拉回黑柄至慢车。','rich')],frame('c172-idle',revs.box,'右屏转速已下降，图中为 680 RPM。')],
    ['avionics',at('avionics','卸载后关闭两路航电，保留主备电源。','master-on'),frame('c172-dark',[24,19,52,61],'右屏熄灭，转到仍亮的左屏读表。')],
    ['mix',cutoff,frame('c172-coast',revs.box,'左屏转速降到 400 RPM，尚未停转。')],
    ['zero',frame('c172-coast',revs.box,'继续看左屏，保留供电。'),frame('c172-zero',revs.box,'左屏显示 0 RPM，再看机头确认桨已停转。')],
    ['keyOff',[at('keyOff','从 BOTH 转到 OFF。'),frame('bank',[46,13,12,33],'先关主电源，再关备用电池。')],cold],
    ['selector',at('selector','从 BOTH 转到 LEFT 或 RIGHT。'),frame('c172-left',[43,69,16,15],'白柄只指向一侧，图中为 LEFT。')]
  ]
}

export function c172Photo(target:string,index:number,spot:string):C172Photo|undefined {
  const row=photos[target]?.[index]
  if (!row || row[0]!==spot) return
  const [,action,result]=row
  return {action:Array.isArray(action)?action:[action],result:Array.isArray(result)?result:[result]}
}
