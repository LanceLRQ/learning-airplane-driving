import type { SourceCheck } from './sourceChecks'

const variants={
  c172:'默认轮式 C172 G1000',
  a320:'默认 iniBuilds A320neo',
  '737':'默认客运型 737 MAX 8'
}

export function sourceChecklistText(item:SourceCheck) {
  return `MSFS 2024 模拟学习核对单 · ${variants[item.aircraft]} · ${item.title}
游戏核对状态：未实测
仅供模拟学习。本机填写，不上传、不计分，不改变原卷或伴学进度。

课堂起点
${item.lesson}
网页已验证：${item.verified}
教学简化：${item.scope}

同版本游戏尚待核实
${item.pending.map((question,i)=>'[ ] '+(i+1)+'. '+question).join('\n')}

资料原文
${item.sources.map(([kind,label,url])=>kind+' · '+label+'\n'+url).join('\n\n')}

本局记录
仅在获准的游戏情景中按本局清单观察，一次只改变一个条件。缺失字段写明原因，不同构建和配置分开记录。未获授权使用影像时，只记文字与证据缺口。

适用对象
观察日期：
平台：
渠道：
完整游戏构建号：
开发者：
机型与变体：
机型包版本：
航电版本：

条件
允许的操作范围：
停机位或固定状态：
冷暖状态：
供电：
地勤：
环境条件：
插件及其影响：
交互模式：
输入设备与绑定：
辅助项目与自动代填：

对照目标
网页提交：
课程与起点：
英文控件标识：
预期可见结果：
资料标题及版本：
页码或章节：
本次待核问题：

观察过程
动作前画面：
执行的输入：
即时反馈：
稳定后反馈：
恢复或重开方式：
实际所见：
推断：
不确定因素：

证据
本机记录位置与时刻：
证据使用授权：
同起点能否复现：
复查起点与差异：
证据缺口：

处置
影响范围（找件、输入、状态、读数、教学顺序、原卷）：
已验证范围与结论：
需要再查的条件：
`
}
