# 左座课堂实用专题

从「课程中心」打开，或点伴学页上方的放大镜。适用于 MSFS 2024 默认 Cessna 172 Skyhawk (G1000) 的模拟学习。示例来自学院自建座舱，与具体游戏版本、插件和设备设置可能有差异。请在游戏里核对，不用于真实飞行。

## 控件图鉴

收藏 `/companion/#atlas`。34 组设备沿用手册的图号，另有 83 个细项。编号 A 开头的条目是补充设备。「三维课堂」标明网页可练的动作范围。选装未装的设备没有定位链接。

| 想找什么 | 先看哪里 |
|---|---|
| 红色那个 | 面板上和油门并排的是混合比，中央台下方靠近选油器的是燃油切断阀 |
| 黑油门 | 沿红色混合比手柄向左找，黑色的油门标为 THROTTLE |
| BOTH | 在两座之间的选油器上表示左右油箱，在面板左下的点火钥匙旁表示两套磁电机 |
| ARM | 在红色 MASTER 上方找备用电池开关 STBY BATT，ARM 是其中一个档位 |
| 电瓶 | 主电源右半片标着 BAT，正上方还有备用电池 STBY BATT |
| PUSH 1–2 | 屏框右上侧的 COM 小旋钮按下选台，紧上方双箭头交换频率 |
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

仪表参考 Garmin《G1000 NXi Pilot’s Guide for the Cessna NAV III》190-02177-03 Rev. A，适用于该手册标注的 2501.11 及后续系统软件。图示简化了其他信息，未按画面位置给具体游戏版本评分。

## 通信电台

读屏后可直接进 `/#/cockpit`，点「无线电带练」。两屏共用一组电台。右上角 COM1 在上，COM2 在下。每行左边是现用，右边是待用。青框与双箭头指向调谐行，现用频率的绿色表示发话台。本段发话台固定为 COM1。

1. **单台换回**。找到右屏框上方 VOL 下的双箭头，短按一次，COM1 的 121.700 应到左边，原来的 118.300 到右边。再短按一次，依次点选上排现用、待用数字。
2. **双台调谐**。点右侧 COM 小旋钮中心 PUSH 1–2，青框移到第二行。拖旋钮左缘的外圈向上一格，119.800 变为 120.800。再拖内圈向上一格到 120.825。此时左栏仍是 123.450。短按双箭头，再点下排现用 120.825 和待用 123.450。两屏都可核对。
3. **换组练习**。点「换组初值」后，COM1 为 124.850 和 120.600，COM2 待用为 121.850。关闭提示，试着向下调。键盘可在「通信与导航」用 Tab 选按钮，按空格或 Enter 操作。核对时聚焦左座视区，用方向键和 Shift 微调准星，按 Enter 选数字。

如果调错第一台，先看青框在哪一行。选回 COM1，恢复现用和待用值，再调第二台。COM2 出现红叉时，核对 BAT 和 BUS 2，等右屏自检结束再读。断电时保留频率，之前取到的读数作废。点「找位置」只移动视角并标记实物，点「回正」可退回全景。

参考 Garmin《G1000 NXi Pilot’s Guide for the Cessna NAV III》190-02177-03 Rev. A 的[屏框控件](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=25)、[通信系统](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=137)和[调谐与换频，第 141–144 页](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=141)，供电见[双屏供电](#双屏供电)。课堂固定 25 kHz，在 118.000 至 136.975 MHz 内分别循环调整整数和小数。起始频率、断电保留、鼠标步长和自检时间均为课堂设置，未对照同构建 MSFS 2024 评分。只练短按，不模拟应急发射，不收发无线电。

## 系统实验

用一处变化检验自己的判断。先看初始条件，预测仪表会怎样变，再核对图中的路径，选出可能的解释和下一条需要的证据。答完切换「变化前」和「变化后」对照，也可以重试或换题。双屏题还可展开「查看供电路径图」，对照电压和电流。实验只在当前页面运行，离开即重置，不会操作游戏或网页座舱。

### 双屏供电

打开 `/companion/#systems`。主飞行显示器 PFD 有来自必要母线的供电路径。多功能显示器 MFD 使用第二路航电供电。看到左屏亮，不能由此判断右屏是否已经获得电力、完成自检或能显示有效数据。实验只画出本题相关的路径，省略其他支路和具体故障。

在三维座舱里，断开航电 BUS 1 会切断前部和主屏冷却风扇的供电。PFD、大气数据与姿态航向系统、NAV 1 和发动机数据仍可通过必要母线供电。COM 1 和备用表照明也走必要母线。BUS 2 供应 MFD、第二组电台、应答机、音频面板等。这里只演示电路与显示，无风扇声音、装机检测或故障诊断。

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
