import { Crosshair } from 'lucide-react'
import type { GroundRound, GroundStep } from './ground'
import { readings, type Panel } from './panel'
import { PowerDiagram } from './PowerDiagram'

type Props={round:GroundRound;p:Panel;step?:GroundStep;locate:()=>void}
export function GroundPractice({round,p,step,locate}:Props) {
  const {pfd,mfd,power,backup}=readings(p)
  return <div className="ground">
    <div className="ground-pair">
      <span>PFD · {pfd==='off'?'无电':pfd==='boot'?'自检中':backup?'备份':'就绪'}</span>
      <span>MFD · {mfd==='off'?'无电':mfd==='boot'?'自检中':backup?'备份':'地图'}</span>
    </div>
    {!step?<p>正在回放本轮操作，暂停取证。</p>:<>
      <div className="row">
        <h2>{step.title}</h2>
        {step.target && <button className="text" onClick={locate}><Crosshair/>找位置</button>}
      </div>
      <p>{step.help}</p>
      {round.message && <p role="status">{round.message}</p>}
      {round.picks.map(item=><div key={item.screen+item.row} className="row sample">
        <span>{item.screen==='mfd'?'右':'左'} · {item.label.split(' · ').at(-1)}</span><b>{item.value}</b>
      </div>)}
    </>}
    <details>
      <summary>供电路径与示例条件</summary>
      <PowerDiagram panel={p}/>
      <p>必要母线{power.essential?'有电':'无电'}，供 COM 1 和备用表照明。它与航电 1 都可供主屏、大气与姿态、NAV 1 和发动机数据。</p>
      <p>航电 1 · 前部和主屏风扇{power.frontFans?'有电':'无电'}。航电 2 · 右屏、第二组电台、应答机和音频板{power.audio?'有电':'无电'}。</p>
      <p>固定停机位，发动机初始停转。按 172S NAV III 图 7-7 简化。数值、时长和灯光只作示例，不计分。旧例 E 23.8 V 偏低，不能当作正常示范。</p>
    </details>
  </div>
}
