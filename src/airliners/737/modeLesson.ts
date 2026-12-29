import { assign, setup } from 'xstate'
import { initialModes, modeReading, operateModes, type Modes, type ModeStart, type ModeStep, type ModeAction } from './modes'

const warning='先点读 PFD。退出后点读对应闪灯和 PFD，确认告警，再点读 PFD。'
const retain='机长主屏顶端从左到右读自动油门、横向、纵向。下方看控制状态，姿态区看指引杆。'
export const modeCases={
  manual:{title:'A　手飞到接通',tablet:'fd',principle:retain,
    task:'无有效航段。设航向 090°，只用机长指引选择航向、保持当前高度，点读 PFD。接通 A 通道，推进至目标再点读 PFD。',
    question:'第一次读屏时，谁在操纵？',choices:['自动驾驶','手飞，有指引','自动油门'],correct:1},
  nav:{title:'B　等待与跟随',tablet:'lnav',principle:'导航线给出航段。横向栏上行是当前模式，下行是等待中的模式。',
    task:'点读机长 ND 的有效点。横向栏未预位时请求 LNAV，点读 PFD 等待状态。将航向设到本题切入线 090°，推进后再点读 PFD。',
    question:'等待时，横向仍按什么引导？',choices:['HDG SEL','LNAV','V/S'],correct:0},
  vertical:{title:'C　高度截获',tablet:'vs',principle:'先比较高度窗与实际高度。看清升降率的正负号，每次推进前后读纵向栏。',
    task:'预选 10300 ft，点读 PFD 当前保持。设 +200 ft/min，点读 PFD，再分次推进，分别点读截获和保持。',
    question:'到达目标并改平时，纵向栏是什么？',choices:['V/S','ALT ACQ','ALT HOLD'],correct:2},
  speed:{title:'D　预位与调速',tablet:'at-arm',principle:'速度窗给出目标，主屏左上白色 ARM 表示预位，MCP SPD 表示已调速。C/O 切换单位。',
    task:'设 242 kt。预位自动油门并点读 PFD，随后启用调速，推进并点读实际速度与主屏模式。',
    question:'调速生效时，左栏是什么？',choices:['ARM','MCP SPD','ALT HOLD'],correct:1},
  ap:{title:'E　只断自动驾驶',tablet:'ap-disc',principle:retain,
    task:'保留自动调速和机长指引，只断开自动驾驶。'+warning,
    question:'确认告警后还保留什么？',choices:['自动调速和指引','自动驾驶和指引','只有指引'],correct:0},
  at:{title:'F　只断自动油门',tablet:'at-disc',principle:retain,
    task:'保留自动驾驶和机长指引，用推力手柄退出自动油门。'+warning,
    question:'确认告警后还保留什么？',choices:['只有指引','自动调速和指引','自动驾驶和指引'],correct:2},
  bar:{title:'G　接通被阻止',tablet:'disengage',principle:'接通键与断开横杆在同一区域。检查横杆、告警以及主屏控制状态。',
    task:'先尝试接通 B 通道。点读 A/P 闪灯和 PFD，确认告警，排除阻碍。重新接通 B 通道后点读 PFD。',
    question:'最初为什么没有接通？',choices:['没有航段','断开横杆放下','航向窗未改'],correct:1}
}

type Input={id:ModeAction;step?:ModeStep}
type Event=({type:'touch'}&Input)|{type:'answer';choice:number}|{type:'reset';start:ModeStart}
type Seen=Partial<Record<'nd'|'before'|'vs'|'capture'|'lamp'|'off'|'pfd',boolean>>
export type ModeRound={
  start:ModeStart;state:Modes;seen:Seen;answer?:number
  history:{state:Modes;id?:ModeAction;step?:ModeStep;choice?:number}[]
}

export function round(start:ModeStart):ModeRound {
  return {start,state:initialModes(start),seen:{},history:[],answer:undefined}
}

export function observe(r:ModeRound,{id,step}:Input):ModeRound {
  const prev=r.state
  if(prev.paused&&id!=='pause') return r
  const s=operateModes(prev,id,step)
  const seen={...r.seen}
  const read=id==='pfd'&&!!modeReading(s,id)
  if(id!=='pause'&&s!==prev) seen.pfd=false
  if(read) seen.pfd=true
  if(id==='nd'&&modeReading(s,id)===s.leg) seen.nd=true
  // 只有屏幕和灯的独立读回能留下中途证据。提示、答案、动画均不进入这一分支。
  switch(r.start) {
    case 'manual':
      if(read&&s.fd&&!s['right-fd']&&!s.autopilot&&s.roll==='HDG SEL'&&s.pitch==='ALT HOLD'&&(s.heading-90)%360===0) seen.before=true
      break
    case 'nav':
      if(read&&s.autopilot&&s.armed&&s.roll==='HDG SEL') seen.before=true
      break
    case 'vertical':
      if(read&&s.autopilot&&s.altitude===10300) {
        if(s.pitch==='ALT HOLD'&&s.actualAltitude===10000) seen.before=true
        if(s.pitch==='V/S'&&s.vs===200&&seen.before&&s.actualAltitude<10300) seen.vs=true
        if(s.pitch==='ALT ACQ'&&s.vs===200&&seen.vs&&s.actualAltitude<10300) seen.capture=true
      }
      break
    case 'speed':
      if(read&&s.thrust==='ARM'&&s.speed===242&&!s.mach) seen.before=true
      break
    case 'bar':case 'ap':case 'at':{
      const bar=r.start==='bar',at=r.start==='at'
      const alarm=at?s.atAlert:s.apAlert
      const wasAlarm=at?prev.atAlert:prev.apAlert
      const lost=at?!s.autopilot||s.thrust==='ARM':s.thrust!=='MCP SPD'
      const reconnected=!bar&&(at?!prev.thrust&&!!s.thrust:!prev.autopilot&&s.autopilot)
      const missed=wasAlarm&&!alarm&&(!seen.lamp||!seen.off)
      const raised=!at&&wasAlarm&&prev.bar&&!s.bar
      const attempt=!at&&step!=='read'&&(id==='cmd-a'||id==='cmd-b')
      // 同一盏灯也可能表示接通受阻。确认前须读齐本次告警，不能跨抬杆、重接或另一事件补读。
      if(!s.fd||lost||reconnected||missed||raised) {
        seen.before=seen.lamp=seen.off=false
      } else if(alarm&&(!wasAlarm||attempt)) {
        if(bar) seen.before=!wasAlarm&&id==='cmd-b'&&s.bar&&!!s.roll&&!!s.pitch
        else seen.before=seen.before&&(at?id.startsWith('at-disc-'):prev.autopilot&&!s.autopilot)
        seen.lamp=seen.off=false
      }
      if(!bar&&read&&s.autopilot&&s.thrust==='MCP SPD'&&s.fd&&!s.apAlert&&!s.atAlert) seen.before=true
      if(seen.before&&alarm) {
        if(step==='read'&&id.endsWith(at?'reset-1':'reset-0')&&modeReading(s,id)) seen.lamp=true
        if(read) seen.off=true
      }
      break
    }
  }
  return {...r,state:s,seen,answer:id==='pause'?r.answer:undefined,history:[...r.history,{id,step,state:s}]}
}

export const modeLesson=setup({
  types:{input:{} as ModeStart,context:{} as ModeRound,events:{} as Event}
}).createMachine({
  context:({input})=>round(input),
  on:{
    reset:{actions:assign(({event})=>round(event.start))},
    touch:{actions:assign(({context,event})=>observe(context,event))},
    answer:{actions:assign(({context,event:{choice}})=>context.state.paused?context:{
      answer:choice,history:[...context.history,{state:context.state,choice}]
    })}
  }
})

type Need={target:ModeAction;region:string;hint:string;met:(r:ModeRound)=>boolean}
export function nextModeCheck({start,state:s,seen}:ModeRound):Need|undefined {
  const need=(target:ModeAction,hint:string,met:Need['met'],region='遮光板 · MCP')=>({target,hint,region,met})
  const bar=start==='bar',at=start==='at'
  const disconnect=start==='ap'||at||bar
  const read=(key:keyof Seen)=>need('pfd','点机长外屏，读上沿三栏、下方控制状态和指引杆。',r=>{
    if(key!=='pfd') return !!r.seen[key]
    const {state:v}=r
    // 关掉机长指引会丢失本次断开证据，重新开指引后仍须补全告警和断开读数。
    if(disconnect&&(!r.seen.before||!r.seen.off||!r.seen.lamp)) return false
    return !!r.seen.pfd&&v.fd&&!v.bar&&!v.apAlert&&!v.atAlert&&v.autopilot===s.autopilot&&v.thrust===s.thrust&&
      v.pitch===s.pitch&&v.roll===s.roll&&v.actualAltitude===s.actualAltitude
  },'机长主飞行显示')
  const advance=(met:Need['met'])=>need('advance','推进一个样本，再看机上指示。',met,'固定情景')
  const hdg=(value:number)=>need('heading','转 HEADING 内钮至 '+String(value).padStart(3,'0')+'°。',r=>(r.state.heading-value)%360===0)
  const heading=(s.heading%360+360)%360
  const ap=need('cmd-a','按 CMD A，核对主屏的控制状态。',r=>r.state.autopilot)
  const exit=need('ap-disc','点机长驾驶盘握把的红色断开钮。',r=>!r.state.autopilot&&r.state.apAlert,'机长驾驶盘')
  const resetAp=need('reset-0','用「自动」按 A/P 灯确认告警。',r=>!r.state.apAlert,'机长外屏上方')
  const resetAt=need('reset-1','用「自动」按 A/T 灯确认告警。',r=>!r.state.atAlert,'机长外屏上方')
  if(!s.fd) return need('fd','打开左侧 F/D，观察机长侧。',r=>r.state.fd)
  if(!s.roll) return need('hdg-sel','按 HDG SEL 选择航向引导。',r=>r.state.roll==='HDG SEL')
  if(!s.pitch) return need('alt-hld','按 ALT HLD 保持当前高度。',r=>r.state.pitch==='ALT HOLD')
  if(s.bar&&!bar&&!s.apAlert) return need('disengage','抬回断开横杆。',r=>!r.state.bar)
  if(disconnect) {
    const observed=seen.before&&seen.off&&seen.lamp
    const pending=at?s.atAlert:s.apAlert
    const off=at?!s.thrust:!s.autopilot
    if(seen.before&&pending&&off) {
      if(!seen.lamp) return need(at?'reset-1':'reset-0','选「点读」，再点 '+(at?'A/T':'A/P')+' 闪灯。',r=>!!r.seen.lamp,'机长外屏上方')
      if(!seen.off) return read('off')
    }
    if(s.apAlert) return resetAp
    if(s.atAlert) return resetAt
    if(s.thrust!=='MCP SPD'&&(!at||!observed)) return s.thrust?need('speed-mode','按 SPEED 恢复自动调速。',r=>r.state.thrust==='MCP SPD'):need('at-arm','拨到 A/T ARM 准备调速。',r=>!!r.state.thrust)
    if(bar) {
      if(s.bar===!!observed) return need('disengage',observed?'抬起断开杆，接通条件才恢复。':'先放下横杆，还原无法接通的条件。',r=>r.state.bar!==!!observed)
      if(!observed||!s.autopilot||s.channel!=='B') return need('cmd-b','按 CMD B，观察主屏和断开灯。',r=>r.state.autopilot&&r.state.channel==='B')
    } else {
      if(!s.autopilot&&(at||!observed)) return ap
      if(!seen.before) return read('before')
      if(!observed||!off) return at?need('at-disc-1','按推力手柄外侧的 A/T 断开钮。',r=>!r.state.thrust&&r.state.atAlert,'中央台 · 推力手柄'):exit
    }
  } else {
    if(s.apAlert) return resetAp
    if(s.atAlert) return resetAt
    if(start!=='manual'&&!s.autopilot) return ap
    if(start==='manual') {
      if(s['right-fd']) return need('right-fd','本题只保留机长指引，关掉右侧 F/D。',r=>!r.state['right-fd'])
      if(heading!==90) return hdg(90)
      if(s.pitch!=='ALT HOLD') return need('alt-hld','选择 ALT HLD。',r=>r.state.pitch==='ALT HOLD')
      if(!seen.before) return s.autopilot?exit:read('before')
      if(!s.autopilot||s.channel!=='A') return ap
      if(s.actualHeading!==90) return advance(r=>r.state.actualHeading===90)
    }
    if(start==='nav') {
      if(!seen.nd) return need('nd','点机长内屏，核对有效航点。',r=>!!r.seen.nd,'机长导航显示')
      if(!seen.before&&s.actualHeading===90) {
        if(s.roll==='LNAV') return need('hdg-sel','先选 HDG SEL，离开切入线重看预位。',r=>r.state.roll==='HDG SEL')
        return heading===90?hdg(88):advance(r=>r.state.actualHeading!==90)
      }
      if(!s.armed&&s.roll!=='LNAV') return need('lnav','按 LNAV，再看横向栏的上下两行。',r=>r.state.armed||r.state.roll==='LNAV')
      if(!seen.before) return read('before')
      if(heading!==90) return hdg(90)
      if(s.roll!=='LNAV') return advance(r=>r.state.roll==='LNAV')
    }
    if(start==='vertical') {
      const restore=!seen.before&&s.actualAltitude!==10000||!seen.capture&&s.actualAltitude>=10300
      const target=restore?10000:10300
      if(s.altitude!==target) return need('altitude','转高度窗至 '+target+' ft。'+(restore?'先恢复到原高度，补读漏过的状态。':''),r=>r.state.altitude===target)
      if(s.actualAltitude===target) {
        if(s.pitch!=='ALT HOLD') return need('alt-hld','按 ALT HLD 保持当前高度。',r=>r.state.pitch==='ALT HOLD')
      } else if(!seen.before&&!restore) return s.pitch!=='ALT HOLD'?need('alt-hld','先选择 ALT HLD。',r=>r.state.pitch==='ALT HOLD'):read('before')
      else if(s.pitch==='ALT ACQ') {
        if(!restore&&s.vs===200&&seen.vs&&!seen.capture) return read('capture')
        return advance(r=>r.state.actualAltitude===target&&r.state.pitch==='ALT HOLD')
      } else {
        if(s.pitch!=='V/S') return need('vs-mode','按 V/S 打开垂直速度窗。',r=>r.state.pitch==='V/S')
        const rate=s.actualAltitude<target?200:-200
        if(s.vs!==rate) return need('vs','用「'+(s.vs<rate?'右转 / UP':'左转 / DN')+'」滚到 '+(rate>0?'+':'')+rate+' ft/min。',r=>r.state.vs===rate&&r.state.pitch==='V/S')
        return !restore&&!seen.vs?read('vs'):advance(r=>
          r.state.vs===rate&&r.state.altitude===target&&(r.state.actualAltitude-s.actualAltitude)*rate>0)
      }
    }
    if(start==='speed') {
      if(s.mach) return need('co','按 C/O 回到 IAS。',r=>!r.state.mach)
      if(s.speed!==242) return need('speed','转 IAS/MACH 旋钮至 242 kt。',r=>r.state.speed===242)
      if(!s.thrust) return need('at-arm','将 A/T 拨到 ARM。',r=>!!r.state.thrust)
      if(!seen.before) return s.thrust==='ARM'?read('before'):need('speed-mode','再次按 SPEED 回到预位。',r=>r.state.thrust==='ARM')
      if(s.thrust!=='MCP SPD') return need('speed-mode','按 SPEED，核对左栏调速模式。',r=>r.state.thrust==='MCP SPD')
      if(s.actualSpeed!==242) return advance(r=>r.state.actualSpeed===242)
    }
  }
  if(!seen.pfd) return read('pfd')
}

export function modesComplete(r:ModeRound) {
  return r.answer===modeCases[r.start].correct&&!nextModeCheck(r)
}
