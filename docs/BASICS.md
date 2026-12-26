# 航空基础课资料索引

十课面向《微软模拟飞行 2024》初学者，仅供桌面模拟学习。课内的方向、读数和英文通话用于理解概念，不能作为实际飞行依据。核对日期为 2026 年 12 月 23 日。

## 怎样读示意

- **看舵面**。先从机尾朝前看，这时屏幕左右与飞行员左右相同。向右转驾驶盘，右副翼上、左副翼下。再看襟翼，两侧一起下偏。舵面位置可以在地面观察，机身的滚转、俯仰和偏航需要气流作用。
- **看迎角**。在侧视图中让翼弦保持水平。若飞机相对空气水平前进，迎角为零。若改为向前下方倾斜 5° 飞行，迎角就变成 5°。这个例子只说明几何关系。失速取决于临界迎角，示意里的角度和箭头长度不能当作 C172 的性能数据。
- **看仪表**。座舱中可调的航向标记、预选高度和气压设定与实际飞行读数分开。网页固定在地面。转动 BARO 改变主屏指示高度，备用高度表独立设压，调整预选值不改变指示高度。在[发动机与油量](ACADEMY.md#发动机与油量)固定运转样例中，OIL TEMP 显示滑油温度，FUEL QTY 分别显示左右箱油量。横线表示没有读数。

## 版本和页码

- [Cessna 172S NAV III 信息手册](https://news.wayman.edu/files/C172S-G1000-POH.pdf#page=6)采用 GFC 700 配置，文号 172SIMBUS-00，依据 2007 年 12 月 20 日的 172SPHBUS-00 初版。Wayman 托管的副本共 353 页，链接按 PDF 阅读器页码定位，表格按页脚标注。仅核对结构、系统关系及仪表布局。
- 美国联邦航空管理局（FAA）的[飞行员航空知识手册](https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/phak)简称 PHAK，版本 FAA-H-8083-25C。下表引用分章 PDF 的印刷页码。
- FAA [航空资料手册](https://www.faa.gov/air_traffic/publications/atpubs/aim_html/index.html)简称 AIM，查阅时网页标为 2026 年 7 月 9 日生效的 Change 3。机场、报文与通话以美国示例为主，其他地区的标识、单位和程序可能不同。

## 十课出处

| 主题 | 阅读位置 | 核对内容与适用范围 |
|---|---|---|
| 飞机结构 | 172S [图 1-1](https://news.wayman.edu/files/C172S-G1000-POH.pdf#page=12)、[7-5 至 7-6](https://news.wayman.edu/files/C172S-G1000-POH.pdf#page=208)、[7-21 至 7-23](https://news.wayman.edu/files/C172S-G1000-POH.pdf#page=224)，PHAK [3-3 至 3-7](https://www.faa.gov/sites/faa.gov/files/05_phak_ch3_0.pdf#page=3) | 对照三视图找机翼后缘、翼撑与尾翼。前轮可转向，两个主轮各有刹车。 |
| 飞行原理 | PHAK [5-1 至 5-5](https://www.faa.gov/sites/faa.gov/files/07_phak_ch5_0.pdf)、[5-25 至 5-26](https://www.faa.gov/sites/faa.gov/files/07_phak_ch5_0.pdf#page=25)和[术语表中的迎角](https://www.faa.gov/sites/faa.gov/files/21_phak_glossary.pdf#page=3)、[相对气流](https://www.faa.gov/sites/faa.gov/files/21_phak_glossary.pdf#page=25)，NASA Glenn [巡航中的力平衡](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/airplane-cruise-balanced-forces/) | 两对力分别相等的示例假定推力水平、机翼水平、匀速直线平飞。超过临界迎角后，升力下降，仍可能有部分升力。 |
| 操纵系统 | PHAK [6-3、6-5、6-8 至 6-9](https://www.faa.gov/sites/faa.gov/files/08_phak_ch6.pdf#page=3)，172S [图 7-1](https://news.wayman.edu/files/C172S-G1000-POH.pdf#page=211)、[图 7-3](https://news.wayman.edu/files/C172S-G1000-POH.pdf#page=225) | 看副翼、升降舵和方向舵的偏转与主要运动方向。真实飞机还会出现交叉影响，例如副翼偏转也会带来偏航。 |
| 飞行仪表 | 172S [7-16 至 7-20](https://news.wayman.edu/files/C172S-G1000-POH.pdf#page=219)，PHAK [8-3 至 8-9](https://www.faa.gov/sites/faa.gov/files/10_phak_ch8.pdf#page=3) | 在 G1000 主屏上找五项指示。KIAS 是以节计量的指示空速，速度带下的 TAS 是真空速，GS 是地速。座舱静止场景的 0 KT 是教学示意，不代表游戏低速时的实际显示格式。 |
| 发动机 | PHAK [7-1 至 7-4、7-16、7-20 至 7-22](https://www.faa.gov/sites/faa.gov/files/09_phak_ch7.pdf)，172S [7-29 至 7-33](https://news.wayman.edu/files/C172S-G1000-POH.pdf#page=232)、[7-39](https://news.wayman.edu/files/C172S-G1000-POH.pdf#page=242) 和[图 7-6](https://news.wayman.edu/files/C172S-G1000-POH.pdf#page=245) | 172S 使用活塞发动机和螺旋桨。涡扇仅用来比较推力来源。燃油按流量和存量区分，滑油按压力和温度区分。 |
| 航空电气 | 172S [7-47 至 7-54、图 7-7](https://news.wayman.edu/files/C172S-G1000-POH.pdf#page=250)，PHAK [7-30 至 7-31](https://www.faa.gov/sites/faa.gov/files/09_phak_ch7.pdf#page=30) | 按此配置区分主电池、交流发电机、两路航电汇流条与必要母线。电流正负号按本机的电池电流表解读。 |
| 航空单位 | PHAK [术语表 KIAS、Knot、Mach number、NM](https://www.faa.gov/sites/faa.gov/files/21_phak_glossary.pdf#page=17)、[5-45](https://www.faa.gov/sites/faa.gov/files/07_phak_ch5_0.pdf#page=45)、[8-5 至 8-6](https://www.faa.gov/sites/faa.gov/files/10_phak_ch8.pdf#page=5)，FAA 管制术语表 [QNH](https://www.faa.gov/air_traffic/publications/atpubs/pcg_html/glossary-q.html#QNH)，美国国家标准与技术研究院（NIST）[第 5.2 节表 9](https://www.nist.gov/pml/special-publication-811/nist-guide-si-chapter-5-units-outside-si)和[长度换算表](https://www.nist.gov/pml/us-surveyfoot/revised-unit-conversion-factors) | 1 节等于每小时 1 海里，1 海里等于 1852 米。长度取国际英尺，每英尺 0.3048 米。马赫数以当地声速为基准。 |
| 机场标识 | FAA [AC 150/5340-1M Change 1 跑道编号](https://www.faa.gov/documentLibrary/media/Advisory_Circular/150-5340-1M-Chg-1-Airport-Markings.pdf#page=41)，AIM [2-3-2 至 2-3-5](https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap2_section_3.html#2-3-2)、[2-3-8 至 2-3-10](https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap2_section_3.html#2-3-8)、[2-1-4](https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap2_section_1.html#2-1-4)、[2-1-10](https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap2_section_1.html#2-1-10)，FAA 管制术语表 [APRON](https://www.faa.gov/air_traffic/publications/atpubs/pcg_html/glossary-a.html#APRON) | 跑道号按进近方向辨认。边灯和中线灯用途不同，课中白、黄、蓝三种颜色说的都是边灯。 |
| 航空气象 | AIM [7-1-28 至 7-1-29](https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap7_section_1.html#7-1-28)，FAA 管制术语表 [CROSSWIND COMPONENT](https://www.faa.gov/air_traffic/publications/atpubs/pcg_html/glossary-c.html#CROSSWIND_COMPONENT) | 课内是独立的报文片段。美国 METAR 用真北报告风向，能见度用法定英里，云底相对地面并以百英尺计。A 和 Q 分别标示英寸汞柱和百帕。 |
| 航空通话 | AIM [4-2-3 至 4-2-8](https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap4_section_2.html#4-2-3)、[拼读表 4-2-7](https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap4_section_2.html#4-2-7)、[4-3-18](https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap4_section_3.html#4-3-18)，PHAK 术语表 [IFR](https://www.faa.gov/sites/faa.gov/files/21_phak_glossary.pdf#page=16) 和 [VFR](https://www.faa.gov/sites/faa.gov/files/21_phak_glossary.pdf#page=33)，FAA 管制术语表 [ROGER](https://www.faa.gov/air_traffic/publications/atpubs/pcg_html/glossary-r.html#ROGER) 和 [WILCO](https://www.faa.gov/air_traffic/publications/atpubs/pcg_html/glossary-w.html#WILCO) | 练习听辨呼号、地面管制和塔台、字母拼读、等待指令及答复。示例省略了完整通话和复诵流程。 |

资料仅链接引用。课程中的数字例题、运动示意和航空术语不用于推断特定 MSFS 2024 版本的机型参数、告警条件或操作时序。
