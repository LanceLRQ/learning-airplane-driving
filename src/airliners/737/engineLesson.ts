import { assign, setup } from 'xstate'
import { engineDisplay, engineLabels, engineLamps, initialEngines, operateEngines, sides, type EngineAction, type Engines, type EngineStart } from './engines'
import { mainPumps, systemIndications, systemLabels, type Step, type SystemAction } from './systems'
import { systemReading } from './systemsLesson'

export const engineCases={
  cold:{title:'A　冷舱到断电',tablet:'engine-start',question:'短停有显示，结束后黑屏。能证明两发都停转的是？',
    choices:['两只选择器在 OFF','主屏已熄灭','断电前两侧流量和转速归零'],correct:2},
  ready:{title:'B　分侧启动',tablet:'engine',question:'两侧都看到哪组反馈，才能确认本题启动完成？',
    choices:['手柄均在 IDLE','流量建立、转速稳定、启动活门提示消失','两侧管道都有压力'],correct:1},
  left:{title:'C　1 号未转',tablet:'apu-bleed',question:'初始 1 号有请求却没有转速，左管缺什么？',
    choices:['1 号发电机接入','1 号液压泵输出','APU 引气'],correct:2},
  right:{title:'D　2 号未转',tablet:'isolation',question:'初始 1 号稳定，左管有压，为什么 2 号未转？',
    choices:['隔离阀截断跨供','2 号发电机未接入','2 号手柄还在 CUTOFF'],correct:0},
  running:{title:'E　启动后检查',tablet:'gen',question:'如何核实两侧发动机发电机都在供电？',
    choices:['两个拨杆都已回中','机长 PFD 有显示','两侧 GEN OFF BUS 均灭，主屏仍有电'],correct:2},
  turn:{title:'F　停稳与短停',tablet:'start-levers',question:'两侧停转后，为什么 PFD 仍有显示？',
    choices:['一侧仍在供油','外电已接入','仅靠驻车灯供电'],correct:1},
  secure:{title:'G　结束使用',tablet:'parking-brake',question:'断电后驻车灯灭，能据此认定什么？',
    choices:['已无指示电源，还需看手柄','驻车已解除','双发都已停转'],correct:0}
}
const engineTasks={
  start:'接通 BAT 并合盖，主箱四泵与防撞灯开，空中央箱两泵关。用 APU 供气，双侧 PACK 关。任选一侧，待其稳定后再启动另一侧。点读机长内屏双发与副驾驶内屏 ENG 滑油压力。',
  post:'双发稳定，接入各自发电机和引气。退出 APU 引气并停 APU，PACK 和隔离阀置 AUTO，液压四泵开。点读双发、两侧 GEN OFF BUS、管压和 SYS 液压。',
  turn:'飞机已停稳，脚蹬已踩下。设驻车并点读红灯，交给外电，分别关车并关防撞灯。点读两发停转及机长 PFD，保留外电。',
  secure:'确认留电时已点读驻车灯、双发停转和 PFD。关闭 PACK、液压电泵和燃油泵，保留驻车。撤选并撤去外电，关 BAT。'
}
type EngineStage=keyof typeof engineTasks
export type EngineRound={
  start:EngineStart;stage:EngineStage;state:Engines
  history:{state:Engines;id?:EngineAction;step?:Step;choice?:number}[]
  seen:Partial<Record<EngineAction,true>>
  sequence?:{left:string;right:string;handoffIssue:string}
  parked:boolean
  answer?:number
}
type Event={type:'touch';id:EngineAction;step?:Step}|{type:'answer';choice:number}|{type:'reset';start:EngineStart}

export function engineBrief({start,stage}:EngineRound) {
  const principle={
    start:'GRD 请求预转，MOTORING 消失后再动同侧手柄。对照 FF、EGT 和转速，按 ENG 看滑油压力。',
    post:'分别核对发动机本身、发电机带载、供气与液压。屏幕常亮也可能已换源。',
    turn:'驻车灯和手柄分开核对。本题保留交流供电直到读完两侧停转。关断后先查流量，再查转速。',
    secure:'先在有电时核对停转和驻车。灯灭后仍要确认每组开关的位置。'
  }[stage]
  let task=engineTasks[stage]
  if(start==='ready') task='准备完成。任选一侧，待其稳定后再启动另一侧，点读机长内屏双发参数与副驾驶内屏 ENG 滑油压力。'
  if(start==='left'||start==='right') task=(start==='left'?1:2)+' 号已选 GRD，另一侧已稳定。查明原因并恢复启动，点读恢复后的管压、双发参数和 ENG 滑油压力。'
  return {...engineCases[start],task,principle}
}

export function round(start:EngineStart,legacy=false):EngineRound {
  return {start,stage:start==='running'?'post':start==='turn'||start==='secure'?start:'start',
    sequence:legacy?undefined:{left:'',right:'',handoffIssue:''},state:initialEngines(start),history:[],seen:{},parked:false,answer:undefined}
}

export function engineReading(s:Engines,id:EngineAction):string|undefined {
  if(id in engineLamps) {
    const i=systemIndications(s)
    return i.standby?i.lamps[id]?'亮':'灭':undefined
  }
  if(id==='park-light') return s.battery?s.brake?'亮':'灭':undefined
  if(id==='nd') return engineDisplay(s)?.primary.map((p,j)=>
    (j+1)+' 号 · N1 '+p.n1.toFixed(1)+' · N2 '+p.n2.toFixed(1)+' · EGT '+p.egt+' · FF '+p.ff.toFixed(2)+
    (p.valve?' · START VALVE OPEN':'')+(p.motoring?' · MOTORING':'')).join(' / ')
  if(id==='right-nd'&&s.eng) {
    const oil=engineDisplay(s)?.oil
    return oil?'ENG  OIL PRESS  '+oil.join(' / ')+' PSI':undefined
  }
  if(id in systemLabels) return systemReading(s,id as SystemAction)
}

type Need={process?:boolean;target:EngineAction;region:string;hint:string;met:(r:EngineRound)=>boolean}
export function nextEngineCheck({start,stage,state:s,seen,parked,sequence}:EngineRound):Need|undefined {
  const i=systemIndications(s)
  const need=(target:EngineAction,region:string,hint:string,met:Need['met'])=>({target,region,hint,met})
  const power='顶板 · 配电',air='顶板右侧 · 气源',fuel='顶板左侧 · 燃油',stand='中央台 · 推力座后方'
  const secondary=(r:EngineRound)=>!!r.seen['right-nd']&&sides.every(side=>r.state[side].phase==='running')&&
    engineReading(r.state,'right-nd')===engineReading(s,'right-nd')
  const advance=(met:Need['met'])=>need('advance','固定情景','推进模拟，再核对受电后的实际仪表。',met)
  const stopping=stage==='turn'||stage==='secure'
  const securing=stage==='secure'&&parked
  if(stage==='turn'&&sequence?.handoffIssue) return {process:true,...need('pfd','机长外屏',
    sequence.handoffIssue+' 可重置本题。考卷也可撤销到偏差前，或在复盘中选偏差前一步，点「从此步补练」，再完成外电交接。',r=>!r.sequence?.handoffIssue)}
  if(!securing&&(!s.battery||s.guardOpen)) return need('bat-guard',power,'合上 BAT 护盖，接通电瓶。',r=>r.state.battery&&!r.state.guardOpen)
  if(s.selfTest||s.apu==='starting'||s.apu==='cooling'||sides.some(side=>s[side].phase==='stopping'))
    return advance(r=>!r.state.selfTest&&r.state.apu!=='starting'&&r.state.apu!=='cooling'&&sides.every(side=>r.state[side].phase!=='stopping'))
  if(stopping) {
    if(!s.brake) return need('parking-brake',stand,'拉起 PARKING BRAKE。',r=>r.state.brake)
    if(!securing) {
      if(!seen['park-light']) return need('park-light',stand,'点读手柄右下方的红色驻车灯。',r=>!!r.seen['park-light']&&r.state.brake)
      if(!s.externalAvailable) return need('gpu','机外条件','向地勤请求 GPU，留意可用灯。',r=>r.state.externalAvailable)
      if(!s.externalInUse) return need('grd-pwr',power,'向 ON 瞬拨 GRD PWR 请求外电接入。',r=>r.state.externalInUse)
    }
    for(const [j,side] of sides.entries()) {
      if(s[side].idle) return need(j?'start-2':'start-1',stand,'把 '+(j+1)+' 号手柄拨回 CUTOFF，观察同侧 FF 和 N2。',r=>!r.state[side].idle)
      if(s[side].grd) return need(j?'eng-start-2':'eng-start-1','前顶板 · 启动选择器','把 '+(j+1)+' 号选择器转回 OFF。',r=>!r.state[side].grd)
    }
  }
  if(s.beacon===stopping) return need('beacon','前顶板 · 风挡边缘','将 ANTI COLL 置于 '+(stopping?'OFF':'ON')+'。',r=>r.state.beacon!==stopping)
  if(!stopping||securing) {
    for(const id of ['fuel-ctr-1','fuel-ctr-2'] as const) if(s.switches[id]) return need(id,fuel,'空中央箱，关闭 '+engineLabels[id]+'。',r=>!r.state.switches[id])
    for(const id of mainPumps) if(s.switches[id]===securing) return need(id,fuel,(securing?'关闭 ':'打开 ')+engineLabels[id]+'。',r=>r.state.switches[id]!==securing)
  }
  const starting=!stopping&&sides.some(side=>s[side].phase!=='running')
  if(starting) {
    if(s.apu!=='running') return need('apu','顶板 · 启动','在自动方式点 APU，发出 START 请求。',r=>r.state.apu==='running')
    if(!i.readable) return need('apu-gen-1',power,'向 ON 瞬拨左 APU GEN，检查仪表受电。',r=>r.state.apuGen[0])
    if(!i.air) return need('apu-bleed',air,'打开 APU BLEED，核实左右管压。',r=>systemIndications(r.state).air)
    if(i.isolated&&s.right.phase!=='running') return need('isolation',air,'拨动 ISOLATION VALVE，读右管是否有压。本题两侧 PACK OFF 时，从 CLOSE 到 AUTO 即可跨供。',r=>!systemIndications(r.state).isolated)
  }
  // 这里核对当前档位，启动时的构型与分侧过程另外取证。
  if(starting||start==='cold'&&stage==='start') {
    for(const id of ['pack-1','pack-2'] as const) if(s.air[id]!==0) return need(id,air,'向上拨 '+engineLabels[id]+' 至 OFF。',r=>r.state.air[id]===0)
  }
  if(stage==='start'&&sequence) {
    for(const [j,side] of sides.entries()) if(sequence[side]) return {process:true,...need(j?'eng-start-2':'eng-start-1','顶板 · 启动选择器',
      sequence[side]+' 回到该次预转前补练，或将受影响的一侧退回 CUTOFF、OFF，停稳后按本题准备重新分侧启动。',
      r=>!r.sequence?.[side]&&r.state[side].phase==='running')}
  }
  if(starting) {
    // 有一侧正在启动时，先提示这一侧的下一步；两侧未选时可任选。
    const order=sequence&&s.right.grd&&s.right.phase!=='running'?[1,0]:[0,1]
    for(const j of order) {
      const side=sides[j],m=s[side],name=(j+1)+' 号'
      if(m.phase==='running') continue
      if(m.phase==='motoring'||m.phase==='igniting') return advance(r=>r.state[side].phase===(m.phase==='igniting'?'running':'ready'))
      if(m.idle) return need(j?'start-2':'start-1',stand,name+'未建立流量，把手柄退回 CUTOFF 后重试。',r=>!r.state[side].idle)
      if(!m.grd) return need(j?'eng-start-2':'eng-start-1','顶板 · 启动选择器','左转 '+name+'至 GRD，读同侧启动活门和 N2。',r=>r.state[side].grd)
      return need(j?'start-2':'start-1',stand,'本题预转已完成。把 '+name+'手柄置 IDLE，再查 FF、EGT 和 N2。',r=>r.state[side].phase==='igniting')
    }
  }
  if(stage==='start') {
    if(!i.readable) return need('gen-1',power,'1 号已稳定。向 ON 瞬拨 GEN 1，恢复显示供电。',r=>r.state.left.gen)
    if((start==='left'||start==='right')&&(!seen['duct-press']||!i.duct?.every(Boolean))) {
      if(!s.switches['bleed-1']) return need('bleed-1',air,'检查 1 BLEED 引气开关。',r=>r.state.switches['bleed-1'])
      if(!s.switches['bleed-2']) return need('bleed-2',air,'检查 2 BLEED 引气开关。',r=>r.state.switches['bleed-2'])
      if(i.isolated&&!i.duct?.[1]) return need('isolation',air,'连通右侧管路。',r=>!systemIndications(r.state).isolated)
      return need('duct-press',air,'点读恢复后的 L、R 两针。',r=>!!r.seen['duct-press']&&!!systemIndications(r.state).duct?.every(Boolean))
    }
    if(!seen.nd) return need('nd','机长内屏','点读双发，核对 FF、EGT、N1 和 N2。',r=>!!r.seen.nd&&sides.every(side=>r.state[side].phase==='running'))
    if(!s.eng) return need('mfd-eng','中央台 · MFD','按 ENG，呼出次级发动机指示。',r=>r.state.eng)
    if(!seen['right-nd']) return need('right-nd','副驾驶内屏','点读 ENG 的 OIL PRESS 两列。',secondary)
    return
  }
  if(stage==='post') {
    for(const [j,side] of sides.entries()) if(!s[side].gen) return need(j?'gen-2':'gen-1',power,'瞬拨外侧 GEN '+(j+1)+' 至 ON。',r=>r.state[side].gen)
    for(const id of ['bleed-1','bleed-2'] as const) if(!s.switches[id]) return need(id,air,'恢复 '+engineLabels[id]+' 至 ON。',r=>r.state.switches[id])
    if(s.air.isolation!==1) return need('isolation',air,'将 ISOLATION VALVE 拨至中位 AUTO。',r=>r.state.air.isolation===1)
  }
  if(s.switches['apu-bleed']) return need('apu-bleed',air,'关闭 APU BLEED。',r=>!r.state.switches['apu-bleed'])
  if(s.apu!=='off') return need('apu','顶板 · 启动','向上拨 APU 至 OFF。',r=>r.state.apu==='off')
  if(stage==='post'||securing) {
    for(const id of ['pack-1','pack-2'] as const) if(s.air[id]!==Number(!securing)) return need(id,air,'将 '+engineLabels[id]+' 置 '+(securing?'OFF':'AUTO')+'。',r=>r.state.air[id]===Number(!securing))
    for(const id of ['hyd-0','hyd-3','hyd-1','hyd-2'] as const) {
      const on=!securing||id==='hyd-0'||id==='hyd-3'
      if(s.switches[id]!==on) return need(id,'顶板 · 液压','将 '+engineLabels[id]+' 置 '+(on?'ON':'OFF')+'。',r=>r.state.switches[id]===on)
    }
  }
  if(securing) {
    if(s.externalInUse) return need('grd-off',power,'向 OFF 瞬拨 GRD PWR。',r=>!r.state.externalInUse)
    if(s.externalAvailable) return need('gpu','机外条件','请地勤撤去 GPU。',r=>!r.state.externalAvailable)
    if(!s.guardOpen) return need('bat-guard',power,'翻开 BAT 护盖。',r=>r.state.guardOpen)
    if(s.battery) return need('bat',power,'点 BAT 置 OFF。',r=>!r.state.battery)
    return
  }
  if(!seen.nd) return need('nd','机长内屏','点读两侧 FF 和转速，核对实际结果。',r=>!!r.seen.nd&&sides.every(side=>r.state[side].phase===(stopping?'stopped':'running')))
  if(stopping) {
    if(!seen.pfd) return need('pfd','机长外屏','点读停转后仍有显示的 PFD。',r=>!!r.seen.pfd&&r.state.externalInUse&&sides.every(side=>r.state[side].phase==='stopped'))
    return
  }
  for(const id of ['gen-off-1','gen-off-2'] as const) if(!seen[id]) return need(id,power,'点读 '+engineLabels[id]+' 机上灯窗。',r=>!!r.seen[id]&&r.state[id==='gen-off-1'?'left':'right'].gen)
  if(!seen['duct-press']) return need('duct-press',air,'点读 DUCT PRESS 两针，核对双侧管压。',
    r=>!!r.seen['duct-press']&&engineReading(r.state,'duct-press')===engineReading(s,'duct-press'))
  if(!s.sys) return need('mfd-sys','中央台 · MFD','按 SYS，切到系统页。',r=>r.state.sys)
  if(!seen['right-nd']) return need('right-nd','副驾驶内屏','点读 SYS 页液压 A / B 两列。',secondary)
}

export function observe(r:EngineRound,id:EngineAction,step?:Step):EngineRound {
  const state=operateEngines(r.state,id,step)
  const seen={...r.seen}
  for(const key of Object.keys(seen) as EngineAction[]) {
    if(engineReading(r.state,key)!==engineReading(state,key)) delete seen[key]
  }
  // 换气源或改变跨供后，两根指针可能仍在原位。
  if(seen['duct-press']) {
    const before=systemIndications(r.state),after=systemIndications(state)
    const supplying=(s:Engines,side:typeof sides[number])=>s[side].phase==='running'&&s.switches[side==='left'?'bleed-1':'bleed-2']
    if(before.air!==after.air||before.isolated!==after.isolated||sides.some(side=>supplying(r.state,side)!==supplying(state,side))) {
      delete seen['duct-press']
    }
  }
  // 短停要证明关断后仍在供电。关断前的同一幅 PFD 不能作证。
  if(state.externalInUse!==r.state.externalInUse) delete seen.pfd
  if(sides.some(side=>r.state[side].phase!==state[side].phase||r.state[side].idle!==state[side].idle||r.state[side].grd!==state[side].grd)) {
    delete seen.nd
    delete seen['right-nd']
    delete seen.pfd
  }
  if(engineReading(state,id)!==undefined) seen[id]=true
  const parked=r.parked&&state.brake&&sides.every(side=>state[side].phase==='stopped'&&!state[side].grd&&!state[side].idle)
  const sequence=r.sequence&&{...r.sequence}
  if(sequence&&r.stage==='start') {
    const starting=(side:typeof sides[number])=>state[side].grd||state[side].phase==='igniting'
    const overlap=sides.every(starting)
    const air=systemIndications(state)
    for(const side of sides) {
      const motor=state[side]
      if(!motor.grd&&motor.phase==='stopped') sequence[side]=''
      if(!starting(side)) continue
      const other=side==='left'?'right':'left'
      if(overlap) sequence[side]='两侧同时预转。本题先等一侧稳定，再启动另一侧。'
      if(sequence[side]) continue
      if(state[other].phase==='stopping'||sequence[other]&&state[other].phase==='running')
        sequence[side]='另一侧还没有完成分侧核对。'
      else if(!state.battery||state.guardOpen||!air.readable) sequence[side]='本次启动时 BAT 护盖和受电仪表尚未按本题准备。'
      else if(!state.beacon) sequence[side]='本次启动前没有开启 ANTI COLL。'
      else if(state.air['pack-1']||state.air['pack-2']) sequence[side]='本次启动时双侧 PACK 未保持 OFF。'
      else if(!mainPumps.every(p=>state.switches[p])||state.switches['fuel-ctr-1']||state.switches['fuel-ctr-2'])
        sequence[side]='本次启动时主箱四泵与空中央箱泵未按本题准备。'
      else if((r.start==='cold'||r.start==='ready')&&(!air.air||!air.duct?.every(Boolean)))
        sequence[side]='本次启动时 APU 引气和双侧管压尚未准备好。'
    }
  }
  // 短停段任一帧失去供电，就无法在同一份动作记录内证明全段连续。
  if(sequence&&r.stage==='turn'&&!sequence.handoffIssue) {
    if(!systemIndications(state).source) sequence.handoffIssue='本段交流供电中断。恢复外电后可以读到停转。'
    else if(!state.externalInUse&&sides.some(side=>r.state[side].phase==='running')&&
      sides.every(side=>state[side].phase!=='running')) sequence.handoffIssue='最后一侧关断时尚未交给本题要求的外电。'
  }
  const next={...r,state,seen,parked,sequence,answer:undefined,history:[...r.history,{state,id,step}]}
  if(!nextEngineCheck(next)) {
    if(r.stage==='turn'||r.stage==='secure') next.parked=true
    if(r.start==='cold') next.stage=({start:'post',post:'turn',turn:'secure',secure:'secure'} as const)[r.stage]
  }
  return next
}

export function resumeEngineRound(start:EngineStart,stage?:string):EngineRound {
  const base=round(start)
  if(start!=='cold'||stage!=='post'&&stage!=='turn'&&stage!=='secure') return base
  return {...base,stage,state:initialEngines(stage==='post'?'running':stage),parked:stage==='secure'}
}

export const engineLesson=setup({
  types:{input:{} as EngineStart|{start:EngineStart;stage?:string},context:{} as EngineRound,events:{} as Event}
}).createMachine({
  context:({input})=>typeof input==='string'?round(input):resumeEngineRound(input.start,input.stage),
  on:{
    reset:{actions:assign(({event})=>round(event.start))},
    touch:{actions:assign(({context,event})=>observe(context,event.id,event.step))},
    answer:{actions:assign(({context,event:{choice}})=>({
      answer:choice,history:[...context.history,{state:context.state,choice}]
    }))}
  }
})

export function engineComplete(r:EngineRound) {
  return (r.start!=='cold'||r.stage==='secure')&&r.answer===engineCases[r.start].correct&&!nextEngineCheck(r)
}
