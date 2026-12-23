# 游戏伴学 · C172 G1000 冷舱启动

本页适用于《微软模拟飞行 2024》默认 **Cessna 172 Skyhawk (G1000)**。选自由飞行、普通停机位、常温、低海拔、冷发动机、电池启动。练习止于启动后读表。传统仪表版、第三方改装机、热机、高原和故障场景需要其他流程。仅供游戏学习，不用作真实飞机操作依据。

## 第一次跟练

在副屏浏览器打开同一站点的 `/companion/`。机型、起点、绕机物品和设备绑定都从第一段开始讲。若上次停在中途，先对照游戏现状。想从头来，打开顶部核对进度，点「重新开始」。

| 段落 | 详细步骤 | 自己检查什么 |
|---|---:|---|
| 01 冷舱 | 18 | 选对双屏版，机头无遮挡，飞机静止。分清地板的小红钮和面板上的大红杆 |
| 02 通电 | 9 | 区分黑屏、自检和有效的零转速。认出主母线与必要母线、备用电池电流 |
| 03 启动 | 10 | 先安排好钥匙和红杆的输入，再读完整段。回到游戏做连续动作，当场看转速和滑油压力 |
| 04 判读 | 3 | 回想松开钥匙后的持续转速和压力指针。别把起动机带转当成启动成功 |
| 05 供电 | 7 | 对照电压、电流和低压告警。接通双屏后，在右屏找回发动机仪表 |

点「展开详细步骤」查看每项的动作、位置、原理和反馈。图上的金框标出目标。看不清铭牌时点缩略图，切换「局部特写」和「周围位置」。找前面板开关时还可选「驾驶位全景」。这张全景隐藏了驾驶盘，专门用来找位置，判断开关档位请看对应步骤的特写和文字。

在冷舱和启动两段可展开「键鼠怎么操作？」。先在游戏设置里确认自己使用的设备。鼠标按住钥匙时如果无法同时拖动混合比手柄，先给其中一项安排键盘或外设输入，再开始。启动段的短版把连续动作放在同一屏。读数异常、无法判断或机型不同，先停下练习。

## 核对、求助与补练

不记得控件叫什么时，点页面顶部或步骤栏的放大镜，试着搜「红色那个」。在[控件图鉴](ACADEMY.md#控件图鉴)里对照两处红色手柄，再点「回到伴学」继续原来的步骤。

如果是屏幕上还有红叉、看不清滑油压力或双屏后找不到转速，求助页可以直接打开 [G1000 读屏](ACADEMY.md#g1000-读屏)。回到原来的求助页后再决定是否记录疑问。


- 每段只需核对一次。切段、放大、朗读和查看提示都不会自动完成。点顶部进度可以查看各段、撤销本段标记或提前查看小结。
- 点「我卡住了」选择最接近的现象。例如松开钥匙后转速回零，选择这项即可查看原因和下一步。点「记到小结」仍留在本段，解决后可正常核对。
- 每段保留一条具体疑问。小结先推荐有疑问的段，再推荐留待回看和未核对的段。可回学院看对应的课，也可直接补这一段。五段全核对只代表自己检查过，网页不会读取游戏、打分或解锁课堂。
- 当前段、图、核对标记、疑问和夜读设置只存在当前浏览器、当前站点。关闭重开会回到上次的段或小结。浏览器拒绝保存时仍能完成当次练习。「重新开始」只重置本轮伴学，保留夜读和原有课堂记录。

## 在另一台设备上看

点击右上角「伴学工具」。如果当前网址可从副屏访问，可扫码或复制链接。链接只含站点、任务路径和段号，例如 `/companion/#3` 打开启动段，不会携带操作记录。在另一台设备打开后，进度各自保存。电脑上的 `localhost` 和回环地址只在这台电脑上有效，不生成扫码入口。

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

资料核对日期为 2026 年 12 月 23 日。以下资料分别用于核对机型、动作顺序和仪表含义。尚未逐项实测某个 MSFS 2024 构建。绑定、交互提示、告警时序、显示布局和选装设备以自己的游戏为准。

| 范围 | 依据和差异 |
|---|---|
| 选机与输入 | [微软机型表](https://flightsimulator.zendesk.com/hc/en-us/articles/12702272798364-Microsoft-Flight-Simulator-2024-FAQ)分列 G1000 版和传统版。[控制设置](https://flightsimulator.zendesk.com/hc/en-us/articles/16459737949980-Controller-Settings-FAQ)说明如何按名称、按输入搜索。[Sim Update 3](https://www.flightsimulator.com/sim-update-3-msfs-2024/) 调整过鼠标自由观察绑定，所以课程保留英文名称，避免写死按键 |
| 机外与入座 | [Fly Away Simulation 的 MSFS 2024 图文说明](https://flyawaysimulation.com/ask/answers/start-cessna-172-msfs-2024/)和[玩家关于进气口保护罩的记录](https://forums.flightsimulator.com/t/cessna-172-engine-not-starting/676025/12)用于检查新手容易漏看的物品。只移除游戏当前显示且允许交互的物品 |
| 控件位置与操作顺序 | [Cessna 172S NAV III，GFC 700，手册第 4 节，印刷页 4-11 至 4-13](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=129)用于核对电池启动、预注、连续供油和启动后检查。另参见[图 7-2](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=228)和[停车刹车](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=260) |
| 备用电池测试 | [172SPHBUS-01](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=130)和[172SIMBUS-00](https://news.wayman.edu/files/C172S-G1000-POH.pdf#page=119)的测试时长有差异。伴学让玩家按当前游戏提示看灯，不以固定秒数评判 |
| 发动机与电气 | Garmin G1000 NXi Cessna NAV III，190-02177-03 Rev. A，系统软件 2501.11 及以后，参见[172S 图 3-2 与说明](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=120)和[电气读数图 3-7](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=129)。另参考[早期 G1000 NAV III 指南](https://static.garmincdn.com/pumac/G1000%3ACessnaNavIII_PilotsGuide.pdf#page=123)。软件版本与飞机配置会影响屏幕布局 |

[定位图](../public/companion/)由本项目的[自建整机和座舱](../art/c172/SOURCES.md)渲染，没有复制游戏贴图或手册图片。电压、电流、压力、流量、转速和灯光是教学示意，部分仪表如油量仍需在游戏中核对。机型课程见 [course.ts](../src/companion/course.ts)。二维码由 qrcode.react 在浏览器生成，离线缓存使用 Workbox，许可随[第三方声明](../public/companion/NOTICE.txt)一并提供。
