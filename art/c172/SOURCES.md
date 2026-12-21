# C172 左座样件的资产与尺寸

本样件只用于模拟学习。主屏是显示测试面，右侧暗屏和备用表提供位置参照。面板外形、铭牌、断路器配置、控制行程和读数未按指定游戏构建逐项校准，不能用于实飞或评分。

## 交付物与再生成

| 文件 | 内容 |
|---|---|
| `art/c172/build.py` | 建模源码，含构件轮廓、英文单线字形和纹理生成逻辑 |
| `art/c172/left-seat.blend` | 可编辑网格、材质与 7 张内嵌贴图。每个活动件保留自己的旋转中心 |
| `public/c172/left-seat.glb` | 网页使用的 glTF 2.0 二进制文件。所有图像都在文件内，未使用 Draco |

以 Blender 5.2.3 LTS 后台进程生成。以下命令在仓库根目录运行，会覆盖上述两份模型文件。修改前先保存手工调整的副本。脚本使用 Blender 自带的 Python 和 NumPy。

```sh
blender --background --factory-startup --python-exit-code 1 --python art/c172/build.py
npm run check:model
```

## 本项目制作的资产

作者均为 learning-airplane-driving 项目，制作日期为 2026-12-21。下列各项按 [GPL-3.0-only](../../LICENSE) 分发。未导入第三方模型、照片、游戏资源、航电画面、字体文件或厂商标志。

| 部件 | 来源 | 使用范围与修改 | 尺度依据 |
|---|---|---|---|
| `Plate`、遮光罩、窗柱、左舱门和内饰 | 自建 | 根据弧顶截面和门板分层建模，烘入静态接触暗部 | 屏宽和正面照比例估计。窗柱坡度、罩深和门把位置为估计 |
| G1000 机框、软键、按钮、内外旋钮、`Screen`、`Glass` | 自建 | 旋钮齿纹与内框斜面为实体，右侧暗屏沿用自建机框 | 10.4 英寸、4∶3 为显示区标尺，外框由正面照另估 |
| `Alt`、`Bat`、备用电源、航电开关、灯光、电泵、点火锁及四个调光旋钮 | 自建 | 分离活动网格，建立转轴、槽口、座圈和防滑筋。断路器无法辨认的额定值留空 | 按图 7-2 确定分组，用照片推估间距及行程 |
| `Yoke`、轮轴、握把、按键和中心盖 | 自建 | 多截面弯臂、拇指按键和背面扳机。中心盖图案为自绘几何线条 | 轮轴按参照机位置估计，握把恢复到近似中立姿态。前伸量按眼点遮挡调校 |
| `Screw`、紧固盖、面板接缝 | 自建 | 立体金属帽、十字槽与垫片 | 参照开关宽度估计 |
| 窄音频板、备用圆表、下沿手柄与脚舱边界 | 自建 | 静态几何与刻度，供判断方位和遮挡 | 以相邻面板比例估计 |
| `Legend`、驾驶盘文字、旋钮指示线 | 自建 | 自绘笔画栅格化为透明遮罩 `Etching`，`Dial index` 用于调光旋钮。未引用第三方字体 | 以相邻键帽宽度和可读性决定字高 |
| 漆面、皮革、塑料和金属材质 | 自建 | `Case paint`、`Plate paint`、`SwitchPanel paint` 三张底色图与 `Emboss`、`Satin` 两张微法线图。金属度与粗糙度按材质分别设置 | 纹理颗粒、反光强度与磨砂程度按视觉效果估计 |

## 空间约定

尺寸计算使用毫米，源文件和导出物使用米。Blender 坐标 `(x, y, z)` 导出为 `(x, z, −y)`。网页左座眼点为原点，右方为 +X，上方为 +Y，前方为 −Z。

- 10.4 英寸对角线为 264.16 毫米。按 4∶3 分配后为 211.328 × 158.496 毫米，样件取 211 × 158 毫米。机框正面约 290 × 187 毫米，另有周边垫圈。
- 屏幕中心在 `(0, −0.100, −0.620)`，法线指向 +Z。玻璃正面在 Z = −0.619，间隔 1 毫米。贴图左上角为 glTF UV `(0, 0)`。
- `Alt` 和 `Bat` 的枢轴分别为 `(−0.218, −0.180, −0.616)`、`(−0.209, −0.180, −0.616)`，关位本地 X 旋转为零，开位试取 −0.30 弧度。两半片分别拾取。
- `Dim` 的枢轴在 `(−0.215, −0.239, −0.611)`，沿本地 Z 旋转。驾驶盘及附属件以 `Yoke` 为根，轴线通过 `(−0.034, −0.267, −0.426)`。

## 外观和尺寸参考

以下均为 2026-12-21 核对的资料。只用作型号、尺寸与布局参考，没有把图页或照片转换为贴图，也没有修改、打包或再分发原件。

| 部件 | 作者与原始网址 | 许可或使用限制 | 适用范围 |
|---|---|---|---|
| 显示区 | Garmin [190-02765-04 修订 3，§2.1.1](https://static.garmin.com/pumac/190-02765-04_03.pdf#page=12) | 厂商资料，仅引用尺寸 | GDU 1054B / 1050，10.4 英寸、1024 × 768 |
| 航电外框控件 | Garmin [190-02177-03 修订 A](https://static.garmin.com/pumac/190-02177-03_a.pdf#page=24) | 厂商资料，仅作参考 | 核对内外旋钮、功能键和软键类别 |
| 开关排与驾驶盘 | Cessna [172S NAV III，图 7-2，Purdue Aviation 托管](https://www.purdueaviationllc.com/storage/app/media/Forms/172S%20POH%20and%20AFM.compressed.pdf#page=228) | 厂商资料，仅作参考 | 01、02、04、32、33、34 分组和相邻设备。不同装机的自动驾驶与备用表会有差别 |
| 外观比例 | Coyau / Wikimedia Commons [Cessna 172SP G1000 01](https://commons.wikimedia.org/wiki/File:Cessna_172SP_G1000_01.jpg) | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | 以前方实拍估算面板间距和相对尺寸。驾驶盘角度、装机和标识有差异 |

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
