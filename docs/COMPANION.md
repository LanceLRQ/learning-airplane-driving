# 游戏伴学

## 从座舱带到游戏练

课程完成、交卷复盘或查看控件卡时，点「带到游戏练」。根据课表打开对应步骤、整段或机型目录。C172 启动和判读分两段，请先看完连续操作，再核对松匙后的转速和滑油压力。分享链接只定位，不传成绩或书签。

- 入门示例 `/companion/#3/7`，打开「启动」第 7 步。首次打开后仍按本机实际进度续学。
- 排查示例 `/companion/#workshop/mfd-b/step/2`，打开右屏黑屏 B 组的第 2 步。
- 回环地址只显示目录路径和本机链接。两台设备都能访问同一站点时，可用二维码打开，或在伴学工具中复制链接。

## 选择阅读详略

C172 入门、综合与排查、A320neo 和 737 MAX 8 分段伴学共用「阅读详略」。初次打开为「新手」，先看目的、连续动作和反馈。「熟练」聚焦铭牌、动作与结果。「检查单」突出目标状态和停止条件。各档都能展开原步骤、位置、原理和排错。进入游戏前先读完连续动作，完成整段后再确认一次。

切换详略不换段、不代替确认。偏好保存在当前浏览器，可随整站备份迁移。拒绝存储时可以在当前页使用。

## 游戏里怎么对照

在 C172 启动、判读、右屏黑屏两题，A320neo 上电、APU、启动，以及 737 MAX 8 上电和无线电段落，可展开「游戏里怎么对照」。先找英文铭牌，再按本局控制设置操作，最后对照仪表。已缓存的页面可离线读说明、资料版本和页码。打开原文需联网。

## 客机冷舱与外电

在副屏打开 `/companion/#a320/guide/power` 或 `/companion/#737/guide/power`。展开步骤就能看金框内的「局部特写」。找不到开关时切到「周围位置」，操作后切到「仪表反馈」。点图放大，点关闭或按 Esc 回到原来的步骤。图片未加载时仍可读操作、反馈和排错说明。

空客上电 A、B 组选用外电，C 组保留已有 APU 供电。先分别读 BAT 1、BAT 2 的电压窗，再点 EXT PWR 键上方的只读铭牌。去中央下屏 ELEC 核对实际来源，C 组应同时看到 AVAIL 和 APU GEN。737 先看 GRD POWER AVAILABLE，灯亮就保留 GPU，灯灭且本题能请求时才叫地勤。地面系统 B 没有地勤电源，改用 APU。接入后比较两侧 SOURCE OFF、TRANSFER BUS OFF 和机长主屏。看图和查词都不会确认进度，做完一段再点「确认本段」。

图解来自[本项目的网页座舱](../public/companion/NOTICE.txt)，仅供模拟学习。图中灯光和页面是教学示意，操作和显示以本局游戏的机型、版本与检查单为准。

## A320neo 分段伴学

从「坐进左座」 `/companion/#a320/guide/seat` 开始，18 段共 53 步。每步都可以切换周围位置、局部特写和仪表反馈。游戏检查单入口只作位置对照，画面里的窗边平板是机载 EFB。航电和空中仪表图采用虚构的 A 组样例，跟练时请看自己的任务单。

- 双发启动 `/companion/#a320/guide/start/2` 先看右列，再看左列。短停关车时，两侧流量归零后还要看转速是否回落。
- 修改离场 `/companion/#a320/guide/plan` 先认黄色预览，分清左下的 `*ERASE` 与右下的 `INSERT*`，再核对 MCDU 和 ND 上的有效目标。
- 区分两种断开 `/companion/#a320/guide/handover/2` 分别看侧杆和推力杆的红钮。每次回到主屏顶端，逐行核对右列保留了什么。

## 737 MAX 8 分段伴学

从「坐进左座」 `/companion/#737/guide/seat` 开始，20 段共 55 步。侧窗和机长侧台只帮你认方向。检查单请在游戏 EFB 的 Aircraft 应用里打开，地勤服务也在游戏中请求。图上数字来自独立课堂样例，游戏操作按本局检查单核对。航电课先查 VHF 2 接收灯，已开就保留。灯亮但无声时再查接收音量和网页静音。

- 分侧启动 `/companion/#737/guide/start/2` 对照顶板 2 号选择器、推力座 2 号手柄与内屏右列。某一侧不转时，去 `/companion/#737/guide/recover` 比较两根管压指针。
- 修改航段 `/companion/#737/guide/plan/2` 用 A 组练习。撤销后在 ACT LEGS 找 RINAX，执行后到导航屏核对 NEROT。应答机图分别展示 A 组输入代码和 B 组选机、选方式。
- 预位与截获 `/companion/#737/guide/nav` 先看主屏白色 LNAV 何时换到上行。再到 `/companion/#737/guide/vertical/3` 核对 ALT ACQ、ALT HOLD 和实际高度。
- 单路断开 `/companion/#737/guide/ap` 和 `/companion/#737/guide/at` 对照驾驶盘红钮与推力手柄黑钮。按灯确认后，回读主屏保留的模式。

## C172 G1000

以下内容适用于《微软模拟飞行 2024》默认 **Cessna 172 Skyhawk (G1000)**。选自由飞行、普通停机位、常温、低海拔、冷发动机、电池启动。入门五段练到启动后读表，综合伴学还可按段练到关车。要练滑行、起飞或本场起落，打开[飞行任务](FLIGHT.md)。传统仪表版、第三方改装机、热机、高原和故障场景需要其他流程。仅供游戏学习，不用作真实飞机操作依据。

在控件图鉴搜「自动驾驶供电」可找到 BUS 2。选装 AP 断电后，左屏仍可能亮着。恢复供电后要重新接通、选择模式并点读当前显示。复查频率时看本局 Channel Spacing，课堂固定 25 kHz。应答机第四位的登记方式、右屏查频装载和 STD BARO 都要按该题起点核对。见[课堂航电带练](ACADEMY.md#气压与高度)。

## 第一次跟练

在副屏浏览器打开同一站点的 `/companion/`。机型、起点、绕机物品和设备绑定都从第一段开始讲。若上次停在中途，先对照游戏现状。想从头来，打开顶部核对进度，点「重新开始」。

| 段落 | 详细步骤 | 自己检查什么 |
|---|---:|---|
| 01 冷舱 | 18 | 选对双屏版，机头无遮挡，飞机静止。分清地板的小红钮和面板上的大红杆 |
| 02 通电 | 9 | 区分黑屏、自检和有效的零转速。认出主母线与必要母线、备用电池电流 |
| 03 启动 | 10 | 先安排好钥匙和红杆的输入，再读完整段。回到游戏做连续动作，当场看转速和滑油压力 |
| 04 判读 | 3 | 回想松开钥匙后的持续转速和压力指针。别把起动机带转当成启动成功 |
| 05 供电 | 7 | 对照电压、电流和低压告警。接通双屏后，在右屏找回发动机仪表 |

点「展开详细步骤」，再点该步的「操作与反馈」。用「周围位置」找参照物，用「局部特写」认铭牌，部分开关还可切到隐藏驾驶盘的「驾驶位全景」。金框标出要看的地方。切到「操作示意」看动作，再用「仪表反馈」核对开关、灯或读数。例如点火时先看钥匙回 BOTH 和红柄推入，再看松手后的 RPM。

入门五段、综合伴学八道排错题和六段地面练习都可以这样看图。按 Esc 或关闭返回原步骤。图解来自[本项目的网页座舱](../public/companion/NOTICE.txt)，没有复现选机、地图起点和设备绑定等游戏设置页面。遇到缺图，按下方文字继续核对。

在冷舱和启动两段可展开「键鼠怎么操作？」。先在游戏设置里确认自己使用的设备。鼠标按住钥匙时如果无法同时拖动混合比手柄，先给其中一项安排键盘或外设输入，再开始。启动段的短版把连续动作放在同一屏。读数异常、无法判断或机型不同，先停下练习。

## 综合伴学

在冷舱伴学上方或课程中心的「综合练习」选择「综合伴学」，直接打开 `/companion/#workshop` 也可以。在三维短题和整套地面练习中，先点「打开带练」再点「综合伴学」，新标签页会打开同名卡片，原座舱留在原页。「返回原课」需要联网，会打开对应三维题的起点。整套练习如有已保存现场，可在原课手动恢复。

「从冷舱自己做一遍」按同一架停稳的飞机分六段。每段先点「展开详细步骤」通读，在游戏里做完、看清反馈，再点一次「这段已核对」。可在顶部选择其他段。重新进目录时，整套卡片指向首个未核对段。撤销只影响当前段，确认重来只清本卡六段。自查不计分，也不会更改入门疑问、带练或独立考核。记录在当前浏览器保存，存储受限或其他页面已更新时，按页面提示继续本次练习。

| 段落 | 回游戏核对 |
|---|---|
| 冷舱检查 | 停机位、驻车、油路与开关初态 |
| 启动 | 先看完备用供电、预注、点火和推富，再连续操作。点火后立即检查油压 |
| 启动后判读 | 确认持续运转和充电，再接通双屏 |
| 航电准备 | 用本局天气台、气压及单位、附近机场替换示例，调台、校两表、激活目标 |
| 交叉检查 | 复查现用、接收与监听、两块表和左屏活动目标 |
| 停妥关车 | 从慢车、卸载、切断混合比到停转读回，再断电和停放 |

「哪里卡住了」每个现象有 A、B 两张卡。先核对起点，再改操作，最后重新读回。右屏区分无电和自检，COM2 区分待用和监听。航线和高度题只用游戏中已接通自动驾驶的稳定空中情景，分别比较来源与横向模式、预选高度与生效模式。地面六段不接通自动驾驶。

「找不到」从第一个控件开始定位，「没看清」从最后的反馈开始复查。可在图上方换步骤，或点详细步骤的缩略图直接放大。关闭后仍在原处。夜读和大字可分别切换。「伴学工具」支持朗读与离线检查。分享只含任务和段落，例如 `/companion/#workshop/com2-b` 和 `/companion/#workshop/turnaround/setup`，不会同步标记或课堂进度。

## 核对、求助与补练

不记得控件叫什么时，点页面顶部或步骤栏的放大镜，试着搜「红色那个」。在[控件图鉴](ACADEMY.md#控件图鉴)里对照两处红色手柄，再点「回到伴学」继续原来的步骤。

如果是屏幕上还有红叉、看不清滑油压力或双屏后找不到转速，求助页可以直接打开 [G1000 读屏](ACADEMY.md#g1000-读屏)。回到原来的求助页后再决定是否记录疑问。

遇到一块屏幕不亮或松开钥匙后转速回零，可在停稳并结束当次连续操作后打开[系统实验](ACADEMY.md#系统实验)。先预测变化，再找依据。实验中的操作不会改变本轮伴学记录。


- 每段只需核对一次。切段、放大、朗读和查看提示都不会自动完成。点顶部进度可以查看各段、撤销本段标记或提前查看小结。
- 点「我卡住了」选择最接近的现象。例如松开钥匙后转速回零，选择这项即可查看原因和下一步。点「记到小结」仍留在本段，解决后可正常核对。
- 每段保留一条具体疑问。小结的「继续核对」先带你回到有疑问的段，再找待回看和未核对的段。五段全核对只代表自己检查过，网页不会读取游戏、打分或解锁课堂。
- 小结另有一条[复习建议](ACADEMY.md#复习建议)。例如记下「两个红钮分不清」，就能直接对照图鉴中的混合比与燃油切断阀。可以跳过，已有记录不会改变。
- 当前段、图、核对标记、疑问和夜读设置只存在当前浏览器、当前站点。关闭重开会回到上次的段或小结。浏览器拒绝保存时仍能完成当次练习。「重新开始」只重置本轮伴学，保留夜读和原有课堂记录。
- 如果另一个标签页已经保存了新进度，旧页会提示本页操作仅本次有效。刷新可读取最新记录，旧页尚未保存的操作会丢失。

## 在另一台设备上看

点击右上角「伴学工具」。如果当前网址可从副屏访问，可扫码或复制链接。链接只含站点、任务路径和段号，例如 `/companion/#3` 打开启动段，不会携带操作记录。在另一台设备打开后，进度各自保存。电脑上的 `localhost` 和回环地址只在这台电脑上有效，不生成扫码入口。

段号只在打开链接时定位一次。例如在同一页打开第 3 段，再核对到第 4 段，保存成功后刷新会继续第 4 段。

朗读使用浏览器提供的本机普通话语音，播报本段动作和主要反馈。关闭工具可继续听，换段或切到后台会停止。常亮需要浏览器和系统允许，切到后台或系统收回权限后可重新开启。没有这些能力时，图文步骤仍可使用。参见 [屏幕常亮的使用条件](https://developer.mozilla.org/en-US/docs/Web/API/Screen_Wake_Lock_API)。

### 本机检查离线阅读

在仓库根目录安装依赖后执行以下命令。

```sh
npm run build
npm run preview -- --host 127.0.0.1
```

用终端给出的本机地址打开 `/companion/`。第一次先保持联网，在「伴学工具」看到「本任务可离线阅读」后再断网。可以切到没打开过的段落看图，或在同一浏览器重开该地址。

离线功能仅在生产构建和支持 [Service Worker](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers) 的安全环境中启用。普通局域网 HTTP 地址可能只支持在线阅读。缓存只覆盖本任务及其必需资源，返回学院、三维座舱和外部资料需要网络。版本更新会等旧伴学页面关闭后再接管。清除浏览器缓存后，重新联网加载并在工具里检查状态。清除整个站点数据还会删除本机学习记录。

## 资料与适用范围

入门五段于 2026 年 12 月 23 日核对，综合伴学于 12 月 27 日补充核对。三机速查中的「网页课堂」标示当前情景能做的事，「资料用途」说明原文能支持什么。自查只记录自己确认过的段落，课堂取证要在座舱点读。旧考卷按原规则复盘，补练读取现行题设。尚未逐项实测某个 MSFS 2024 构建。绑定、交互提示、告警时序、显示布局和选装设备以自己的游戏为准。

| 范围 | 依据和差异 |
|---|---|
| C172 航电差异 | Garmin 190-02177-03 Rev. A 与微软公开的 G1000 NXi V2 快照用途不同。对照[Working Title 查频代码 366be505](https://github.com/microsoft/msfs-avionics-mirror/blob/366be5056166c639a2189e09e5af7143174fd910/src/workingtitle-instruments-g1000/html_ui/MFD/Components/UI/Nearest/Airports/FrequenciesGroup.tsx#L101-L109)，课堂分别演示四格选栏和直接装入待用。 |
| 默认 A320neo | iniBuilds V2 手册 1.0.4 早于 MSFS 2024，用于对照[电压窗及外电](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=101)。2024 默认机另查[ACP 收发与音量](https://forum.inibuilds.com/topic/24063-how-to-transmitreceive-audio-for-atc-audio-control-panel/)和[应答机输码及模式](https://forum.inibuilds.com/topic/24091-how-to-set-transponder-xpdr-tcas-modes/)。接收灯色差异不评分。 |
| 默认 737 MAX 8 | 微软 [SU2 1.4.20.0](https://www.flightsimulator.com/msfs2024-sim-update-2/)涉及电瓶关闭时外电行为，[SU7.2 1.9.24.0](https://www.flightsimulator.com/release-notes-sim-update-7-2-1-9-24-0-now-available/)涉及低温起动机。模拟课堂检查分侧预转、供气与连续换源，不以真实外温或等待秒数判分。 |
| 选机与输入 | [微软机型表](https://flightsimulator.zendesk.com/hc/en-us/articles/12702272798364-Microsoft-Flight-Simulator-2024-FAQ)分列 G1000 版和传统版。[控制设置](https://flightsimulator.zendesk.com/hc/en-us/articles/16459737949980-Controller-Settings-FAQ)说明如何按名称、按输入搜索。[Sim Update 3](https://www.flightsimulator.com/sim-update-3-msfs-2024/) 调整过鼠标自由观察绑定，所以课程保留英文名称，避免写死按键 |
| 机外与入座 | [Fly Away Simulation 的 MSFS 2024 图文说明](https://flyawaysimulation.com/ask/answers/start-cessna-172-msfs-2024/)和[玩家关于进气口保护罩的记录](https://forums.flightsimulator.com/t/cessna-172-engine-not-starting/676025/12)用于检查新手容易漏看的物品。只移除游戏当前显示且允许交互的物品 |
| 控件位置与操作顺序 | [Cessna 172S NAV III，GFC 700，手册第 4 节，印刷页 4-11 至 4-13](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=129)用于核对电池启动、预注、连续供油和启动后检查。另参见[图 7-2](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=228)和[停车刹车](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=260) |
| 备用电池测试 | [172SPHBUS-01](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=130)和[172SIMBUS-00](https://news.wayman.edu/files/C172S-G1000-POH.pdf#page=119)的测试时长有差异。伴学让玩家按当前游戏提示看灯，不以固定秒数评判 |
| 发动机与电气 | Garmin G1000 NXi Cessna NAV III，190-02177-03 Rev. A，系统软件 2501.11 及以后，参见[172S 图 3-2 与说明](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=120)和[电气读数图 3-7](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=129)。另参考[早期 G1000 NAV III 指南](https://static.garmincdn.com/pumac/G1000%3ACessnaNavIII_PilotsGuide.pdf#page=123)。软件版本与飞机配置会影响屏幕布局 |

综合伴学另参考 Cessna 172S NAV III GFC 700，172SPHBUS-02 修订 2 的[停妥关车，印刷页 4-22](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=140)和[配电图，印刷页 7-49](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=263)。Garmin 190-02177-03 Rev. A 可对照[通信换频，印刷页 117](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=137)、[直飞，印刷页 195](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=215)、[模式栏，印刷页 408](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=428)、[垂直模式，印刷页 411](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=431)与[横向模式，印刷页 417](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=437)。手册用于理解设备，游戏待核。

[音频板近照](../public/companion/audio-detail.webp)取自本项目三维座舱「监听与发话」的音频面板视角，显示开启 COM 2 监听后的位置与指示灯。[COM2 换频近照](../public/companion/com2-detail.webp)取自本项目「COM2 无声 · A」的起点，青框已在下排，无需再按小旋钮。图中数值和灯态仅供定位，以本局为准。

[定位图](../public/companion/)由本项目的[自建整机和座舱](../art/c172/SOURCES.md)渲染，没有复制游戏贴图或手册图片。电压、电流、压力、流量、转速和灯光是教学示意，部分仪表如油量仍需在游戏中核对。机型课程见 [course.ts](../src/companion/course.ts)。二维码由 qrcode.react 在浏览器生成，离线缓存使用 Workbox，许可随[第三方声明](../public/companion/NOTICE.txt)一并提供。
