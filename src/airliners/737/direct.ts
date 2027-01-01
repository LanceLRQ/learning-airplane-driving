import type { Play } from '../jetSound'
import type { Dial } from '../Cockpit'
import { pickPart } from './cockpit'
import type { Pulse } from './motion'
import type { Step, Systems } from './systems'

export function headingDial(name:string,touch:(id:'heading',step:Step)=>void):Dial|undefined {
  if(pickPart(name).node==='heading') return {label:'HDG',turn:step=>touch('heading',step===1?'forward':'back')}
}

// 按住时只有机构动作。释放仍沿用该课原来的点击路径，取消只回中。
export function groundHold(name:string,animate:(pulse?:Pulse)=>void,hit:(name:string)=>void,direction?:Step,play?:Play) {
  const {node}=pickPart(name)
  if(node!=='grd-on'&&node!=='grd-off'&&node!=='grd-pwr') return
  const off=node==='grd-off'||node==='grd-pwr'&&direction==='back'
  play?.('grd-pwr','down')
  animate({node:'grd-pwr',sign:off?-1:1,held:true})
  return (confirmed:boolean)=>{
    if(confirmed) hit(name)
    else {animate();play?.('grd-pwr')}
  }
}

// 配电练习中，按住 APU GEN 只移动杆帽，松开时才向机型发出一次请求。
export function powerHold(name:string,animate:(pulse?:Pulse)=>void,hit:(name:string)=>void,direction:Step|undefined,play:Play) {
  const {node}=pickPart(name)
  if(node!=='apu-gen-1'&&node!=='apu-gen-2') return groundHold(name,animate,hit,direction,play)
  play(node,'down')
  const pulse={node,sign:direction==='back'?-1:1}
  animate({...pulse,held:true})
  return (confirmed:boolean,scrolled:boolean)=>{
    const apply=confirmed && !scrolled
    animate(apply?pulse:undefined)
    play(node,'back')
    if(apply) hit(name)
  }
}

export function dragSwitch(name:string,state:Pick<Systems,'guardOpen'|'battery'|'left'|'right'>,
  touch:(id:'bat'|'bat-guard',step:Step)=>void,
  start?:(id:'start-1'|'start-2'|'eng-start-1'|'eng-start-2',step:Step)=>void) {
  const {node}=pickPart(name)
  if(node==='bat-guard'||node==='bat'&&state.guardOpen) return (step:1|-1)=>{
    if(node==='bat-guard'?state.guardOpen!==(step===1):state.battery!==(step===-1))
      touch(node,step===1?'back':'forward')
  }
  // 手柄上提到 IDLE，旋钮上拖顺时针，左转至 GRD 需下拖。
  if(!start) return
  // 认识座舱没有发动机状态，保留四档选择器的逐格行程。
  const engine=node.endsWith('1')?state.left:state.right
  if(node==='start-1'||node==='start-2') return (step:1|-1)=>{
    if(engine?.idle!==(step===1)) start(node,step===1?'back':'forward')
  }
  if(node==='eng-start-1'||node==='eng-start-2') return (step:1|-1)=>{
    if(engine?.grd!==(step===-1)) start(node,step===1?'forward':'back')
  }
}
