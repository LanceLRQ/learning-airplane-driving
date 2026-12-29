import type { View } from '../Cockpit'
import { ArrowLeft, Crosshair, RotateCcw } from 'lucide-react'
import { actionName, closeViews, resolvePart, type Action } from './cockpit'
import { panelName } from './index'

type Props={
  hit:string
  message:string
  action?:Action
  setAction:(a?:Action)=>void
  focus:(v:View)=>void
  reset:()=>void
  back:()=>void
  inspect:(id:string,view:View)=>void
}
export default function Walk({hit,message,action,setAction,focus,reset,back,inspect}:Props) {
  const part=resolvePart(hit)
  const card=part?.item
  const methods:Action[]=['left','right','push','pull','advance','retard']
  return <div className="air-rail">
    <div className="row">
      <button onClick={back}><ArrowLeft/>上电对照</button>
      <button onClick={reset}><RotateCcw/>还原机构</button>
    </div>
    <h1>认识座舱</h1>
    <div className="row">
      <label htmlFor="detail-view">俯身近看</label>
      <select id="detail-view" value="" onChange={e=>focus({...closeViews[e.target.value]})}>
        <option disabled value="">选择区域</option>
        {Object.keys(closeViews).filter(k=>k!=='回正').map(k=><option key={k}>{k}</option>)}
      </select>
    </div>
    <div className="air-motion" role="group" aria-label="实物点击方式">
      <button aria-pressed={!action} onClick={()=>setAction()}>自动</button>
      {methods.map(a=><button key={a} aria-pressed={action===a}
        onClick={()=>setAction(action===a?undefined:a)}>{actionName[a]}</button>)}
    </div>
    <p role="status" className="air-result">{message||'点三维实物。先翻开 IDG 红盖，再试盖下按钮。'}</p>
    {card && <div className="air-cue">
      <small>{part.right?card.name:panelName(card)+'　'+card.name}</small>
      <h2>{part.label}</h2>
      <p>{card.position}</p>
      <div className="row">
        <button onClick={()=>focus(part.view)}><Crosshair/>近看实物</button>
        <button onClick={()=>inspect(card.id,part.view)}>查阅说明</button>
      </div>
    </div>}
    <p>指向 HDG 或 ALT 可点推入或拉出，按住上下拖动可旋转。也可选择动作后点实物。自动模式下，按钮按下弹回，旋钮右转。再点手柄可反向移动，再点已打开的盖板可合上。</p>
    <details>
      <summary>键盘与触控板</summary>
      <p>拖动转头，双指滚动变焦。Tab 进入画布，方括号键在常用件间瞄准，方向键转头，Shift 微调。Enter 操作，Home 回正。用 Tab 选择动作后再操作实物。</p>
    </details>
    <small>固定外电示意。只演示机械动作，系统状态和上电题进度保持不变。游戏绑定待核。</small>
  </div>
}
