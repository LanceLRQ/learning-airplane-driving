import { avionicsReadings, initialAvionics, operateAvionics, type Avionics } from './avionics'
import { resolvePart } from './cockpit'

export type ListenStart='receive'|'volume'
export const listenActions={read:'点读',toggle:'切换接收',up:'调高音量',down:'调低音量'}
export type ListenAction=keyof typeof listenActions
type ListenState=Avionics & {receive:boolean;volume:number;transmit:1}
type ListenStep={state:ListenState;text:string;read?:'rmp'|'rmp-stby'|'acp-vol2'|'acp-vhf1'}

export function initialListen(start:ListenStart):ListenStep {
  let radio=initialAvionics('B')
  for(const id of ['rmp-vhf2','rmp-outer','rmp-inner','rmp-swap']) radio=operateAvionics(radio,id,-1)
  return {text:'本轮起点',state:{...radio,transmit:1,receive:start==='volume',volume:start==='volume'?0:1}}
}

export function listenReadings(s:ListenState) {
  const {active,standby}=avionicsReadings(s)!
  const tuned=active===s.brief.frequency
  return {
    tuned,sample:tuned && s.receive && s.volume>0,
    rmp:'VHF '+s.vhf+' · ACTIVE '+active+' · STBY/CRS '+standby,
    acp:'VHF 2 接收'+(s.receive?'已开':'关闭')+' · 机内音量 '+s.volume,
    transmit:'发话 VHF '+s.transmit
  }
}

export function listenHit(state:ListenState,name:string,action:ListenAction='read'):ListenStep {
  const part=resolvePart(name)
  const node=part?.node
  const i=listenReadings(state)
  if(part?.right) return {state,text:'这是副驾驶侧，机长侧保持原设置。'}
  if(node==='rmp'||node==='rmp-stby') return {state,read:node,text:(node==='rmp'?'现用窗':'待用窗')+' · '+i.rmp}
  if(node==='rmp-vhf2') return {state,text:'RMP 选中 VHF 2，只表示正在调这台。'}
  if(node==='rmp-swap') {
    const next={...state,...operateAvionics(state,node)}
    const radio=listenReadings(next)
    return {state:next,text:radio.rmp+(radio.tuned?' · 双窗已恢复。':' · 双窗已交换，再点双箭头恢复。')}
  }
  if(node==='acp-vhf1') return {state,read:node,text:i.transmit+' · 本段固定'}
  if(node==='acp-vhf2') return {state,text:'上排是发射键，'+i.transmit+'。收听看下方旋钮。'}
  if(node==='acp-vol2') {
    if(action==='read') return {state,read:node,text:'点读 · '+i.acp}
    // 仅课堂用的三档示意，不推定游戏的步进和绑定。
    const volume=Math.max(0,Math.min(2,state.volume+(action==='up'?1:-1)))
    const next=action==='toggle'?{...state,receive:!state.receive}:volume===state.volume?state:{...state,volume}
    return {state:next,text:listenActions[action]+' · '+listenReadings(next).acp}
  }
  return {state,text:'本段只用机长侧 RMP 和 ACP 的 VHF 控件。'}
}

// 机型只在变位时产生新快照。操作反馈、选位和教练提示都不能代替实物读数。
export function checkListen(history:ListenStep[],mode:'check'|'help'='check') {
  const seen=new Set<ListenStep['read']>()
  const initial=history[0].state
  const initialAudio=(s:ListenState)=>s.receive===initial.receive && s.volume===initial.volume
  let inspected=false,previous=initial
  for(const {state,read} of history) {
    if(state!==previous) seen.clear()
    previous=state
    if(!read) continue
    seen.add(read)
    if(read==='acp-vol2' && seen.has('rmp') && seen.has('rmp-stby')) {
      if(listenReadings(state).tuned && initialAudio(state)) inspected=true
    }
  }
  const i=listenReadings(previous)
  if(!i.tuned) return '双窗已交换。再点双箭头，把 124.100 恢复到 ACTIVE。'
  if(!inspected && mode==='help' && initialAudio(previous)) {
    const windows=[]
    if(!seen.has('rmp')) windows.push('ACTIVE')
    if(!seen.has('rmp-stby')) windows.push('STBY/CRS')
    return windows.length?'点读左 RMP 的 '+windows.join(' 和 ')+'。':'先选「点读」，再点左 ACP 上 VHF 2 发射键正下方的旋钮。'
  }
  if(!inspected) return '初查缺少起点读数。点「本段再来」，先读 ACTIVE 和 STBY/CRS，再点读左 ACP 的 VHF 2 接收旋钮。'
  if(!i.sample) {
    if(!previous.receive) return mode==='help'?'选择「切换接收」，再点左 ACP 的 VHF 2 接收旋钮。':'VHF 2 接收仍关闭。'
    return mode==='help'?'接收已开，只需调高机内音量。':'机内音量仍为零。'
  }
  const missing=[]
  if(!seen.has('rmp')) missing.push('ACTIVE')
  const needsAudio=!seen.has('acp-vol2')
  if(needsAudio) missing.push('VHF 2 接收和音量')
  const needsTransmit=!seen.has('acp-vhf1')
  if(needsTransmit) missing.push('VHF 1 发话')
  if(mode==='help') {
    if(!missing.length) return '复读完成，点「核对本段」。'
    const action=needsAudio?'先选「点读」，':''
    return action+'复读 '+missing.join('、')+'。'+(needsTransmit?'点读左 ACP 上排的 VHF 1 发射键。':'')
  }
  return missing.length?'调整后未复读 · '+missing.join('、'):''
}
