import { useMemo, useState } from 'react'
import { useCockpitDisplay } from '../../CockpitDisplay'
import Cockpit, { type View } from '../Cockpit'
import { JetSound, useJetSound } from '../jetSound'
import PanelPractice from '../PanelPractice'
import { Model } from './Model'
import { closeViews, resolvePart } from './cockpit'
import { checkListen, initialListen, listenActions, listenHit, listenReadings, type ListenAction, type ListenStart } from './listen'
import { systemPower } from './systems'

const views:Record<string,View>={
  回正:closeViews.无线电,中央台:closeViews.中央台,
  RMP:{eye:[-.23,-.35,-.306],target:[-.19,-.656,-.4],up:closeViews.中央台.up,fov:21},
  ACP:{...closeViews.无线电,node:'acp-vol4',fov:24}
}
const controls=[
  ['rmp','ACTIVE'],['rmp-stby','STBY/CRS'],['acp-vol2','VHF 2 接收旋钮'],['acp-vhf1','VHF 1 发射键'],
  ['acp-vhf2','VHF 2 发射键'],['rmp-swap','双箭头'],['rmp-vhf2Light','VHF 2 选台灯']
]
const targets=controls.map(([node])=>({...resolvePart(node)!.view,node}))

export default function ListenDeck({initial}:{initial:ListenStart}) {
  const [start,begin]=useState(initial)
  const [round,next]=useState(0)
  return <JetSound><Listen key={round} start={start} reset={swap=>{
    if(swap) begin(start==='receive'?'volume':'receive')
    next(round+1)
  }}/></JetSound>
}

function Listen({start,reset}:{start:ListenStart;reset:(swap:boolean)=>void}) {
  const {play}=useJetSound()
  const night=useCockpitDisplay().light==='night'
  const [history,record]=useState(()=>[initialListen(start)])
  const [press,animate]=useState<{id:string}>()
  const [action,choose]=useState<ListenAction>('read')
  const [help,guide]=useState<'none'|'open'|'closed'>('none')
  const [checked,finish]=useState(false)
  const [replay,review]=useState<number>()
  const [target,preview]=useState('')
  const step=history[replay??history.length-1]
  const state=step.state
  const power=useMemo(()=>systemPower(state),[state])
  const i=listenReadings(state)
  const issue=checked?checkListen(history):''
  const assisted=help!=='none'
  function hit(name:string,operation=action) {
    if(checked) return
    const next=listenHit(state,name,operation)
    if(next.state!==state) {
      const id=resolvePart(name)!.node
      play(id,next.state.volume!==state.volume?'knob':undefined)
      if(id==='rmp-swap') animate({id})
    }
    record([...history,next])
    preview('')
    choose('read')
  }
  const panel=<>
    {checked?<div role="status">
      <h1>{replay===0?'本轮起点 · 只读':replay!==undefined?'回看第 '+replay+' 步 · 只读':
        issue?'还需重练':assisted?'求助后完成':'自己完成'}</h1>
      {replay===undefined&&issue&&<strong>{issue}</strong>}
      {replay!==undefined&&replay>0&&<p>{step.text}</p>}
      <p>{i.rmp}</p><p>{i.acp}</p><p>{i.transmit}</p>
    </div>:<>
      <h1>保留当前发话台，加听第二台</h1>
      <small>点座舱实物，或用 [ ] 选位、Enter 点按。</small>
      <div>
        <h2>选好用途，再点 VHF 2 旋钮</h2>
        <div className="air-motion" role="group" aria-label="旋钮用途">
          {(Object.keys(listenActions) as ListenAction[]).map(key=>
            <button key={key} aria-pressed={action===key} onClick={()=>choose(key)}>{listenActions[key]}</button>)}
        </div>
        <small>也可上下拖动旋钮调音量。操作后回到点读。</small>
      </div>
      <p role="status" className="air-result">{target||(history.length>1?step.text:'')}</p>
    </>}
    {i.sample&&<p className="air-met" aria-live="polite">课堂试音 · VHF 2 收听条件已齐备</p>}
    <small>机内音量用 0 至 2 示意。试音只显示文字，不录音、不收发。</small>
    {assisted&&<span>已求助</span>}
    {checked?<div className="air-replay">
      <button onClick={()=>review(replay===undefined?0:undefined)}>{replay===undefined?'回看本轮起点':'返回本轮结果'}</button>
      {history.length>1&&<details><summary>操作记录</summary>
        {history.slice(1).map(({text},j)=><button key={j} aria-current={replay===j+1?'step':undefined}
          onClick={()=>review(j+1)}>{j+1} · {text}</button>)}
      </details>}
    </div>:<>
      {help==='open'&&<div className="air-cue">
        <p>点读左 RMP 的 ACTIVE 和 STBY/CRS。到后方的左 ACP，点 VHF 2 发射键正下方的旋钮。</p>
        <p>{!i.tuned?'按双箭头恢复 ACTIVE 124.100。':!state.receive?'选择「切换接收」，再点同一旋钮。':
          !state.volume?'接收已开，只需调高机内音量。':'点读 ACTIVE 和这只旋钮，再点上排 VHF 1 发射键确认发话台。'}</p>
      </div>}
      <div className="row">
        <button aria-expanded={help==='open'} onClick={()=>guide(help==='open'?'closed':'open')}>
          {help==='open'?'关闭提示':assisted?'显示提示':'请求帮助'}</button>
        <button className="primary" onClick={()=>finish(true)}>核对本段</button>
      </div>
    </>}
  </>
  return <PanelPractice aircraft="a320" retry={()=>reset(false)} swap={()=>reset(true)} panel={panel}>
    <Cockpit label="A320neo 三维座舱" views={views} targets={targets} lookup={false} night={night}
      hit={name=>hit(name)} onTarget={j=>preview('选位 · '+controls[j][1])}
      drag={name=>!checked&&resolvePart(name)?.node==='acp-vol2'?direction=>hit(name,direction===1?'up':'down'):undefined}>
      <Model night={night} state={power} systems={state} step={checked?undefined:history.length-1} press={checked?undefined:press}
        motion={{node:'acp-vol2',angle:(1-state.volume)*1.4,offset:0}}/>
    </Cockpit>
  </PanelPractice>
}
