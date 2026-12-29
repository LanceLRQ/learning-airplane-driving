# Airbus A320neo 机型、资料与资产

2026-12-27 核对。仅用于 MSFS 2024 默认 A320neo 的模拟学习，不用于实际飞行。机库中的[面板索引](../../src/airliners/a320/index.ts)提供中英文释义、所在区域和原文定位。[座舱分区示意](../../src/airliners/a320/Reference.tsx)由项目用矢量线条绘制，突出相对位置，未按比例还原。

## 核对哪一架

- **默认机型**　[iniBuilds 支持区](https://forum.inibuilds.com/forum/550-a320neo/)将本机列在 MSFS 2024 的默认飞机下。[微软 SU3 公告](https://www.flightsimulator.com/sim-update-3-msfs-2024/)的 Airbus A320neo 小节明确开发者为 iniBuilds。MSFS 2020 旧版和 V2、FlyByWire A32NX、Fenix、A321LR 与其他改装各有实现，均不作为本机评分依据。
- **包与版本**　开发方的[串流包说明](https://forum.inibuilds.com/topic/24178-how-to-force-a-re-download-of-streamed-packages/)和[目录说明](https://forum.inibuilds.com/topic/24256-how-to-clear-the-wasm-folder/)给出目录名 `microsoft-aircraft-a320neo`，仅作检索标识。无需改动安装。游戏构建、渠道、实际机型包及版本、航电和数据库周期均为游戏待核。不能把游戏更新号、手册号或目录名填成机型包版本。
- **输入与辅助**　[MSFS 2024 SDK · Behavior Viewer](https://docs.flightsimulator.com/msfs2024/retail/devmode/menus/tools_info/behaviours-debug/behavior-viewer/)列有 Lock、Legacy 两种交互方式。旧手册的[鼠标例子，PDF 8（印刷 7）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=8)仅帮助分清按下、旋转、推入与拉出。复测须记录本局鼠标、触控板、键盘或手柄绑定、[推力轴校准](https://forum.inibuilds.com/topic/24061-how-to-calibrate-my-throttles/)、驾驶辅助、交互提示、检查单详细级别和预设起点。
- **复测**　每项记录一次正常条件、一次缺条件或选错对象的反例。保留操作前后的同机位铭牌、指示、页名、两侧读数和恢复动作。版本和交互未证实的差异不扣分。浏览器验证只证明网页行为。

## 资料与定位

[微软手册目录](https://www.flightsimulator.com/aircraft-manuals/)同时收录 2020 和 2024 的产品。目录里的 A320neo V2 Version 1 是文档入口。按原件页脚与前言标识版本。若阅读器忽略链接中的页序，手动输入 PDF 页码或从[目录上页](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=3)与[下页](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=4)查找。

| 资料 | 用途与范围 | 核对文件的 SHA-256 |
|---|---|---|
| [iniBuilds A320neo V2 手册](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=2) | 1.0.4，2023-12-05，共 125 页。封面未编号，PDF 第 2 页起印刷页小一。用于位置、铭牌、例图与操作解释 | `ce39114e23c577fe8bce77140c3806b191e9c4da316b116a942794407186f877` |
| iniBuilds A320neo QRC | 1.0.1，两页均无印刷页码。[第 1 页](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-QRC.pdf#page=1)查启动前后等分段，[第 2 页](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-QRC.pdf#page=2)查短停与离机。不单独推断联锁和先后条件 | `fb2f9e096a8a1d398b9ec649c51b2d53614cf2dc3b200e7775125e0e0bda9bd1` |

| 机长视角 | 布局图 PDF 页（印刷页） | 定位与交叉观察 |
|---|---|---|
| 机长侧 | [19（18）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=19)图 1、6、7、16、18 | 主屏 PFD 居左、导航屏 ND 居右。模式栏在主屏顶部，脚舱在桌板和搁脚板下 |
| 顶板 | [21（20）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=21)图 1–28 | 中列 HYD、FUEL、ELEC、AIR COND。图 15 是外电，图 17 是 APU 引气，图 21 才是 APU 主控与启动 |
| 中央仪表 | [19（18）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=19)图 8–13、20 | 双发与告警看上屏，下屏看系统页。向右可见制动压力、起落架和副驾驶仪表 |
| 遮光板 | [19（18）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=19)图 2–4 | FCU 在两组 EFIS 中间。对照[旋钮与按键 33（32）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=33)和[模式示例 17（16）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=17) |
| 中央台 | [20（19）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=20)图 1–20 | 两台 MCDU 之间是 ECAM 控制板。往后看推力手柄、两侧 RMP、音频、启动、应答机、配平、襟翼和停车制动 |
| 侧台 | [22（21）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=22)图 1–3 | 侧窗有机载 EFB，下方是转弯手轮与侧杆。游戏 EFB 属游戏界面，在索引中放于此区供对照 |

## 怎样处理冲突

- **已查到的版本差异**　[旧手册 9（8）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=9)使用旧工具栏。[2024 SDK · Checklists](https://docs.flightsimulator.com/msfs2024/retail/content-configuration/modular-simobjects/aircraft/checklists/checklists/)说明原生检查单改在游戏 EFB 的 Aircraft 应用。机载平板、游戏 EFB 和本项目伴学页面互相独立。[SU3，1.5.27.0](https://www.flightsimulator.com/sim-update-3-msfs-2024/)和[SU4，1.6.32.0](https://www.flightsimulator.com/sim-update-4-msfs-2024/)的 Airbus A320neo 小节分别列有模式按键提示与关车显示修正。历史问题只用于选择复测场景。
- **手册内部差异**　[36（35）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=36)与[94（93）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=94)对高度步进的内外圈说法不一，保留步进动作，圈层待核。[53（52）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=53)的正文写 GROUND，图中选中 PAYLOAD，按[24（23）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=24)的载荷页定位。中央台图 3 图注写 FMCDU，按[30（29）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=30)两台 MCDU 的说明收录别名。
- **按图分别读回**　[18（17）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=18)与[55（54）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=55)用于区分电瓶直流读数和交流发电读数。外电可用、选用、实际供电分别核对，母线拓扑与优先级待核。[54（53）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=54)笼统称泵，按图将 HYD 发动机泵、FUEL 翼油箱泵和中央油箱 XFR 转输分开。[70（69）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=70)分列 APU 的 AVAIL 与引气的 ON。[71（70）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=71)一侧仍有 AVAIL 时，两侧都已有发动机读数。每次先找所属面板和侧别。
- **游戏待核**　[46（45）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=46)图中同时有 A320-200 与 LEAP-1A26，不能据图认定用户所装变体。启动次序、等待时长、自动切页与提示音均需同构建复测。[124（123）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=124)比 QRC 第 2 页给出的短停条件更具体，按情景区分短停和[离机 125（124）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=125)。

## 资产取舍

未导入第三方座舱、游戏文件、贴图、图纸、字库、手册或译本。原文只链接到原站。[手册 2（1）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=2)分别标注底图和手册权利信息。参阅[微软内容使用说明](https://www.microsoft.com/en-us/legal/intellectualproperty/copyright/permissions)与[iniBuilds 站点条款第 7 节](https://inibuilds.com/pages/website-terms-conditions-of-use)。本项目未取得将这些材料收入公开仓库、网页或离线包的再分发授权。

| 候选 | 许可、分件和近景核对 | 取舍 |
|---|---|---|
| [A320 Cockpit 2 · davidmarton1987](https://sketchfab.com/3d-models/a320-cockpit-2-5fb0c671a91042c1a9d8f2cf3e2df021) | [公开元数据](https://api.sketchfab.com/v3/models/5fb0c671a91042c1a9d8f2cf3e2df021)记录为 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，537,648 面、13 种材质、11 张纹理，无动画。若采用须保留作者、来源、许可和修改说明 | 仅查公开资料。无动画不能推断未分件。neo 版本、灯窗、独立轴、字体来源和近景可读性未证实，不采用 |
| [A320 Part Cockpit · CloudHubOmniTeam](https://sketchfab.com/3d-models/a320-part-cockpit-a31a149df8f344ca9a688dbc07b9f4df) | 公开列表标 CC Attribution。无法复核具体许可版本及逐件结构 | 局部模型的覆盖、字体与近景精度未证实，不采用 |
| [FlightGear A320-family 快照](https://github.com/legoboyvdlp/A320-family/tree/5f03ec47266e223f613dc52fca0d6731f8266948) | [文件树](https://api.github.com/repos/legoboyvdlp/A320-family/git/trees/5f03ec47266e223f613dc52fca0d6731f8266948?recursive=1)含座舱主体、独立 PFD、ND、上下 ECAM 和字体。[版权说明](https://github.com/legoboyvdlp/A320-family/blob/5f03ec47266e223f613dc52fca0d6731f8266948/README.copyright.md)指定 GPL 第 2 版 | 未见按本项目 GPL-3.0-only 发布相关资产的许可，不转档或分发 |
| [FlyByWire aircraft](https://github.com/flybywiresim/aircraft/blob/master/README.md#license) | 代码 GPLv3，原创三维资产另标 [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)，部分分发内容另受微软规则约束 | 机型实现和资产条件不同，不采用 |
| [Barlow Condensed](https://github.com/google/fonts/blob/main/ofl/barlowcondensed/OFL.txt) 与 [Roboto Mono](https://github.com/google/fonts/blob/main/ofl/robotomono/OFL.txt) | 两者均标 SIL OFL 1.1。若捆绑字体，保留各自版权和许可，另查改名条件 | 仅候选近似字形。索引沿用系统字体，不捆绑字体文件 |

**建模决策**　用 Blender 自建驾驶位可见结构。屏面、边键、指示窗、旋钮轴、护盖和盖下开关分别建模。按左座全景和局部近景检查遮挡、文字、独立运动与点击边界。分区示意不作为三维尺寸依据。

**几何参考**　[VIER IM POTT 的模拟硬件图](https://vier-im-pott.com/en/component/sppagebuilder/page/31)仅用于比较比例。分别对照[眼点](https://de2y7ybiap967.cloudfront.net/images/downloads/VIERIMPOTT_eye_position_shell_CS_and_FO.pdf#page=1)、[正板](https://vier-im-pott.com/images/downloads/VIERIMPOTT_dimensions_mip.pdf#page=1)、[顶板外廓](https://de2y7ybiap967.cloudfront.net/images/downloads/VIERIMPOTT_dimensions_outer_overhead.pdf#page=1)、[中央台](https://de2y7ybiap967.cloudfront.net/images/downloads/VIERIMPOTT_dimensions_pedestal.pdf#page=1)和[面板开口](https://de2y7ybiap967.cloudfront.net/images/downloads/VIERIMPOTT_dimensions_pedestal_panels.pdf#page=1)。不复用图纸、字形或纹理，不将家用硬件尺寸当作真机或游戏精确测量。

## 三维座舱

项目按 GPL-3.0-only 自建 [Blender 源文件](cockpit.blend)和[独立 GLB](../../public/a320/cockpit.glb)。在项目根目录运行 `blender --background --factory-startup --python-exit-code 1 --python art/a320/build.py` 重新生成两者。脚本沿用本项目 C172 的几何和自绘工业字笔画。贴图由脚本生成并打包，网页使用项目已有的 Poly Haven [Derelict Airfield 01](https://polyhaven.com/a/derelict_airfield_01) 环境贴图（Alexander Scholten，[CC0](https://polyhaven.com/license)）。按钮触点声由浏览器合成，不使用游戏录音。

脚本以毫米建模，导出为米。横向原点在机身中线，机长眼点为 (−600, 0, 0)，向右为 +X，向上为 +Y，向前为 −Z。顶板以电气区中心为原点，沿 X 轴上仰 63°。电瓶、外电按键使用独立轴心，灯窗随键帽运动。点读屏面和操纵按钮均按三维遮挡取最近实体。中央台前段宽 542 mm，中央列约 218 mm，前段使用斜面，后段收窄并转平。色彩、角度、灯光、声音和分件深度为原创近似，仅供模拟学习。

- [几何与铭牌](geometry.py)自绘字形、接触阴影和面板细纹。[舱内遮挡](occlusion.py)沿用本项目 C172 烘焙方式，按安装姿态合并静件，保留独立法线和阴影贴图。中央台键帽和侧杆用顶点颜色表现侧面明暗。GLB 含 1091 个网格、668980 个三角面和 9 张内嵌图像。
- 显示面和机械轴各用独立节点。网页按每块屏幕的亮灭调整玻璃反光，按环境光照调整屏幕亮度。顶板、FCU 和中央台的刻字分区背光，OFF、FAULT、AVAIL 等灯窗由各自的信号控制。
- [顶板](overhead.py)、[主板](front.py)、[遮光罩](glareshield.py)、[中央台](pedestal.py)、[推力与配平](quadrant.py)、[后段](aft.py)、[侧台](sides.py)、[机载平板](tablet.py)、[内饰](cabin.py)和[座椅](seats.py)按上表布局与公开模拟硬件比例自建。舱门、后隔框、滑轨、座椅和副驾驶侧台按驾驶位可见范围近似，未核实的操作只供辨认。
- 对照手册 [MCDU，PDF 30（印刷 29）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=30)、[推力手柄，37（36）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=37)、[无线电，39（38）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=39)、[应答机，41（40）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=41)与[发动机面板，70（69）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=70)。只核对位置、相邻件和示例用途，不把静态仪表示例当作系统逻辑、实机数据或同构建游戏证据。
- [遮光罩](glareshield.py)的 ALT 步进环和指针单独建模，两侧 FD 灯窗随键帽下压。旋钮与三条灯窗对照 [FCU，PDF 33（印刷 32）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=33)和 [EFIS，38（37）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=38)。[机长屏示意](../../src/airliners/a320/modesDisplay.ts)按 [FMA 五列，17（16）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=17)和 [指引参考，34（33）](https://flightsimulator.azureedge.net/wp-content/uploads/2024/05/A320-MSFS-Manual.pdf#page=34)自行绘制，使用系统等宽字体，未引入手册图像或第三方字库。
