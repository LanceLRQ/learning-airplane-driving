# C172 控件与游戏对照

适用于左座课堂第 13 阶段的 Cessna 172 Skyhawk (G1000)。仅供 MSFS 2024 模拟学习。网页使用固定情景，**四项网页正反例均已复现，同构建游戏实测 0 项**。游戏待核，不计分。

从课程中心或控件图鉴进入 `/companion/#coverage`。点项目后可查控件或打开对应带练。伴学工具显示可离线阅读后，断网仍能查中文案例和图鉴。原站手册和电脑端三维座舱需要联网。查阅不会修改机型、成绩或伴学核对记录。

## 哪些能动，哪些只能看

在 `/companion/#atlas` 选课堂范围，再输入图号、铭牌或中文名称。搜 NAV 可分别找到导航电台调谐、航行灯和自动驾驶导航模式。搜 ALT 时留意红色 MASTER 左片、屏框的高度保持键和 ALT SEL 预选旋钮。

| 网页范围 | 设备组 | 分项 | 输入 | 课堂边界 |
|---|---:|---:|---:|---|
| 可操作 | 7 | 29 | 30 | 可以做基本动作并查看反馈，仍受供电、页面等条件限制 |
| 有限演示 | 12 | 50 | 22 | 只开放所列动作或特定短题，数值及等待时间用于课堂 |
| 仅行程 | 3 | 0 | 3 | 拉钮会动，未计算气流、温度或静压误差 |
| 动态读数 | 1 | 12 | 0 | 指示灯和读表位置。部分数值仅在指定样例提供，油量与工时取固定快照 |
| 仅辨认 | 10 | 24 | 0 | 只看位置和用途，不能操作该部件 |
| 未装 | 1 | 0 | 0 | 选装设备没有三维定位 |
| 各列合计 | 34 | 115 | 55 | 同一对象可出现在不同列，列间不能相加 |

设备组沿用[图 7-2，PDF 228](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=228)。分项含 A 开头的补充设备及 21 个断路器。输入按机型控制量去重，例如左右驾驶盘共用滚转、俯仰两轴，两屏共用调谐状态。换频、菜单、模式和随页面变化的软键另由命令处理，不能按每个指令或键帽再加一个输入。

### 按图号找设备组

| 范围 | 图号与设备 |
|---|---|
| 可操作 | 01 主电源、09 备用高度表、18 襟翼手柄、21 燃油切断阀、26 油门、29 地图灯、34 面板调光 |
| 有限演示 | 02 备用电池、04 航电电源、05 主飞行显示器、07 音频面板、10 多功能显示器、14 驾驶盘通话键、19 混合比、22 选油器、25 升降舵配平、30 停车刹车、32 电气开关排、33 点火钥匙 |
| 仅行程 | 16 暖风 CABIN HT、17 座舱进气 CABIN AIR、28 备用静压源 ALT STATIC |
| 动态读数 | 03 TEST 灯随拨杆亮灭，不证明电池容量 |
| 仅辨认 | 06 备用空速表、08 备用姿态仪、11 ELT、12 小时计、15 储物盒、20 手持话筒、23 附件电源、24 外部音频输入、27 GA、31 断路器 |
| 未装 | 13 KR 87 · ADF 自动定向接收机 |

### 容易混淆的分项

- **地面与空中短题**。屏框 AP、FD、HDG、ALT 和驾驶盘 AP DISC 在地面仅辨认。自动驾驶样例才开放这些键。VS、FLC、NOSE + / − 还需要爬降题，NAV、APR 需要导航或进近题。HDG 旋钮和 ALT SEL 可在地面预选。两屏键组在游戏中的实际分布待核。
- **仅辨认的 24 个分项**。VNV、BC、左握把电动 TRIM 双片和 21 个有字断路器。配平轮能动，双片电动按键没有课堂动作。GA 的实际位置、油门摩擦锁、混合比快释和细调的独立交互仍待核。
- **图 31**。第一排有 ALT FLD、WARN、ADC、NAV 1、COM 1、STBY IND。第二排有 FUEL PUMP、BCN LT、LAND LT、CABIN、FLAPS、COM 2、NAV 2、RS、ADF。第三排有 PITOT HEAT、NAV LTS、TAXI LT、STROBE、PANEL LTS、AVN 2。RS 保护对象待核。ADF 圆帽不证明安装了接收机。空盖未计入，课堂不模拟跳闸或复位。
- **12 处仪表读点**。转速、燃油流量、滑油压力、母线电压、电池电流、滑油温度、排气温度、左油量、右油量、发动机工时、累计已用和计算剩余。最后两项看 Engine → System。黑屏、横线与无效数据不能当作零。右屏的 ENG HRS 与图 12 固定样本分开看。
- **同一铭牌可能有多种用途**。图 05 和 10 的 FMS、D→、MENU、FPL、PROC、CLR、ENT 各查对应屏幕。右屏 Detail 与 ACT Leg 随地图和计划页共用第 10 键。音频面板 COM 2 是监听，图 31 的 COM 2 是断路器。

完整条目从[座舱设备表](../src/devices.ts)生成，[范围统计与对照案例](../src/cockpitCoverage.ts)和[离线图鉴](../src/companion/atlas.ts)使用相同设备。对照测试核查输入、读点和屏框命中，另有[真实模型定位回归](../src/guide.test.ts)。

## 四组正反例

以下先做反例，再从同一现场纠正。读数、航点和频率只供复现网页。机型手册只用来说明设备。页码按 PDF 页码和印刷页码分别列出。

| 带练起点 | 网页反例 | 纠正后的网页反馈 | 游戏待核 |
|---|---|---|---|
| 地面供电 `mfd-off`，停机，BAT、BUS 1 开，BUS 2 关 | 保持不动，左屏亮、右屏黑，主电池 -6 A | 接通 BUS 2，右屏自检后读 VOLTS、AMPS，主电池 -10 A | 录双屏、COM2、电流和资料页。另核 ENT 确认与显示备份，勿按课堂秒数判断 |
| COM 换频 `com2`，COM2 待用 119.800 MHz | 按 COM 小旋钮选下排，外圈和内圈各加一格。左 123.450，右 120.825 | 短按 COM ↔ 后左 120.825、右 123.450，COM1 现用仍为 118.300 | 换成本局有效频率，记录两栏、选中行、间隔和两屏焦点。另核 MIC、监听、RX 和音量 |
| 取消临时直飞 `leg`，先读 SIMC → ABC，按 D→，FMS 内圈退一格再进一格，按两次 ENT，读 D→ SIMB | 重新打开 D→ 后按 CLR，顶栏仍是 D→ SIMB | D→、MENU，核对 Cancel Direct-To NAV 后 ENT，见 ABC → MABIX。FPL 仍为 SIMC、ABC、MABIX | 换成本局三个有效点和一个计划外目标，固定位置。比较关窗、菜单取消、实际活动段和计划顺序。另做空计划对照 |
| AP 断开 `disconnect`，空中固定样例已有 ROL、绿色 AP、PIT | 只按 FD，AP 和指引仍接通 | 按左握把 AP DISC，琥珀提示期间再按一次确认，读中央空白和 ROL，PIT 与指引保留 | 用稳定的已接通空中起点，分别录盘上红键、屏框 AP 与绑定，保留模式栏、指引、告警与确认。静音不能证明确认 |

设备资料仅提供原站链接，不分发原文、插图或整本译文。

- Cessna 172S NAV III GFC 700，172SPHBUS-02 修订 2，2010-11-18。[图 7-7，263 / 7-49](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=263)、[母线说明，265–266 / 7-51 至 7-52](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=265)。
- Garmin G1000 NXi Cessna NAV III，190-02177-03 Rev. A，设备软件 2501.11 起。[开机，28–29 / 8–9](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=28)、[COM，141–142 / 121–122](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=141)、[取消直飞，217 / 197](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=217)、[自动驾驶控制，425–426 / 405–406](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=425)、[断开，451 / 431](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=451)。

## 怎样在游戏里复核

先固定同一套配置，每项保留一段反例和一段成功操作。以下是待填的游戏记录，网页带练完成、玩家勾选和飞行参数都不能代替同构建证据。

| 记录项 | 公开参照 | 本局记录 |
|---|---|---|
| 日期、平台、频道、完整构建号 | [微软 SU7.4 公告](https://www.flightsimulator.com/su7-4/)为 2026-12-16 的 1.9.37.0 | 游戏待核 |
| 预设、开发者、机型包名和版本 | [官方机型表](https://flightsimulator.zendesk.com/hc/en-us/articles/12702272798364-Microsoft-Flight-Simulator-2024-FAQ)中选 Cessna 172 Skyhawk (G1000)，自由飞行、默认轮式载客。核对开发者是否为 Asobo Studio。[社区记录](https://forums.flightsimulator.com/t/bug-no-engine-or-cockpit-sounds-multiple-msfs-2024-instances-in-audio-mixer/666279?page=3)中的 `asobo-aircraft-c172sp-as1000` 只作候选，PC 可用 [Packages](https://docs.flightsimulator.com/msfs2024/retail/devmode/menus/tools_info/the-packages-window/) 获取包名、版本与挂载状态 | 游戏待核 |
| 航电包、设备软件号、导航周期、左右屏键组 | [微软 SDK 仪表包表](https://docs.flightsimulator.com/msfs2024/retail/content-configuration/modular-simobjects/aircraft/instruments/instruments/)列出 `workingtitle-instruments-g1000-v2`。仅挂载不能证明本预设实际调用 | 游戏待核 |
| 交互和辅助设置 | 记录 Lock 或 Legacy、设备、绑定、辅助驾驶、自动通信与调频、自动混合比、清单代操作和跳段。选项以本局界面为准 | 游戏待核 |
| 起点、动作和反馈 | 地面三项记停机位、电源、发动机和双屏，AP 单独记空中状态。各录操作前、即时、稳定及纠正后的读数，保留证据位置 | 游戏待核 |
