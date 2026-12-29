# Boeing 737 MAX 8 资料与资产

2026-12-27 核对。面向 MSFS 2024 默认客运型，限网页模拟学习。机库和伴学页共用[六区索引](../../src/airliners/737/index.ts)及[原创分区图](../../src/airliners/737/Reference.tsx)。索引只读，无游戏连接。每张卡分列位置、中英文读回、资料支持的用途、具体来源和同构建待核项。

## 对照哪一架

| 项目 | 核对结果与界限 |
|---|---|
| 机型 | [微软 2024 FAQ](https://flightsimulator.zendesk.com/hc/en-us/articles/12702272798364-Microsoft-Flight-Simulator-2024-FAQ)的机型表中，Boeing 737 Max 8 随标准版及更高版本提供。[MSFS Addons 的 Standard Edition 名单](https://msfsaddons.com/2024/09/19/microsoft-flight-simulator-2024-complete-aircraft-lineup/)和 [Flight Checklist 默认机条目](https://flightchecklist.app/msfs/boeing-737-max/documents)标作 Asobo。[微软访谈](https://www.flightsimulator.com/msfs2024-preorder-now-available/)搜 737 Max 8，可查 Working Title Simulations 航电来源。安装内容待核 |
| 包标识 | [官方论坛玩家记录第 55 帖](https://forums.flightsimulator.com/t/737-max-8-engine-s-wont-start-in-cold-conditions-approx-6c-following-checklist/713580?page=3)有 `fs24-asobo-aircraft-b737max` 的目录线索，仅供检索。以本局 [Marketplace → My Library](https://flightsimulator.zendesk.com/hc/en-us/articles/17373373933340-How-to-enable-disable-and-download-content-in-the-simulator) 中可见的发布方、变体、包版本和启用状态为准。无需改动安装 |
| 构建 | [微软 SU7.4 公告](https://www.flightsimulator.com/su7-4/)标注 1.9.37.0，未列本机专段。公告号不能代填玩家实际构建、机型包版本或 CDU IDENT 页的导航周期。这三者分别待核 |
| 排除范围 | 不采用 NG 737-800、PMDG、iFly、Bredok3D、BBJ 或改装机资料判定默认机操作。[微软 2026-08-06 访谈](https://www.flightsimulator.com/august-6th-2026-msfs-weekly-briefing/)的 737-8 特写对应 MSFS 2020 移植版，另行排除 |
| 手册及检查单 | 本次在[微软机型手册目录](https://www.flightsimulator.com/aircraft-manuals/)搜 737 未命中。未取得默认机完整手册或正式中文译本。[微软 SDK · Checklists](https://docs.flightsimulator.com/msfs2024/retail/content-configuration/modular-simobjects/aircraft/checklists/checklists/)指向游戏 EFB 的 Aircraft 应用。未读取该机包内的检查单、交互步骤或辅助设置 |

**如何复核**　先记录日期、平台、商店、正式版或测试版、游戏构建、机型包、航电与导航周期，再记录冷舱或运转起点、机位、地面服务、燃油及环境。记下检查单详细程度、AI 代操、自动启动、无线电辅助、座舱交互模式，以及本局鼠标、键盘、手柄和轴绑定。[微软控制设置说明](https://flightsimulator.zendesk.com/hc/en-us/articles/16459737949980-Controller-Settings-FAQ)可查 Mapping Conflicts。

沿每张卡的「游戏待核」在相同起点对照一次正常状态和一次只缺一个条件的反例。记下 EFB 原段名、实物铭牌、前后画面、独立指示与纠正结果。外电一项分别看可用灯、瞬时接入请求和汇流条及设备。再换成已有其他供电的起点，观察主屏常亮时怎样判断来源。未经同构建复核的动作、顺序、灯色、等待时间与阈值均不计分。

## 怎样读原文

- **默认机变更**　微软各页搜 Boeing 737 MAX 8，限该机型小节。[1.2.7.0](https://www.flightsimulator.com/release-notes-1-2-7-0-available-now-msfs-2024/)核 APU GEN 灯，[SU1](https://www.flightsimulator.com/msfs2024-sim-update-1/)核 CDU2 和 IDENT，[SU2](https://www.flightsimulator.com/msfs2024-sim-update-2/)核 GPU、冷舱误亮、发电、频率、应答机和启动，[SU3](https://www.flightsimulator.com/sim-update-3-msfs-2024/)核 RTE 与配平轮，[SU4](https://www.flightsimulator.com/sim-update-4-msfs-2024/)核 LNAV 与指引。各自只证明曾有修订。
- **机型和设备**　[波音 Flight deck enhancements](https://www.boeing.com/commercial/737max/by-design)可辨四块大屏及相对布局。[FAA 737 MAX MMEL 修订 7a](https://www.boeing.com/content/dam/boeing/boeingdotcom/commercial/mmel/737_MAX_FAA_MMEL_R7a_20261112.pdf#page=2)日期为 2026-11-12，519 页，原文件 SHA-256 为 `47d2ca6f12d8e6534247136eaa3464969281edfb72e60a54adc542ed224edd30`。按 -8 适用项查设备名，卡片同时列出 PDF 页序和印刷编号。另用 [FAA AD 2020-24-02 第 25 页](https://www.faa.gov/sites/faa.gov/files/2022-08/737_AD_2019-NM-035fr.pdf#page=25)辨认驾驶盘配平开关。不用于现实运行、适航处置或模拟器评分。
- **第三方线索**　[AviationHunt 的 MAX 总图](https://www.aviationhunt.com/b737-max-cockpit-panels/)按下表分区。下级通用 737 页面只用于识别面板名称和辨别动作。 [SimTuts 的 CDU 教具](https://simtuts.com/guides/boeing-737-cdu-fmc-explained#the-physical-unit)只解释暂存、行选择与执行概念。[Fly Away Simulation](https://flyawaysimulation.com/ask/answers/fly-boeing-737-max-msfs-2024/#what-should-the-flight-mode-annunciator-show)仅查 FMA 一节。各图的终端标法和按键可能有别。以微软默认机资料的 CDU 为检索名，数字式应答机输入另按游戏复核。
- **分段入口**　[Flight Checklist 文档视图](https://flightchecklist.app/msfs/boeing-737-max/documents)标注更新于 2026-08-21。搜 02 Electrical Power-Up、05 CDU Preflight、08 Engine Start、16 Shutdown 或 17 Secure 等英文栏目。段号仅属于该第三方网页。用来查漏，不移植其步骤和数值。原站失效或阅读器忽略跳页时，保留本地自编释义和章节名供手查。

| 从左座定位 | 交叉观察和原文 |
|---|---|
| 主显示 | [P1 / P3](https://www.aviationhunt.com/b737-max-cockpit-panels/#p1p3) 有外、内两对显示器，[中间 P2](https://www.aviationhunt.com/b737-max-cockpit-panels/#p2) 辨认备用仪表和起落架。屏框与显示内容分开查，[PDF 302，印刷 2.31-62-01.1](https://www.boeing.com/content/dam/boeing/boeingdotcom/commercial/mmel/737_MAX_FAA_MMEL_R7a_20261112.pdf#page=302) |
| 遮光板 | [P7](https://www.aviationhunt.com/b737-max-cockpit-panels/#p7) 两侧 EFIS 之间找 MCP。对比[目标窗 PDF 87，印刷 2.22-11-03.1](https://www.boeing.com/content/dam/boeing/boeingdotcom/commercial/mmel/737_MAX_FAA_MMEL_R7a_20261112.pdf#page=87)与 PFD 顶部模式显示 |
| 顶板 | [前顶板 P5](https://www.aviationhunt.com/b737-max-cockpit-panels/#p5fwd) 的电源、气源和启动选择器各有分区。[外电 PDF 166，印刷 2.24-41-01.1](https://www.boeing.com/content/dam/boeing/boeingdotcom/commercial/mmel/737_MAX_FAA_MMEL_R7a_20261112.pdf#page=166)核设备名，另从[后顶板](https://www.aviationhunt.com/b737-max-cockpit-panels/#p5aft)查 IRS |
| 中央台 | [前电子台 P9](https://www.aviationhunt.com/b737-max-cockpit-panels/#p9) 查双 CDU，[操纵座](https://www.aviationhunt.com/b737-max-cockpit-panels/#cs) 区分推力和启动手柄，[后电子台 P8](https://www.aviationhunt.com/b737-max-cockpit-panels/#p8) 查电台、音频和应答机 |
| 操纵盘 | 握把上的[自动驾驶断开钮 PDF 97，印刷 2.22-11-10.1](https://www.boeing.com/content/dam/boeing/boeingdotcom/commercial/mmel/737_MAX_FAA_MMEL_R7a_20261112.pdf#page=97)与推力手柄的 A/T 断开钮、MCP 断开杆分别找 |
| 侧板 | 左侧窗下只核[侧壁阅读灯位置](https://www.aviationhunt.com/b737-cockpit-lighting-control/)。[前轮转向手轮 PDF 329，印刷 2.32-51-01.1](https://www.boeing.com/content/dam/boeing/boeingdotcom/commercial/mmel/737_MAX_FAA_MMEL_R7a_20261112.pdf#page=329)可核名称。实际交互与独立机载平板装机待核，游戏 EFB 放在此区便于对照 |

## 资产与许可

本项目采用 GPL-3.0-only。索引使用系统字体、原创矢量方位图与自编中英文，方位图仅示意相对位置。保留机库原有外观示意。未从游戏、第三方机型或手册提取图片、字库、音频、模型或纹理。未取得第三方原件、检查单及其译文的随包分发授权，在线仅链接，离线不缓存原件。参见 [Xbox 内容使用规则](https://www.xbox.com/en-us/developers/rules)和 [Flight Checklist 条款第 8 节](https://flightchecklist.app/terms)。

| 候选 | 分件、许可与取舍 |
|---|---|
| [FlightGear · naviat-dev/737-family](https://github.com/naviat-dev/737-family/tree/2d6ebdc77456896bfffb22f0c02fd0e2cc27cf0d/src) | 有 FlightdeckShell、cockpit、ovhd、pedestal 等独立 Blender 文件和 BoeingEFIS 字体。[许可文件](https://github.com/naviat-dev/737-family/blob/2d6ebdc77456896bfffb22f0c02fd0e2cc27cf0d/LICENSE)给出 GPL v2 文本，未确认各项字体、材质和模型可按本项目条件整合，不采用 |
| [FlightGear · REXO-77/737-MAX](https://github.com/REXO-77/737-MAX/tree/fc4316a01c1ec488789725bb54ed2f454f931ac6/Models/Cockpit) | 有 cockpit-new、overhead 和 pedestal 源件，含 OCRBMT 和 Std7SegCustom 字体。[许可文件](https://github.com/REXO-77/737-MAX/blob/fc4316a01c1ec488789725bb54ed2f454f931ac6/LICENSE)给出 GPL v2 文本，未核清多变体资产来源与逐项授权，不采用 |
| [AirStudios 候选](https://sketchfab.com/3d-models/boeing-737-max-airplane-cockpit-1e2e2ddbebf84633b4cb6098333346dc)与 [Commons 试飞照片](https://commons.wikimedia.org/wiki/File:737_Max_Cockpit.jpg) | 前者元数据无法稳定复核，未确认再发布权。后者页面说明和元数据存在机型、作者差异，且有试飞附加设备。均不使用 |
| [Barlow Condensed](https://github.com/google/fonts/blob/main/ofl/barlowcondensed/OFL.txt) | 仅为相近字形候选，SIL OFL 1.1。若引入须保留版权与许可并复核保留名称，当前未打包 |

只查公开元数据、目录和许可，未导入或渲染这些模型。文件分区无法证明近景文字可读、轴心准确或每个护盖和拨杆可独立驱动。三维舱壳、四屏、顶板和中央台等采用 Blender 自建方案，按左座和近景复核照明、遮挡、独立运动与命中。资料索引与伴学页使用自编文字和方位图，伴学图解另含本项目座舱的渲染图。

## 三维座舱

在仓库根目录使用 Blender 5.2 执行 `blender --background --factory-startup --python-exit-code 1 --python art/737/build.py` 重建 `art/737/cockpit.blend` 和 `public/737/cockpit.glb`。再运行 `npm run check:model`。项目采用 GPL-3.0-only，网格、字形、纹理、读数和触点声均由项目自制。几何和遮挡烘焙沿用项目已有的基本图元、单线刻字与 Cycles 工具。没有引入第三方模型、截图、字体或音频文件。只用浏览器内的字体绘制实时读数，环境反射共用 Alexander Scholten 在 Poly Haven 发布的 Derelict Airfield 01 机坪全景（CC0）。

- 地面供电练习从机长位观察 P5 前顶板、电表、双路灯组、四屏和遮光板。该题可动件限 BAT、翻盖和地面电源拨杆。量测表位、备用供电、APU 原先的接入与运行情况和停机仪表采用固定课堂条件。旁边的部件只作方位参照。
- 网页按日间、黄昏和夜间调整四屏、CDU、备用仪表和 MCP 数字窗的亮度。屏幕熄灭后玻璃仍反射机坪环境。面板刻字分区照明，驾驶盘上的检查单只受舱内光照。
- 坐标以毫米建模，向右为正 X，向上为正 Y，向前为负 Z，GLB 以米保存。机长眼点为 (-568, 0, 0)。[波音布局](https://www.boeing.com/commercial/737max/by-design)与 [Collins 显示器规格](https://www.rtx.com/collinsaerospace/what-we-do/industries/commercial-aviation/flight-deck/integrated-systems/afd-2100-adaptive-flight-display)供四屏核对，按可见对角线约 15.1 英寸估算矩形显示面为 307 × 230 毫米，非生产图尺寸。对照 [MAX 分区图 P5 FWD 与 P7](https://www.aviationhunt.com/b737-max-cockpit-panels/#p5fwd)和[默认机玩家照片，MEDIA 3046，画面构建 1.7.17.0](https://forums.flightsimulator.com/t/b737-ground-power-available-even-if-no-gpu-connected/762713)核对浅灰配电板、外电白色瞬动杆、跨接线和左右灯组的相对位置。玩家所述故障未作为判分依据。
- [微软 SU2 1.4.20.0](https://www.flightsimulator.com/msfs2024-sim-update-2/) 的 Boeing 737 MAX 8 一节记录了 BAT 关闭时 GPU 不能上电的修正。外电先接入也有效。BAT 合盖是本题另一个收尾目标。[电表与 BAT](https://www.aviationhunt.com/b737-ac-dc-metering-panel/)以及[外电和汇流条指示](https://www.aviationhunt.com/b737-ground-power-and-bus-switching-panel/)只核对部件用途和动作。课堂中可用灯保留到机外撤源，接入请求与撤选请求后杆体均回中。只核对本题的设备反馈和学员读回，不声称复现特定游戏构建的配电、亮灭次序或启动自检。

### 认识座舱

- [波音 Flight deck enhancements](https://www.boeing.com/commercial/737max/by-design)核对窗框、顶板、左右驾驶盘、驾驶座和中央台的相对比例。[MAX 总图](https://www.aviationhunt.com/b737-max-cockpit-panels/)按 P1 / P2 / P3、P7、P5 FWD / AFT、P9、Control Stand、P8 逐区交叉核对。初步估算前电子台中心在 (0, −532, −621)，操纵座主轴在 (0, −621, −300)，后电子台在 (0, −576, 181)。这些数值仅用于本模型装配和镜头校验。
- [操纵座](https://www.aviationhunt.com/boeing-737-control-stand/)辨别推力与反推、自动油门断开钮、启动手柄和配平轮。[发动机启动区](https://www.aviationhunt.com/b737-engine-start-panel/)、[液压泵](https://www.aviationhunt.com/b737-hydraulic-control-panel/)和[引气面板](https://www.aviationhunt.com/b737-bleed-air-control-panel/)只辅助核对标识、分组与双针表外观。[后电子台](https://www.aviationhunt.com/b737-max-cockpit-panels/#p8)对照两部调谐面板、两部音频板、应答机和局部照明。通用 737 图与实际机型可能不同。数字式应答机采用 0 至 7 的课堂键盘，装机与输入方式待核。EFB 与未确认的平板支架不设置实体热点。
- 座椅纤维、织物、皮革、橡胶、铸件与喷涂面板由项目脚本生成颜色、粗糙度和微表面，静态接触阴影烘到共用贴图。金属螺钉、按键坡口、拨杆、护罩、玻璃和灯窗有独立厚度。两侧同名件、随动印字、灯字与窗口按归属分件。
- GLB 含 1684 个网格、832310 个三角面和 10 张内嵌图像。皮面细微擦痕由自制粗糙度贴图表现。网页另为面板、旋钮和键帽生成粗糙度与遮蔽贴图，未引入外部照片或原图像素。
- 独立外电示意仅供找件和试拨。双盘与双配平轮分别联动，已选档位、按钮回弹、预选目标和后电子台调光可观察。四屏、CDU IDENT、电台和应答机保留固定例值。管压等指示、故障件、反推件、脚蹬和部分低频开关只供定位。试拨不运行发动机或航电，不能推断实际系统状态。座舱尺寸、动作行程、光照和默认游戏表现均未经同构建实测，不作为现实操作依据或游戏评分条件。

### 地面系统

- 2026-12-27 按 [MAX 的 P5 FWD 与 P9 分区](https://www.aviationhunt.com/b737-max-cockpit-panels/)及本机索引中 FAA MMEL 7a 的 ATA 21、24、28、29、36、49 条目复查部件名。[微软 1.2.7.0 的 Boeing 737 MAX 8 小节](https://www.flightsimulator.com/release-notes-1-2-7-0-available-now-msfs-2024/)记录过 APU 告警与灯态变更。未取得同构建游戏内检查单或对应完整官方手册。
- [APU Switch 与 LOW OIL PRESSURE](https://www.aviationhunt.com/b737-apu-switch-and-lights/)、[Ground Power 与 APU Generator Switches](https://www.aviationhunt.com/b737-ground-power-and-bus-switching-panel/)、[ISOLATION VALVE 与 DUCT PRESSURE](https://www.aviationhunt.com/b737-bleed-air-control-panel/)、[PACK 与温度取样](https://www.aviationhunt.com/b737-air-conditioning-control-panel/)用于核对名称和面板关系。温度表摄氏刻度、两只可选的 PACK 取样位、管压双针和随动字牌均由项目脚本绘制，其他温区位置只作参照。
- [主油箱与中央箱泵](https://www.aviationhunt.com/b737-fuel-control-panel/)、[液压开关与指示](https://www.aviationhunt.com/b737-hydraulic-control-panel/)、[MFD 的 SYS](https://www.aviationhunt.com/b737-mfd-panel/)和 [液压 Control and indication 里的 MAX 说明](https://737encyclopedia.com/systems/hydraulics)供交叉辨认。SYS 只演示液压两列和静态操纵面位置。分侧空调负载、气路连通、燃油与压力、指示电源、自检和冷却过渡均为固定情景。通用面板说明不代表默认机的特定构建，不推定游戏阈值和时序。

### 双发与关车

- 沿用原创 GLB 的启动选择器、手柄、驻车机构、灯窗、MFD 与内屏，运行时采样和表针由网页绘制。查 FAA 737 MAX MMEL 7a [PDF 516 至 518](https://www.boeing.com/content/dam/boeing/boeingdotcom/commercial/mmel/737_MAX_FAA_MMEL_R7a_20261112.pdf#page=516)，印刷 2.80-11-01.1 至 2.80-11-03.1，仅核启动活门指示、选择器保持与脱开、启动活门设备名。
- 通用 737 资料用于核对 [ENGINE START Switches](https://www.aviationhunt.com/b737-engine-start-panel/)、[Engine Start Levers 与 Parking Brake Warning Light](https://www.aviationhunt.com/boeing-737-control-stand/)、[MFD Engine (ENG) Switch](https://www.aviationhunt.com/b737-mfd-panel/)、[Generator Switches](https://www.aviationhunt.com/b737-ground-power-and-bus-switching-panel/)、[DRIVE](https://www.aviationhunt.com/b737-generator-drive-and-standby-power-panel/)和[两组燃油阀灯](https://www.aviationhunt.com/b737-fuel-control-panel/)。不把通用资料当作默认机游戏证据。
- 本课用固定机位演示空转、预转结束、供油升温、稳定和停转过渡。只处理 GRD 与 OFF，手柄按同侧 IDLE 和 CUTOFF 切换。发动机启动只取本侧主泵供油样例，APU 的供油条件已备。未模拟燃油消耗、气源负荷、点火器选择、机外闪光、阀门过渡和其他故障。电源转换、压力、显示布局、先后和数值均为课堂设定，不规定真实操作和阈值。同构建 MSFS 2024 待核，网页成绩只反映本题。

## 航电输入

保留原有前后电子台和键帽轴心。ATC 的 1、2 标字放在选机拨杆下方，ALT 与 OFF 两行避开代码窗和旋钮刻线，四处独立印字可点查。执行键与灯条、调频旋钮内外圈、发话灯和接收钮均使用原有分件。屏幕字形由浏览器本地字体绘制，试音为程序生成的短促噪声，不引入外部素材。

用 [CDU 通用页面说明](https://simtuts.com/guides/boeing-737-cdu-fmc-explained#legs---the-running-flight-plan)、[调谐板](https://www.aviationhunt.com/b737-radio-tuning-panel/)与[音频板](https://www.aviationhunt.com/b737-audio-control-panel/)核对术语。[微软 SU2 的 Boeing 737 MAX 8 条目](https://www.flightsimulator.com/msfs2024-sim-update-2/)与[玩家关于应答机数字键的记录](https://forums.flightsimulator.com/t/asobo-boeing-737-8-max-unable-to-set-transponder-numbers/674897?page=2)用于区分版本和交互形式。固定课堂的三点计划、色彩、灯态、音量、25 kHz 步进与四位码登记方式不能推断同构建游戏表现。详见[航电输入练习](../../docs/ACADEMY.md#737-max-8-航电输入)。

## MCP 与模式

2026-12-27 核对 [FAA 737 MAX MMEL 7a，PDF 87、89 至 93](https://www.boeing.com/content/dam/boeing/boeingdotcom/commercial/mmel/737_MAX_FAA_MMEL_R7a_20261112.pdf#page=87) 的 2.22-11-03.1 至 2.22-11-06.1 和 [PDF 95、97、99](https://www.boeing.com/content/dam/boeing/boeingdotcom/commercial/mmel/737_MAX_FAA_MMEL_R7a_20261112.pdf#page=95) 的 2.22-11-08.1、2.22-11-10.1、2.22-11-12.1。这些只核设备名、目标窗、按钮灯、断开装置和指引系统。[微软 SU4 1.6.32.0](https://www.flightsimulator.com/sim-update-4-msfs-2024/) 中 Boeing 737 MAX 8 的 LNAV 和指引修订只说明版本有差异。

[通用 737 MCP](https://www.aviationhunt.com/b737-mode-control-panel/) 第 1、11、12、29 节用于核对 A/T ARM 绿灯、升降率滚轮的 DN / UP 和断开横杆黄底。由本项目在原遮光板独立建模与刻字。第 2、6、7、10 至 16、18 至 25、27 至 31 节及[断开指示](https://www.aviationhunt.com/b737-autopilot-and-autothrottle-indicators/)、[推力手柄断开钮](https://www.aviationhunt.com/boeing-737-control-stand/)只作面板与读回参照。主屏字形、指引、灯闪及短促提示音由网页生成，无第三方图片或录音。

本课用自编固定样本比较指引、单通道接通和自动调速。090° 切入线、每步变化、空速与马赫数近似换算、保持与截获、告警及确认反馈均为示意。未模拟连续飞行、空气动力、CWS、VNAV、LVL CHG、APP、双通道或自动着陆。未核实同构建游戏中的机型包、控制字样、阈值和操作时序，不据此评分。
