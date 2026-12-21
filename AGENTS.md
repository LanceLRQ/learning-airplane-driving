# learning-airplane-driving

面向零基础 MSFS 2024 玩家的独立网页版 3D 座舱学习模拟器。

## 约定

- 首架教学机为默认 Cessna 172 Skyhawk (G1000)。座舱保留英文铭牌，用简体中文讲解位置、功能和操作反馈。只用于模拟学习。
- 桌面网页面向 Windows 和 macOS，使用 TypeScript、Vite、React、Three.js、React Three Fiber、Drei 和 XState。首版独立运行，进度保存在浏览器。
- 机型决定系统行为，教练读取状态和操作记录。提示和教学进度不能修改飞机状态。把机型专属规则留在对应机型中。
- 对照相同游戏版本、开发者和航电配置核实评分条件。记录资料来源、版本与适用范围。对未核实的差异不扣分。
- 先检查公开模型的许可、结构和近景精度，不合格的部件用 Blender 自建。项目采用 GPL-3.0-only，第三方资产逐项记录来源和使用条件。
- 未获授权不提交或推送。进度看板只同步根目录的 `README.md`。

## 完成标准

安装依赖用 `npm ci`。依次运行 `npm test`、`npm run check:model`、`npm run build` 和 `npm run e2e`。浏览器用例使用本机 Chrome 和 15861 端口。涉及图形或模型变更时，按 README 的方法复测日夜画面与帧间隔，分开记录窗口和实际绘制缓冲区尺寸。

## 文档

- 公开文档放在 `docs/`。
- 过程文档（research、discussion、specs、plans、audit、reference、ui）放在 `docs/_internal/<category>/`。该目录已被 git 忽略：其中的文件和内容不进入提交、拉取请求和公开文件。
- 索引是 `docs/_internal/README.md`。创建或查找过程文档之前先读它，新文件在其中登记。
- 工作流类 skill 产出的规格和计划放到 `docs/_internal/specs/` 和 `docs/_internal/plans/`，不论该 skill 默认写到哪里。
- 本机备注（当前阶段、硬约束、本机路径）在 `docs/_internal/LOCAL.md`。该文件存在时，开工前先读它。

## 语言

始终使用简体中文回复和编写文档。保留代码标识、路径、命令、英文铭牌和许可证原文。
