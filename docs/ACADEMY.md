# 左座课堂实用专题

从「课程中心」打开，或点伴学页上方的放大镜。除单列机型外，专题适用于 MSFS 2024 默认 Cessna 172 Skyhawk (G1000) 的模拟学习。示例来自学院自建座舱，与具体游戏版本、插件和设备设置可能有差异。请在游戏里核对，不用于真实飞行。

## 客机座舱听音对照

机位练习默认静音。点右上角「声音」开启浏览器合成的教学示意。转头、前探后再拨动顶板开关，机械声会随眼前控件的位置略微偏向一侧。单声道仍能看相同的仪表。操作前先读起点，做完后回到下面的灯窗和仪表核对。

| 练习 | 听到变化后看哪里 |
|---|---|
| A320neo 地面能源 | 启动中与 AVAIL 后的声音不同。到 ELEC 核对 APU GEN 是否供电，去 BLEED 页看管压。这里只按已有管压模拟气流，未模拟每台空调组件。 |
| 737 MAX 8 上电、地面系统 | 听护盖与 GRD PWR 回位，接着核对两侧 SOURCE OFF、TRANSFER BUS OFF 和主屏。APU 运行后再看发电机是否接入。用 DUCT PRESS 和两侧 PACK 状态对照风声。 |
| 两机分侧启动 | 在对应侧观察 N2、温度与燃油流量。带转声不能证明已经点火，另一侧的运转声也不能代替本侧的稳定读数。 |

暂停、查卡和查看操作记录时客机状态声停止，返回后听当前状态。失焦或画面中断时停止输出。网页不靠声音判分，未在游戏中核对录音、声场和时间。

## A320neo 上电对照

机库选 Airbus A320neo 后点「顶板上电」，或从课程中心选「A320neo 上电」。直达 `/#/cockpit/a320`。选「抬头看顶板」从机长眼点寻找 ELEC，选「电源近看」俯身观察。顶板中列由上至下依次为防火、液压、燃油、电气和空调区，见 [V2 手册 PDF 21（印刷 20）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=21)。

1. A 组分别点读左窗 BAT 1、右窗 BAT 2。白色 OFF 亮时才按对应电瓶键选 AUTO。窗内电压与白色 OFF 是不同的观察。EXT PWR 亮绿色 AVAIL 表示外电可用。点亮字或键上方铭牌可读灯态，点键帽中间的空白处才切换来源。选用后核对蓝色 ON。电瓶与外电的操作顺序不限。
2. 选 PFD，点读左屏自检。选 SD，点读中央下屏的 ELEC 页。将顶板灯态与电气图上实际连接的交流来源配对。改变电源后，重新读受影响的显示。
3. B 组先试按没有 AVAIL 的 EXT PWR，查明条件后点「请求 GPU」模拟取得地面电源，再亲自选用。C 组保留两只电瓶的 AUTO 和原有 APU 供电。分别点读两侧电压窗、外电铭牌、主屏和下屏，核对 AVAIL 与 APU GEN。

拖动转头，滚轮和触控板双指滚动变焦。用 Tab 聚焦三维视区，用方向键瞄准，Shift 微调，Enter 操作，左右方括号键依次对准实物，加减键缩放，Home 回正。顶部可切日夜和开关合成触点声。「辨认控件」允许点键帽、铭牌或屏幕查阅，离开时回到原视角。无提示重做时先确认转为带练。展开操作记录可回放每一步。本机浏览器按起点保存核对标记，本轮操作记录只留在当前页面。

平板打开 `/companion/#a320/ext-pwr` 可读同一张速查卡。伴学工具提示离线就绪后可以离线重开。原文需联网。对照 [灯态，PDF 18（印刷 17）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=18)、[自检，45（44）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=45)、[电压与外电，101（100）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=101)和[电气核对，104（103）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=104)。本题只开放三枚顶板按键及受电读回。屏幕亮度预设正常，PFD 自检与 SD 简化电气图冻结在两个观察点。数值、灯态、切源、操作手势和时序未在同构建游戏核实，不计游戏成绩。

## A320neo 认识座舱

从 `/#/cockpit/a320` 的上电带练页进入「认识座舱」。先看机长正前方的 PFD 和 ND，再抬头找顶板，低头观察中央台。底栏可以回正、看脚舱和副驾驶侧，右栏「俯身近看」可选 MCDU、启动面板或侧杆等近景。「辨认控件」中点实物或搜关键字，再选「定位实物」。关掉查询会恢复原来的视角。游戏 EFB 属于游戏界面，在座舱内没有定位键。

1. 选 FCU，依次选「左转」「右转」「推入」「拉出」，每次都在画布上点 HDG 旋钮。看旋钮指针和轴向位置。动作选择本身不拨动实物。对照[遮光板，PDF 33（印刷 32）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=33)。
2. 选「电源近看」，点左侧 IDG 1 红盖，再点露出的按钮，观察相邻的 GEN 1。盖板、盖下按钮和发电机选择是三个独立部件。对照[电气区，PDF 18（印刷 17）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=18)。平板可离线查 `/companion/#a320/idg`。
3. 看[中央台，PDF 20（印刷 19）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=20)。区分 MCDU 屏面与行选键，找 ECAM 页键、配平轮、推力手柄、两个 ENG 主开关和点火选择器。回到[左侧窗，PDF 22（印刷 21）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=22)，对照机上平板、手轮、侧杆握把和红钮。

在画布上拖动转头，滚轮或双指滚动变焦。键盘用 Tab 选择点击方式并聚焦画布，左右方括号在常用件之间瞄准，方向键配合 Shift 微调，Enter 执行动作，Home 回正。护盖可再次点击合上。「还原机构」回到演示起点。「上电对照」回到原题，保留练习进度。

本区在固定外电情景中演示单件机械动作。切换机构时上一件回中，护盖可保持打开。仪表、机上平板与电台显示自编静态样例，按键不提交航电资料，转动旋钮不会触发飞行模式。动作行程、设备联动和游戏按键绑定待核，不计成绩。

## A320neo 地面能源

打开 `/#/cockpit/a320`，在「上电对照」带练页选「地面能源」。五题都停在机位，双发未启动。先用视区下沿切换区域，直接操作三维实物。蓝色 ON、绿色 AVAIL、白色 OFF 与实际供电要分开看。进入启动或自检画面后，可用「推进模拟」看后续画面，等待时长不评分。

1. **冷舱交接**　两只 BAT 选 AUTO，选用 EXT PWR，完成自检后点读 SD 的 ELEC 页。顶板下缘选 MASTER SW、START。已有外电且显示可读时，可在 APU 页观察启动中的 N 和 EGT。看到 AVAIL 后核对 APU GEN 未选 OFF，解除外电选用，保留 GPU 连接。点读交接后的 ELEC 和 APU 页。试试取消 APU GEN 后再解除外电，恢复供电后重新核对。见[电气区，PDF 18（印刷 17）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=18)与[自检，45（44）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=45)。
2. **无外电启动**　这一题不提供地勤电源。用双电瓶准备并启动 APU。下屏黑时先看 START 的 ON，推进到 AVAIL，再完成显示自检、点读稳定的 N 和 EGT。比较 START 窗、两只电瓶与交流母线。点中央台 [ECAM 页键，67（66）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=67)后再点读中央下屏，单纯选页不会改变供电。
3. **动力排查**　比较 APU 页的转速 N、排气温度 EGT、发电和气源。看 [START 与 APU BLEED，70（69）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=70)，操作后交叉点读 BLEED 页与[中央上屏备忘，55（54）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=55)。平板可离线查 `/companion/#a320/apu-bleed`。
4. **油泵与液压**　对照[顶板，54（53）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=54)与[燃油页，79（78）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=79)补齐两对翼泵，中央 XFR 只辨认。区分 BLUE 和 YELLOW 的 ELEC PUMP，点读 FUEL、HYD 和上屏 FOB。见[系统检查，102（101）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=102)。
5. **灯光与标志**　操作 BEACON、NAV & LOGO、DOME 和 SEAT BELTS。比较夜间驾驶舱照明、拨杆位置和上屏备忘。各灯只演示两档。顶灯与旅客标志在[灯光面板，70（69）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=70)右下方。

用滚轮或触控板双指变焦。聚焦画布后用方括号键依次瞄准，方向键配合 Shift 微调，Enter 操作。查词、暂停和回放不改现场。无提示时查解法须先确认转为带练。两种结果分开保存在当前站点。

依据 iniBuilds A320neo V2 手册 1.0.4 制作。自检、切源和泵的供电使用固定课堂条件。系统页、压力、油量、负载、灯效和启动过渡为原创示意，不模拟完整母线、阀门、自动跳页、PTU 或真实等待时间。目标 MSFS 2024 构建待核，课堂结果不计游戏成绩。

## A320neo 双发与关车

在 `/#/cockpit/a320` 的「上电对照」带练页选「双发与关车」。A 题从冷舱连练到离机，每段读回只核对现场，切段后继续操作同一架飞机。B、C 分别从启动未成和单发稳定开始，D、E、F 可单练启动后、短停和离机。课程只演示停稳的固定情景，省略推出、滑行和飞行。

1. **冷舱准备**　参考[手册 PDF 67（印刷 66）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=67)。顶板准备两电瓶、APU、引气、惯导、翼泵、外灯和标志，撤去机外供电。点读双推力杆，核对机载 EFB 的 GROUND 和中央下屏 DOOR/OXY。ECAM 页键在两台 MCDU 之间，按键后点读下屏。
2. **双发启动**　参考[启动面板 PDF 70（印刷 69）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=70)和[双列参数 PDF 71（印刷 70）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=71)。用 ENG MODE 选 IGN/START，建议逐台选择发动机主开关。点「推进模拟」，依次看上屏 N2 带转、排温和流量上升、AVAIL 出现和消退，再核对下屏 ENG。示例先右后左，课堂不评启动顺序。左右独立演示，未模拟共用气源的供气能力，不提供实机同时启动指导。若右发未带转，先对照 APU 备忘与 BLEED 页。恢复供气后，关回未成的主开关再重新请求。
3. **启动后**　参考[PDF 72（印刷 71）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=72)和[PDF 108（印刷 107）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=108)。核对 NORM、退出辅助动力、发动机供电和引气、三路液压。点 SPEED BRAKE 提起预位，襟翼选 1，任一侧配平轮选 UP 1。按 RUD TRIM 的 RESET 后点读数字窗。用 STS 核对状态，再读上屏构型。
4. **短停与离机**　对照[短停 PDF 124（印刷 123）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=124)、[离机 PDF 125（印刷 124）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=125)和[快速参考卡第 2 页](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-QRC.pdf#page=2)。保持驻车，收回襟翼、解除扰流板预位，重新建立 APU 供能。分别关双发，看 FF 和转速回落，收好翼泵、标志与防撞灯。短停保留航行灯和机上供能，离机先核实上屏双列和下屏交流电源，再退出 IR、灯、辅助引气、APU 和电瓶。

点实物在本题两档间切换。触控板双指变焦。键盘聚焦视区后用方括号键俯身瞄准，Enter 操作。带练可逐级查看区域、操作与实物。无提示途中查词、开平板速查或看回放须确认转为带练，保留现场。只有完成所选情景才在当前浏览器分别记录带练或无提示结果。机载 EFB 只读地勤画面，伴学平板可离线查同一套卡片。

以 iniBuilds A320neo V2 手册 1.0.4 与快速参考卡 1.0.1 为参考。机位、门位、推力杆慢车、总油量和发电机选择固定。启动、停转、压力、读数和切源均为课堂样本，未模拟完整配电、自动选页、冷却、对准、氧气或应答机操作。目标游戏构建、时序、重试和交互差异待核，不作游戏评分，仅供模拟学习。

## A320neo 航电输入

从 `/#/cockpit/a320` 的上电带练页选「航电输入」。四个任务均可单练，A 从冷舱开始，B 已接入外电，数据也会换一组。切题或切换起点会重新载入该题。A 组从「电源近看」把两只 BAT 选到 AUTO，按 EXT PWR 接入外电，再点「推进模拟」完成显示自检。

先点读机长左窗边的[机载 EFB](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=23)。课堂 DASHBOARD 任务单只提供核对资料，不向设备写入。它与游戏检查单平板和本项目的伴学速查 `/companion/#a320/efb`分别使用。以下页码均指 iniBuilds A320neo V2 手册 1.0.4 的 PDF 页序，括号内是印刷页。

1. **资料与录入**　点读 [A/C STATUS 46（45）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=46) 的当前数据库。若已切页，按 DATA，再按左边第四个行选键 L4。看主飞行显示器 PFD 右下的 QNH。在 [INIT 49（48）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=49) 核对 FROM/TO，手输平板上的航班号。先点 MCDU 屏核对底行，再按 L3 写入 FLT NBR，重新点读。错行时先按 CLR 清除消息，再逐字退格。可另试在 R1 录入 `XXAA/XXBB` 或 `XXCC/XXDD`，切换机场对会清除旧离场。
2. **修改离场**　按 [F-PLN 57（56）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=57)，从出发地按 L1 进入 LAT REV，再按 L1 打开 DEPARTURE。课堂已选 36 跑道。用左行键选一次不同的离场并点读，按 [L6 的 `*ERASE` 58（57）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=58) 放弃。B 已有临时修改，可直接读回后撤销。重新选任务单上的 SID，点读临时页，再按 R6 的 `INSERT*`。分别点读有效 F-PLN 和[导航屏 ND](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=59)，对照右上角航点与绿色航线。预览时黄虚线不改写当前目标。
3. **交换频率**　在左 MCDU 后方的 [RMP 39（38）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=39) 看绿灯选台。先选左转或右转，再点双层旋钮，外圈改整数，内圈改小数。右窗 STBY/CRS 调好后，用双箭头换到左窗 ACTIVE。分别点读两个窗。误换另一台时，先换回原现用。RMP 只选择调谐的电台，游戏的发话台和接收音量另在 ACP 核对。
4. **应答机码**　在发动机主开关右侧的 [ATC 41（40）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=41) 键盘先按 CLR 清掉已有完整代码，再输入四位 0–7 的数字，保留前导零。未输完可用 CLR 退一位，第四位输完才登记新码。用左上旋钮选择工作模式，再点读码窗。右下角 TCAS 是另一组选择器。

**键鼠操作**　拖动转头，滚轮或触控板变焦。用底栏「MCDU 屏」近读行键，用「键盘」看清字母。Tab 到画布，用方括号依次瞄准、Enter 操作。点左 MCDU 屏或键帽后可直接键入字母、数字和斜线，Backspace 退格。Shift 加主键区 1 至 6 选左行，Alt 或 Option 加 1 至 6 选右行。点 ATC 码窗或键帽后用 0 至 7 输码。离开画布即停止接收键盘输入。

**练习范围**　任务单、数据库代号、离场与航点均为虚构样本。地面固定位置只显示航线参考，未模拟导航跟随、音频通信、真实应答或完整航电数据库。无账号或外部导入要求。电源与自检、25 kHz 调谐步进、按键消息、输入中间态和临时路线样式均为课堂示意。同构建 MSFS 2024 待核，不计游戏成绩。无提示时打开解法须先确认转入带练，本轮保留输入，分开记录结果。

## A320neo FCU 与模式

从 `/#/cockpit/a320` 的上电带练页选「FCU 与模式」。双发已供电，窗外固定，只播放选定的空中仪表片段。A 从 8 000 ft 开始，B 从 9 000 ft 开始。机长 PFD 顶端的 [FMA，PDF 17（印刷 16）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=17) 从左向右是推力、纵向、横向、进近能力和接通状态。课堂把第四列留空。当前引导看上行绿色，预位看下行蓝色，最右列的颜色另有含义。

按住 HDG 或 ALT 上下拖动调预选，向上增大。抓住时可用滚轮精调，松手后滚动恢复变焦。将指针移到旋钮上，点旁边的「推入」或「拉出」。ALT 的 100 / 1000 选择环只转动。

也可以先选「左转」「右转」「推入」「拉出」，再点 [FCU 实物旋钮，33（32）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=33)。按键直接点。用鼠标或触控板拖动转头，滚动放大。键盘 Tab 到画布后按方括号瞄准，数字 1 至 4 对应四个动作，Enter 操作。切到「PFD」或「FMA」，点任务指定的列取证。只看选择窗和灯，交卷时仍缺少读数。

1. **航向与预位**　A 组旋转 HDG 到 242°，拉出选航向，推入请求跟回 RIVER。点第三列，区分正在引导的 HDG 和预位的 NAV。点「播放仪表」，到交汇时再点同一列。若只转一格到 241°，仪表会停在未交汇的状态，改正再试。对照[横向与指引参考，34（33）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=34)。
2. **高度与截获**　B 组转 ALT 到 8 800 ft，拉出后点读 OP DES。保持同一数字，确认 NAV 生效，再推入 ALT。对照[下降示例，94（93）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=94)，读 THR IDLE、DES 与蓝色 ALT。播放到 ALT* 点读，再播放至 ALT 保持。A 组改练爬升。步进环可选 100 或 1000 ft，手册对圈层的说法不一，具体操作待核。
3. **垂直速度与调平**　旋转并拉出最右旋钮，点第二列核对目标。按 [V/S 说明，36（35）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=36) 推入调平，重新点读。可切换 HDG V/S 与 TRK FPA，观察 PFD 指引形式、单位和两个选择窗同时变化。
4. **速度与推力**　点第一列和右列。拉出 SPD 选定给定的速度，再推回管理。两次都点左侧速度带，比较青色与品红色目标。点中央台任一推力手柄将双杆同步从 MCT 收到 CL，复读推力与右列。对照[推力杆，37（36）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=37)、[预位，79（78）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=79)与[工作，81（80）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=81)。
5. **指引与断开**　先在右列读 1 FD 2，再按本题的 AP 和 A/THR。分别用侧杆红钮退出 AP、推力杆外侧红钮退出自动推力，按左 EFIS 上的 FD 关机长指引。每个观察点都回右列核对。见[接通与断开，35（34）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=35)与[机长侧杆，22（21）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=22)。

播放会在模式切换时停住，允许停住后改正、继续播放或重置。视角、查词和提示不会触发截获。无提示重做中查词、看回放、开平板或取提示需先确认转为带练，保留现场，本轮只记带练。平板 `/companion/#a320/fma` 可离线查同一套术语，原文需联网。

依据 iniBuilds A320neo V2 手册 1.0.4 制作。无风、虚构航段、上下各 300 ft 的仪表片段，交汇方向和阶段由题目给定，需 AP 跟随才推进。单 AP、右 FD 常开、双杆联动、速度用节。显示、数据、时间和换算为课堂近似。未模拟进近、告警、马赫数切换与飞行动力学，MSFS 2024 同构建交互和差异待核，不作游戏评分。

## A320neo 独立重做

从首页的「A320neo 座舱」、机库的「顶板上电」进入上电带练页，选「独立重做」。课程中心可直达 `/#/cockpit/a320/exam`。选择一题，直接操作三维实物，点读屏面和指定的列，再选符合仪表的读回。点读为网页取证动作。选择另一题会重新开始。随时可交卷，未完成的项目可在复盘定位。

- **地面整套**　A 从外电可用开始，停在保留供能的短停。B 需要先请求地勤，短停后继续到离机。先点读外电接入的 ELEC，再按连续情景完成交接、双发、启动后检查和关车。两侧启动顺序不评分。见上文「双发与关车」及[短停 PDF 124（印刷 123）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=124)和[离机 PDF 125（印刷 124）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=125)。
- **航电修改**　两题均已通电。A 从暂存行的部分字符开始，B 从待确认离场开始。根据机上 EFB，核对航班资料、放弃一次临时离场、重改并确认、点读有效计划与 ND，再调频和设应答机。资料入口见「航电输入」和[离场 PDF 58（印刷 57）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=58)。
- **模式纠错**　A 在 HDG 生效和 NAV 预位时修正交汇航向，B 用同一高度比较开放下降和管理下降。播放仪表，在每个观察点核对实际模式。接管段先交回手动，保留两侧 FD，接通指定 AP 与自动推力后，再用两处红钮分别退出。见「FCU 与模式」和[模式栏 PDF 17（印刷 16）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=17)。

「撤销上步」回到上一幅。查词、求助或从考卷进入平板前，先确认转带练。已输入的字符和实际开关位置保留。「交卷现场」定位遗漏，选具体操作时刻可查当步的实物、屏幕和资料。「从此步补练」保留截至该步的操作和点读记录，末题须重新读回。「从原起点重考」恢复题目初值。独立、带练、补练按题分开，交卷记录保存在当前浏览器和站点。清理考卷会删除六题的全部交卷记录，保留旧课程和游戏自查。历史航电卷按当时的手工输码规则回放。补练该类旧卷会从原题起点重新取证。

## A320neo 分段伴学

在 `/companion/#a320` 打开「分段伴学」，或从 `/companion/#a320/guide/seat` 开始。按段落选择位置，展开一项核对英文铭牌、操作、反馈、原理和排错，再从该步查原文与同机型资料。「只看本段控件」包含步骤内提到的其他按钮和屏面。每段自行确认一次，可撤销。重新打开「分段伴学」能回到本机上次查看的位置。伴学工具提示离线就绪后，可断网重开课堂自编内容，厂商原文需联网。分享只传段落、步骤或资料定位，各设备进度独立。

游戏自查与网页考卷独立。资料依据为 iniBuilds A320neo V2 手册 1.0.4 和快速参考卡 1.0.1，原文逐项见同机型速查。手册早于 MSFS 2024，须核实默认机型、包版本、输入绑定和辅助设置。课堂航路与数据为虚构样例，未连接游戏，不根据游戏差异或等待时长评分，仅供模拟学习。

## A320neo 座舱面板索引

从「飞机机库」选 Airbus A320neo，点「座舱面板索引」，或打开 `/#/hangar/a320/reference`。本页只供查阅，不会操作飞机或更改成绩。按机长侧、顶板、中央仪表、遮光板、中央台和侧台筛选，图中亮起所在区域。可用 Tab、Enter 选条目，按 Esc 返回结果。

1. 搜「地面电源」，区分侧台机载 EFB 的 GPU 和顶板的 EXT PWR。外电可用、已经选用和设备实际受电，分别需要什么证据？
2. 搜「APU 引气」，在[顶板图 17，PDF 21（印刷 20）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=21)定位按钮。对照[启动示例，PDF 70（印刷 69）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=70)，先看下方 APU 的 AVAIL，再看上方引气选择的 ON。
3. 搜 `NAV`，切换顶板、机长侧与中央台，找出航行灯、模式栏和无线电导航页。找不到时点「重置筛选」。

「网页课堂」筛选固定情景的能力。「有限演示」包括仅行程和可读，可以再缩小范围。卡片单列「资料用途」与游戏差异。搜「交流来源」，在顶板查 EXT PWR，在中央仪表查 SD。英文读回和中文讲解由课堂自编。页面载入后断网仍能查阅，重新打开索引或查看原文需联网。

[微软目录](https://www.flightsimulator.com/aircraft-manuals/)所列 iniBuilds A320neo V2 手册 1.0.4 早于 MSFS 2024。[快速参考卡 1.0.1](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-QRC.pdf#page=1)可查分段，关车见[第二页](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-QRC.pdf#page=2)。检查单在[游戏 EFB 的 Aircraft 应用](https://docs.flightsimulator.com/msfs2024/retail/content-configuration/modular-simobjects/aircraft/checklists/checklists/)。窗边机载平板和中央台的 MCDU 另有用途。目标游戏版本、辅助和输入方式待核，详见[机型、版本差异和资产清单](../art/a320/SOURCES.md)。

## 737 MAX 8 地面供电

在机库的 Boeing 737 MAX 8 下选「地面供电」，或在课程中心的「客机座舱」中进入。直达 `/#/cockpit/737`。本课停在机位，操作和读回只用于网页模拟学习。

1. **外电可用**　从机长位「抬头看顶板」，在左起第二列找上方的绿字电表和下方浅色配电板，选「电源近看」。向下拖或点按 BAT 护盖合上，拨杆随之到 ON。也可先开盖，再单独操作拨杆。看直流读数与两侧灯窗。点蓝色 GRD POWER AVAILABLE，按住下方 GRD PWR 的白色杆帽或 ON，松手后请求接入并回中。也可以先接外电后合 BAT 护盖。按住 OFF 再松手撤选，观察蓝色可用灯和用电设备是否同步变化。
2. **无外电**　同样拨动 GRD PWR，检查可用灯、两侧灯组和主屏。用「请求 GPU」改变机外条件，再回到实物重新请求接入。地勤不代操作座舱。
3. **APU 已供电**　主屏原本就亮。切到外电后，点读中间的 APU GEN OFF BUS，再和两侧灯组对照。此样本中的 APU 继续运行，撤选外电不自动重新接入 APU 发电机。
4. **交叉检查**　点读左右两侧最上排的 TRANSFER BUS OFF，熄灭时也可读。选「PFD」点机长外侧大屏，根据面板和本题条件回答当前交流来源。电表固定选择 BAT 与 GRD PWR。有电压只表示该处可量到电，灯灭也可能源于指示电路没有供给。两路转换汇流条在本题中同供同断，未模拟跨供、自检时长和全部照明逻辑。

拖动转头，滚轮或双指滚动变焦。Tab 到画布后用方向键转头，Shift 微调，Home 回正。[ 和 ] 依次瞄准护盖、接入杆、可用灯、左右转换汇流条、机长主屏、APU 发电机离线灯、BAT、外电 OFF、电表与左右来源灯，Enter 操作。顶部切日夜和机械声。无提示重做中查看解法、操作回放和资料前会先确认转为带练，保留现场。成绩按本机型、起点和练习方式分开保存在当前浏览器。

用「辨认控件」点实物、印字或搜「电瓶护盖」，平板可打开同一张卡 `/companion/#737/bat-guard`。查阅不操作飞机，退出回原视角。对照[微软 SU2 的 Boeing 737 MAX 8 小节](https://www.flightsimulator.com/msfs2024-sim-update-2/)、[电表与 BAT](https://www.aviationhunt.com/b737-ac-dc-metering-panel/)、[外电及供电指示](https://www.aviationhunt.com/b737-ground-power-and-bus-switching-panel/)和[座舱来源与限制](../art/737/SOURCES.md#三维座舱)。未核实同构建游戏的默认设置、灯态、读数和手势，不按这些差异给游戏评分。

## 737 MAX 8 认识座舱

在 `/#/cockpit/737` 的地面供电页选「认识座舱」。从机长眼点拖动转头，滚轮或双指滚动变焦。用「俯身近看」靠近四屏、双侧终端、脚舱、前后顶板、操纵座和两侧窗下的设备。「回正」回到机长眼点。

1. **上下找同一侧**　近看「启动选择器」，选「左转 / 退」后点顶板左侧 ENGINE START，读 1 号 GRD。换「右转 / 进」转回 OFF。近看「启动手柄」，点推力杆后下方的 1 号小手柄，核对 CUTOFF 与 IDLE。也可下拖选择器左转到 GRD，上提同侧手柄到 IDLE。两件互不代动，这里只练位置和机构。
2. **分开看旋钮、按钮与显示**　用「自动」在遮光板转 HEADING，读上方预选窗，再按 HDG SEL。切到「双侧终端」，在两部 CDU 上分别按一枚行键和 EXEC，留意键帽弹回、同侧编号和独立灯窗。夜间到「后电子台」，分别转 PANEL 和 FLOOD，比较字面和周围面板的亮度。
3. **查阅与返回**　点「查阅说明」打开刚才的实物，或用「辨认控件」搜索中英文。在卡片选「定位实物」近看，返回练习恢复原镜头。查阅期间不能拨动。平板用 `/companion/#737/start-levers` 打开同一张卡。伴学工具提示可离线后，断网可读自编摘要。原站链接需要联网。

键盘用 Tab 到画布，方向键转头，Shift 微调，+ 和 − 变焦，Home 回正。`]` 从 1 号选择器开始依次瞄准两侧选择器、两根手柄和常用控件，`[` 反向，Enter 操作。可用 Tab 先选动作，再回到画布操作。护盖会挡住下方拨杆。

「还原机构」仅复原本页。返回「地面供电」保留原题与记录，无提示重做中先确认转为带练。本页采用独立的固定外电画面，演示机械动作、预选窗和局部照明，不模拟发动机运转、飞行模式生效、航线执行或无线电通话。对照[波音四屏与舱内布局](https://www.boeing.com/commercial/737max/by-design)、[MAX 分区](https://www.aviationhunt.com/b737-max-cockpit-panels/)、[操纵座](https://www.aviationhunt.com/boeing-737-control-stand/)和[建模范围](../art/737/SOURCES.md#三维座舱)。MSFS 2024 默认机的装机选项、具体读数、绑定和动作待核，本页不计分。

## 737 MAX 8 地面系统

从 `/#/cockpit/737` 的地面供电页进入「地面系统」。选 A 至 F 的停机位，先看机上初值，再操作与点读。点「下一步提示」看区域，再看操作和定位。每次定位只移动眼点。拖动转头，滚轮或双指变焦。用 Tab 聚焦画布，方括号键依次瞄准实物，Enter 操作，Home 回正。方向选择只改变下一次点按的方式，三档件可指定上、下方向逐档拨动。点「自动」恢复默认点按方式。

1. **A　冷舱交接**　点 BAT 护盖接通电瓶，核对 GRD POWER AVAILABLE，向 ON 瞬拨 GRD PWR。显示自检时点「推进模拟」，再点机长 PFD。自动方式点前顶板风挡侧的 [APU](https://www.aviationhunt.com/b737-apu-switch-and-lights/) 启动，观察 LOW OIL PRESSURE，推进后看蓝色 APU GEN OFF BUS。选用两只内侧 APU GEN，交叉点读分侧来源、汇流条、共用灯窗及机长外屏。换源后还可见外电可用灯。
2. **B　无地勤电源**　用电瓶和机上辅助动力，只选左侧 APU GEN。此题 BUS TRANSFER 在 AUTO，比较右侧 [SOURCE OFF 与 TRANSFER BUS OFF](https://www.aviationhunt.com/b737-ground-power-and-bus-switching-panel/)。试拨右侧接入，再选「上拨 / 左转」点同一杆帽撤选，核对指示变化。只退出一侧发电选择不会关停 APU。
3. **C、D　气电交接与管压排查**　一个起点有管压但发电机离线，另一个起点 APU 带电却没有引气。分别在「配电」和「气源」视角检查发电机离线灯、两只来源灯和 [DUCT PRESS](https://www.aviationhunt.com/b737-bleed-air-control-panel/) 的 L、R 指针。若撤掉正在使用的外电，先重新建立交流供电，再完成显示自检和点读。
4. **E　右侧空调**　对照 [ISOLATION VALVE 的 AUTO](https://www.aviationhunt.com/b737-bleed-air-control-panel/) 与 [PACK 和 AIR TEMP](https://www.aviationhunt.com/b737-air-conditioning-control-panel/)。本题两只发动机引气开关在 ON，发动机停转。保留两只组件的 AUTO，连通气路后重新核对双针。选「温度」，在 R PACK 取样位点温度表。切换到 L PACK 不会改变供气。
5. **F　油量与泵压**　在机长内屏点读三个油箱的油量。找 [FUEL PUMPS](https://www.aviationhunt.com/b737-fuel-control-panel/) 的 2 FWD 和相应低压灯，空中央箱保留两只泵关闭。按 [HYD PUMPS](https://www.aviationhunt.com/b737-hydraulic-control-panel/) 框线确认 A 的 ENG 1 和 ELEC 2，点读两盏低压灯。在两台 CDU 间按 [MFD 的 SYS](https://www.aviationhunt.com/b737-mfd-panel/)，再点读副驾驶内屏 [液压系统压力](https://737encyclopedia.com/systems/hydraulics)。QTY 为液量百分比，另读 PRESS。

暂停、查词和回放均保留现场，回放可定位原操作与相应资料。无提示重做时，打开提示、查词、平板或回放前需确认转为带练。两类结果按题目分开保存在当前浏览器。平板可直接打开 `/companion/#737/air-temp`、`/companion/#737/hyd-display`。在伴学工具确认离线就绪后，断网仍可查阅同一份自编说明。

本课只模拟固定停机位。两发停机，APU 启动供油条件已备，未模拟燃油消耗、实际负载管理和故障。推进只切换已请求的启动、冷却和显示自检画面。屏幕布局、灯态、数值、跨供、温度和操作时序采用课堂样例。来源及限制见[地面系统资料](../art/737/SOURCES.md#地面系统)。未核对同构建 MSFS 2024，不计游戏成绩。

## 737 MAX 8 双发与关车

在 `/#/cockpit/737` 的地面供电页打开「双发与关车」。A 从同一架冷舱飞机连续练到结束使用，B 至 G 可分段重练。飞机始终停在机位。鼠标点实物，滚轮或双指变焦。键盘先用 Tab 聚焦画布，按方括号键切换目标，Enter 操作。指定拨动方向后可选回「自动」。

1. **冷舱准备**　合上 BAT 护盖，选用地面电源。自动方式点 APU，点「推进模拟」完成固定的启动和显示自检。用两只 APU GEN 换源，打开 APU BLEED，确认两侧管压。上拨两个 PACK 至 OFF。打开两翼四只主泵和 ANTI COLL，中央箱空，保持两只中央泵关闭。
2. **分侧启动**　B 从已准备状态开始。在[前顶板](https://www.aviationhunt.com/b737-engine-start-panel/)点一只 ENGINE START 选择器到 GRD。读机长内屏同侧 START VALVE OPEN、MOTORING 与 N2。推进至 MOTORING 消失，在[推力座后下方](https://www.aviationhunt.com/boeing-737-control-stand/)拨同号手柄至 IDLE。复看 FF、EGT，推进后核实启动活门提示消失和转速稳定。另一侧也完成后点读双发，再按两台 CDU 间的 [MFD ENG](https://www.aviationhunt.com/b737-mfd-panel/)，点读副驾驶内屏滑油压力。
3. **单侧排查**　C 和 D 各有一侧已请求启动但没有转速。对照左右管压、APU 引气和隔离阀，恢复后重新点读管压和发动机读数。若手柄提早拨到 IDLE，先退回 CUTOFF，重新观察预转。此处的纠错只适用于网页课堂。
4. **启动后**　E 从双发稳定起步。分侧接入 [GEN 1 和 GEN 2](https://www.aviationhunt.com/b737-ground-power-and-bus-switching-panel/)，核对两扇 GEN OFF BUS。保持发动机引气，退出 APU 引气并停止 APU，推进冷却。PACK 和隔离阀回 AUTO，四个液压泵开关置 ON。点读主发动机指示、管压、MFD SYS 的 A 和 B 压力。
5. **短停和结束使用**　F 已停稳并踩下脚蹬，拉起 PARKING BRAKE，点读红灯。看 GRD POWER AVAILABLE。已亮就保留 GPU。灯灭且本题提供地勤时才请求。最后一侧关断前要把供电交给外电，两根启动手柄分别回 CUTOFF。观察流量归零、转速回落，推进至停转，关防撞灯。点读机长内屏与 PFD，短停保留外电。G 从留电状态复核同样三处，再关两个 PACK、液压电泵和燃油泵。向 OFF 瞬拨 GRD PWR，撤走 GPU，开盖关 BAT。驻车手柄仍然拉起，失电后灯灭不能证明已解除驻车。

可从操作记录回放并查阅原控件。无提示重做中查词、提示、平板和回放先确认转为带练，保留现场，成绩按情景和模式分开存储。平板离线速查可用 `/companion/#737/engine` 和 `/companion/#737/start-levers`。以上是原创固定读数和情景，仅供模拟学习，不含滑行、真实时间或故障程序。[资料和课堂界限](../art/737/SOURCES.md#双发与关车)列出适用范围，未核对同构建游戏，不计游戏成绩。

## 737 MAX 8 航电输入

从 `/#/cockpit/737` 的地面供电页进「航电输入」。在视区下方选择区域，拖动转头，滚轮或双指变焦。操作后点机上屏面或灯窗读回。旋钮和拨杆有动作，读位置时先选「点读」，读完选「自动」。点读不会执行修改。

1. **A　冷舱改航段**　到「电源近看」，合 BAT 护盖，瞬拨 GRD PWR 到 ON，自检时点「推进模拟」。到机长 CDU，按 RTE 后点屏读 LAB21。按 LEGS 再点屏，沿左侧看第一、二、三行。试输 NEROX，按 CLR 去掉 X，补 T，点屏核对最底行。按第二枚左行键 2L，点屏读 MOD，核对 EXEC 灯。此时机长内屏 ND 仍是原顺序。
2. **撤回与执行**　按 ERASE 左边的 6L，点屏核对恢复的航段。再输入 NEROT、点读、按 2L、点读 MOD。按 EXEC 后点读 ACT LEGS 和机长内屏。有效顺序应为 LUMAB、NEROT、VESIK。B 换成 LAB42，手改第一行。可试用 NEK12 或 LUQ34 探索，输错时先用 CLR 消去提示，再修字符。误执行后可以重新改回。
3. **C 至 E　调台与监听**　点「RTP」，按 VHF 2，看按键上沿灯条。外圈调兆赫，内圈微调，待用窗正确后按两窗间换频键。已在现用窗时保留原值。点读灯条和 ACTIVE。点「ACP」，机长侧 VHF 1 保留发话，先看 VHF 2 接收灯。灯灭才在自动方式按接收钮，E 组已开就保持。亮灯但音量为零时右转调高。选「点读」后再按该钮核对。试音字幕适用于静音练习。
4. **F、G　应答机**　点「ATC」。数字键输入 0612，中途可按 CLR 退格。另一个起点保留代码，选 2 号设备，选择「左转」再点方式旋钮，逐档退到 STBY。选「点读」，分别点代码窗、选机杆帽和方式旋钮。

Tab 聚焦画布后，方括号逐个瞄准，Enter 操作，Home 回正。CDU 可直接打字，退格对应 CLR，Shift 加主键盘 1 至 6 对应左行键，PageUp 与 PageDown 分别打开 RTE 与 LEGS。应答机题改用 0 至 7 和退格。点击「辨认控件」可查铭牌，平板同条目可用 `/companion/#737/erase`、`/companion/#737/acp`、`/companion/#737/xpdr`，伴学工具提示就绪后可离线阅读。无提示重做时，提示、查词、平板和回放先确认转为带练，保留操作，成绩分开记录。

[CDU 页面分区与执行](https://simtuts.com/guides/boeing-737-cdu-fmc-explained#the-one-boeing-concept-to-nail-exec-and-staged-modifications)、[RTP](https://www.aviationhunt.com/b737-radio-tuning-panel/) 与 [ACP](https://www.aviationhunt.com/b737-audio-control-panel/) 资料用于辨认通用设备。[微软 SU2 的 Boeing 737 MAX 8 小节](https://www.flightsimulator.com/msfs2024-sim-update-2/)记录版本变化。[FAA SFDPS 2.1.4 第 26 页](https://nsrr.faa.gov/sites/default/files/enroute-ad-pub-v2/SFDPS%20Data%20Consumer%20Reference%20Manual%20v2.1.4.pdf#page=26)仅核对应答码格式。航点、灯态、频道步进、监听试音与失电行为为自编课堂样本。未连接外部服务，不录音或发射。默认游戏构建的页码、联动和按键逻辑待核，不按游戏差异评分。

## 737 MAX 8 MCP 与模式

从 `/#/cockpit/737` 的地面供电页进「MCP 与模式」。双发已供电，七道固定空中题各自开始。转头、查卡、等待不推进样本。点「推进模拟」比较下一帧，暂停可留住当前仪表。拖动转头，滚轮或双指变焦。Tab 进入画布后，用方括号逐个瞄准，Enter 操作，Home 回正。默认点旋钮增加，左转减少。抓住 HEADING 内钮上下拖动或滚动精调，向上增大。点窗只读预选，点 HDG SEL 选择模式。

1. **A 手飞与接通**　「航向与速度」看清 COURSE 与 HEADING，后者从 088° 转至 090°。开机长 F/D，按 HDG SEL 和 ALT HLD。点 PFD 对照指引杆和 FD。到「高度与接通」按 CMD A，推进后读实际航向及控制状态。
2. **B 等待与跟随**　机长内屏有 LUMAB。按 LNAV 后，点读主屏横向栏的 HDG SEL 和下行白色 LNAV。设 090°，推进并点读上行绿色 LNAV。也可改回航向引导，选离 090° 后推进，重新练等待。
3. **C 高度与升降率**　预选 10300 ft，先点读仍保持的 10000 ft。按 V/S，用 UP 方向选 +200 ft/min，点读主屏。两次推进后分别读 ALT ACQ 与 ALT HOLD。DN 方向选了负值会远离本题目标，先改正方向。
4. **D 速度与推力**　IAS/MACH 选 242 kt，C/O 可比较单位。将 A/T 置 ARM，点读左栏。按 SPEED 后推进，再点读 MCP SPD 和实际速度。
5. **E 至 G 断开与恢复**　先读主屏已有的控制。分别在驾驶盘按 A/P 断开钮，或在推力手柄外侧按 A/T 断开钮。选择「点读」核实对应闪灯并点主屏，切回「自动」按灯确认，重读保留项。横杆放下时先试 CMD B，读灯和屏，确认告警，抬回横杆后重新接通。静音时仍可看红灯。

「辨认控件」和轻量平板同源。可离线读 `/companion/#737/fma`、`/companion/#737/vs`、`/companion/#737/disconnect-lights` 的自编说明，原站资料需联网。无提示重做时，查词、平板、提示和回放先确认转带练，保留现场，两类记录分开。

[通用 MCP 的第 1 至 7、10 至 16、18 至 25、27 至 31 节](https://www.aviationhunt.com/b737-mode-control-panel/)、[断开指示](https://www.aviationhunt.com/b737-autopilot-and-autothrottle-indicators/)及 [MAX 设备定位与课堂边界](../art/737/SOURCES.md#mcp-与模式)供核对。默认 MSFS 2024 装机字样、手势、模式逻辑与告警时序仍待核。目标和切入条件只适用于这些网页样本，不作游戏评分或现实飞行指引。

## 737 MAX 8 独立重做

在课程中心「客机座舱」或 737 MAX 8 的「地面供电」页选「独立重做」，直达 `/#/cockpit/737/exam`。按题目操作三维实物，点读实际显示和灯窗，回答本段问题后继续。暂停、查阅、转头和放大都不会推进仪表。操作有误可就地纠正或撤销上一步。方括号逐件瞄准，Enter 操作，Home 回正。航电题可点机长 CDU 后打字，点应答机代码窗后输入八进制数字。

| 题组 | A 组 | B 组 |
|---|---|---|
| 地面整套 | 冷舱接入外电，核实 APU 接手，再分侧启动、启动后检查，最后保留外电短停 | 1 号稳定而 2 号未转，查两针和隔离状态。恢复启动后完成同样的系统交接，再从短停做到断电 |
| 航电修改 | 核实现成的 LAB21，点读后改第二点，第一次撤回，核对原计划后重新输入并执行。再调台、监听和登记代码 | 点读 LAB42，更正首点。复核已在现用频率却无声的第二台，再检查应答机机号、方式和原码 |
| 模式纠错 | 已有等待模式。核对有效点、当前和等待栏，推进到跟随，保留调速只退自动驾驶 | 航线跟随已生效。比较保持、V/S、高度截获和到达，只退自动油门 |

「查看提示」「辨认控件」「平板伴学」会先征求确认，转为带练后保留未完成的输入。交卷后按操作时刻回看实物、显示和当时的偏差。已修正的问题可跳到修正时刻。补练保留该步以前的操作和仪表，末段读回需要自己作答。原题重考会回到所选组的初始条件。旧卷按当时规则回放。从旧卷补练会按现行规则核对所选时刻，分段成绩有差异时从原题起点开始。

短停题即使最后重新看到 PFD 和停转读数，也要回看最后一侧关断前的供电来源。分侧启动题可回到偏差前，依次确认预转前准备、第一侧稳定和另一侧启动。

只在当前站点的浏览器内分别保存独立、带练和补练考卷。刷新后重新选择原组，展开「考卷记录」查看。各标签分别保存交卷，坏档跳过并提示。存储受限时仍可当场复盘。「清理 737 MAX 8 考卷」只删除本机型六组考卷，保留各小课、游戏自查及其他机型。

## 737 MAX 8 分段伴学

从 `/companion/#737` 选「分段伴学」，或从 `/companion/#737/guide/seat` 开始。按左座定位、外电与供能、分侧启动与排错、短停与结束使用、航电和独立空中样本分 20 段。每段确认一次，确认可撤销。展开某步，可按铭牌回查位置、英文读回、原文定位及适用范围。「本段」筛选当前练习中的控件，切到「全部」查同一机型其他部件。

大字、夜读、阅读位置和游戏自查保存在本浏览器。伴学工具显示「本任务可离线阅读」后可断网重开。分享只带段落、步骤或条目，不传自查和考卷。原站资料需联网。网页航班、航点、频率、应答码和仪表条件都是示例。在游戏里按本局资料和 EFB 检查单复核，时序、手势和版本差异待核，不作评分。

## 空客与波音对照

在课程中心、客机机库或两架客机的平板速查中主动选「空客与波音对照」。桌面 `/#/hangar/compare`，平板 `/companion/#compare/power`。可切换外电、航线修改、模式确认和断开，比较位置、操作和可见证据，从各栏进入对应座舱或同机型速查。

例如，撤回一笔航线修改。A320neo 在 MCDU 核对 TMPY 和 `*ERASE`，重新选择后用 `INSERT*`。737 MAX 8 在 CDU 核对 MOD 和 ERASE，重新选择后用 EXEC。分别回到有效计划和 ND。两题使用各自的固定样本，不能互换按键或断开逻辑。依据 [iniBuilds A320neo V2 手册 1.0.4](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=57)和 [737 MAX 8 分项设备资料](../art/737/SOURCES.md)，不主张已经核对同构建 MSFS 2024。

## 737 MAX 8 座舱面板索引

从「飞机机库」选 Boeing 737 MAX 8，打开「座舱面板索引」，或直达 `/#/hangar/737/reference`。按主显示、遮光板、顶板、中央台、操纵盘和侧板筛选。方位图高亮对应区域。可用鼠标、触控板或 Tab 和 Enter 选择，Esc 回到查找结果。按「网页课堂」可区分可操作、有限演示（含仅行程、可读）、仅辨认和未证实。卡片另列「资料用途」。搜「外电供电」，从顶板灯组切到主显示查 PFD，区分可用、选用与实际受电。本页不会操纵飞机、提交读数或计分。

1. 搜「地面电源」或 `GPU`。从顶板找到 [GRD PWR 与 GRD POWER AVAILABLE](https://www.aviationhunt.com/b737-ground-power-and-bus-switching-panel/)。如果可用灯亮，但尚未接入，该看哪里？再假设另一台电源已让主屏亮起，改从两侧供电指示查证。
2. 搜「引气」和 `APU GEN`，分别找管道压力和供电反馈。再搜 `ENG START`，在顶板和中央台之间切换，辨认旋钮、小手柄与同侧发动机读数。
3. 搜 `NAV`，区分顶板航行灯和惯导档位、中央台导航电台、遮光板 LNAV。即使地图有航线，也要在主屏 FMA 核实当前横向模式。输错机型术语时点「重置筛选」。

平板在伴学页顶部选「737 速查」，或开 `/companion/#737`。条目可单独收藏，如 `/companion/#737/grd-pwr`。正式构建下先联网打开，等「伴学工具」确认可离线阅读，再断网重开。大字与夜读只保存在当前浏览器。原站资料需联网，分享链接只带机型和条目标识。

目标为 MSFS 2024 默认客运型，Asobo 机体、Working Title 航电。核对时[微软目录](https://www.flightsimulator.com/aircraft-manuals/)未找到该机完整手册。设备文件只核名称，第三方分段只供查漏。机型包、游戏构建、辅助和 EFB 检查单仍需同版本复核，详见[来源、版本和资产清单](../art/737/SOURCES.md)。

## 找到下一课

在 `/#/courses` 选择冷舱、地面、无线电、航电、自动驾驶或综合练习。冷舱五课按已有进度续学。其他分区可以直接选题，带 A、B 两组的练习可直接选起点。例如 `/#/cockpit/practice/hold-alt` 打开「航向与高度保持」B 组。刷新会重新载入起点，书签只包含练习定位。

首页保留冷舱推荐和最近一次专项考核的回练入口。从学习记录或交卷复盘可以回到对应带练，地面与无线电按原卷做单项补练。冷舱单课补练不解锁下一课。要记新成绩，需独立重考并交卷。伴学图鉴中有对应课程的设备可在电脑新窗口打开带练，原来的「在三维座舱定位」仍可单独使用。

## 哪里卡住了

在 `/#/courses/integrated` 选现象和 A、B 组。先在三维座舱点读证据，顺序不限。要查开关或音频板的灯，先点「指认开关」，再点实体键。指认一次后恢复操作。键盘可展开「操纵面板」，读表时聚焦左座视区，用方向键移动准星，Shift 微调，Enter 读回。

| 现象 | 先查 | 纠正后复读 |
|---|---|---|
| 右屏黑了 | 屏面和 BUS 2。纯黑时还查 BAT。自检时点 SYSTEM SELF TEST，错过可重新开始 | 保持正常供电，在右屏发动机栏点 VOLTS |
| COM2 无声 | 比较下排的目标频率与音频板 COM 2。RX 只表示收到信号 | 保留 COM1 两栏频率与 MIC 1，确保两台机内音量非零，再点 120.825 现用值和 COM 2 监听键。换频题也可点 RX 复核接收，网页静音仍有课堂字幕 |
| 有航线却没跟随 | 顶栏航段、罗盘右侧来源与左上横向模式 | 读 GPS 来源、绿色横向模式和中央 AP。白色 GPS 仍在预位 |
| 预选高度变了却没爬降 | 比较青色预选、绿色纵向模式和已有的白色预位 | 在进入截获前复读预选、VS 参考及 ALTS 预位。误调油门或气压时，还需核对动力和指示高度是否支持目标方向 |

打开带练后可定位相应控件，关掉提示仍算带练。重新开始可再次独立练习。本轮读数与操作回放留在当前座舱，书签只保留题目。游戏待核，固定航段、课堂频率、动力与自检时序不用于游戏评分。

设备对照采用 [Cessna 172S NAV III，172SPHBUS-02 修订 2，图 7-7](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=263) 与 Garmin G1000 NXi Cessna NAV III 190-02177-03 Rev. A 的[通信](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=137)、[纵向](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=431)和[横向](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=437)章节。

## 控件与游戏对照

课程中心或控件图鉴可打开 `/companion/#coverage`。选地面供电、COM 换频、取消临时直飞或 AP 断开，先看同一起点下的两种网页反馈，再点铭牌旁的查询入口找实物，或在电脑打开对应带练。四项均为游戏待核，不计分。见[控件清单与同构建复核方法](C172-COVERAGE.md)。

图鉴能按可操作、有限演示、仅行程、动态读数、仅辨认和未装筛选。输入「游戏待核」可查仍缺游戏证据的条目。自动驾驶短题里的模式键和 AP DISC 在地面仅供辨认。离线准备完成后可断网读案例和图鉴，原站手册及三维带练需要联网。

## 控件图鉴

收藏 `/companion/#atlas`。34 组设备沿用手册的图号，另有 115 个细项。编号 A 开头的条目是补充设备。「三维课堂」标明网页可练的动作范围。选装未装的设备没有定位链接。

| 想找什么 | 先看哪里 |
|---|---|
| 红色那个 | 面板上和油门并排的是混合比，中央台下方靠近选油器的是燃油切断阀 |
| 黑油门 | 沿红色混合比手柄向左找，黑色的油门标为 THROTTLE |
| BOTH | 在两座之间的选油器上表示左右油箱，在面板左下的点火钥匙旁表示两套磁电机 |
| ARM | 在红色 MASTER 上方找备用电池开关 STBY BATT，ARM 是其中一个档位 |
| 电瓶 | 主电源右半片标着 BAT，正上方还有备用电池 STBY BATT |
| PUSH 1–2 | 屏框左上侧 NAV、右上侧 COM 小旋钮按下选台，紧上方双箭头交换频率 |
| BARO | 右框 CRS / BARO 大外圈调主表。备用高度表在右侧圆表，左下角有独立旋钮 |
| CDI 与 CRS | 左屏首页下沿第 6 键 CDI 选导航源。右框 CRS / BARO 小内圈转动调航道，按压向台归中 |
| XPDR | 主屏下沿第 8 键，进入应答机菜单。可切换模式、输入四位码和短时识别 |
| VOL/ID | 左上角 VOL 旋钮按下切换识别音，旋转调整本台音量。音频板 NAV 1、NAV 2 分别控制监听 |
| Engine 与 System | 右屏下沿按 Engine → System。FUEL QTY 分箱读，GAL REM 看累计器 |
| 油压 | 滑油压力看 OIL PRES，预注时观察的燃油流量看 FFLOW |

点击结果查看位置和作用。启动相关控件配有定位图和反馈，可以从局部看回周边。金框可能同时圈住一对开关，请按文字分辨左右。图中数值只对应示例时刻。其他条目沿用学院座舱索引，部分按钮仅供辨认。

从详细步骤进入时，点「回到伴学」会保留原来的阅读位置。查图不会操作飞机或核对步骤。「在三维座舱定位」会在新窗口加载电脑端的通电自由练习。伴学页准备好离线内容后可断网查图，三维座舱与学院其他页面仍需在线访问。

断路器排按课堂模型的三排铭牌定位。搜「31」查看 21 个有字圆帽。RS 的含义未从电气图唯一确认，ADF 标记不能证明装有选配接收机。空盖不分配设备，课堂不模拟跳闸或复位。

位置依据 [Cessna 172S NAV III，GFC 700 AFCS，第 7 节图 7-2](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=228)。编号与面板布局按该版核对，启动观察依据见[伴学资料](COMPANION.md)。

## G1000 读屏

收藏 `/companion/#g1000`。每次只练一个判断，答完可以「再试一次」或「换一题」。专题使用定格示意，练习结果只在当前页面显示，不改写游戏、带练、独立考核或伴学核对记录。

1. **发动机仪表**。先找显示发动机信息的那块屏幕。启动时通常看左侧主屏 PFD，正常双屏布局下看右侧多功能显示器 MFD。沿屏幕左边从上往下找转速 RPM、燃油流量 FFLOW 和滑油压力 OIL PRES。有效的零有读数，黑屏或某一表上的红叉无法提供那项数值。[172S NAV III，发动机仪表位置](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=244)及 [Garmin 第 3 节，图 3-2 左列](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=119)
2. **COM1 换频**。先读右上角 COM1 这一行。现用频率在左，待用在右。绿色提示选作发话的电台，不能只按颜色判断哪一列是现用。先预测短按换频键会把哪一个数换到左边，再看交换结果。频率仅为例题，网页不收发通信。[Garmin 第 4.2 节](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=141)
3. **航向与高度**。试调青色的 HDG 航向游标和 ALT 预选高度。罗盘正上方的当前航向、高度带中间的指示高度在定格图中保持不变。练习不模拟自动驾驶跟随或实际飞行。[Garmin 高度带](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=71)和[航向指示](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=81)
4. **NAV 识别**。看左上角两行，找出右侧现用与台标。对照青框所在行、绿色导航源和白色 ID。[Garmin 图 4-10](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=146)
5. **[左屏查频](#左屏查频)**。对照左屏右下角实物位置，在座舱连续完成查表、装入、交换和收听。
6. **[右屏与地图](#右屏与地图)**。查找右屏旋钮、目的格与地图操纵，另可练习启动确认和显示备份。
7. **[气压与高度](#气压与高度)**。先校主表，再对照备用表，区分指示和预选。
8. **[导航源](#导航源)**。分辨调谐行、识别音和罗盘来源，比较无台、偏差和居中。
9. **[发动机与油量](#发动机与油量)**。对照单屏、双屏与显示备份，比较油箱指示、燃油流量与计算余量。
10. **[航电考核](#航电考核)**。独立操作前复习八类地面航电任务，交卷后对照座舱复盘。
11. **[列表直飞](#列表直飞)**。区分预览、激活和取消，核对左屏目标与右屏路线。
12. **[输入航点](#输入航点)**。用双层旋钮改标识、比较同名地点，确认前后看原目标与新路线。
13. **[飞行计划](#飞行计划)**。逐点编排和修改短计划，区分高亮行、插入位置和活动航段。
14. **[恢复航段](#恢复航段)**。取消临时直飞，对照有无计划的结果，按终点选段。
15. **[程序辨认](#程序辨认)**。从三个入口选进近，比较预览、仅装入和激活。

仪表参考 Garmin《G1000 NXi Pilot’s Guide for the Cessna NAV III》190-02177-03 Rev. A，适用于该手册标注的 2501.11 及后续系统软件。图示简化了其他信息，未按画面位置给具体游戏版本评分。

## 指引与接通

在 `/#/cockpit` 右栏点「自动驾驶带练」→「指引与接通」。本网页两屏都可操作 AP、FD，示例键位在 HDG 旋钮下方。游戏中在有 AP 键组的屏框找键，回左屏读模式栏。点「找位置」可移近查看。也能用 Tab 选右栏的左框或右框按键，用 Enter 操作。读回时聚焦左座视区，方向键转头，按住 Shift 微调准星，再按 Enter。

先在左屏 GPS 下方的黑色模式栏逐一点击三处。左右两侧的绿字表示当前模式。左区 ROL 保持滚转，右区 PIT 保持俯仰。白色 ALTS 是高度截获预位。点两条竖线之间的中央栏核对 AP 状态，空白也可以点。

| 初值 | 操作和读回 |
|---|---|
| A 组 · 090°、3500 ft、105 KIAS | 起初是 ROL、空白、PIT。按 FD 关闭指引，品红指引杆和模式栏消失。再按 FD 恢复，中央仍为空白。按 AP 接通，再点读 ROL、绿色 AP、PIT。 |
| B 组 · 270°、4500 ft、100 KIAS | 起初是 ROL、绿色 AP、PIT。此时按 FD 不能关闭指引。按 AP 断开，指引仍在。按 AP DISC 或等琥珀 AP 消隐，中央变为空白。单独关、开 FD，再点读 ROL、空白、PIT。 |

提前切换模式时，先恢复目标状态，再补读失效的栏位。左屏无电或自检中不能读回。右屏停电时左屏会为发动机栏让出位置，按左屏实际显示取样。「关闭提示」可独立再做。暂停时可检查画面，继续后再操作。用「操作回放」查看按键前后变化。选「通电观察」退出固定样例。

依据 Garmin G1000 NXi Cessna NAV III 190-02177-03 Rev. A 第 7 节的[按键与模式栏](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=425)、[高度预位](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=431)和[接通与断开](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=450)。本题用自建无风巡航读数，场景和备用空速表保持静态。告警确认见[断开与恢复](#断开与恢复)。两屏按键分配、供电与复位行为、告警和时序未经同构建 MSFS 2024 核实，不评分。仅供模拟学习。

## 航向与高度保持

在 `/#/cockpit` 右栏点「自动驾驶带练」→「航向与高度保持」。两组都从 ROL、AP、PIT 开始。左屏顶部绿色表示生效，白色 ALTS 是预位。青色窗显示预选，白色数字显示当前值。

| 样例 | 航向起点 → 目标 | 高度预选起点 → 目标 | 按 ALT 时的保持参考 |
|---|---|---|---|
| A 组 | 352° → 008° | 3500 → 4700 ft | 3480 ft |
| B 组 | 008° → 352° | 4500 → 3300 ft | 4520 ft |

1. 点左屏左框的 HDG 旋钮中心，青色游标同步到白字航向。A 组向上拖 16 格，B 组向下拖 16 格，点罗盘左侧青色 HDG 窗。此时 ROL 仍在，白字航向不动。
2. 按 AP 下方的 HDG 键，点左屏顶部左区的绿色 HDG。观察品红指引杆和白字航向，可暂停比较。到达目标后点罗盘正上方的白字。中途按 AP 断开，指引仍在，样例停止跟随。按 AP 可恢复。
3. 左框左下角 ALT 旋钮，外圈调千位、内圈调百位。A 组向上拖外圈一格、内圈两格，B 组反向。点高度带顶部青字，按 FD 下方的 ALT 键。点高度带中间的白字，再点模式栏右区绿色 ALT 和参考高度。转动预选旋钮，观察绿色参考保持不变。
4. 误按模式键可再按一次，单轴返回 ROL 或 PIT。选「重新开始」后，也可先直接按 ALT，比较相差 20 ft 的预选与保持参考。选「关闭提示」自行练习。键盘可在「飞行仪表」用 HDG 同步和加减键、ALT 内外圈键，用右栏两排屏框键选模式。聚焦视区后用方向键转头，Shift 微调，Enter 读回。

依据 Garmin G1000 NXi Cessna NAV III 190-02177-03 Rev. A 的[指引与模式栏](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=427)、[高度保持](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=432)和[航向选择](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=436)。直接按 ALT 取当时指示高度，取整到 10 ft。只有从活动的 ALTS 自动转入 ALT 时才采用对应的预选高度，本题不演示自动截获。短弧跟随只近似这两组小角度转向。大幅转动游标时，设备还会考虑转动方向和反转条件。转向速率、指引杆角度和屏框分配未做同构建 MSFS 2024 核实，不参与评分。仅供模拟学习。

## 爬降与截获

在 `/#/cockpit` 右栏选「自动驾驶带练」→「爬降与截获」。两组都已接通 AP。先看左屏右侧高度带上方的青色预选 4000 ft，再看中间白字指示高度。网页 AP 键组倒数第二排是 VS 和 FLC，底排 NOSE + 对应 NOSE UP，NOSE − 对应 NOSE DN。

| 换组初值 | 设定纵向目标 | 手调黑色油门 |
|---|---|---|
| A 组从 3800 ft 爬升 | 按 VS，垂直速度参考从 0 开始。调 NOSE UP / DN，读到 VS +500 fpm | 从 80% 向上拖到约 95% |
| B 组从 4200 ft 下降 | 按 FLC，空速参考从 105 kt 开始。调 NOSE UP / DN，读到 FLC 107 kt | 从 80% 向下拖到约 60% |

1. 先点左屏顶部绿色模式和目标，再点相邻的白色 ALTS。VS 看英尺每分，FLC 看节。若方向按反，用另一键调回。只开 FD 时样例不跟随，按 AP 恢复。
2. 按表中方向拖动红色混合比左边的黑色油门，回到 G1000 观察。动力条件不合适时可能仍停在预位。切换到绿色 ALTS 时可点「暂停练习」核对。继续后先点绿色 ALTS 和高度参考，再点右边白色 ALT。
3. 进入绿色 ALT 后，点保持模式。此时高度带的实测白字可能还在变化。等垂直速度回零，再点稳定后的白字 4000 ft。若漏读，选「重新开始」重练。「关闭提示」可独立操作。键盘用左右屏框按键和「发动机」分区的油门滑块。聚焦左座视区，方向键转头，Shift 微调，Enter 读回。
4. 重练时试着在绿色 ALTS 期间转 ALT 旋钮，模式退回 PIT 并重新预位。已进入绿色 ALT 后转旋钮，保持参考不变。直接按 ALT 会取当时指示高度，取整到 10 ft。

如果改过气压，指示高度可能无法达到 4000 ft。从 FLC 切到 VS 时空速较高，95% 油门可能不够，可按提示把黑色油门推到底。若提示满油门也无法爬升或高度超出范围，点「重新开始」恢复本组初值。

依据 Garmin G1000 NXi Cessna NAV III 190-02177-03 Rev. A 第 7 节的[纵向模式和调整范围](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=430)、[自动截获与保持](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=432)及[VS 与 FLC](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=433)。本网页 NOSE + 在 PIT 下抬头 0.5°，VS 加 100 fpm，FLC 减 1 kt。NOSE − 反向调整。游戏中先看当前模式，按一次后比较 FPM 或 KT 的变化，再选方向。PIT 范围 −15° 到 +20°，VS 范围 −2000 到 +1500 fpm，C172 FLC 范围 70 到 150 kt。

课堂采用合成的动力和速度趋势，压力高度限制在 3000 至 5000 ft。接近预选 100 ft 内演示截获，进入截获后指示高度与预选相差不足 50 ft 时转入保持。省略提示闪烁，不模拟完整飞行动力学。油门示例、切换时间、截获起点、键组布局未经同构建 MSFS 2024 核实，不计分。仅供模拟学习。

## 导航与进近

在 `/#/cockpit` 右栏选「自动驾驶带练」→「导航与进近」。两组开始时 AP 已接通，HDG 和 ALT 生效。网页 AP 键组第三排左键 NAV 选择横向跟随，下一排左键 APR 选择进近。左上 NAV 旋钮调电台，灯光排 NAV 开关管航行灯。

### A 组 · 已有航线，谁在控制横向？

1. 左屏顶栏和右屏地图已有 SIMA → SIMC。点左屏罗盘右侧的 VOR1。此时选错了来源，按 NAV 不会切到 GPS。
2. 按左屏下沿第 6 键 CDI，经过 VOR2 回到 GPS，点 GPS。下方 R 1.5 DOT 表示偏差杆在右侧一格半。
3. 按 NAV。点模式栏的绿色 HDG，再点左边的白色 GPS。此刻仍跟航向，GPS 只在等待。
4. 在右栏「课堂条件」选 0.5 格。点绿色 GPS 确认截获。重练时可先选 0.5 格再按 NAV，对比直接截获。手动切源后，已生效的横向跟随会退回 ROL。试「丢失 GPS」后，恢复 1.5 格和 GPS 来源，按需重新选择 HDG 与 NAV。

### B 组 · 横向跟上，纵向还在等什么？

1. 点「换组初值」。虚构进近 LPV 12 已装入，左屏标为 LD。点原目标 SIMA → SIMC。此时单按 APR 无法开始进近跟随。
2. 按左屏右框 PROC，核对 Activate Approach，按 ENT 激活，再按 FPL 关窗。核对 ACT，点 APR TULIP，再点罗盘右侧 GPS。
3. 保持横向偏差 0.5 格，按 APR。依次点绿色 GPS、绿色 ALT 和白色 GP。横向已经截获，纵向仍在保持高度。单用 NAV 只选择横向。
4. 选「路径在上」，点左屏顶部 TULIP → FAF12。右屏品红线与飞行计划箭头都指向最后进近定位点 FAF12。高度带左侧的品红菱形在中心线上方。可试「无垂直信号」、满偏或 SUSP（暂停航点自动排序），观察 GP 尚未生效。
5. 恢复 0.5 格和「路径在上」，再选「到达路径」。菱形居中，点绿色 GP 确认纵向截获。若提前截获，选回「路径在上」，按需恢复 ALT 和 APR 后重读。误改计划可点「重新开始」。

可用 Tab 和 Enter 选择右栏屏框键和课堂条件，CDI、PROC、ENT 和 FPL 在「飞行仪表」分区。聚焦左座视区后用方向键瞄准，Shift 微调，Enter 读回。暂停可比较模式栏，继续后再操作。课堂条件随操作回放，等待、找位置和读回都不会改变偏差。

依据 Garmin G1000 NXi Cessna NAV III 190-02177-03 Rev. A 第 7 节的[导航与预位](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=437)、[切换来源](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=438)、[进近模式](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=444)及[GP 截获条件](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=445)。本题只演示 GPS 与一组假设的 LPV。须已激活相应程序、选择 GPS 和 APR、截获横向、活动点到达 FAF、垂直偏差有效、横向未满偏、自动排序未暂停，并到达垂直路径。程序、信号和丢源后的恢复为课堂样例，地图机位固定，不计算实际航迹、下降或最低标准。未核实同构建 MSFS 2024 的布局与时序，不评分。地面「程序辨认」仍只练装入和激活。

## 断开与恢复

在 `/#/cockpit` 右栏选「自动驾驶带练」→「断开与恢复」。先看左屏 GPS 下方模式栏中央的绿色 AP。驾驶盘左握把上，双片配平开关旁的红键是 AP DISC。可用「找位置」定位，也可用 Tab 选中右栏按键后按 Enter。读回时聚焦左座视区，用方向键瞄准，Shift 微调，Enter 取样。

| 组别 | 操作与读回 | 看什么、听什么 |
|---|---|---|
| A · 手动断开 | 按 AP DISC 断开，闪烁时再按一次确认。回到 G1000，点左屏模式栏中央空白，再点左区 ROL。 | 琥珀 AP 闪约 5 秒，提示音约 3 秒。第二次按键可提前结束两者。品红指引杆和两轴模式仍在。 |
| B · 自动断开 | 换组后选「指引失效」，点左屏中央红白 AP。按 AP DISC 确认，选「恢复指引」，按屏框 AP，再点中央绿色 AP。 | 样例中无法计算默认指引，AP、FD 同时退出。红白 AP 交替闪烁，告警音持续到确认。故障仍在时不能接通。 |

A 组若错过提示，按屏框 AP 重新接通，再试两次红键。屏框 AP 也能主动断开，本组练习用驾驶盘红键。B 组若提前确认，恢复条件并重新接通，再触发一次指引失效。两组均可「重新开始」。关闭声音仍可凭左屏完成，静音不会确认告警。可暂停对照，继续后再操作。回放按原顺序重现课堂条件和按键。

依据 Garmin G1000 NXi Cessna NAV III 190-02177-03 Rev. A 第 7 节[断开与确认，PDF 第 451 页](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=451)。这里只演示一种自动断开原因。故障与恢复条件、闪烁节奏和本地合成的短音为课堂示例。地面只辨认红键，电动配平和 GA 不作为操作要求。未在同构建 MSFS 2024 核对键位、音效与时序，不评分。仅供模拟学习。

## 自动驾驶考核

在课程中心或座舱顶部选「航电考核」，找到「自动驾驶 · 固定短情景」。四类题各有 A、B 两组，直接选题，无需完成带练。读完任务再开始。点底部 G1000 看左屏，点驾驶位看左握把。也可用 Tab 和 Enter 操作右栏屏框键及课堂条件，展开「操纵面板」调旋钮或操作软键。要读回，点三维仪表，或聚焦左座视区，用方向键转头、Shift 微调准星、Enter 取样。

| 题目 | A 组 | B 组 |
|---|---|---|
| [谁在控制](#指引与接通) | 先点模式栏中央空白，接通 AP，点横向、绿色 AP 和纵向 | 先点绿色 AP，断开并保留指引，确认提示或等它消隐，再点两轴和中央空白。闪烁的暗相不能算作空白 |
| [目标与模式](#航向与高度保持) | 跟随 004°，预选 3700 ft，保持 3480 ft | 跟随 356°，预选 4300 ft，保持 4520 ft。两组都点青色航向和高度窗、绿色 HDG 和 ALT，横纵操作可换序 |
| [导航未截获](#导航与进近) | 保留 SIMA → SIMC，切回并点读 GPS。偏差 1.5 格时用 NAV 预位，点绿色 HDG、白色 GPS。选 0.5 格后再点绿色 GPS | 激活 LPV 12，点读 GPS 来源。选择 APR 和「路径在上」，核对 FAF 航段，点绿色 GPS、绿色 ALT 和白色 GP。选「到达路径」后点绿色 GP |
| [断开与确认](#断开与恢复) | 用屏框 AP 或驾驶盘 AP DISC 断开，提示期间按 AP DISC 确认。点中央空白及横向模式。若提示已自行消隐，重新接通再试 | 在 AP 接通时选「指引失效」，点红白 AP，按 AP DISC 确认并选「恢复指引」。确认与恢复条件可以换序。重新接通后点绿色 AP |

考核中只显示点选次数与时间。暂停可转头、放大，继续后再操作。误改一项并恢复后，重新点读受影响的栏。例如调离航向再调回，重读航向预选和横向模式，高度读数仍有效。若丢失信号或跳过预位，可恢复条件并重做，也可用「重置本题」清空本轮操作。

交卷后点「回看」检查当时的屏幕。已纠正的项目可对照纠正前后的读数，遗漏项回到交卷时刻。时间线区分同一时刻的连续操作，回放重现输入和信号变化。单项补练从本题起点开始，只检查对应项目。点「返回原题重考」清空补练，独立交卷后另记一次。成绩并入[航电考核记录](#航电考核)，回看和补练不改成绩。

依据 Garmin G1000 NXi Cessna NAV III 190-02177-03 Rev. A 第 7 节的[模式栏](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=428)、[保持与截获](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=432)、[导航预位](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=437)、[GP 条件](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=445)和[断开告警](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=451)。航段、信号和仪表变化由固定样例提供。只评课堂操作与读回，不按秒数或真实航迹评分。未核实同构建 MSFS 2024 的键位、声音和告警时序，仅供模拟学习。

## 列表直飞

在 `/#/cockpit` 右栏选「航电带练」→「列表直飞」。飞机停在虚构机场 SIMA，双屏就绪，CDI 来源是 GPS，没有活动计划或直飞。A 组目标为西南方 SIMB（6.3 NM），「换组初值」改为东北方 SIMC（16.6 NM）。两组均可从任一屏操作。

1. **找机场标识**。左屏按下沿第 11 键 NRST，向上拖右下角 FMS，每格约 9 像素，选左列的机场标识。右屏复练时，转 FMS 外圈切到 NRST 组，内圈选 Nearest Airports，点旋钮中心开光标，再上拖内圈选机场。若选到频率，左屏退回一格，右屏按 APT。频率栏的 ENT 用来调台。
2. **预览后退出**。按同侧 RANGE 下方第一排左键 D→。看标识、距离 DIS 和方位 BRG。按一次 ENT 使 Activate? 高亮，左屏顶部仍为 NO LEG。短按 CLR 退出。若标识空白，返回列表，把青色光标停在机场标识上。
3. **激活并读回**。再按 D→、ENT、ENT。点左屏顶部中央的品红目标，再点右屏地图上从飞机通往机场的品红线。若切到别页，长按右屏 CLR 回图。按 RANGE 退出平移，转动调整量程，让两端都可见。若罗盘仍是 VOR，按左屏 CDI 切回 GPS。
4. **比较关窗和取消**。按 D→ 再按 CLR，查看目标仍在。重新按 D→、MENU，核对 Cancel Direct-To NAV，按 ENT 取消。确认右屏品红线消失，点左屏顶部 NO LEG 完成。本题没有活动计划，游戏里若有计划，取消直飞后还要核对恢复的航段。

「找位置」只移动视角并标记控件。关提示后可自行复练。「飞行仪表」分区提供双屏按键，聚焦左座视区后用方向键瞄准，Shift 微调，Enter 取样。双屏备份或自检期间暂停直飞练习。离线伴学 `/companion/#g1000` 可展开各段，整段做完勾选一次，自查只在当前页面有效。MSFS 中请选本局能找到的机场。

依据 Garmin G1000 NXi Cessna NAV III 190-02178-03 Rev. A（软件 2501.11 起）[从列表选择和取消直飞](https://static.garmin.com/pumac/190-02178-03_a.pdf#page=66)及[导航状态栏](https://static.garmin.com/pumac/190-02178-03_a.pdf#page=232)。课堂使用固定平面地图，方位从正北顺时针计算，距离保留一位小数。不模拟实际航迹、到达时间或自动驾驶。页面、键位和复电行为未经同构建 MSFS 2024 实测，不评分，不用于实际导航。

## 输入航点

在 `/#/cockpit` 右栏选「航电带练」→「输入航点」。飞机停在 SIMA。A 组已直飞 SIMB，B 组已直飞 SIMC。任一屏都可操作，已激活的目标在两屏共享，输入窗口各自独立。

1. **认双圈**。按 RANGE 下方的 D→。屏框右下角 FMS 外圈选 IDENT（标识）、FACILITY（设施）或 CITY（城市）。点内圈中心 PUSH CRSR 开关光标。鼠标或触控板上拖是顺时针，约 9 像素一格。点外圈左缘前进一格，按住 Shift 点击退一格。
2. **改标识**。A 组在 IDENT 栏上拖小旋钮，从 A 开始。上拖外圈一格移到下一位，再转内圈选 B，照此输完 ABC。可故意输成 ABD，出现 NO MATCH 时按 ENT 不会激活。下拖内圈一格改回 C。中间输错时用外圈退到错位重选。
3. **比较同名地点**。「换组初值」后按 D→，先转外圈两格到 CITY，再输入 ADA。在最后一位继续转小旋钮，对比西北方的 ABC（WEST，9.4 NM）和东南方的 ACD（EAST，13.9 NM）。本组要找 ACD。两处城市同名，标识不同。只输入标识不会完成这组练习。
4. **读回新目标**。核对 BRG 方位和 DIS 距离，按 ENT 停在 Activate?。此时顶部仍是原目标。按 CLR 可退出重录。再按 ENT 激活后，点左屏顶部新目标和右屏地图的品红线。若选错，可重新按 D→ 改正。没有路线时先检查窗口、地图量程和指针。A、B 两组可分别调至 10、20 NM。

空白直飞窗口也可输入。还没有开始选字时，反向转小旋钮会打开课堂候选菜单。转大旋钮选行，CLR 返回，ENT 进入待激活。带练要求自己录入，菜单仅供比较。键盘可在「飞行仪表」分区用左右屏按钮，聚焦三维视区后用方向键和 Shift 微调，Enter 取样。「关闭提示」后可独立复练。「重新开始」恢复本组初值。

依据 Garmin G1000 NXi Cessna NAV III 190-02177-03 Rev. A（软件 2501.11 起）的 [FMS 双层旋钮](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=26)、[同名设施与城市](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=195)和[直飞输入](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=215)。课堂仅查本地虚构点，最多五位，按前缀提示数量，完整匹配才可确认。课堂菜单列出地图点，省略真实导航库和重复标识窗口。未核实具体 MSFS 2024 构建的转动格数、键位与候选来源，不据此评分。离线伴学 `/companion/#g1000` 中可按段自查，游戏里请改用本局存在的地点。

## 飞行计划

在 `/#/cockpit` 右栏选「航电带练」→「飞行计划」。飞机停在 SIMA，GPS 已选，右屏量程 20 NM。A 组已有 SIMA → SIMC，B 组从空计划开始。两屏共用已确认的计划，光标和输入各自独立。

1. **打开 FPL**。两屏右框都有 FPL，在 D→ 下方、CLR 上方。左屏打开就能选行，右屏先点 FMS 中心 PUSH CRSR 激活光标。外圈上下拖动换行，每格约 9 像素。在末尾空行可追加。
2. **插入或追加**。A 组选中 SIMC，青色三角在这一行上方。向下拖内圈一格打开课堂候选，再上拖六格选 SILON，按 ENT 立即插入。也可以上拖一格开空白窗，用[双层旋钮输入](#输入航点)。按 CLR 取消未提交的输入。换组后先在空行依次录入 SIMA 和 SIMB，每点各按一次 ENT。再选中 SIMB，在它前面插入 ABC。
3. **读回**。依次点列表里的三行标识，再点左屏顶部中央。A 组应读到 SIMA → SILON → SIMC，当前引导为 SIMA → SILON。B 组应读到 SIMA → ABC → SIMB，当前引导为 SIMA → ABC。青色光标只决定编辑位置。品红箭头与地图品红线标出活动段，其余计划段用白线。LEG NM 显示该段长度，顶栏 DIS 是停机位到目标的距离。
4. **试删再确认**。用外圈选中间点，短按 CLR。看到 Remove? 时按 CLR 放弃，核对三行仍在。再次按 CLR，核对标识后按 ENT 删除。更换或调整顺序时，可先删除再在目标行前插入。重复删除可清空计划。另一屏提交修改时，当前未完成的编辑会收到通知，按 ENT 返回列表，重新核对行号后再操作。

按 FPL 收起窗口，已确认的点保留。「重新开始」恢复本组初值。键盘可用「飞行仪表」中的双屏按键，聚焦左座视区后用方向键瞄准、Shift 微调、Enter 读回。离线伴学 `/companion/#g1000` 可按段自查。游戏中请使用本局可用的机场和普通途中点。

依据 Garmin G1000 NXi Cessna NAV III 190-02177-03 Rev. A（软件 2501.11 起）的 [FMS 操作](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=26)、[取消直飞与活动计划显示](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=217)、[逐点建立与插入](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=222)和[确认删除](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=226)。课堂只操作普通虚构点，省略自动指定起点、跑道选择和特殊程序点规则。编辑后或取消临时直飞时，按停机位到有限线段的距离选最近一段，等距取在前的段，忽略零长段。直飞期间保留计划，以 D→ 为当前引导。没有有效航段且没有直飞时显示 NO LEG。复电、选段细节、候选顺序和转动格数未在同构建 MSFS 2024 核实，不评分。

## 恢复航段

在 `/#/cockpit` 选「航电带练」→「恢复航段」。机位固定在 SIMA，双屏就绪，导航源为 GPS，地图量程 20 NM。A 组计划为 SIMC → ABC → MABIX，B 组为空计划，可直接换组。

1. **记住原引导**。点左屏顶部中央的 SIMC → ABC。按 D→，下拖 FMS 内圈一格打开候选，上拖一格选 SIMB。按 ENT 核对 Activate?，再按 ENT。右屏品红线从飞机连向 SIMB，原计划仍在。
2. **比较关窗与取消**。按 D→ 再短按 CLR，点左屏顶栏仍有效的 D→ SIMB。再按 D→ 和旁边的 MENU，核对 Cancel Direct-To NAV，按 ENT 取消。B 组开始和取消后都点 NO LEG，完成后可换回 A 组。
3. **找最近航段**。按 FPL，按顺序点三行标识，再点左屏顶栏的 ABC → MABIX。机位距第一段约 6.35 NM，距第二段约 2.36 NM。虽然 ABC 比 MABIX 近，恢复的第二段却以 MABIX 为终点。顶栏 BRG 表示从机位看向目标的方位，罗盘上的 GPS 航道沿该段方向。
4. **按终点选段**。右屏先按 FMS 中心打开光标，左屏可直接选行。转外圈高亮 ABC。可用时按右屏 ACT Leg。若灰显，按 MENU 找 Activate Leg，核对后按 ENT。网页的「新建计划」组演示这种菜单入口。若两路均不可用，先核对是否高亮有效终点，游戏中仍不可用就跳过。看到 Activate? 先按 CLR 放弃，或转 FMS 高亮 Cancel 再按 ENT。重试时看清 SIMC → ABC 后按 ENT 激活，点左屏顶栏核对。若看到 Remove?，按 CLR 保留航点。另一屏改过计划时，先按 ENT 回列表，再重新选段。

键盘可在「飞行仪表」里操作，聚焦左座视区后用方向键瞄准、Shift 微调、Enter 读回。离线伴学 `/companion/#g1000` 可按段核对。游戏中用本局可用的三个点和一个计划外机场。

依据 Garmin G1000 NXi Cessna NAV III，软件 2501.11 起，190-02177-03 Rev. A [取消直飞和 FPL 显示](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=217)、[激活航段](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=242)，以及 190-02178-03 Rev. A [取消直飞](https://static.garmin.com/pumac/190-02178-03_a.pdf#page=68)、[选段与确认](https://static.garmin.com/pumac/190-02178-03_a.pdf#page=77)。课堂只保留普通航段的选段菜单，按平面有限线段求最近距离，等距取在前的段，重合点跳过。没有有效段时取消直飞显示 NO LEG。只做固定机位辨认，不模拟飞行、垂直导航或自动驾驶，不按里程或未经同构建 MSFS 2024 核实的差异评分。

## 程序辨认

在 `/#/cockpit` 选「航电带练」→「程序辨认」。飞机停在 SIMA，双屏就绪，GPS 已选，右图量程 20 NM。A 组原计划为 SIMA → SIMC，B 组为 SIMA → SIMB。两屏均可操作。

1. **比较三个入口**。按右屏 FPL 右侧、MENU 下方的 PROC。从 Select Approach 开始，上拖 FMS 外圈两格至 Select Departure（离场，从起飞机场接入航路），下拖一格至 Select Arrival（进场，从航路进入目的地区域），再下拖一格至 Select Approach（进近，从过渡点引向跑道）。前两项只辨认。每格约 9 像素。
2. **先预览**。按 ENT，转 FMS 选择 Airport、Approach 和 Transition，每项按 ENT 接受。A 组用 SIMC、DEMO A、ACD。Minimums 保持 OFF，按 ENT 跳过。看到 Load? 时点左屏顶部中央的原航段。右屏黄色 PREVIEW 供核对，按 CLR 或 PROC 可放弃。
3. **仅装入**。在 Load? 按 ENT。FPL 显示 LOADED，点原机场 SIMC，跳过 ADD WPT 空行，点 APR 首点 ACD，再点左屏原航段。品红箭头仍在 SIMC，装入只把程序加到计划末尾。
4. **激活已装入的进近**。按 FPL 收起，再按 PROC。核对 Activate Approach，按 ENT。点左屏顶部 APR ACD，收起右屏 FPL，再点飞机至 ACD 的品红线。青色段表示程序其余部分。
5. **换组直接激活**。用左屏重复第一步。接受 SIMB 后，上拖外圈一格选 DEMO B，按 ENT，再上拖一格选 ABC，按 ENT。跳过最低值，点左屏原航段。从 Load? 上拖外圈一格至 Activate?，按 ENT 同时装入并激活。点左屏 APR ABC 和右屏品红线。

程序组上方的 ADD WPT 空行始终可以追加普通点，即使普通计划已删空。右屏先按 FMS 中心开光标，外圈选空行，下拖内圈一格打开候选，转动选择后按 ENT 写入。三行 APR 只读，外圈可滚动查看。

键盘可在「飞行仪表」中选按键，聚焦左座视区，用方向键瞄准、Shift 微调、Enter 读回。两屏各有预览，共用生效的程序和引导。另一屏若改了计划或引导，按 ENT 关闭旧确认后重选。窗口挡住读数时先退出，地图平移时按 RANGE 回中。误装或误激活可用「重新开始」恢复初值。离线伴学 `/companion/#g1000` 可分段勾选。

依据 Garmin G1000 NXi Cessna NAV III，软件 2501.11 起，190-02177-03 Rev. A [装入与激活](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=272)、[图 5-74 和图 5-75](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=273)、[激活已装入的进近](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=275)和[删除限制](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=226)。课堂用虚构的机场、程序和点位，简化了候选、颜色、APR 标志、终点和菜单。整组程序只读，保留一组，重新装入会替换。已有进近引导时，可选择直接激活另一组，或先激活普通航段再换装。临时直飞保留程序列表，取消后按普通计划的最近段恢复。仅在固定机位辨认，不含真实程序、最低高度、垂直引导、自动驾驶或飞行。游戏中请使用本局资料，未核实的同构建差异不评分。

## 左屏查频

在 `/#/cockpit` 打开「航电带练」→「左屏查频」。A 组用 COM2 查 SIMB，B 组用 COM1 查 SIMC。保留 MIC 1 和另一台原频率。伴学参考在 `/companion/#g1000`，加载后可离线翻看，无需逐步点击。

1. **查找**。左屏下沿第 11 键 NRST 打开 Nearest Airports。转 FMS 逐格选标识或频率。网页里鼠标或触控板上下拖内外圈，约 9 像素一格。按小旋钮切换光标。标识上按 ENT 打开资料，按 CLR 返回。列表中按 CLR 或再按 NRST 取消。若第 11 键是 Back，先退出 XPDR 子页。
2. **装入**。高亮机场对应的 COM 数字。按屏框右上 COM 小旋钮，让青框选中目标台。按 ENT，把频率装进右侧待用。现用仍在左侧。点任一屏目标行的待用数字读回，若被 VOL 遮住就等频率恢复。手调同值也能收听，查表练习仍需从列表装入。
3. **收听**。短按 COM ↔，核对左栏变成新频率。MIC 1 自动监听 COM1。加听 COM2 时点音频板右列 COM 2，松开 PTT，调高本台 VOL，查看字幕并点屏上两栏之间的 RX。若第二台有红叉，核对 BAT 和 BUS 2，等自检完成后重新查频。

键盘可在右栏「通信与导航」分区用 Tab 和 Enter 操作同名按键。读回时聚焦左座视区，方向键转头、Shift 加方向键微调，准星对准屏上目标后按 Enter。「换组初值」更换练习，「重新开始」复位本组，不改历史成绩。

依据 Garmin G1000 NXi Cessna NAV III 座舱参考指南 190-02178-03 Rev. A（软件 2501.11 起）[左屏自动调谐](https://static.garmin.com/pumac/190-02178-03_a.pdf#page=51)与[最近机场资料](https://static.garmin.com/pumac/190-02178-03_a.pdf#page=61)。课堂取地图上的三个虚构机场，每组仅一个频率有本地播报。机场、光标、窗口、手势和断电恢复均为课堂示例，未按特定 MSFS 2024 构建评分，不用于真实飞行。

## 右屏与地图

在 `/#/cockpit` 打开「航电带练」→「右屏与地图」。A 组查 SIMB，B 组查 SIMC，两组都装入 COM2 待用。保留 COM1 发话、COM1 两栏与 COM2 现用。伴学 `/companion/#g1000` 可离线复看。

1. **找机场**。右屏右下角的 FMS 有两圈。关闭光标后转外圈到 NRST，再转内圈找 Nearest Airports。网页只收录 MAP 和 NRST 两组。点旋钮中心 PUSH CRSR 或下沿第 5 键 APT 开光标。上拖内圈向下选机场，每格约 9 像素，按 ENT 也可前进一行。
2. **核对待用栏**。按右屏下沿第 7 键 FREQ，或转外圈进入频率栏。也可按 MENU，转 FMS 选 Select Frequency Window 再按 ENT。按 COM 小旋钮选 COM2，核对 FREQ 高亮频率后按 ENT。A 组弹出 Load Frequency，转 FMS 选 COM2 Standby，再按 ENT 确认。选错格时可短按 CLR 放弃。B 组直接写入所选台待用栏。核对原现用和 COM1 两栏。点右上角下排右栏数字读回，VOL 遮挡时先等数字恢复。
3. **返回与平移**。点 FMS 中心关闭光标，按住右屏 CLR 约一秒再松开可从任意子页回地图。上下拖 RANGE 改量程，右下角 NM 表示海里。点 RANGE 中心 PUSH PAN，再往任一方向拖旋钮平移，观察指针距机位的距离和方位。再点 RANGE 回中。机位始终固定。
4. **调整图层**。按 MENU，选 Declutter 后按 ENT。也可按屏底第 10 键 Detail。每次由 All 到 -3、-2、-1，再回 All。课堂地图逐档简化道路、空域与交叉点、机场符号。蓝圈表示机场，三角表示交叉点。

鼠标和触控板都可按住旋钮拖动。键盘可在右栏「飞行仪表」分区用 Tab、Enter 操作右屏。读回时聚焦左座视区，用方向键和 Shift 微调，把准星对准数字再按 Enter。误改现用后，用 COM 调回原待用或交换复原，也可重新开始。

「右屏启动」从自检后的确认页开始。按右屏 ENT 看地图，再按音频板红色 DISPLAY BACKUP 对照双屏，再按恢复。断开 BUS 2 时右屏黑屏，左屏保留发动机栏。复电后等自检，再按 ENT。停电会取消未确认选择和本轮取样，保留电台频率。左屏 LOW VOLTS 表示低电压，STBY BATT 表示备用电池放电，按实际状态显示。旧课仍沿用原有启动流程。

依据 Garmin G1000 NXi Cessna NAV III，软件 2501.11 起。见 190-02178-03 Rev. A [双屏装载](https://static.garmin.com/pumac/190-02178-03_a.pdf#page=51)与[地图指针](https://static.garmin.com/pumac/190-02178-03_a.pdf#page=56)，190-02177-03 Rev. A [启动](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=28)、[页面组](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=46)、[装载窗口](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=143)、[地图细节](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=190)及[最近机场页](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=200)。仅收录课堂页面与虚构点位，无真实数据库。键位、手势、按压时长、复电与告警行为尚未在同构建游戏核实，不计分。

微软公开的 G1000 NXi V2 快照中，最近机场频率栏按 ENT 会向选中电台写入待用频率。B 组演示这条路径，同构建游戏仍待核对。[Working Title 快照 366be505 · 频率栏](https://github.com/microsoft/msfs-avionics-mirror/blob/366be5056166c639a2189e09e5af7143174fd910/src/workingtitle-instruments-g1000/html_ui/MFD/Components/UI/Nearest/Airports/FrequenciesGroup.tsx#L101-L109)

## 气压与高度

在 `/#/cockpit` 的「航电带练」选「气压与高度」。机位和静压固定，双屏已就绪，备用高度表单独设压。打开 `/companion/#g1000` 可离线复看分段参考。

1. **标准气压与单位**。在左屏按 PFD Opt → STD Baro，点高度带下方的 STD BARO 读回标准状态。再按 PFD Opt → STD Baro 恢复原设定。用 PFD Opt → ALT Units 选 HPA，逐层 Back 回首页，点气压窗读当地气压和单位。再改选 IN 并回首页，与备用表对照。仅切换单位不会改变指示高度。
2. **先调主表**。向上拖右框 CRS / BARO 大外圈左缘可调高气压，向下调低。每格约 9 像素。内圈调航道。A 组主表调到 29.96 inHg，B 组调到 29.86 inHg。点高度带中间的黑窗，飞机仍在原地，只有主表的指示变了。
3. **再调备用表**。点「更多视角」→「备用高度表」。三只圆表中最右一只的左下旋钮控制右边小窗。调到与主表同压，再点表盘核对。短针读千位，长针一圈 1000 ft，每小格 20 ft。B 组从正值降到零以下，课堂标记 NEG 亮出，长针退到零左边一格，读作 −20 ft。备用空速表和姿态仪只对照位置与用途。ALT STATIC 仅演示拉钮行程。
4. **分开读当前和目标**。回到 G1000。拖左框 HDG 把青色游标转到 002°，B 组转到 358°。正北显示 360°。点 HDG 旋钮中心与当前航向同步。左下 ALT 外圈右缘调千英尺，内圈调百英尺，预选 2700 ft，B 组预选 2300 ft。先点中间白字，再点顶部青字。预选不会改变机头朝向或高度。

键盘在「飞行仪表」分区用 Tab 和 Enter 选软键、转旋钮或按 HDG。同一视区用方向键移动准星，按住 Shift 微调，按 Enter 取样。误选 NRST 时再按一次收起，误进 XPDR 用 Back 返回。左屏无电或自检时不能设表取样，备用表仍可独立调整和读回。失电清除本轮证据，复电后重新核对。

依据 Garmin G1000 NXi Cessna NAV III 190-02178-03 Rev. A，软件 2501.11 起，见[气压与预选高度](https://static.garmin.com/pumac/190-02178-03_a.pdf#page=27)、[航向同步](https://static.garmin.com/pumac/190-02178-03_a.pdf#page=29)和 [C172S NAV III 独立设表](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=133)。课堂限于 28.00 至 31.00 inHg，按[近地每 1 inHg 约 1000 ft](https://www.faa.gov/air_traffic/publications/media/aip_basic_w_amd_1_dtd_12_31_20.pdf#page=559)估算。示例压力、子页键位、负值提示、按压手势和复电行为未在同构建 MSFS 2024 核实，不计分。只作模拟学习。

标准气压的显示与恢复参考微软公开的 G1000 NXi V2 快照。[Working Title 快照 366be505 · 标准气压](https://github.com/microsoft/msfs-avionics-mirror/blob/366be5056166c639a2189e09e5af7143174fd910/src/workingtitle-instruments-g1000/html_ui/PFD/Components/FlightInstruments/Altimeter.tsx#L491-L502)

## 导航源

在 `/#/cockpit` 右栏选「航电带练」→「导航源」。飞机停在原处。两组都已接通一台的识别音，但左屏下方的水平状态指示器（HSI）选着另一台。网页静音时可以看点划字幕。打开 `/companion/#g1000` 的「导航源」可离线复看步骤。

1. **先看来源**。左上角青框指向待用调谐行，右边绿色现用表示选作导航源的 VOR。音频板和 ID 控制识别音。先点罗盘右侧 CRS 下的来源，再点下一行 NO SIG。现用 112.20 没有台标和偏差杆，按压也无法归中。
2. **用 CDI 选源**。按左屏首页下沿第 6 键，在 GPS、VOR1、VOR2 间循环。GPS 为品红色，未激活航段时显示 NO LEG。绿色 VOR1 为单线，VOR2 为双线。选到 VOR 时青框跟到对应行。反过来，按 NAV 旋钮切换调谐行不会切源。A 组选 VOR1 的 LAB 113.95，B 组选 VOR2 的 EDU 112.25，再点罗盘旁的来源。
3. **转动 CRS**。右框 CRS / BARO 小内圈每拖约 9 像素改变 1°。A 组从 350° 上拖到 354°，B 组从 010° 下拖到 006°。沿航道箭头看偏差杆的位置，点来源下方的反馈。A 组在右（TO R），B 组在左（TO L）。两侧各两点，约 10° 满偏，超出显示 MAX。
4. **按压归中**。点小内圈中心 PUSH CRS CTR，再点来源下的反馈。A 组示例向台方位为 358°，B 组为 002°，均显示 TO CTR。相反的 178° 或 182° 也能居中，标记变为 FROM 背台。正侧方不判向背。向背台反映所选航道与台站的关系，飞机没有移动。

键盘在「飞行仪表」分区选 CDI、CRS 加减和归中。聚焦左座视区后用方向键、Shift 微调准星，按 Enter 取样。误入子页按 Back，最近机场挡住读数时再按 NRST 收起。右屏地图不能读 HSI，按 DISPLAY BACKUP 后两屏可对照。断开 BUS 2 会失去 NAV2 和音频板，接通后等自检再重新取证。误换频先恢复现用，重新读回有效来源。切源不会操作 NAV 航行灯或自动驾驶。

依据 Garmin G1000 NXi Cessna NAV III，软件 2501.11 起，见 190-02178-03 Rev. A [选择导航源](https://static.garmin.com/pumac/190-02178-03_a.pdf#page=31)与[设置航道](https://static.garmin.com/pumac/190-02178-03_a.pdf#page=29)、190-02177-03 Rev. A [航道指针](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=80)与[偏差显示](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=85)，满偏参考 [FAA 仪表飞行手册 VOR 示意](https://www.sheppardair.com/download/faa-h-8083-15.pdf#page=132)。只演示普通 VOR，固定方位与反馈简写为课堂样例，不模拟 LOC 或真实导航。按压、复电和显示细节未经同构建 MSFS 2024 核实，不计分。

## 发动机与油量

在 `/#/cockpit` 选「航电带练」→「发动机与油量」。发动机已在固定机位稳定运转。分段对照见 `/companion/#g1000` 的同名页。

1. **跟着发动机栏走**。右屏无电，点左屏上方的转速表 RPM。接通白色 AVIONICS 右片 BUS 2，等右屏自检结束。到地图左侧点 RPM，再点燃油流量 FFLOW（美制加仑／小时）和滑油压力 OIL PRES（PSI）。
2. **读常规栏**。点 OIL TEMP 滑油温度，再点 EGT 排气温度，均用华氏度。点 FUEL QTY 下的 L、R 分箱指示，再点电气区上方的 ENG HRS 发动机工时。屏幕上的零有意义，横线、红叉、自检或黑屏不能读成零。
3. **对照累计器**。按右屏第 1 键 Engine、第 3 键 System。Oil PSI 和 Oil °F 对应刚才的油压与油温。Fuel Calc 下依次点 GAL Used 和 GAL REM。按第 11 键 Back 恢复常规栏。
4. **核对备份**。按音频板下方红键 DISPLAY BACKUP，点左、右两处 RPM，再按红键恢复右屏地图。选「换组初值」重新比较。

| 固定样例 | 左箱 L | 右箱 R | 累计器起始量 | GAL Used | GAL REM |
|---|---:|---:|---:|---:|---:|
| A | 18 GAL | 16 GAL | 40 GAL | 6.0 GAL | 34 GAL |
| B | 18 GAL | 16 GAL | 46 GAL | 6.0 GAL | 40 GAL |

两箱分别指示油量。累计器按流量随时间累加已用量，从上次设定的起始量扣除。加油后若未同步设置，计算余量就可能偏离两箱指示之和。课堂使用固定时刻的样例，未模拟加油、重设累计器或航程计算。

键盘在「供电与航电」切 BUS 2，在「飞行仪表」按对应屏幕的软键或显示备份键。聚焦左座视区后用方向键转头，Shift 微调，Enter 取样。误入其他页面先按 Back 退出发动机菜单，再长按右屏 CLR 回图。断电后从单屏重新读数，误动油门或熄火可点「重新开始」。

参考 Garmin G1000 NXi Cessna NAV III 190-02178-03 Rev. A（软件 2501.11 起）的 [172S 双布局与表项](https://static.garmin.com/pumac/190-02178-03_a.pdf#page=37)、[燃油计算](https://static.garmin.com/pumac/190-02178-03_a.pdf#page=47)和 [172S NAV III 发动机仪表位置](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=244)。常规栏增列辅助数字，软键位置、简写、刻度和温度为课堂示意。备用真空 VAC 和气缸头温度 CHT 未模拟。未核实的 MSFS 2024 装机差异不计分。

## 通信电台

读屏后可直接进 `/#/cockpit`，点「无线电带练」。两屏共用一组电台。右上角 COM1 在上，COM2 在下。每行左边是现用，右边是待用。青框与双箭头指向调谐行，现用频率的绿色表示发话台。初始发话台为 COM1，按 MIC 可切换。

1. **单台换回**。找到右屏框上方 VOL 下的双箭头，短按一次，COM1 的 121.700 应到左边，原来的 118.300 到右边。再短按一次，依次点选上排现用、待用数字。
2. **双台调谐**。点右侧 COM 小旋钮中心 PUSH 1–2，青框移到第二行。本网页内圈间隔固定为 25 kHz。转外圈和内圈，把下排待用从 119.800 调到 120.825。游戏中先核对 Channel Spacing 采用 25 还是 8.33 kHz，再按本局目标调谐。此时左栏仍是 123.450。短按双箭头，再点下排现用 120.825 和待用 123.450。两屏都可核对。
3. **换组练习**。点「换组初值」后，COM1 为 124.850 和 120.600，COM2 待用为 121.850。关闭提示，试着向下调。键盘可在「通信与导航」用 Tab 选按钮，按空格或 Enter 操作。核对时聚焦左座视区，用方向键和 Shift 微调准星，按 Enter 选数字。

如果调错第一台，先看青框在哪一行。选回 COM1，恢复现用和待用值，再调第二台。COM2 出现红叉时，核对 BAT 和 BUS 2，等右屏自检结束再读。断电时保留频率，之前取到的读数作废。点「找位置」只移动视角并标记实物，点「回正」可退回全景。

参考 Garmin《G1000 NXi Pilot’s Guide for the Cessna NAV III》190-02177-03 Rev. A 的[屏框控件](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=25)、[通信系统](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=137)和[调谐与换频，第 141–144 页](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=141)，供电见[双屏供电](#双屏供电)。课堂固定 25 kHz，在 118.000 至 136.975 MHz 内分别循环调整整数和小数。起始频率、断电保留、鼠标步长和自检时间均为课堂设置，未对照同构建 MSFS 2024 评分。只练短按，不模拟应急发射，不收发无线电。

### 监听和按住发话

1. 完成「COM2 双台」后点「接着练监听」，沿用当前频率、调谐框和音量。想独立练习，点「监听与发话」，从双屏就绪、COM2 现用 120.825 开始。
2. 两屏间音频板前两排，左列 MIC 选发话台并接通本台接收，右列 COM 可加听另一台。保持 MIC 1，点 COM 2。核对灯亮，COM1 现用仍为绿色。RX 表示收到课堂信号，和青框、绿色各有不同含义。
3. 按住任一驾驶盘右握把上的 PTT，看 COM1 两栏之间出现白色 TX。松开后恢复接收。点「改用 COM2」，按 MIC 2，再按住和松开 PTT。也可在「通信与导航」用 Tab 聚焦左座或右座 PTT，按住空格或 Enter。
4. 没有字幕时先松开 PTT，核对现用频率、接收灯和本台音量。按 COM 小旋钮选行，向上拖同侧 VOL 增大音量，百分比替代待用值两秒。音量为零时仍可见 RX。若有字幕却听不到，点顶部声音键，再点「重听」。播放失败时仍可看有效字幕。

只用本地普通话天气示例，不连接游戏、不请求麦克风、不录音、不发射。固定机位练习将发话期间的天气静音，两座共用一个发话台。关 BUS 2 后仅演示左座直通仍有电的 COM1。未模拟第三台、分离发话、静噪、卡麦等选装或故障。参考上述 Garmin 指南的[音频板](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=138)、[收发指示和音量](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=142)及[后备通路](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=169)。面板型号、供电切换、自动静音和快捷键待游戏复核，不计分。

## 导航电台

在 `/#/cockpit` 选择「无线电带练」里的「NAV 识别」，也可以从「地面练习」直接开始。两块屏幕上的 NAV 频率一致。左侧待用，右侧现用，顺序与 COM 相反。

1. **认位置**。依次点灯光排的 NAV 航行灯、屏框左列自动驾驶 NAV 模式键和左上角 NAV 双层旋钮。前三次只辨认，开关不会动作。键盘可以聚焦座舱，用方向键与 Shift 微调准星，按 Enter 确认。「找位置」会标出当前目标。
2. **调台换频**。点小旋钮中心选行，青框指向可调的待用值。外圈调整数，内圈调小数，向上拖约 9 像素加一格。把 NAV1 的 113.90 加到 113.95，再短按上方双箭头。在任一屏左上角上排，依次点左栏 112.60 和右栏 113.95。键盘可用右栏「通信与导航」的 NAV 按钮。
3. **核对台标**。点音频板右列 NAV 1 加听，再按左上角标有 VOL 和 PUSH 的音量旋钮。手册称这个旋钮为 VOL/ID。白色 ID 取代箭头，表示本台识别音开关已开。听点划或读字幕，再点现用右侧的三字母台标 LAB。黄色 SIM 是固定的模拟标记。
4. **对照无信号**。加听 NAV 2，按 NAV 小旋钮选中下排，再按 VOL/ID。点 NAV2 现用 112.20，看这一行虽有 ID 却没有台标。本课若未操作 CDI，绿色现用仍在上排，罗盘选着 VOR1。切换调谐行、开关 ID 和调音量都不会切换导航源或发话台。

只有 113.95 LAB 和 112.25 EDU 两个离线课堂样例。其他频道没有台标。失电或自检中的电台不可用，红叉处无法读取频率。若有台标却没有字幕，先松开 PTT，核对音频板供电、对应的 NAV 灯、ID 与本台音量。调音量后，待用位置显示 VOL 百分比两秒。网页静音保留有效字幕，打开声音可逐台重听。音频板失电时，左座 COM1 后备通路不提供导航识别音。

依据 Garmin G1000 NXi Cessna NAV III 190-02177-03 Rev. A（2501.11 起）的[屏框表](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=137)和[导航电台第 146–150 页](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=146)。课堂采用 108.00 至 117.95 MHz、50 kHz 间隔，整数和小数分别循环。识别音按 [FAA AIM 1-1-7](https://www.faa.gov/air_traffic/publications/aim_html/chap1_section_1.html) 的 VOR 示例用 1020 Hz，点长 0.1 秒，划长三点，字内间隔一点，字母间隔三点，参见 [ITU-R M.1677-1](https://www.itu.int/dms_pubrec/itu-r/rec/m/R-REC-M.1677-1-200910-I%21%21PDF-E.pdf#page=5)。台标与频率配对仅为课堂练习，不加载真实台站数据库，不模拟自动调谐、航迹或自动驾驶。切源见[导航源](#导航源)。屏框联动、音量、静音与断电保留规则未经同构建 MSFS 2024 实测，不评分。

## 应答机

进入座舱，点「无线电带练」里的「XPDR 应答机」。应答机用四位代码帮助管制区分飞机。这里用固定停机位和课堂分配的示例码，不会连接游戏、发射信号或显示交通目标。

1. 左座主屏 PFD 下方有十二个黑键，功能取决于屏幕下沿相邻的文字。按第 8 键 XPDR 打开应答机菜单，再按同一键 Code 开始录码。
2. 第 1 至 8 键对应数字 0 至 7。依次按 0、4、2、1，前导零不能省略。青色 Code 显示正在输入的数字，白色 XPDR 仍显示有效码 1200。按第 10 键 BKSP 退格，第 11 键 Back 返回上一级并放弃本次编辑。
3. 本网页半截输入停顿约 10 秒会取消。第四位输完，先核对有效码与当前软键。延时组约 5 秒后登记并回首页，此时再按 XPDR。立即登记组第四位即生效并回到模式页，可直接选模式。第 3 至 5 键分别是 STBY 待机、ON 开机、ALT 加报高度。选 ALT，地面示例中 ON 和 ALT 都显示白色。
4. 退出编辑并核对有效码后，按要求使用 Ident。待机和编辑时不可用。按下后返回顶层并显示 IDENT 18 秒。点左屏右下角白色 XPDR 栏读回代码和模式，IDENT 消失后仍可读回。

键盘可在「通信与导航」分区聚焦主屏软键，按 Enter 或空格操作。进入 Code 后可直接按数字 0 至 7 和 Backspace。读回时聚焦左座视区，用方向键和 Shift 微调准星，再按 Enter。暂停时模拟计时停止，回放不重复取证。失去 BUS 2 后编辑和临时识别取消，复电后等自检完成，课堂保留原有效码并回到待机。

依据 Garmin G1000 NXi Cessna NAV III，软件 2501.11 起，190-02177-03 Rev. A [图 4-21 与模式、代码及识别](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=156)，190-02178-03 Rev. A [速查手册第 29 页](https://static.garmin.com/pumac/190-02178-03_a.pdf#page=53)与[软键表](https://static.garmin.com/pumac/190-02178-03_a.pdf#page=228)。应答机练习不含 VFR 和 FMS 录码。左屏 FMS 的用法见[左屏查频](#左屏查频)。时长用于演示，游戏版本、断电保留和实际交互差异未核实，不按操作速度评分。

立即登记组参考微软公开的 G1000 NXi V2 快照中的软键输入行为。[Working Title 快照 366be505 · 第四位登记](https://github.com/microsoft/msfs-avionics-mirror/blob/366be5056166c639a2189e09e5af7143174fd910/src/workingtitle-instruments-g1000/html_ui/PFD/Components/Overlays/Transponder.tsx#L205-L222)

## 航电考核

从课程中心或座舱顶部进入「航电考核」。每次选一张卡和一组起点。题干给出任务和初始条件，交卷前只记录点选次数及时间。直接点三维仪表，或先展开「操纵面板」用分区按键操作，再聚焦左座视区，用方向键转头，Shift 微调，Enter 读回。每次改变设定后重读相关项目，断电恢复后重新取证。误动后可以自行改正，也可「重置本题」。

| 任务 | A 组 | B 组 | 交卷核对 |
| --- | --- | --- | --- |
| 查频 | 从左屏列表查 SIMB，装入 COM2 待用并点读，交换、加听后点 RX | 从右屏列表查 SIMC，装入 COM2 待用并点读，保留原现用，回地图 | 两组都保留 MIC 1 和 COM1 两栏。只手调到同值不能证明查过列表。网页静音不影响取证 |
| 校表 | 两表从 29.90 调到 29.96 inHg，预选 2700 ft | 两表从 29.94 调到 29.86 inHg，预选 2300 ft | 分别点主表指示高度、备用高度表、预选高度。可以调好一项就读一项 |
| 导航源 | NAV1 的 LAB | NAV2 的 EDU | 点选有效来源和向台居中反馈。转动或按压 CRS 都可以。背台居中、只选调谐行、只听台标均不满足任务 |
| 发动机读数 | 固定运转，累计器起始量 40 GAL | 同样的两箱指示，累计器起始量 46 GAL | 单屏点左屏 RPM。恢复双屏后分别点右屏 FUEL QTY 的 L 和 R、System 的 GAL REM，再恢复常规地图。不能用 GAL Used 或流量代替余量 |
| 直飞 | 空计划，直飞 SIMB，地图初始 10 NM | 空计划，直飞 SIMC，地图初始 20 NM | 可从最近机场选标识、手输或选课堂候选。激活后点左屏顶栏目标和右屏品红线 |
| 改计划 | 在 SIMA → SIMC 中插入 SILON | 从空计划建立 SIMA → ABC → SIMB | 确认修改后在 FPL 从上到下逐一点三行标识，点左屏顶栏第一段。两屏都可读列表 |
| 恢复导航 | SIMC → ABC → MABIX，临时直飞 SIMB | 空计划，临时直飞 SIMB | 先点左屏顶栏的 D→ SIMB，再用 D→、MENU、ENT 取消，点同一位置的 ABC → MABIX 或 NO LEG。单独激活某段不能代替取消 |
| 辨认程序状态 | SIMA → SIMC，只加载 DEMO A 经 ACD | SIMA → SIMB，激活 DEMO B 经 ABC | 核对 PROC 中的机场、进近和过渡点。确认后点 FPL 里的 APR 首点与左屏顶栏。A 组保持 SIMA → SIMC，B 组显示 APR ABC |

导航题停在 SIMA，双屏已就绪。保持 GPS，点左屏顶栏时对准中央的品红标识。点计划时要看见列表，点地图时退出遮挡路线的窗口或指针。只打开预览或移动光标不算确认。暂时改道、切换来源或失电后，先恢复题目要求的引导，再重新点读。若原计划已丢失，可重置本题。

点「提交考核」并确认后，查看本轮读数和错项。点「回看」切到对应时刻，若整项漏做可对照交卷画面。时间线可逐项查看，操作回放期间不能改写答案。点「补练」只检查对应项目，不记分。选「返回原题重考」恢复原组起点。要换题或换组，在复盘底部点「重考或换题」。

导航复盘会列出已核对的操作和读数。同一时刻的操作按发生顺序分别回看。补练读数时，目标已设好，直接在三维屏幕取证。补练操作时，从原题起点开始。复盘与补练中的课程和图鉴链接在新标签页打开，伴学勾选不计入考核成绩。

成绩只存在当前浏览器与站点。学习记录显示总交卷数、通过次数和最近十次的题组、用时与错项。座舱内可单独清除航电考核记录。存储被禁用、损坏或已被另一页更新时，当前页的新成绩仅本次有效，保留原记录。刷新后本轮操作、读数和时间线会清空。

只评固定机位的网页课堂。操作依据与版本范围见本页的[左屏查频](#左屏查频)、[右屏与地图](#右屏与地图)、[气压与高度](#气压与高度)、[导航源](#导航源)、[发动机与油量](#发动机与油量)、[列表直飞](#列表直飞)、[输入航点](#输入航点)、[飞行计划](#飞行计划)、[恢复航段](#恢复航段)和[程序辨认](#程序辨认)。导航题采用 Garmin G1000 NXi Cessna NAV III 190-02177-03 Rev. A（软件 2501.11 起）的[直飞与计划](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=217)和[装入与激活](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=272)作操作参考。虚构台站、计划、进近、近似高度与固定工况不用于实际导航或飞行。未在同构建 MSFS 2024 核实的布局、手势、复电与数值差异不评分。

## 无线电考核

课程中心或座舱顶部可独立进入，三题都从双屏就绪开始。A、B 组分别改变目标台、初始频率或应答机设置。只核对本轮课堂操作。切换起点和重置会清空本轮证据。

| 题目 | 交卷时核对 |
|---|---|
| 通信 | 目标台实际换入天气频率，保留指定发话台原现用。两台接收，天气台机内音量非零。按指定发话台发送一次并松开 PTT。网页静音不影响判定 |
| 导航 | 指定台实际换频，选中对应监听与 ID，机内音量非零。点三维屏幕该行现用频率，再判断台标或无台标。看字幕即可，不考听力 |
| 应答机 | 四位码已生效，模式与要求一致，再点主屏 XPDR 有效读数。编辑时的取样不能用作读回，考核不用按 Ident |

改变有关的现用频率、监听条件或应答机设置后，重新发话或读回。断电复电后需重新换频或录码，即使还看得到原数字。点「提交考核」再确认，复盘会显示错处和当时读数。单项补练不计分，点「返回原题重考」从同组起点再来。

无线电成绩与地面考核、五课检查点、独立考核和偏好分开保存。记录损坏、拒存或其他标签页先更新时会保留原文，当前页成绩仅本次有效。座舱「学习记录」内可单独清除无线电考核记录。

## 系统实验

用一处变化检验自己的判断。先看初始条件，预测仪表会怎样变，再核对图中的路径，选出可能的解释和下一条需要的证据。答完切换「变化前」和「变化后」对照，也可以重试或换题。双屏题还可展开「查看供电路径图」，对照电压和电流。实验只在当前页面运行，离开即重置，不会操作游戏或网页座舱。

### 双屏供电

打开 `/companion/#systems`。主飞行显示器 PFD 有来自必要母线的供电路径。多功能显示器 MFD 使用第二路航电供电。看到左屏亮，不能由此判断右屏是否已经获得电力、完成自检或能显示有效数据。实验只画出本题相关的路径，省略其他支路和具体故障。

在三维座舱里，断开航电 BUS 1 会切断前部和主屏冷却风扇的供电。PFD、大气数据与姿态航向系统、NAV 1 和发动机数据仍可通过必要母线供电。COM 1 和备用表照明也走必要母线。BUS 2 供应 MFD、第二组电台、应答机、音频面板等。开声后，两路风扇按各自的供电状态起停。要判断自检是否结束，请看屏幕内容。课堂未模拟装机检测或风扇故障。

按 [172SPHBUS-02 修订 2 的启动示例](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=130)与[电压、电流说明](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=267)，备用电池单独供电时，课堂以必要母线 E 24.5 V、备用电池 S −3 A 示范放电。主母线 M 横线表示没有示例值。旧图红色 E 23.8 V 低于该版启动检查的 24 V 下限，不能当成正常示例。TEST 绿灯仅示范动作和回位。未模拟容量，读数、灯光、时长及游戏清单自动勾选均不作游戏评分依据。

依据 [Cessna 172S NAV III 第 7 节，图 7-7 的第 2 张](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=263)和[备用电池开关说明](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=266)。

### 供油与点火

打开 `/companion/#systems/engine`。起动机带转时就会有转速，预注后的短暂点火也可能让读数升高。松开钥匙后，继续查看转速能否维持，并结合燃油流量和控件位置判断。单凭一次转速回落无法确认具体原因。实验只对照几种已知条件，不提供真实故障处置。

依据 [Cessna 172S 点火与起动系统](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=250)、[燃油分配路径](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=253)和[冷机电池启动示例](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=130)。示例读数与变化节奏来自学院的简化模型。

在 `/#/cockpit` 右栏选「地面练习」，可亲自操作。以下对照采用 172S NAV III GFC 700，172SPHBUS-02 修订 2。仅供固定机位游戏学习，未核实同构建 MSFS 2024 的输入、时序和读数，不用于评分。

- [控制手柄，7-29](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=243)。红色 MIXTURE 端钮按下快释，旋转时顺时针推进、逆时针退出。黑色 THROTTLE 的基座摩擦环顺时针增阻、逆时针减阻。模型保留端钮和 FRICTION 标记，网页只操作推拉行程，未模拟细调油气比或锁环阻力。游戏独立热点待核对。
- [电泵，7-43](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=257)与[发动机仪表，7-30](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=244)。预注时发动机未转也能看到 FFLOW 燃油流量。OIL PRES 是滑油压力，启动后另看绿色区。电泵位于切断阀上游，电泵有电仍可能没有流量。课堂双油箱都有油，省略储油箱、管路残油、预注过量和冷热差异。
- [磁电机检查，4-30](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=148)。起动机需主电源，磁电机靠发动机带动，关主电源不等于熄火。课堂从约 1800 RPM 开始，按 BOTH、R、BOTH、L、BOTH 比较同一油门下的转速。只演示单路略降、双路恢复，不判断降幅或两侧差值。
- [停放收尾，4-22](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=140)。正常关车用面板大红柄切断混合比，中央台小红钮仅供断油情景对照。确认停转后关点火和主电源，检查仍可供电的备用电池。黑屏没有转速证据。网页用有效的 RPM 核对实际模拟状态，游戏里还要看桨叶。手册列出安装操纵锁及将选油器置 LEFT 或 RIGHT 防止串流。网页仅操作选油器，游戏按本局支持和清单核对。

### 灯光与加温

在 `/#/cockpit` 选择「开关排」。机外观察窗按机头向上俯视，ON 只表示开关位置。试着保持开关不动，切断 BAT，再用 STBY BATT 的 ARM 档给左屏供电。两条主电气母线仍无电，接通白色航电开关也点不亮机外灯。

| 电路 | 可观察的变化 |
|---|---|
| 主电气母线 1 | BCN 红色信标在垂尾顶，LAND 白光从左翼前缘照向远处。两侧阅读灯可分别开关，后舱 DOME 和翼下迎宾灯联动 |
| 主电气母线 2 | TAXI 白光从左翼前缘照亮近处。NAV 左红、右绿、尾白，也给左座驾驶盘下的地图灯供电。STROBE 在两侧翼尖发白光。PITOT HEAT 给左翼下的空速管加温元件供电 |
| 面板调光 | SW / CB 调开关与断路器铭牌，PEDESTAL 调中央台。STBY IND 调备用表与罗盘，必要母线单独供电时仍可用。AVIONICS 调屏幕和按键，最低档让屏幕按日夜自动调亮度，按键背光关闭 |

地图灯要先开 NAV 再调驾驶盘下的旋钮。前排实机灯可调光和转向，课堂保留固定方向及亮度。闪光用静态星芒表示。停机时点左屏或右屏发动机栏的 AMPS，负号表示电池放电。课堂只比较用电方向，基础负载包含仪表和背光，不模拟调光耗电曲线、温度或结冰。发电机供电时 M 示范主电池充电，不能用它读出各设备耗电。

依据 [172S NAV III GFC 700，172SPHBUS-02 修订 2 图 7-7](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=263)、[灯光 7-59 至 7-61](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=273)、[空速管 7-64](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=278)和 [FAA Airplane Flying Handbook 第 11 章的航行灯图](https://www.faa.gov/sites/faa.gov/files/regulations_policies/handbooks_manuals/aviation/airplane_handbook/12_afh_ch11.pdf#page=6)。采用 LAND、TAXI 分立方案，未装左右翼 LED 组合灯。光束、色彩和读数只作示意，未按特定 MSFS 2024 构建校准，不计分。

### 地面构型检查

在 `/#/cockpit` 的「地面练习」选择「地面构型检查」。机身固定，先从仪表板右下角看 WING FLAPS，再用中央台视角比较两座脚蹬。机外观察窗跟随操作显示相应舵面。暂停后可继续，重新开始会恢复断电起点。

| 怎样试 | 看哪里 |
|---|---|
| 从 30° 上拖白柄到 20°，再接 BAT | 白柄是指令，左侧小指针是实际位置。无电时停在 12.5°，复电后才走到所选档。再上拖到 UP，等指针和机翼后缘一起收回 |
| 松开停车刹车，分别按住左右脚蹬下横杆、上踏面 | 下横杆操纵方向舵。上踏面只制动同侧主轮。两座同侧同步，松手回位 |
| 下拉左座仪表板下方的 PARK BRAKE | 手册要求先踩两侧脚刹，再向后拉柄并向下旋转 90°。网页把这两步合为一次锁定动作，松脚仍保持双轮制动。上推或单击释放 |
| 右转盘，松手后再向后拉盘 | 右转时左副翼下偏、右副翼上偏。后拉时两侧升降舵一起上偏，配平指针不动 |
| 上拖中央台的黑色配平轮，再下拖越过中间刻度 | 上拖相当于轮顶向前滚。指针向 NOSE DOWN 移动，右升降舵后缘的蓝色配平片相对上偏。下拖向 NOSE UP，配平片相对下偏。停机时手轮不会直接带动升降舵 |
| 核对装机和通风 | 若游戏装有操纵锁，按本局清单检查盘轴锁杆和点火开关前的警示旗，启动前确认移除。网页不装锁。副座前 CABIN HT 和 CABIN AIR 拉钮只演示行程 |

用键盘时，在「找位置」按 Enter 切到目标分区。用 Tab 选中右栏的档位按钮或滑块。按 Home 或 End 到两端，松键释放脚蹬、脚刹和驾驶盘。配平轮用方向键微调，也可从任一端朝中间按五次 Page Up 或 Page Down。

参考 172S NAV III GFC 700，172SPHBUS-02 修订 2 的[操纵与配平 7-7 至 7-9](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=221)、[襟翼 7-22](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=236)、[操纵锁 7-28](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=242)、[制动 7-46](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=260)和 [FAA PHAK 第 6 章 Trim Tabs](https://www.faa.gov/sites/faa.gov/files/08_phak_ch6.pdf#page=10)。手册中的襟翼手柄向右让过机械止挡，网页简化为上下换档。偏转角、速度和训练行程只作示意，不计分。未模拟液压、滑行、气动力和杆力，未核实同版本游戏的按键、联锁和装机差异。

### 地面考核的判定范围

考核沿用上文的 C172S NAV III GFC 700 机型资料和网页简化条件。所有题都在固定停机位进行，采用真实的座舱输入、机型反馈和你在三维屏幕选取的读数。时长、样例电压和电流、游戏手柄绑定、交互方式及未核实的装机差异不评分。

- **双屏准备**检查驻车、两路航电、右屏就绪与电池供电。自检画面不能代替仪表读数。
- **备用供电**比较开关、手柄与实际效果。主母线栏的横线表示没有示值，不能读成零伏。
- **关车核对**检查正常关车至停转的过程。只看交卷时全部开关的位置无法确认停转原因。本题要求保留主电源核对仪表。断开 BAT 后，备用电池仍可维持左屏读数，但本题的供电条件已改变，需恢复主电源并重新取证。完整停放另见上文「停放收尾」。
- **恢复发电**在发动机运转时检查充电方向、滑行灯和襟翼实际位置。改动供电或显示后，已经失效的读数需要重取。

## 滑行识图

进入 `/companion/#taxi`。两张图均为虚构的美国机场，机头朝图上方。字母、编号和行进方向只适用于各自的练习图。

1. 在停机位先读图。黑底黄字标明当前滑行道，黄底黑字配箭头指出通往另一条滑行道的方向。试着用自己的话说出「我在哪，往哪看」。
2. 回到 MSFS 2024，只观察游戏里实际出现的标识。连续滑行时收起网页，无需确认、打卡或计时。请勿照搬示例路线，也不能凭一个箭头或跑道号码判断可以越线。
3. 在游戏里停稳后再回到网页。换一张图，重新找方向和判断依据。从滑行道朝跑道看，等待标线近侧有两条实线，远侧有两条虚线，旁边的红底白字牌标出相关跑道。

标识依据 [FAA AIM 第 2 章第 3 节](https://www.faa.gov/air_traffic/publications/aim_html/chap2_section_3.html) 的 2-3-5、2-3-8 至 2-3-10。本课只练习识图，不提供真实机场路线或通行许可。

## 复习建议

在 `/#/path` 或伴学小结里，先看推荐理由。想按自己的节奏练，就点「跳过建议」。这只会收起本页的建议，不会删除疑问、清除错题或更改成绩。

| 本机记录 | 如何选择下一步 |
|---|---|
| 主动点过「记到小结」 | 按段落顺序，先回应最靠前的一条。可以打开图鉴、专题或相应课程。未解锁的课程只能预览 |
| 没有具体疑问，但有明确错项 | 比较最近一次独立考核中能定位的错项与仍待复练的基础错题，先看时间较近的。最近一次考核已通过时，不再追推旧考核中的错误 |
| 以上都没有 | 小结优先关联待回看或未核对段落的课程。其余情况沿航空基础、座舱带练、独立考核的顺序继续 |

比如网页考核通过后，你在游戏里遇到「松开钥匙后，转速回零」。把它记到小结，两处都会建议你看第 4 课。网页通过记录照常保留。回到原段核对或撤销标记后，再打开路线会按剩余记录推荐。只打开求助、点「稍后核对」或完成全部自核都不会增加错题。

复习基础题时，可在题目下方打开「回顾原理，练一道同类题」。对照原题的原理，在新场景中作答，查看依据，必要时再试一次。回到原题后才进入正式复练。题目沿用[基础课资料](BASICS.md)，同类题的答案和尝试次数不保存。

建议只参考当前浏览器和站点可用的记录。另一台设备上是否练过、MSFS 里做到了哪一步，都需要学员自己判断。
