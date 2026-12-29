import { assign, setup } from 'xstate'
import { avionicsReading, avionicsRoute, initialAvionics, operateAvionics, trainingFixes, type Avionics, type AvionicsAction, type AvionicsStart, type AvionicsStep } from './avionics'
import { systemIndications } from './systems'

const radioTask='保留 VHF 1 发话。点读机长调谐板的 VHF 2 灯条、ACTIVE 窗和音频板 VHF 2 接收钮。'
const radioPrinciple='调谐板决定正在调哪一台。音频板的发话键与接收音量钮分开。'
const routePrinciple='暂存行可以改字。左行键送入修改，执行后才改有效计划。点屏核对，地图画出有效顺序。'
const atcPrinciple='停机位样本。代码窗、1 / 2 拨杆和方式旋钮各回答一个问题。IDENT 只供辨认。'

export const avionicsCases={
  A:{title:'A　冷舱改航段',tablet:'erase',principle:routePrinciple,
    task:'冷舱已预装 LAB21 练习计划。合 BAT 盖接外电，点读 RTE、LEGS，第二点改 NEROT。首次撤回并点读原计划，再改并执行。两次都点读暂存行和 MOD，最后点读 ACT LEGS 和机长 ND。',
    question:'撤回后，第二点是什么？',choices:['NEROT','RINAX','VESIK'],correct:1},
  B:{title:'B　更正下一点',tablet:'legs',principle:routePrinciple,
    task:'点读 LAB42 的 RTE、LEGS。首点改 LUMAB，其余保留。点读暂存行、MOD，执行后点读 ACT LEGS 与机长 ND。',
    question:'首点生效后，紧接着去哪里？',choices:['VOTEL','VESIK','NEROT'],correct:2},
  'radio-A':{title:'C　待用与现用',tablet:'rtp',principle:radioPrinciple,
    task:'监听 VHF 2 的 124.250。'+radioTask,
    question:'原先这台的现用频率是？',choices:['121.900','124.250','118.100'],correct:0},
  'radio-B':{title:'D　有频无声',tablet:'acp',principle:radioPrinciple,
    task:'监听 VHF 2 的 123.850。'+radioTask,
    question:'初始为什么收不到第二台？',choices:['现用频率不符','接收钮未选','发话台不是第二台'],correct:1},
  'radio-C':{title:'E　双圈调谐',tablet:'rtp',principle:radioPrinciple,
    task:'VHF 2 接收已开，保留接收，调到 124.250。'+radioTask,
    question:'旋转两层调谐轮直接改变哪里？',choices:['ACTIVE','MIC','STANDBY'],correct:2},
  'atc-A':{title:'F　四位应答码',tablet:'xpdr',principle:atcPrinciple,
    task:'把 ATC 1 设为 0612，保持 STBY。分别点读代码窗、选机拨杆和方式旋钮。',
    question:'此刻能从代码窗确认什么？',choices:['已发送高度','处于 TA/RA','已登记代码'],correct:2},
  'atc-B':{title:'G　代码与方式',tablet:'xpdr',principle:atcPrinciple,
    task:'保留 0612，选择 ATC 2，改到 STBY。分别点读代码窗、选机拨杆和方式旋钮。',
    question:'初始方式旋钮在哪一档？',choices:['XPNDR','STBY','ALT OFF'],correct:0}
}

type Input={id:AvionicsAction;step?:AvionicsStep}
type Event=({type:'touch'}&Input)|{type:'answer';choice:number}|{type:'reset';start:AvionicsStart}
type RecordItem={state:Avionics;id?:AvionicsAction;step?:AvionicsStep;choice?:number}
type Evidence='rte'|'original'|'scratch'|'sent'|'mod'|'cancel'|'restored'|'executed'|'legs'|'nd'|
  'rtp-on-1'|'rtp-active'|'audio-1'|'xpdr'|'xpdr-mode'|'xpdr-select'
export type AvionicsRound={
  start:AvionicsStart
  state:Avionics
  history:RecordItem[]
  seen:Partial<Record<Evidence,boolean>>
  answer?:number
}
const goal=['LUMAB','NEROT','VESIK']
const targetRow={A:1,B:0}
const lineKeys=['lsk-1l','lsk-2l','lsk-3l'] as const
const routeMatches=(route:string[],expected:string[])=>route.every((fix,i)=>fix===expected[i])
export const radioChannel=(start:AvionicsStart)=>start==='radio-B'?123850:124250

export function round(start:AvionicsStart):AvionicsRound {
  return {start,state:initialAvionics(start),history:[],seen:{},answer:undefined}
}

export function observe(r:AvionicsRound,{id,step}:Input,combined=false):AvionicsRound {
  const prev=r.state
  const state=operateAvionics(prev,id,step)
  const next={...r,state,answer:undefined,history:[...r.history,{id,step,state}]}
  const seen={...r.seen}
  if(!systemIndications(state.systems).readable) {
    // 留下已完成的操作经历。恢复供电后仍须重新核对当前读数。
    return {...next,seen:{restored:seen.restored,executed:seen.executed,original:seen.original}}
  }
  if(combined||r.start==='A'||r.start==='B') {
    const variant=r.start.endsWith('B')?'B':'A'
    const original=avionicsRoute(variant)
    const read=id==='cdu'&&!state.message
    if(read&&state.page==='RTE'&&!state.pendingChange) seen.rte=true
    if(prev.scratchpad!==state.scratchpad) seen.scratch=false
    if(read&&trainingFixes.includes(state.scratchpad)) seen.scratch=true
    if(prev.pendingChange!==state.pendingChange) {
      seen.mod=seen.legs=false
      const target=targetRow[variant]
      if(!state.pendingChange) seen.sent=false
      else if((prev.pendingChange||prev.active)[target]!==state.pendingChange[target])
        seen.sent=id===lineKeys[target]&&!!r.seen.scratch&&prev.scratchpad===goal[target]&&state.pendingChange[target]===goal[target]
      if(prev.pendingChange&&!state.pendingChange) {
        if(id==='lsk-6l'&&r.seen.original&&r.seen.mod&&routeMatches(state.active,original)) seen.cancel=true
        if(id==='exec') {
          seen.executed=r.seen.mod&&routeMatches(state.active,goal)
          seen.nd=seen.cancel=false
        }
      }
    }
    if(read&&state.page==='LEGS'&&!state.scratchpad) {
      if(state.pendingChange) seen.mod=seen.sent&&routeMatches(state.pendingChange,goal)
      else if(routeMatches(state.active,original)) {
        seen.original=true
        if(seen.cancel) seen.restored=true
      } else if(routeMatches(state.active,goal)) seen.legs=true
    }
    if(id==='nd'&&routeMatches(state.active,goal)) seen.nd=true
  }
  if(combined||r.start!=='A'&&r.start!=='B') {
    for(const key of ['rtp-on-1','rtp-active','audio-1','xpdr','xpdr-mode','xpdr-select'] as const) {
      if(avionicsReading(prev,key)!==avionicsReading(state,key)) delete seen[key]
      if(id===key&&(id==='rtp-active'||id==='rtp-on-1'||id==='xpdr'||step==='read')) seen[key]=true
    }
    if(prev.vhf!==state.vhf) delete seen['rtp-active']
    if(prev.unit!==state.unit||combined&&prev.mode!==state.mode) delete seen.xpdr
  }
  return {...next,seen}
}

export const avionicsLesson=setup({
  types:{input:{} as AvionicsStart,context:{} as AvionicsRound,events:{} as Event}
}).createMachine({
  context:({input})=>round(input),
  on:{
    reset:{actions:assign(({event})=>round(event.start))},
    touch:{actions:assign(({context,event})=>observe(context,event))},
    answer:{actions:assign(({context,event:{choice}})=>({
      answer:choice,history:[...context.history,{state:context.state,choice}]
    }))}
  }
})

type Need={target:AvionicsAction;region:string;hint:string;met:(r:AvionicsRound)=>boolean}
export function nextAvionicsCheck({state:s,start,seen}:AvionicsRound):Need|undefined {
  const need=(target:AvionicsAction,region:string,hint:string,met:Need['met'])=>({target,region,hint,met})
  const p=s.systems
  const power='顶板 · 左侧电源区'
  if(!p.battery||p.guardOpen) return need('bat-guard',power,'自动点击 BAT 护盖，确认合上并接通。',r=>r.state.systems.battery&&!r.state.systems.guardOpen)
  if(!p.externalAvailable) return need('gpu','机外条件','请求 GPU，再看蓝色可用灯。',r=>r.state.systems.externalAvailable)
  if(!p.externalInUse) return need('grd-pwr',power,'把 GRD PWR 瞬拨到 ON。',r=>r.state.systems.externalInUse)
  if(p.selfTest) return need('advance','显示自检','点「推进模拟」，等待出现仪表画面。',r=>systemIndications(r.state.systems).readable)
  if(start==='A'||start==='B') {
    const cdu='前电子台 · 机长 CDU'
    if(s.message) return need('cdu-clr',cdu,'按 CLR 退去提示，再更正暂存行。',r=>!r.state.message)
    if(!seen.rte&&!s.pendingChange) return s.page==='RTE'?need('cdu',cdu,'点读 RTE 1/2 的 FLT NO。',r=>!!r.seen.rte):need('cdu-rte',cdu,'按 RTE，看航班号。',r=>r.state.page==='RTE')
    if(s.page!=='LEGS') return need('cdu-legs',cdu,'按 LEGS，逐行核对名称。',r=>r.state.page==='LEGS')
    const original=avionicsRoute(start)
    const cancel=start==='A'&&!seen.restored
    const initial=routeMatches(s.active,original)
    // 提前执行后允许在原位恢复。退回起点只为补做漏掉的取证。
    const target=targetRow[start]
    const restore=!initial&&(!seen.original||cancel||!seen.executed&&s.active[target]===goal[target])
    const expected=restore?original:goal
    const route=s.pendingChange||s.active
    let slot=route.findIndex((fix,i)=>fix!==expected[i])
    const clear=need('cdu-clr',cdu,'按 CLR 清空仍在暂存行的字符。',r=>!r.state.scratchpad)
    if(!s.pendingChange&&initial&&(!seen.original||cancel&&seen.cancel))
      return s.scratchpad?clear:need('cdu',cdu,'点读原计划 ACT LEGS，核对修改前的顺序。',r=>!!(cancel&&seen.cancel?r.seen.restored:r.seen.original))
    if(s.pendingChange&&!restore&&(!seen.original||!seen.sent&&route[target]===goal[target]))
      return need('lsk-6l',cdu,'本次修改或读回不全。按 ERASE 左边的 6L，恢复后重查。',r=>!r.state.pendingChange)
    if(slot>=0) {
      const occupied=route.indexOf(expected[slot])
      if(occupied>=0) slot=occupied
      const overlap=route.includes(expected[slot])
      const fix=overlap?trainingFixes.find(item=>!route.includes(item)&&!expected.includes(item))!:expected[slot]
      if(!fix.startsWith(s.scratchpad)) return need('cdu-clr',cdu,'按 CLR 退格，核对目标 '+fix+'。',r=>fix.startsWith(r.state.scratchpad))
      if(s.scratchpad!==fix) return need(`cdu-${fix[s.scratchpad.length]}`,cdu,
        (occupied>=0?'先改第 '+(slot+1)+' 行，腾出 '+route[slot]+'。':restore?'先还原本题原点，再重新练习。':'')+'逐字输入 '+fix+'。',r=>r.state.scratchpad===fix.slice(0,s.scratchpad.length+1))
      if(!seen.scratch) return need('cdu',cdu,'点 CDU 屏读最下方的暂存行。',r=>!!r.seen.scratch&&r.state.scratchpad===fix)
      return need(lineKeys[slot],cdu,'按左侧第 '+(slot+1)+' 枚行键。',r=>(r.state.pendingChange||r.state.active)[slot]===fix)
    }
    if(s.scratchpad) return clear
    if(s.pendingChange) {
      if(restore) return need('exec',cdu,'原顺序已恢复到 MOD，按 EXEC 还原起点。',r=>routeMatches(r.state.active,original))
      if(!seen.mod) return need('cdu',cdu,'点读 MOD 页，再看 EXEC 灯条。',r=>!!r.seen.mod)
      if(cancel) return need('lsk-6l',cdu,'按 ERASE 左侧的 6L，再核对原计划。',r=>!!r.seen.cancel)
      return need('exec',cdu,'核对完成，按实体 EXEC。',r=>!!r.seen.executed)
    }
    if(!seen.legs) return need('cdu',cdu,'点读 ACT LEGS 有效顺序。',r=>!!r.seen.legs)
    if(!seen.nd) return need('nd','机长内屏 · 导航显示','点读 ND 洋红色航线和三个航点。',r=>!!r.seen.nd)
    return
  }
  if(start==='atc-A'||start==='atc-B') {
    const atc='后电子台 · ATC / TCAS'
    const unit=start==='atc-A'?1:2
    if(s.unit!==unit) return need('xpdr-select',atc,'点 1 / 2 拨杆，选 ATC '+unit+'。',r=>r.state.unit===unit)
    if(s.mode!==0) return need('xpdr-mode',atc,'先选「左转」，再点方式旋钮，退到 STBY。',r=>r.state.mode===0)
    if(s.code!=='0612'||s.entry) {
      if(!'0612'.startsWith(s.entry)) return need('xpdr-clr',atc,'按 CLR 退出输错的那一位。',r=>'0612'.startsWith(r.state.entry))
      return need((['xpdr-0','xpdr-6','xpdr-1','xpdr-2'] as const)[s.entry.length],atc,'按数字键输入 0612，首位零不能省。',r=>s.entry.length===3?r.state.code==='0612'&&!r.state.entry:r.state.entry==='0612'.slice(0,s.entry.length+1))
    }
    if(!seen.xpdr) return need('xpdr',atc,'点读 ATC 下方的代码窗。',
      r=>!!r.seen.xpdr&&r.state.unit===unit&&r.state.mode===0&&!r.state.entry&&r.state.code==='0612')
    if(!seen['xpdr-select']) return need('xpdr-select',atc,'选「点读」，再点选机拨杆。',r=>!!r.seen['xpdr-select']&&r.state.unit===unit)
    if(!seen['xpdr-mode']) return need('xpdr-mode',atc,'选「点读」，再点方式旋钮。',r=>!!r.seen['xpdr-mode']&&r.state.mode===0)
    return
  }
  const rtp='后电子台左侧 · RTP',acp='后电子台左侧 · ACP'
  if(s.vhf!==1) return need('rtp-1',rtp,'在频率窗下方选择 VHF 2。',r=>r.state.vhf===1)
  const {active,standby}=s.radios[1],target=radioChannel(start)
  if(active!==target) {
    if(Math.floor(standby/1000)!==Math.floor(target/1000)) return need('rtp-coarse',rtp,'转外圈改变待用频率的小数点前部分。',r=>Math.floor(r.state.radios[1].standby/1000)===Math.floor(target/1000))
    if(standby!==target) return need('rtp-fine',rtp,'转白色内圈微调待用频率。',r=>r.state.radios[1].standby===target)
    return need('rtp-swap',rtp,'按两窗之间的换频键。',r=>r.state.radios[1].active===target)
  }
  if(!s.monitor) return need('audio-1',acp,'选「自动」，按 VHF 2 发话键下方的接收钮。',r=>r.state.monitor)
  if(!s.volume) return need('audio-1',acp,'选择「右转」，把接收音量调高。',r=>!!r.state.volume)
  if(!seen['rtp-on-1']) return need('rtp-on-1',rtp,'点读 VHF 2 按键上沿的灯条。',r=>!!r.seen['rtp-on-1']&&r.state.vhf===1)
  if(!seen['rtp-active']) return need('rtp-active',rtp,'点读左侧 ACTIVE 窗。',r=>!!r.seen['rtp-active']&&r.state.vhf===1&&r.state.radios[1].active===target)
  if(!seen['audio-1']) return need('audio-1',acp,'接收已开。选「点读」核对 VHF 2 接收音量钮，保留接收。',r=>!!r.seen['audio-1']&&r.state.monitor&&!!r.state.volume)
}

export function avionicsComplete(r:AvionicsRound) {
  return r.answer===avionicsCases[r.start].correct&&!nextAvionicsCheck(r)
}
