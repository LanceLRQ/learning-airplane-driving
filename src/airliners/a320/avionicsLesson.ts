import { assign, setup } from 'xstate'
import { avionicsReadings, briefs, departures, initialAvionics, modes, operateAvionics, type Avionics, type AvionicsStart } from './avionics'

export const exercises={
  init:{title:'资料与录入',tablet:'init',
    task:'点读机载 EFB、MCDU 的 A/C STATUS 和 PFD。对照起讫，手输任务单航班号。分别点读暂存行和写入后的 INIT 页。',
    principle:'平板给资料，中央台负责录入。暂存行在屏幕底部，入栏后再看 FLT NBR。PFD 右下角看气压。',
    question:'航班号 · 当前数据库 · QNH'},
  route:{title:'修改离场',tablet:'f-pln',
    task:'点读 EFB。预览一次临时离场，点读后撤销。重新选用任务单离场，点读临时页后确认，核对有效 F-PLN 与 ND。',
    principle:'机位固定，跑道 36 已选。看离场程序 SID 引出的第一个航点。黄线是临时预览，绿线才是有效计划。',
    question:'已生效的离场 · ND 首个目标'},
  radio:{title:'交换频率',tablet:'rmp',
    task:'点读 EFB。把任务单频率换入指定电台，旧现用留在待用，另一台现用不变。最后点读两个频率窗。',
    principle:'RMP 选台后调右窗，按双箭头交换两窗。课堂内圈每格 0.025 MHz。游戏中在 ACP 选发射键，收听需拉出接收旋钮再调音量。网页只在「认识座舱」演示 ACP 发射键行程。',
    question:'选台 · ACTIVE / STBY'},
  code:{title:'应答机码',tablet:'xpdr',
    task:'点读 EFB。手工换码先用 ATC CLR 清旧码，再输入任务单四位代码，核对模式并点读码窗。',
    principle:'课堂码窗用短横线表示空位。只收 0–7，输满四位即提交，输入途中按 CLR 退一位。左上旋钮另选模式。游戏 ATC 菜单也可能代填，应核对实际码窗。',
    question:'四位应答码 · 工作模式'}
}
export type Exercise=keyof typeof exercises
type Input={topic:Exercise;start:AvionicsStart}
type Touch={type:'touch';id:string;direction:1|-1}
type Answer={type:'answer';choice:string}
type Event=Touch|Answer|({type:'reset'} & Input)
type Evidence='efb'|'pfd'|'status'|'scratch'|'init'|'preview'|'erased'|'inserted'|'plan'|'nd'|'active'|'standby'|'code'
export type AvionicsRound=Input & {
  state:Avionics
  legacy?:boolean
  seen:Partial<Record<Evidence,true>>
  history:{state:Avionics;event:Touch|Answer}[]
  answer?:string
  complete:boolean
}

export function initialAvionicsRound({start,topic}:Input):AvionicsRound {
  return {topic,start,state:initialAvionics(start),seen:{},history:[],complete:false,answer:undefined}
}

// 每个起点有独立的读回选项。只判课堂给定目标与当前可见结果。
export function readback({topic,start}:Input) {
  const b=briefs[start],other=briefs[start==='A'?'B':'A']
  const original=start==='A'?'122.800':'125.700'
  const correct={
    init:b.flight+' · '+b.database+' · '+b.qnh,
    route:b.sid+' · '+departures[b.sid].to,
    radio:'VHF'+b.vhf+' · '+b.frequency+' / '+original,
    code:b.code+' · '+b.mode
  }[topic]
  const choices={
    init:[b.flight+' · '+other.database+' · '+b.qnh,b.flight+' · '+b.database+' · '+other.qnh],
    route:[other.sid+' · '+departures[other.sid].to,'CEDAR1 · CEDAR'],
    radio:['VHF'+b.vhf+' · '+original+' / '+b.frequency,'VHF'+other.vhf+' · '+b.frequency+' / '+original],
    code:[b.code+' · ON',b.code.slice(1)+'0 · '+b.mode]
  }[topic]
  choices.splice(({init:1,route:0,radio:2,code:1}[topic]+(start==='B'?1:0))%3,0,correct)
  return {choices,correct}
}

export function nextAvionicsCheck({state:s,seen,topic,legacy}:AvionicsRound,allowPageChange=false) {
  const b=s.brief,i=avionicsReadings(s)
  // 复盘保存此处的达成条件。其他待办插到前面时，仍以本项的实际状态或点读证据为准。
  function need(target:string,hint:string,met:(round:AvionicsRound)=>boolean) {
    const region=target==='gpu'||target==='advance'?'固定情景':target.startsWith('efb')?'侧窗 · 机载平板':
      target.startsWith('mcdu')?'中央台 · 左 MCDU':target.startsWith('rmp')?'左 MCDU 后方 · RMP':
      target.startsWith('xpdr')?'发动机主开关右侧 · ATC':target==='nd'||target==='pfd'?'机长正前方':'顶板 · 电气区'
    return {target,region,hint,met}
  }
  function read(target:string,hint:string,key:Evidence) {
    return need(target,hint,r=>!!r.seen[key])
  }
  if(!s.bat1||!s.bat2) return need(!s.bat1?'bat-1':'bat-2','把 BAT 1 和 BAT 2 选到 AUTO，核对 OFF 熄灭。',r=>!s.bat1?r.state.bat1:r.state.bat2)
  if(!s.externalAvailable) return need('gpu','请求 GPU，核对顶板 AVAIL。',r=>r.state.externalAvailable)
  if(!s.externalInUse) return need('ext-pwr','按 EXT PWR，核对蓝色 ON。',r=>r.state.externalInUse)
  if(!i) return need('advance','点「推进模拟」看自检后的显示。',r=>!!avionicsReadings(r.state))
  if(!s.tablet) return need('efb-power','按平板左边圆形电源键。',r=>r.state.tablet)
  if(!seen.efb) return read('efb','点读左窗边的 EFB 任务单，记下本题数据。','efb')
  if(topic==='radio') {
    if(!s.radioOn) return need('rmp-on','拨到 ON，核对双窗点亮。',r=>r.state.radioOn)
    const other=b.vhf===1?2:1
    const original=b.vhf===1?'122.800':'125.700',backup=b.vhf===1?'125.700':'122.800'
    const wrong=s.radios[other].active!==Number(backup)*1000
    const vhf=wrong?other:b.vhf
    if(s.vhf!==vhf) return need('rmp-vhf'+vhf,(wrong?'先恢复另一台现用。':'')+'按 VHF'+vhf+'，核对绿灯。',r=>r.state.vhf===vhf)
    const restoring=wrong || i.active!==original && i.active!==b.frequency
    const target=wrong?backup:restoring||i.active===b.frequency?original:b.frequency
    if(i.standby!==target) {
      const outer=i.standby!.slice(0,3)!==target.slice(0,3)
      return need(outer?'rmp-outer':'rmp-inner','把右窗调到 '+target+'，'+(outer?'转外圈改整数。':'转内圈改小数。'),r=>{
        const khz=r.state.radios[vhf].standby
        return outer?Math.floor(khz/1000)===Math.floor(Number(target)):khz===Number(target)*1000
      })
    }
    if(wrong||i.active!==b.frequency) return need('rmp-swap','按双箭头，把 '+target+' 换入 ACTIVE。',r=>r.state.radios[vhf].active===Number(target)*1000)
    if(!seen.active || !seen.standby) return need(!seen.active?'rmp':'rmp-stby','分别点读 ACTIVE 和 STBY/CRS。',r=>
      r.state.vhf===vhf && r.state.radios[vhf].active===s.radios[vhf].active &&
      r.state.radios[vhf].standby===s.radios[vhf].standby && !!r.seen[!seen.active?'active':'standby'])
    return
  }
  if(topic==='code') {
    if(!legacy && !s.editingCode && s.code!==b.code) return need('xpdr-clr','按 ATC 的 CLR 清除旧码，确认码窗出现四个空位。',r=>r.state.editingCode && !r.state.digits)
    if(!b.code.startsWith(s.digits)) return need('xpdr-clr','用 ATC 右下的 CLR 退回错误位。',r=>b.code.startsWith(r.state.digits))
    if(s.editingCode||s.code!==b.code) return need('xpdr-'+b.code[s.digits.length],'在 ATC 键盘输入 '+b.code+'，开头的零也要按。',r=>
      s.digits.length===3?!r.state.digits && r.state.code===b.code:r.state.digits===b.code.slice(0,s.digits.length+1))
    if(s.mode!==b.mode) return need('xpdr-switch1','把左上 ATC 模式旋钮'+(modes.indexOf(s.mode)<modes.indexOf(b.mode)?'右转':'左转')+'到 '+b.mode+'。',r=>r.state.mode===b.mode)
    if(!seen.code) return need('xpdr','对照旋钮指针，点读四位码窗。',r=>
      !!r.seen.code && r.state.mode===b.mode && r.state.code===b.code)
    return
  }
  if(s.message) return need('mcdu-clr','按 CLR 清除消息，核对下面保留的字符。',r=>!r.state.message)
  if(s.activePlan.pair!==b.pair) {
    if(s.terminal!=='INIT') return need('mcdu-init','按 INIT 查看 FROM/TO。',r=>r.state.terminal==='INIT')
    if(!b.pair.startsWith(s.scratch)) return need('mcdu-clr','按 CLR 退回错误位。',r=>b.pair.startsWith(r.state.scratch))
    return need('mcdu-r1','输入 '+b.pair+' 后按 R1，恢复本题机场对。',r=>r.state.activePlan.pair===b.pair)
  }
  if(topic==='init') {
    if(!seen.status) {
      if(s.terminal==='A/C STATUS') return read('mcdu','点读 A/C STATUS，查 ACTIVE NAV DATA BASE。','status')
      if(s.terminal==='DATA INDEX') return need('mcdu-l4','从左往下第四键进入 A/C STATUS。',r=>r.state.terminal==='A/C STATUS')
      return need('mcdu-data','按第一排 DATA 进入资料目录。',r=>r.state.terminal==='DATA INDEX')
    }
    if(s.terminal!=='INIT' && !(allowPageChange && seen.init && seen.scratch && s.flight===b.flight && !s.scratch)) return need('mcdu-init','按 INIT 找 FLT NBR。',r=>r.state.terminal==='INIT')
    if(!b.flight.startsWith(s.scratch)) return need('mcdu-clr','按 CLR 逐位清掉多余字符。',r=>b.flight.startsWith(r.state.scratch))
    if(!seen.scratch||s.flight!==b.flight||s.scratch) {
      if(s.scratch!==b.flight) return need('mcdu-'+b.flight[s.scratch.length].toLowerCase(),'在左 MCDU 键盘输入 '+b.flight+'，核对暂存行。',r=>
        r.state.scratch===b.flight.slice(0,s.scratch.length+1))
      if(!seen.scratch) return read('mcdu','录入前先点 MCDU 屏，核对暂存行。','scratch')
      return need('mcdu-l3','按屏幕左侧第三键 L3，把航班号送入 FLT NBR。',r=>r.state.flight===b.flight && !r.state.scratch)
    }
    if(!seen.init) return need('mcdu','点读 INIT，核对 FLT NBR 与 FROM/TO。',r=>!!r.seen.init && r.state.flight===b.flight)
    if(!seen.pfd) return read('pfd','点读左侧主飞行屏，核对右下角 QNH。','pfd')
    return
  }
  if(s.scratch) return need('mcdu-clr','按 CLR 清空暂存行。',r=>!r.state.scratch)
  const edit=s.terminal==='DEPARTURES'||s.terminal==='F-PLN'
  const restore=s.activePlan.sid===b.sid && !seen.inserted
  if(s.pendingChange && edit) {
    if(!seen.preview) return need('mcdu','点读黄色临时计划，核对选中的 SID。',r=>!!r.seen.preview && r.state.pendingChange===s.pendingChange)
    if(seen.erased && restore) return need('mcdu-r6','网页补练漏读临时页，可重置本题；若保留现场，重新练习预览与确认。游戏里只选任务所需的离场。',r=>r.state.activePlan.sid===s.pendingChange)
    if(!seen.erased||s.pendingChange!==b.sid) return need('mcdu-l6','按 L6 的 *ERASE 撤销，核对有效计划没被改写。',r=>!r.state.pendingChange && !!r.seen.erased)
    return read('mcdu-r6','按 R6 的 INSERT* 确认。','inserted')
  }
  if(s.pendingChange) return need('mcdu-f-pln','按 F-PLN 回看临时计划。',r=>r.state.terminal==='F-PLN' && !!r.state.pendingChange)
  if(!seen.erased||!seen.inserted||s.activePlan.sid!==b.sid) {
    if(s.terminal==='DEPARTURES') {
      const sid=seen.erased && !restore?b.sid:s.activePlan.sid==='NONE'?'CEDAR1':'NONE'
      return need('mcdu-l'+(Object.keys(departures).indexOf(sid)+2),'用左侧对应行选键选择 '+sid+'。',r=>r.state.pendingChange===sid)
    }
    if(s.terminal==='LAT REV') return need('mcdu-l1','再按一次 L1，进入离场列表。',r=>r.state.terminal==='DEPARTURES')
    if(s.terminal!=='F-PLN') return need('mcdu-f-pln','按 F-PLN 打开飞行计划。',r=>r.state.terminal==='F-PLN')
    return need('mcdu-l1','按左上角第一键 L1，从出发地进入 LAT REV。',r=>r.state.terminal==='LAT REV')
  }
  if(!seen.plan) {
    if(s.terminal!=='F-PLN') return need('mcdu-f-pln','按 F-PLN 返回有效飞行计划。',r=>r.state.terminal==='F-PLN' && !r.state.pendingChange)
    return need('mcdu','点读生效的 F-PLN 页。',r=>!!r.seen.plan && r.state.activePlan.sid===b.sid)
  }
  if(!seen.nd) return need('nd','点读机长右屏 ND，核对右上目标与绿色航线。',r=>!!r.seen.nd && r.state.activePlan.sid===b.sid)
}

export function observeAvionics(r:AvionicsRound,event:Touch) {
  const {id,direction}=event,old=r.state
  const state=operateAvionics(old,id,direction,r.legacy)
  const i=avionicsReadings(state),seen:AvionicsRound['seen']=i?{...r.seen}:{}
  if(i) {
    if(!state.tablet) delete seen.efb
    if(id==='efb' && state.tablet) seen.efb=true
    if(id==='pfd') seen.pfd=true
    if(old.flight!==state.flight || old.activePlan.pair!==state.activePlan.pair) delete seen.init
    if(state.scratch && state.scratch!==state.brief.flight) delete seen.scratch
    if(old.activePlan!==state.activePlan || old.pendingChange!==state.pendingChange) {
      delete seen.plan
      delete seen.nd
      delete seen.preview
    }
    if(old.activePlan!==state.activePlan) {
      delete seen.inserted
      if(id==='mcdu-r6' && old.pendingChange===state.brief.sid && r.seen.preview) seen.inserted=true
    }
    if(id==='mcdu-l6' && old.pendingChange && !state.pendingChange && r.seen.preview) seen.erased=true
    if(id==='mcdu' && !state.message) {
      if(state.scratch===state.brief.flight) seen.scratch=true
      if(i.page==='A/C STATUS') seen.status=true
      if(i.page==='INIT' && !state.scratch) seen.init=true
      if(state.pendingChange && (i.page==='DEPARTURES'||i.page==='TMPY F-PLN')) seen.preview=true
      if(i.page==='F-PLN') seen.plan=true
    }
    if(id==='nd' && !state.pendingChange) seen.nd=true
    if(old.vhf!==state.vhf || old.radios!==state.radios || !state.radioOn) {
      delete seen.active
      delete seen.standby
    }
    if(id==='rmp' && i.active) seen.active=true
    if(id==='rmp-stby' && i.standby) seen.standby=true
    if(old.mode!==state.mode || old.digits!==state.digits || old.editingCode!==state.editingCode) delete seen.code
    if(id==='xpdr' && !state.editingCode) seen.code=true
  }
  return {state,seen,history:[...r.history,{state,event}],answer:undefined,complete:false}
}

export const avionicsLesson=setup({
  types:{input:{} as Input,context:{} as AvionicsRound,events:{} as Event}
}).createMachine({
  context:({input})=>initialAvionicsRound(input),
  on:{
    reset:{actions:assign(({event})=>initialAvionicsRound(event))},
    touch:{actions:assign(({context,event})=>observeAvionics(context,event))},
    answer:{actions:assign(({context:r,event})=>({
      answer:event.choice,complete:event.choice===readback(r).correct && !nextAvionicsCheck(r),
      history:[...r.history,{state:r.state,event}]
    }))}
  }
})
