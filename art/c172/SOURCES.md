# 塞斯纳 172 G1000 座舱的资产、尺寸与生成

本项目采用 C172S NAV III、GFC 700、两块 G1000 和三只备用圆表的配置。机内设备、外观比例和装机差异参考下列公开资料。模型不是实机扫描件。未核实特定 MSFS 2024 构建的装机、尺寸、时序和读数，不能用于实际飞行。

## 课堂播报

[课堂天气示例](../../public/c172/classroom.mp3)的原创文本和字幕均为「课堂天气，信息 B。微风，能见度良好。」使用 [Qwen3-TTS 0.6B CustomVoice](https://huggingface.co/mlx-community/Qwen3-TTS-12Hz-0.6B-CustomVoice-8bit/tree/049ef77fe8816b536193c0c25f9a214d17921282) 预设 Serena 离线合成，经 FFmpeg 限频和压缩为 5.2 秒、24 kHz 单声道 MP3。权重页标记 Apache-2.0，仅用作制作工具。网页仅含成品 MP3，无模型、额外运行依赖或网络语音服务。

## 使用和再生成

| 路径 | 内容 |
|---|---|
| [cockpit.blend](cockpit.blend) | 可编辑网格、独立机构、材质、13 张自制贴图和 1 张 CC0 机坪环境图。含左座相机和三盏预览灯 |
| [cockpit.glb](../../public/c172/cockpit.glb) | 网页使用，glTF 2.0，173 个单材质网格、385899 个三角面和 13 张内嵌图像，无外部模型依赖 |
| [build.py](build.py) | 建模入口、前面板、双驾驶盘、旋钮、备用仪表、字形、纹理、网格组装、Blender 预览与网页导出 |
| [shell.py](shell.py) | 舱壳、舱门、窗框、后舱、行李舱、顶棚、磁罗盘、机窗外可见结构 |
| [seats.py](seats.py) | 四座、拼皮、滚边、缝线、头枕、椅轨、肩带与搭扣 |
| [console.py](console.py) | 中央台、配平、选油器、燃油切断阀、话筒与卷线、停车刹车、双座脚蹬和脚刹 |
| [occlusion.py](occlusion.py) | Cycles 离线接触阴影烘焙和材质绑定 |

打开 Blender 源文件可从左座查看冷舱。按 F12 渲染静态预览。运行网页才会点亮双屏、驱动模型并合成声音。网页自行加载 [机坪 HDR](../../public/scenery/airfield.hdr) 和灯光，GLB 不含预览相机和灯具。

在仓库根目录、安装 npm 依赖后执行。开发时使用 Blender 5.2.3 LTS 自带的 Python、NumPy、Cycles 和 glTF 导出器。入口会覆盖上述两份模型，直接改过网格的副本请另存。

```sh
blender --background --factory-startup --python-exit-code 1 --python art/c172/build.py
npm run check:model
npm test
```

静件改形后重新运行入口即可重烘。网页模型的检查包括 Khronos 验证、几何轴心、屏幕尺寸、父子关系与纹理通道。交互映射见 [parts.ts](../../src/parts.ts)，设备索引见 [guide.ts](../../src/guide.ts)。

## 资产来源与范围

制作日期为 2026-12-21，2026-12-29 细化座舱。自建的网格、材质、字形、动态仪表、虚构航图和浏览器合成音效由本项目按 [GPL-3.0-only](../../LICENSE) 分发。未提取游戏资源，未导入第三方飞机模型、航电代码、照片贴图、字体文件、录音或厂商标志。

- 双屏机框、旋钮齿纹、锁体、轴套、刻度、紧固件和螺丝十字槽以实体或自绘线条表达。英文铭牌用自制笔画生成透明遮罩 `Etching`，调光帽指示线使用 `Dial index`。无法可靠辨认的断路器额定值留空。钥匙环、包胶纹理、座椅透气孔和缝线按视觉比例补绘，钥匙环保持竖直，不模拟摆动。
- 喷漆表面的 `Case paint`、`Plate paint`、`SwitchPanel paint` 和 `LowerPanel paint` 包含固定座圈、紧固件和面板的接触阴影。压纹、细漆和包胶使用 `Emboss`、`Satin` 和 `Molded grip` 微法线。座椅的平纹皮革、透气拼片与织带分别使用 `Seat hide`、`Seat perforation` 和 `Belt weave`。
- `Cabin AO` 是 2048² 的共用灰度遮蔽图，与 13 个静件底色相乘。12 个带微法线的部件用第二套 UV，选油器底板只需一套。活动机构不烘入固定投影。网页中直射阴影和双屏共面反射实时生成。两片 G1000 玻璃共用一次反射采样，各自按视角、通电状态和调光量混合。反射分辨率随画质变化，高画质还会提高双屏仪表的绘制分辨率。
- 唯一随模型提供的外部美术资源为 Alexander Scholten 发布在 Poly Haven 的 [Derelict Airfield 01](https://polyhaven.com/a/derelict_airfield_01)。使用 [CC0](https://polyhaven.com/license) 许可的 2K HDR，原图只改文件名，打包在 Blender 预览中。网页用同一环境图生成黄昏的暖色地平线，夜间降低环境亮度。
- 只制作从座舱可见的机外参照，包括高翼下表面、翼撑、机首罩和局部背部。门锁、遮阳板和舱内装饰件保留外形。备用高度表的气压窗和双针随设定变化。备用空速表、备用姿态仪、磁罗盘和小时计使用静态示意。航电菜单只覆盖课堂所需页面，自动驾驶仅用于固定短情景。

## 尺寸如何确定

源脚本按毫米建模，Blender 与 glTF 使用米。Blender 坐标 `(x,y,z)` 导出为 `(x,z,−y)`。以下均按网页坐标，原点为左座眼点，+X 向右，+Y 向上，−Z 向前。

| 参照项 | 采用的数值 | 依据或误差来源 |
|---|---|---|
| 主屏与副屏 | 显示区均为 211 × 158 mm，中心为 (0, −100, −620) 和 (346, −100, −620) mm | 10.4 英寸、4∶3 的显示区换算为 211.328 × 158.496 mm 后取整。外框和间隔按对照照片推估 |
| 屏前玻璃 | Z 为 −619 mm，离显示面 1 mm | 为反射和画面分层。玻璃厚度未实测 |
| 舱宽 | STA 14 / 34 / 42 / 65.3 / 94 的下窗线宽 37 / 39 / 39.5 / 38 / 34 英寸，地板宽 35 / 36 / 36 / 36 / 33 英寸 | 手册图 6-6。纵向按 Z = STA × 25.4 − 1020 mm 映射，内衬与过渡曲面估计 |
| 舱体 | 中线 X 173，地板 Y −855，顶棚中部 Y 360，后隔板 Z 约 1662 mm | 按舱宽与照片校形，前排靠背与肩带给中间通道留空 |
| 驾驶盘与中央台 | 两盘轴心 X −34 和 380 mm，Y −267、Z −426 mm。台座上部宽 162 mm | 结合参考照片、前椅边界、遮挡与运动间隙估计 |
| 拉杆与脚舱 | 油门、混合比、停车刹车行程约 52 / 45 / 45 mm。选油器支点为 (173, −770, −409) mm | 位置和机械行程按部件比例估计，停车刹车按先拉后转建模 |
| 机翼 | 翼展采用 36 英尺 1 英寸 | 手册图 1-1。翼型、弦长变化与灯具外形为视觉估计 |

## 文献与实拍

以下仅用于核对设备、布局、结构和相对比例。资料版权归相应发布者所有，原件不随项目分发。公开照片反映不同年份和选装方案，不代表同一架飞机。

| 查证内容 | 参照资料 |
|---|---|
| C172S NAV III，172SPHBUS-02 | Cessna 手册由 Purdue Aviation 托管。[图 1-1](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=23)、[图 6-6](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=204)、[图 7-2 与图例](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=228)、[图 7-4 与安全带](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=238)、[门窗](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=241)、[仪表](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=244)、[电气](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=261)、[照明与通风](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=273)、[耳机插口](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=289) |
| 仪表与航电 | Garmin [Cessna NAV III 190-00498-08 Rev. A](https://static.garmin.com/pumac/190-00498-08_0A_Web.pdf#page=24) 参照印刷页 8–15、57–58、81、84–87、104、113。另参照 [显示区规格 190-02765-04](https://static.garmin.com/pumac/190-02765-04_03.pdf#page=12) 和 [NXi 按键类别](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=24)，仅借用相同部件的尺寸与类别 |
| 前面板、机身与机窗 | [Textron Skyhawk](https://cessna.txtav.com/en/piston/cessna-skyhawk)、Coyau / Wikimedia Commons [Cessna 172SP G1000 01](https://commons.wikimedia.org/wiki/File:Cessna_172SP_G1000_01.jpg)（[CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)）、[Fly Bay Area](https://www.flybayarea.com/aircraft)、[Texas Aeroplastics 门板](https://texasaeroplastics.com/products/cessna-172-skyhawk-r-s-interior-door-panel-1997-later-0519078-17-0519078-18) |
| 顶灯、座椅与后舱 | [TAM 172S 相册](https://www.tamaviacaoexecutiva.com.br/venda-de-aeronaves/aeronaves-a-pistao/172s-skyhawk)、[BAS 顶棚控制台](https://baspartsales.com/0719109-2-cessna-172s-overhead-console-assembly/)、[2011 N832KS](https://www.globalplanesearch.com/aircraft/6977642-2011-cessna-172s-nav-iii-for-sale-in-kansas)、[N422LS](https://aircraftexchange.com/jet-aircraft-for-sale/details/3481/2011-cessna-172s-skyhawk-sp)、[Generation Global 椅套](https://www.generation-global.com/products/c172-seat-upholstery-1996-sub) |
| 台座、油路、脚舱及手柄 | [AKC Aviation N6017L](https://www.akcaviation.com/inventory/u107kai9csezp1vo36q9lru690f7uz)、[Plane4You SP-VEL](https://www.plane4you.eu/en/offers/cessna-172s-skyhawk-sp-vel%2C992)、[BAS 选油器底板](https://baspartsales.com/products/0505095-10-cessna-172s-fuel-selector-placard-53-gallon)、[Controller 172S](https://www.controller.com/listing/for-sale/255069401/2019-cessna-172s-skyhawk-sp-piston-single-aircraft)、[BAS 脚蹬](https://baspartsales.com/0413578-1-0411307-0-cessna-172s-rudder-pedal-with-bar-lh-or-rh/) |

## 公开模型筛选

2026-12-21 按公开说明筛选候选。下表各项均未取得源资产，未修改或用于建模尺度，未进入交付文件。

| 部件 | 作者与原始网址 | 许可与未采用原因 |
|---|---|---|
| 172SP 舱壳 | NLM [Free Cessna 172SP](https://sketchfab.com/3d-models/free-cessna-172sp-be55bf96a63b41fdb953b6829ff0d4bf) | 标注 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，未确认内舱近景精度、双屏版本、枢轴及附属贴图来源 |
| 172 G1000 | 孙嘉谡 [Cessna 172G1000](https://sketchfab.com/3d-models/cessna-172g1000-6007d545004b4f9f8b92a9ccea1ca6f4) | 未确认可下载及复用许可 |
| 172P 机模 | [FlightGear c172p-team](https://github.com/c172p-team/c172p) | 机型有差异，各分支与子资产许可未逐项对应 |
| G1000 面板 | [MartinRusk](https://github.com/MartinRusk/G1000) | 三维文件标注 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)，与软件许可分列 |
| G1000 面板 | [gfreundl](https://github.com/gfreundl/AVR_G1000) | 未确认 STP 文件的分发条件 |
| 面板开孔图 | [SP Laser](https://www.splaser.ca/product/cessna-172-g1000-panel-dxf) | 商业图纸，未取得分发授权 |
| 航电实现 | Microsoft [MSFS Avionics Mirror](https://github.com/microsoft/msfs-avionics-mirror/blob/main/LICENSE) | 仓库附有使用范围限制，未采用其中的代码、屏幕资源或声音 |

## C172S 整机外观

[可编辑的整机](skyhawk.blend)和[网页整机](../../public/c172/skyhawk.glb)由本项目在 Blender 5.2.3 LTS 生成。机库和机外观察窗加载这一套 22 个网格对象。外部可见的座椅、仪表板和驾驶盘使用简化几何，进入左座后使用前文的完整座舱。两者共用网页端的机坪环境光来源。模型用程序自建网格和材质，没有从游戏或第三方模型提取零件。蓝金涂装和 LS172 侧号为教学展示设计。

| 参考 | 核对范围 |
|---|---|
| [Textron Aviation · Skyhawk](https://cessna.txtav.com/en/piston/cessna-skyhawk) | 核对翼展 11.00 米、机长约 8.3 米和机高约 2.7 米。照片供轮廓和表面特征参考 |
| [Cessna 172S NAV III，GFC 700，图 1-1](https://wayman.edu/files/C172S-G1000-POH.pdf#page=12) | 三视图第 1-3、1-4 页。按标注对照 27 英尺 2 英寸的机长、11 英尺 4 英寸的平尾展长、65 英寸的前后轮轴距和桨尖回转范围 |
| [同一手册，第 7 节](https://wayman.edu/files/C172S-G1000-POH.pdf#page=211) | 图 7-1、7-3，核对驾驶盘和操纵面、襟翼位置。第 7-59、7-74 页辅助核对灯具与天线 |

[exterior.py](exterior.py) 构造机身曲面、桨叶、进气格栅、起落架、门窗、座椅、涂装、摄影棚预览和导出。[wings.py](wings.py) 构造机翼、翼撑、平尾、垂尾和各操纵面。运行下列命令会覆盖同名整机文件，手工修改前请另存。

```sh
blender --background --factory-startup --python-exit-code 1 --python art/c172/exterior.py
node scripts/check-exterior.mjs
```

建模坐标以米为单位，三元组依次为飞行员右方、从桨帽尖向机尾的距离、离地高度。GLB 的 XYZ 依次指向右方、上方、机尾。两片副翼、两片襟翼、两片升降舵、右侧配平片、方向舵和螺旋桨各有独立原点，节点的 `extras.axis` 保存单位转轴。配平片 `TrimTab` 是 `ElevatorR` 的子节点，转角相对升降舵。轮廓截面、开口、配色、翼型、灯罩和铰链均按资料估算，襟翼后移以低置转轴近似。仅用于识别与动作示意。
