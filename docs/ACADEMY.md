# 左座课堂实用专题

从「课程中心」打开，或点伴学页上方的放大镜。适用于 MSFS 2024 默认 Cessna 172 Skyhawk (G1000) 的模拟学习。示例来自学院自建座舱，与具体游戏版本、插件和设备设置可能有差异。请在游戏里核对，不用于真实飞行。

## 控件图鉴

收藏 `/companion/#atlas`。34 组设备沿用手册的图号，另有 60 个细项。编号 A 开头的条目是补充设备。选装件会标明本机是否安装。

| 想找什么 | 先看哪里 |
|---|---|
| 红色那个 | 面板上和油门并排的是混合比，中央台下方靠近选油器的是燃油切断阀 |
| 电瓶 | 主电源右半片标着 BAT，正上方还有备用电池 STBY BATT |
| 油压 | 滑油压力看 OIL PRES，预注时观察的燃油流量看 FFLOW |

点击结果查看位置和作用。启动相关控件配有定位图和反馈，可以从局部看回周边。金框可能同时圈住一对开关，请按文字分辨左右。图中数值只对应示例时刻。其他条目沿用学院座舱索引，部分按钮仅供辨认。

从详细步骤进入时，点「回到伴学」会保留原来的阅读位置。查图不会操作飞机或核对步骤。「在三维座舱定位」会在新窗口加载电脑端的通电自由练习。伴学页准备好离线内容后可断网查图，三维座舱与学院其他页面仍需在线访问。

位置依据 [Cessna 172S NAV III，GFC 700 AFCS，第 7 节图 7-2](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=228)。编号与面板布局按该版核对，启动观察依据见[伴学资料](COMPANION.md)。

## G1000 读屏

收藏 `/companion/#g1000`。每次只练一个判断，答完可以「再试一次」或「换一题」。专题使用定格示意，练习结果只在当前页面显示，不改写游戏、带练、独立考核或伴学核对记录。

1. **发动机仪表**。先找显示发动机信息的那块屏幕。启动时通常看左侧主屏 PFD，正常双屏布局下看右侧多功能显示器 MFD。沿屏幕左边从上往下找转速 RPM、燃油流量 FFLOW 和滑油压力 OIL PRES。有效的零有读数，黑屏或某一表上的红叉无法提供那项数值。[172S NAV III，发动机仪表位置](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=244)及 [Garmin 第 3 节，图 3-2 左列](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=119)
2. **COM1 换频**。先读右上角 COM1 这一行。现用频率在左，待用在右。绿色提示选作发话的电台，不能只按颜色判断哪一列是现用。先预测短按换频键会把哪一个数换到左边，再看交换结果。频率仅为例题，网页不收发通信。[Garmin 第 4.2 节](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=141)
3. **航向与高度**。试调青色的 HDG 航向游标和 ALT 预选高度。罗盘正上方的当前航向、高度带中间的指示高度在定格图中保持不变。练习不模拟自动驾驶跟随或实际飞行。[Garmin 高度带](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=71)和[航向指示](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=81)

仪表参考 Garmin《G1000 NXi Pilot’s Guide for the Cessna NAV III》190-02177-03 Rev. A，适用于该手册标注的 2501.11 及后续系统软件。图示简化了其他信息，未按画面位置给具体游戏版本评分。

## 系统实验

用一处变化检验自己的判断。先看初始条件，预测仪表会怎样变，再核对图中的路径，选出可能的解释和下一条需要的证据。答完切换「变化前」和「变化后」对照，也可以重试或换题。双屏题还可展开「查看供电路径图」，对照电压和电流。实验只在当前页面运行，离开即重置，不会操作游戏或网页座舱。

### 双屏供电

打开 `/companion/#systems`。主飞行显示器 PFD 有来自必要母线的供电路径。多功能显示器 MFD 使用第二路航电供电。看到左屏亮，不能由此判断右屏是否已经获得电力、完成自检或能显示有效数据。实验只画出本题相关的路径，省略其他支路和具体故障。

依据 [Cessna 172S NAV III 第 7 节，图 7-7 的第 2 张](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=263)和[备用电池开关说明](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=266)。

### 供油与点火

打开 `/companion/#systems/engine`。起动机带转时就会有转速，预注后的短暂点火也可能让读数升高。松开钥匙后，继续查看转速能否维持，并结合燃油流量和控件位置判断。单凭一次转速回落无法确认具体原因。实验只对照几种已知条件，不提供真实故障处置。

依据 [Cessna 172S 点火与起动系统](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=250)、[燃油分配路径](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=253)和[冷机电池启动示例](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=130)。示例读数与变化节奏来自学院的简化模型。

## 滑行识图

进入 `/companion/#taxi`。两张图均为虚构的美国机场，机头朝图上方。字母、编号和行进方向只适用于各自的练习图。

1. 在停机位先读图。黑底黄字标明当前滑行道，黄底黑字配箭头指出通往另一条滑行道的方向。试着用自己的话说出「我在哪，往哪看」。
2. 回到 MSFS 2024，只观察游戏里实际出现的标识。连续滑行时收起网页，无需确认、打卡或计时。请勿照搬示例路线，也不能凭一个箭头或跑道号码判断可以越线。
3. 在游戏里停稳后再回到网页。换一张图，重新找方向和判断依据。从滑行道朝跑道看，等待标线近侧有两条实线，远侧有两条虚线，旁边的红底白字牌标出相关跑道。

标识依据 [FAA AIM 第 2 章第 3 节](https://www.faa.gov/air_traffic/publications/aim_html/chap2_section_3.html) 的 2-3-5、2-3-8 至 2-3-10。本课只练习识图，不提供真实机场路线或通行许可。
