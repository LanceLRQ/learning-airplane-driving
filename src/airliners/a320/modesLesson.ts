import { assign, setup } from 'xstate'
import type { Action } from './cockpit'
import { initialModes, modeReadings, operateModes, type ModeControl, type Modes, type ModeVariant } from './modes'

export const modeTopics={
  track:{title:'航向与预位',tablet:'hdg',principle:'旋转先看窗口。拉出选择航向，推入请求 NAV。现在执行的模式在第三列上行，蓝字还在等待交汇。'},
  profile:{title:'高度与截获',tablet:'alt',principle:'左列看推力，第二列看纵向。拉出请求开放爬降，推入请求按剖面管理，还要符合飞行阶段并且 NAV 生效。'},
  level:{title:'垂直速度与调平',tablet:'vs',principle:'右端的推入有独立含义。拉出使用选定的垂直速度，推入请求调平，注意第二列的模式和数字。'},
  thrust:{title:'速度与推力',tablet:'athr',principle:'速度带上青色目标来自选择，品红色来自管理。推力工作方式在第一列，右下角蓝色 A/THR 表示预位，白色表示工作。'},
  manual:{title:'指引与断开',tablet:'fd',principle:'右列从上到下核对 AP、两侧 FD 和 A/THR。侧杆与推力杆上的红钮分别退出对应系统。'}
}
export type ModeTopic=keyof typeof modeTopics
export const readLabels={fcu:'FCU 窗口',thrust:'FMA 推力',vertical:'FMA 纵向',lateral:'FMA 横向',status:'FMA 右列','speed-band':'PFD 速度带'}
export type ModeRead=keyof typeof readLabels
type Input={topic:ModeTopic;variant:ModeVariant}
type Frame={type:'control';id:ModeControl;action?:Action}|{type:'read';id:ModeRead}|{type:'tick'}|{type:'answer';choice:string}
export type ModeEvent=Frame|({type:'reset'} & Input)
type Evidence='armed'|'captured'|'open'|'managed'|'power'|'star'|'hold'|'selected'|'speed'|'rate'|'pushed'|'level'|
  'manual'|'active'|'side'|'disconnect'|'red'|'final'
export type ModeRound=Input & {
  state:Modes
  seen:Partial<Record<Evidence,true>>
  history:{event:Frame;state:Modes}[]
  answer?:string
  complete:boolean
}

export function initialModeRound({topic,variant}:Input):ModeRound {
  return {topic,variant,state:initialModes(topic==='level'?'profile':topic,variant),history:[],seen:{},complete:false,answer:undefined}
}

export function modeTask({state:{sample:b},topic,variant}:ModeRound) {
  const rate=b.rate>0?'+200':'−200'
  const [task,correct,...choices]={
    track:['暂离航线，选航向 '+b.intercept+'° 交汇。请求跟回 '+b.waypoint+' 航段，点读横向预位，播放仪表，截获后再点读。',
      'HDG · NAV 预位 → NAV','NAV · HDG 预位 → HDG','HDG → HDG'],
    profile:['目标 '+b.target+' ft。先点读开放模式，再点读同目标的管理模式和推力。播放仪表，分别点读截获和保持。',
      b.phase==='CLB'?'THR CLB · CLB → ALT* → ALT':'THR IDLE · DES → ALT* → ALT',
      'SPEED · ALT → ALT* → V/S',b.phase==='CLB'?'THR CLB · OP CLB → ALT':'THR IDLE · OP DES → ALT'],
    level:['设垂直速度 '+rate+' ft/min，接通后点读纵向。用调平动作回零，再点读纵向。',
      'V/S '+rate+' → V/S 0','ALT → V/S 0','V/S '+rate+' → ALT'],
    thrust:['点读推力和右列的预位。选择 '+b.speed+' kt，再交回管理，两次都点读速度带。将双杆收至 CL，复读推力与右列。',
      'MAN MCT · 预位 → SPEED · 工作','SPEED · 预位 → MAN MCT · 工作','MAN MCT · 工作 → SPEED · 退出'],
    manual:['点读右列。接通 AP'+(variant==='A'?1:2)+' 与自动推力，点读后用侧杆红钮退出 AP，再点读。用推力杆红钮退出自动推力，关机长 FD，复读右列。',
      'AP 退出 · 仅右 FD · A/THR 退出','AP 退出 · 两侧 FD · A/THR 工作','AP 接通 · 仅左 FD · A/THR 退出']
  }[topic]
  choices.splice((Object.keys(modeTopics).indexOf(topic)+(variant==='B'?1:0))%3,0,correct)
  return {task,correct,choices}
}

type Target=ModeRead|ModeControl|'play'|'reset'
export function nextModeCheck({topic,variant,seen,state:s}:ModeRound) {
  const b=s.sample,r=modeReadings(s)!
  function need(target:Target,hint:string,met?:(round:ModeRound)=>boolean) {
    const region=target==='play'||target==='reset'?'固定情景':target==='fd'?'遮光板 · 机长 EFIS':target==='ap-disc'?'左侧台 · 侧杆':
      target.startsWith('disc-')||target.startsWith('thrust-')?'中央台 · 双推力杆':target==='speed-band'?'机长 PFD · 左侧':
      target in readLabels?'机长 PFD · 顶端模式栏':'遮光板 · FCU'
    return {target,region,hint,met}
  }
  if(topic==='manual') {
    const ap=variant==='A'?1:2
    if(!seen.manual) {
      if(s.autopilot) return need('ap-disc','按侧杆头部红钮退出 AP。',r=>!r.state.autopilot)
      if(s.autoThrust) return need('disc-1','按推力杆外侧红钮退出自动推力。',r=>!r.state.autoThrust)
      if(!s.fd) return need('fd','接通机长侧 FD。',r=>r.state.fd)
      return need('status','点右列，确认只有 1 FD 2。',r=>!!r.seen.manual)
    }
    if(!seen.disconnect) {
      if(!s.fd) return need('fd','打开机长 FD。',r=>r.state.fd)
      if(s.lever!=='CL') return need('thrust-1','把双杆收至 CL。',r=>r.state.lever==='CL')
      if(!s.autoThrust) return need('athr','按 A/THR，回主屏核对右下角。',r=>r.state.autoThrust)
      if(!seen.side) {
        if(s.autopilot!==ap) return need(ap===1?'ap-1':'ap-2','按 AP'+ap+'。',r=>r.state.autopilot===ap)
        if(!seen.active) return need('status','点右列核对 AP、两侧 FD 与 A/THR。',r=>!!r.seen.active)
        return need('ap-disc','按侧杆顶部红钮。',r=>!!r.seen.side)
      }
      return need('status','再点右列，检查退出 AP 后其余两项。',r=>!!r.seen.disconnect)
    }
    if(s.autopilot) return need('ap-disc','按侧杆头部红钮退出 AP。',r=>!r.state.autopilot)
    if(s.autoThrust) return need('disc-1','按推力杆外侧红钮，退出自动推力。',r=>!r.state.autoThrust && !!r.seen.red)
    if(!seen.red) return need('athr','恢复自动推力，改用推力杆红钮断开。',r=>r.state.autoThrust)
    if(s.fd) return need('fd','按左 EFIS 的 FD。',r=>!r.state.fd)
    if(!seen.final) return need('status','点右列逐项核对最后的状态。',r=>!!r.seen.final)
    return
  }
  if(topic==='thrust') {
    if(!s.autoThrust) return need('athr','按 A/THR，再看右下角。')
    if(!seen.manual||!seen.armed) {
      if(s.lever!=='MCT') return need('thrust-1','将双杆前推到 MCT，观察蓝色预位。')
      return need(!seen.manual?'thrust':'status','分别点读左列 MAN MCT 与右列的蓝色 A/THR。')
    }
    if(!seen.selected) {
      if(r.speedWindow!==String(b.speed)) return need('speed','旋转左端大旋钮，把 SPD 窗调到 '+b.speed+'。')
      if(s.managedSpeed) return need('speed','拉出 SPD，选用这个数字。')
      return need('speed-band','点机长屏左侧速度带，读青色速度目标。')
    }
    if(!s.managedSpeed||s.preview.speed) return need('speed','推入 SPD，交回管理。')
    if(!seen.speed) return need('speed-band','点速度带，读品红色目标。')
    if(s.lever!=='CL') return need('thrust-1','点任一推力杆，将双杆从 MCT 同步收回 CL。')
    if(r.thrust!=='SPEED') return need('vs','推入 V/S 调平，核对推力模式。')
    if(!seen.power||!seen.active) return need(!seen.power?'thrust':'status','点读左列 SPEED 和右列白色 A/THR。')
    return
  }
  if(s.track) return need('reference','按 FCU 中央切换键，回到 HDG 和 V/S。',r=>!r.state.track)
  if(topic==='level') {
    if(!seen.rate) {
      if(s.selected.vs!==b.rate || s.vertical!=='V/S' && !s.preview.vs) return need('vs','转动最右旋钮，把 V/S 调到 '+b.rate+'。')
      if(s.vertical!=='V/S') return need('vs','拉出 V/S。')
      return need('vertical','点第二列核对当前垂直速度目标。')
    }
    if(!seen.pushed) return need('vs','推入最右的 V/S 旋钮，请求调平。')
    if(!seen.level) return need('vertical','点第二列核对 V/S 目标为零。')
    return
  }
  if(!s.autopilot) return need('ap-1','此片段由 AP 跟随指引，按 AP1。',r=>!!r.state.autopilot)
  if(topic==='track') {
    if(!seen.armed) {
      if(!s.navActive && !s.navArmed && !s.remaining && s.selected.hdg===b.intercept) return need('hdg','推入回到 NAV，再拉出飞离航线重新练习。',r=>r.state.navActive)
      if(r.headingWindow!==String(b.intercept)) return need('hdg','转动 HDG 预选 '+b.intercept+'°。',r=>!r.state.track && modeReadings(r.state)?.headingWindow===String(b.intercept))
      if(s.navActive) return need('hdg','拉出 HDG 选择航向。',r=>!r.state.navActive && r.state.selected.hdg===b.intercept)
      if(!s.navArmed) return need('hdg','推入 HDG 请求 NAV。',r=>r.state.navArmed && r.state.selected.hdg===b.intercept)
      return need('lateral','点第三列，留意上下两行。',r=>!!r.seen.armed)
    }
    if(!s.navActive) return need('play','播放仪表，保持交汇航向，等到航段靠近。',r=>r.state.navActive && !!r.seen.armed)
    if(!seen.captured) return need('lateral','点第三列确认 NAV 转为生效。',r=>!!r.seen.captured)
    return
  }
  if(!s.autoThrust) return need('athr','按 A/THR 接通自动推力。',r=>r.state.autoThrust)
  if(s.lever!=='CL') return need('thrust-1','收回到 CL，让自动推力工作。',r=>r.state.lever==='CL')
  if(!s.navActive) return need('hdg','先恢复 NAV。选 '+b.intercept+'°、推入 HDG 后播放仪表。',r=>r.state.navActive)
  if((s.altitude===b.target && !seen.star) || (s.altitude-b.target)*b.rate>0)
    return need('reset','已越过要读的阶段。重置本题，在截获时停下点读。')
  if(s.selected.alt!==b.target) {
    if(s.step!==100) return need('alt-step','将步进选择环左转到 100。',r=>r.state.step===100)
    return need('alt','旋转 ALT 设 '+b.target+' ft，先看保持模式。',r=>r.state.selected.alt===b.target)
  }
  if(s.vertical==='ALT*') {
    if(!seen.managed||!seen.power) return need('reset','尚未核对管理模式与推力，重置后先点读再播放。')
    if(!seen.star) return need('vertical','点第二列的 ALT*，星号表示正在截获。',r=>!!r.seen.star)
    return need('play','继续播放仪表，观察星号消失。',r=>r.state.vertical==='ALT' && r.state.altitude===b.target && !!r.seen.star)
  }
  if(s.altitude===b.target && s.vertical==='ALT') {
    if(!seen.hold) return need('vertical','点第二列核对 ALT 保持。',r=>!!r.seen.hold)
    return
  }
  if(!seen.open) return s.vertical==='OP '+b.phase?
    need('vertical','点读第二列开放模式与蓝色 ALT。',r=>!!r.seen.open):
    need('alt','拉出 ALT 请求开放爬降。',r=>r.state.vertical==='OP '+b.phase && r.state.selected.alt===b.target)
  if(s.vertical!==b.phase) return need('alt','推入 ALT 请求按剖面管理。',r=>r.state.vertical===b.phase && r.state.selected.alt===b.target)
  if(!seen.managed||!seen.power) return need(!seen.managed?'vertical':'thrust','分别点读第二列的管理模式与第一列推力。',r=>!!r.seen[!seen.managed?'managed':'power'])
  return need('play','播放仪表，等高度接近目标再读第二列。',r=>r.state.vertical==='ALT*' && !!r.seen.managed && !!r.seen.power)
}

// 中间证据来自当时点中的那一列。终态改变后必须重读，不能用之前的读数交卷。
export function observeMode(r:ModeRound,event:Exclude<Frame,{type:'answer'}>) {
  const old=r.state
  const state=event.type==='read'?old:operateModes(old,event.type==='tick'?'tick':event.id,event.type==='control'?event.action:undefined)
  const id=event.type==='read'?event.id:undefined
  const s=state,b=s.sample,i=modeReadings(s),seen={...r.seen}
  if(i) switch(r.topic) {
    case 'track':
      if(!s.navActive || !s.autopilot || s.track) delete seen.captured
      if(!s.navActive && (!s.navArmed || s.selected.hdg!==b.intercept || s.track)) delete seen.armed
      if(id==='lateral' && i.lateral==='HDG' && s.navArmed && s.selected.hdg===b.intercept) seen.armed=true
      if(id==='lateral' && s.navActive && !s.remaining && seen.armed) seen.captured=true
      break
    case 'profile':
      if(s.selected.alt!==b.target || s.vertical!=='ALT' || !s.autopilot || !s.navActive || i.athr!=='active') delete seen.hold
      if(![b.phase,'ALT*','ALT'].includes(s.vertical) || s.selected.alt!==b.target || !s.navActive || i.athr!=='active') {
        delete seen.managed
        delete seen.power
        delete seen.star
      }
      if(s.selected.alt===b.target && s.navActive && i.athr==='active') {
        if(id==='vertical' && s.vertical==='OP '+b.phase) seen.open=true
        if(seen.open && s.vertical===b.phase && i.verticalArmed==='ALT') {
          if(id==='vertical') seen.managed=true
          if(id==='thrust') seen.power=true
        }
        if(id==='vertical' && s.vertical==='ALT*' && seen.managed && seen.power) seen.star=true
        if(id==='vertical' && s.vertical==='ALT' && s.altitude===b.target && seen.star) seen.hold=true
      }
      break
    case 'level':
      if(id==='vertical' && i.vertical==='V/S' && s.selected.vs===b.rate) seen.rate=true
      if(i.vertical!=='V/S'||s.selected.vs!==0) {delete seen.level;delete seen.pushed}
      if(seen.rate && event.type==='control' && event.id==='vs' && event.action==='push') seen.pushed=true
      if(id==='vertical' && seen.pushed) seen.level=true
      break
    case 'thrust':
      if(i.athr==='armed') {
        if(id==='thrust') seen.manual=true
        if(id==='status') seen.armed=true
      }
      if(!s.managedSpeed||s.preview.speed) delete seen.speed
      if(id==='speed-band' && i.speedTarget===b.speed) {
        if(!s.managedSpeed) seen.selected=true
        else if(seen.selected && !s.preview.speed) seen.speed=true
      }
      if(i.thrust!=='SPEED') {delete seen.power;delete seen.active}
      else if(seen.manual && seen.armed) {
        if(id==='thrust') seen.power=true
        if(id==='status') seen.active=true
      }
      break
    case 'manual':
      if(s.autopilot||s.autoThrust||s.fd) delete seen.final
      if(s.autopilot) delete seen.side
      if(s.autoThrust) delete seen.red
      if(id==='status' && !s.autopilot && !s.autoThrust && s.fd) seen.manual=true
      if(id==='status' && seen.manual && s.autopilot===(r.variant==='A'?1:2) && i.athr==='active' && s.fd) seen.active=true
      if(event.type==='control' && event.id==='ap-disc' && old.autopilot===(r.variant==='A'?1:2) && seen.active) seen.side=true
      if(id==='status' && seen.side && s.fd && i.athr==='active') seen.disconnect=true
      if(event.type==='control' && event.id.startsWith('disc-') && old.autoThrust && seen.disconnect) seen.red=true
      if(id==='status' && !s.autopilot && !s.autoThrust && !s.fd && seen.red) seen.final=true
      break
  }
  return {state,seen,answer:undefined,complete:false,history:[...r.history,{event,state}]}
}

export const modeLesson=setup({
  types:{input:{} as Input,context:{} as ModeRound,events:{} as ModeEvent}
}).createMachine({
  context:({input})=>initialModeRound(input),
  on:{
    reset:{actions:assign(({event})=>initialModeRound(event))},
    control:{actions:assign(({context,event})=>observeMode(context,event))},
    read:{actions:assign(({context,event})=>observeMode(context,event))},
    tick:{actions:assign(({context,event})=>observeMode(context,event))},
    answer:{actions:assign(({context,event})=>({
      answer:event.choice,complete:event.choice===modeTask(context).correct && !nextModeCheck(context),
      history:[...context.history,{event,state:context.state}]
    }))}
  }
})
