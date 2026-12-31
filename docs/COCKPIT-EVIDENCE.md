# 三机座舱资料核对表

以下 12 项已按网页课堂的固定情景和测试核对。**同版本 MSFS 2024 游戏均未实测**。C172、A320neo、737 MAX 8 各四项，均缺同一构建与配置下可复查的游戏动作和反馈。表中“待核”列出每项还需在游戏里看的反馈，均不用于扣分。仅供模拟学习。

在运行中的网页打开控件卡或伴学段落，展开「依据与差异」。C172 四组对照也可在[控件与游戏对照](/companion/#coverage)逐个查看。文字、版本和页码可离线阅读，原文链接需要联网。先按题目确认起点，再比较操作前后的仪表。复盘只记录本题实际检查的项目。带练的操作记录、排查题的本轮回看和独立考卷的交卷复盘分别标明。

## 从铭牌找到能练的课

搜英文铭牌，先看卡片的「网页课堂」。C172 点「在三维座舱定位」。客机点「在三维座舱查看」，再选「定位实物」或「查看所在区域」。查卡和定位不算完成操作，进对应课堂后再按题目点读。

- [C172 控件图鉴](/companion/#atlas)搜 BUS 2，找到白色双联开关的右半片。进[带练「右屏黑了」](/#/cockpit/practice/mfd-off)，确认 BAT 和 BUS 1 已开，接通 BUS 2 后等右屏自检结束，再依次点读右屏的 VOLTS 和 AMPS。搜 ADF 时，自动定向接收机标为「未装」，没有实物可找。
- [A320neo 面板索引](/#/hangar/a320/reference)搜 ACP。左侧在 RMP 后方，「认识座舱」可试按发射键。[加听 VHF 2](/#/cockpit/a320/listen)另练接收与三档音量，只显示试音文字。副驾驶侧仅供辨认。要练换频，进[交换频率 B 组](/#/cockpit/a320/learn/avionics/radio-B)，按 EFB 任务单操作左侧 RMP，点读 ACTIVE 和 STBY/CRS。
- [737 MAX 8 面板索引](/#/hangar/737/reference)搜 ACP。进[D 组「有频无声」](/#/cockpit/737/learn/avionics/radio-B)，在机长侧 RTP 选 VHF 2，点读选台灯和 ACTIVE。频率已对，去 ACP 下排按亮 VHF 2 接收钮，再用「点读」核对灯和音量。发话固定在 VHF 1。

两架客机的 CHECKLISTS 指游戏 EFB 检查单，网页没有对应的三维实物。遇到本课能操作的设备暂时黑屏，先查供电和自检状态。

## 三道容易混淆的座舱判断

以下数字和灯态来自网页的固定练习。回到原课时，先看任务给的起点和要求保留的设置。三道判断都未在同一构建的 MSFS 2024 中实测。原课之外的四种起点见[控件短练](ACADEMY.md#控件短练)。

| 机型与原课 | 在原课怎样验证 | 容易得出的错误结论 |
|---|---|---|
| [C172 G1000 · 校表 B](/#/cockpit/practice/altimeter-alt) | 起初两表都是 29.94 inHg、60 ft。先点读 STD BARO，退出后切到 hPa 读回当地气压。过早调备用表会要求还原 29.94。切回 IN，主表调至 29.86 后白字为 −20 ft，备用表仍为 60 ft。再调备用表，最后按任务把预选从 3500 改到 2300 ft。 | 青色预选值不能证明指示高度。若备用表已是给定值，先查主屏有无 STD BARO，别照搬两表都调的动作。 |
| [A320neo · 换频 B](/#/cockpit/a320/learn/avionics/radio-B) | 左 RMP 选 VHF2。只调右窗时 ACTIVE 仍为 125.700。交换后左窗为 124.100，右窗为 125.700。VHF1 现用应保留 122.800，换错台要先恢复。 | ACTIVE 正确只说明频率现用。能否加听还要去机长 ACP 分别核对接收和音量。发射键行程无法证明接收已开。 |
| [737 MAX 8 · 地面系统 B](/#/cockpit/737/learn/systems/battery) | 无外电，保留 APU BLEED 关闭，只选左 APU GEN。右 SOURCE OFF 亮、右 TRANSFER BUS OFF 灭，机长主屏仍有显示。误选右侧会熄灭右 SOURCE OFF，撤销右侧选择后应重新亮起。 | 主屏可读不代表左右都已选源。[地面系统 C](/#/cockpit/737/learn/systems/generator) 从外电交接，误接回外电后还要看 APU GEN OFF BUS。 |

主屏标准气压与显示单位可对照 [Garmin Cessna NAV III 190-02177-03 Rev. B，PDF 第 70 页](https://static.garmin.com/pumac/190-02177-03_b.pdf#page=70)。[微软公开的 Working Title G1000 快照](https://github.com/microsoft/msfs-avionics-mirror/blob/366be5056166c639a2189e09e5af7143174fd910/src/workingtitle-instruments-g1000/html_ui/PFD/Components/FlightInstruments/Altimeter.tsx#L491-L530)在切入标准气压时保留原设定，退出时恢复。网页的静压和高度差只用于比较这两只表。

空客接收与音量按 [iniBuilds 默认机 FAQ](https://forum.inibuilds.com/topic/24063-how-to-transmitreceive-audio-for-atc-audio-control-panel/)区分，接收灯颜色与旧手册有差异。波音采用网页两路共用受电结果、分侧选源的简化，[微软 1.2.7.0 更新说明](https://www.flightsimulator.com/release-notes-1-2-7-0-available-now-msfs-2024/)只提到修正过交接时的 APU GEN 指示，不能据此推断所有灯态。

## 资料适用范围

- C172 以默认轮式 Skyhawk G1000 为对照对象。实机 172S NAV III 手册 172SPHBUS-02 修订 2 的 PDF 130–131（印刷 4-12 至 4-13）用于对照冷机启动，图 7-7 只解释配电。下表引用 Garmin G1000 NXi Cessna NAV III 指南 190-02177-03 Rev. A，前述校表对照单独引用 Rev. B 第 70 页。微软 G1000 V2 航电代码只查快照 `366be505`，不能代填游戏构建号。
- A320neo 的 [iniBuilds V2 手册 1.0.4](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=2) 标注 2023-12-05，早于 MSFS 2024。默认机 FAQ 只支持帖子明确写出的行为，未指定机型包版本。
- 737 MAX 8 限默认客运型。微软公告只证明相应版本公布过该项修订。FAA 737 MAX 最低设备清单（MMEL）修订 7a 只用于核对设备名称，第三方通用 737 图解只帮助认件。
- 下表手册页码依次为 PDF 页序和印刷页码。可在[网页资料数据](../src/companion/sourceChecks.ts)查完整条目和原文链接。带“游戏里怎么对照”的段落另有输入与反馈说明，见[游戏伴学](COMPANION.md)。

## 逐项复核

| 机型和控件卡 | 网页已验证的课堂反馈与伴学 | 复盘看什么 | 资料支持与游戏待核 |
|---|---|---|---|
| C172 [BUS 2](/companion/#atlas/check/mfd-off) | 「右屏黑了」[A 组](/companion/#workshop/mfd-a) 在 BAT、BUS 1 已开时接通 BUS 2。[B 组](/companion/#workshop/mfd-b) 已在自检，保持供电。两组自动进入地图，另有「右屏启动」需按右屏 ENT。 | 综合练习复盘对照黑屏或自检文字、BUS 2 档位和右屏 VOLTS。左屏可由必要母线供电。 | [配电图 7-7，263 / 7-49](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=263)列出右屏供电。[公开代码](https://github.com/microsoft/msfs-avionics-mirror/blob/366be5056166c639a2189e09e5af7143174fd910/src/workingtitle-instruments-g1000/html_ui/Shared/StartupLogo.tsx#L70-L77)处理 ENT。待核本局确认页和自检时长。 |
| C172 [COM ↔](/companion/#atlas/check/com2)、COM 2 | 「COM2 无声」[A 组](/companion/#workshop/com2-a) 目标还在待用，换到现用。[B 组](/companion/#workshop/com2-b) 已现用，只开监听。 | 综合练习复盘查下排现用、监听或 RX，核对音量并保留 MIC 1。RX 只说明收到信号。 | Garmin [音频板 138 / 118](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=138)、[调谐 141–142 / 121–122](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=141)。网页用 25 kHz，待核游戏间隔、自动调频与信号。 |
| C172 [D→、MENU](/companion/#atlas/check/leg) | 带练及伴学[恢复航段](/companion/#g1000/leg)。CLR 只关窗，菜单选 Cancel Direct-To NAV 后按 ENT 才取消。 | 航电考核「恢复导航」A、B 回看取消前后顶栏。A 恢复 ABC → MABIX，B 空计划无引导。无单独排查题。 | Garmin [取消直飞 217 / 197](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=217)只在计划仍有效时说明恢复最近航段。待核本局活动段和空计划反馈。 |
| C172 [AP DISC](/companion/#atlas/check/disconnect) | 「断开与恢复」手动组用盘上红键断开，再按一次确认。[控件与游戏对照](/companion/#coverage)选「AP 断开」。 | 「断开与确认」A 也接受屏框 AP 断开。查主动确认、中央空白和左侧模式。B 是指引失效，另看红白告警。 | Garmin [Disengagement 451 / 431](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=451)区分手动和自动断开。待核键位、绑定、闪烁及声音。 |
| A320neo [BAT 1](/companion/#a320/bat-1)、[BAT 2](/companion/#a320/bat-2)、[EXT PWR](/companion/#a320/ext-pwr) | 「上电对照」分别读 26.5、26.4 V。[冷舱与外电](/companion/#a320/guide/power) A、B 选外电，C 见 AVAIL 仍由 APU GEN 供电。 | 上电操作记录核两窗和铭牌。地面整套复盘核 ELEC 实际来源，不能据此认定两窗都读过。 | V2 [电瓶与外电检查 101 / 100](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=101)分列检查项。待核电压、自检和电源优先级。 |
| A320neo [APU BLEED](/companion/#a320/apu-bleed) | 「地面能源」C 恢复引气并读 BLEED 页与上屏备忘。「APU 可用，右发没转」再查 ENG 2 MASTER，区分缺气与未请求。伴学[辅助动力与气源](/companion/#a320/guide/apu/4)接[双发启动与排错](/companion/#a320/guide/start)。 | 卡片可查 APU 页气压，排查题回看起点并复读 BLEED 页和右发 N2。带转后仍要到双发课核对点火和稳定。 | V2 [APU 页 55 / 54](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=55)、[启动图 70 / 69](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=70)分示 AVAIL 与引气。待核切页和补气后重试。 |
| A320neo [RMP](/companion/#a320/rmp)、[ACP](/companion/#a320/acp) | 航电输入「交换频率」和伴学[电台换频](/companion/#a320/guide/radio/2)核对 STBY/CRS 与 ACTIVE，另辨发射和接收。 | 航电修改 A、B 复盘只查调频和读回。加听短练另看接收与音量，不考实际收发或灯色。 | [默认机 FAQ，2024-11-15](https://forum.inibuilds.com/topic/24063-how-to-transmitreceive-audio-for-atc-audio-control-panel/)写接收蓝灯，[旧版 V2 第 8 项，40 / 39](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=40)写白灯。待核本局颜色和旋钮操作。 |
| A320neo [ATC / XPDR](/companion/#a320/xpdr) | 航电输入「应答机码」和[应答机码与模式](/companion/#a320/guide/code)。新题先按 ATC CLR 清旧码，输入途中按 CLR 退一位。 | 航电修改 A 核 0426 和 AUTO，B 核 5031 和 STBY。旧卷按原规则回看。 | [默认机 FAQ，2024-11-18 首段](https://forum.inibuilds.com/topic/24091-how-to-set-transponder-xpdr-tcas-modes/)说明清码和 ATC 代填。待核清除次数、退格和提交时机。 |
| 737 MAX 8 [可用灯](/companion/#737/ground-available)、[GRD PWR](/companion/#737/grd-pwr) | 「地面供电」和[冷舱与外电](/companion/#737/guide/power)先查地勤，再瞬拨 ON。BAT 关也能接外电，本题另要求 BAT ON 合盖。 | 上电记录查可用灯、两侧 TRANSFER BUS OFF、机长 PFD。地面整套 A 再查交接前后来源。 | 微软 [SU2 1.4.20.0，737 MAX 8](https://www.flightsimulator.com/msfs2024-sim-update-2/)修复电瓶关时 GPU 无法上电。待核机位服务、灯态和自检。 |
| 737 MAX 8 [ENGINE START](/companion/#737/engine-start)、[启动手柄](/companion/#737/start-levers) | 「2 号发动机没有带转」区分右管无压和未选 GRD。伴学[一侧不转](/companion/#737/guide/recover)与[分侧启动](/companion/#737/guide/start)。 | 排查只回看起点、管压和同侧 N2。地面整套再核预转、供油后 FF 和 EGT、稳定值与滑油压力。 | [SU2 1.4.20.0](https://www.flightsimulator.com/msfs2024-sim-update-2/)修订预转，[SU7.2 1.9.24.0 的 Aircraft](https://www.flightsimulator.com/release-notes-sim-update-7-2-1-9-24-0-now-available/)提到 B737 低温启动。待核本局温度、提示和时序。 |
| 737 MAX 8 [APU GEN](/companion/#737/apu-gen)、[GEN 1 / 2](/companion/#737/gen) | 地面系统 A 从外电交给 [APU GEN](/companion/#737/guide/apu/2)，双发课 E [逐侧接发动机发电机](/companion/#737/guide/post)。 | 地面整套 A 查冷舱交接、两盏 GEN OFF BUS 与短停交回外电。两路共用受电结果，屏幕一直亮仍可能换过来源。 | 微软 [1.2.7.0，737 MAX 8](https://www.flightsimulator.com/release-notes-1-2-7-0-available-now-msfs-2024/)只说明修过接替时的 APU GEN 指示。待核混合供电和灯态转换。 |
| 737 MAX 8 [RTP](/companion/#737/rtp)、[ACP](/companion/#737/acp) | 航电输入 C 换频加听，D 已现用，E 已开接收。[调台、换频与监听](/companion/#737/guide/radio/2)先查灯再按。 | 航电修改 A、B 查 VHF 2 选台灯、ACTIVE 和接收钮，保留 VHF 1 发话。E 组另看带练记录。 | MMEL [113 / 2.23-12-02.1](https://www.boeing.com/content/dam/boeing/boeingdotcom/commercial/mmel/737_MAX_FAA_MMEL_R7a_20261112.pdf#page=113)、[138 / 2.23-51-02.1](https://www.boeing.com/content/dam/boeing/boeingdotcom/commercial/mmel/737_MAX_FAA_MMEL_R7a_20261112.pdf#page=138)只核名称。[第三方图解](https://www.aviationhunt.com/b737-audio-control-panel/)区分收发。待核实际音量和收听效果。 |

## 下载核对单

展开「依据与差异」，点「下载核对单」。在本机用文本编辑器填写，已缓存的伴学页断网也能下载。文件带有本题的网页起点、待核问题和原文出处。游戏版本、观察和结论由你填写，网页不会读取游戏或上传记录。不同构建、机型包和起点分开记录。

C172 入门[冷舱](/companion/#1)、[通电](/companion/#2)、[启动](/companion/#3)、[判读](/companion/#4)和[供电](/companion/#5)共用一份五段附表。用它串起同一趟观察，供电段可引用 BUS 2 条目的记录。五段在同版本游戏中也都待核。

### 试填示例 · C172 双屏供电

| 栏目 | 记录 |
|---|---|
| 网页提交 | `e663a8d`（本例复核的课堂版本）。另做记录时填实际使用的网页提交，版本不明就注明。 |
| 网页起点 | [右屏黑了 A 组](/companion/#workshop/mfd-a)，BAT 和 BUS 1 已开，右屏全黑。 |
| 网页操作和所见 | 接通 BUS 2，先见自检，再见地图，随后能读右屏 VOLTS。[B 组](/companion/#workshop/mfd-b)开始时已有自检文字，保持供电即可。 |
| 要核对的差别 | 另一课「右屏启动」要求在右屏按 ENT。记录本局从黑屏到可用经过哪些画面，哪一步出现确认提示，确认前后能读到什么。 |
| 游戏证据 | 未实测。构建、机型包、航电版本、操作和读数待填。仅凭开关位置无法确认屏幕已经可用。 |

### 怎样使用观察结果

同一起点每次只改变一个条件，把实际所见与推断分开写。私人影像、账号、个人设置和本机路径留在本机，引用材料时另核使用授权。

| 本局记录 | 对应处置 |
|---|---|
| 同构建、同配置，动作和有效反馈可复查且一致 | 在该项资料中注明机型、版本、日期和验证到的具体反馈。只观察到一步时，其余问题继续待核。 |
| 反馈一致，手势、位置或时机不同 | 在受影响的控件卡、课堂步骤或伴学中并列两种操作，保留网页快捷键。 |
| 同版本可重复观察到与原文冲突的结果 | 记录哪句说明会引向错误操作或判断，优先修订相关文案、步骤或图框。需要改程序时列明改动与复测条件。 |
| 网页采用固定情景或省略系统 | 在该题注明教学简化和适用范围。新增系统另行评估。 |
| 游戏版本不同、证据缺失或结果无法复现 | 保留“尚待核实”并写明所缺条件。游戏更新时保留原证据的版本，只复查可能受影响的项目。 |

修订后按原题标识回看实物、提示、原理、独立题、复盘、伴学、离线页和原文入口，核对读屏、原理和图解反映同一状态。若涉及评分、旧卷重算或备份解释，须先单独评估并确认。旧卷按原规则复盘，未核实的游戏差异不扣分。
