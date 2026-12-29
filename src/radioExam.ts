import { registeredCode } from './transponder'
import { radioTargets as targets } from './groundProgress'
import type { Pick, Screen } from './assessment'
import { comPair, comVolume, initialPanel, mhz, navMHz, navPair, navVolume, readings, type Command, type Panel } from './panel'

export const cards={
  comA:{kind:'com',radio:2,mic:1},comB:{kind:'com',radio:1,mic:2},
  navA:{kind:'nav',radio:1,freq:11225},navB:{kind:'nav',radio:2,freq:11220},
  xpdrA:{kind:'xpdr',code:'0421',mode:'ALT'},xpdrB:{kind:'xpdr',code:'3614',mode:'ON'}
} as const
export type RadioPaper=keyof typeof cards
export const subjects={com:'通信',nav:'导航',xpdr:'应答机'}
export { targets }
type Target=keyof typeof targets
type Finding={target:Target;at:number;detail:string}
export type RadioRound={
  paper:RadioPaper
  drill?:Target
  swapped?:number
  programmed?:number
  tx?:{radio:number;at:number;released?:number}
  pick?:Pick
  choice?:string
  stale?:number
  result?:{duration:number;issues:Finding[]}
}

export function radioGoal(id:RadioPaper) {
  const card=cards[id]
  switch (card.kind) {
    case 'com': return '保留 COM'+card.mic+' 原现用。将 COM'+card.radio+' 换到 120.825 并加听天气。用 COM'+card.mic+' 发话一次，松开 PTT。'
    case 'nav': return '将 NAV'+card.radio+' 换到 '+navMHz(card.freq)+'，监听该台并打开识别音。点屏上该行现用频率，判断收到的台标。'
    case 'xpdr': return '设置应答机 '+card.code+'，模式 '+card.mode+'。在主屏点选已生效的代码与模式，记录读数。'
  }
}

export function radioPanel(id:RadioPaper,drill?:Target) {
  const p=initialPanel('powered')
  if (id==='comB') Object.assign(p.controls,{COM:121850,Mic1:0,Mic2:1,Listen1:0,Listen2:1})
  if (id==='navA') p.controls.NAV=11220
  if (id==='navB') Object.assign(p.nav,{active2:11395,standby2:11225})
  if (id==='xpdrB') Object.assign(p.xpdr,{code:'4520',mode:'ALT',immediate:true})
  const card=cards[id]
  if (card.kind==='com' && drill==='ptt') {
    if (card.radio===1) p.com.active1=120825
    else p.com.active2=120825
  }
  if (card.kind==='nav' && drill==='station') {
    p.nav.selected=card.radio
    if (card.radio===1) p.nav.active1=card.freq
    else p.nav.active2=card.freq
  }
  if (card.kind==='xpdr') {
    if (drill==='mode' || drill==='read') p.xpdr.code=card.code
    if (drill==='code' || drill==='read') p.xpdr.mode=card.mode
  }
  return p
}

// 只认本题在当前供电周期内的真实换频、发话与读数。改错可以重取，回放不进入观察器。
export function radioTransition(round:RadioRound,a:Panel,b:Panel,at:number,input?:Command):RadioRound {
  if (round.result) return round
  const card=cards[round.paper]
  const stale=round.pick || round.tx || round.swapped!==undefined ? at : round.stale
  const reset:RadioRound={paper:round.paper,drill:round.drill,stale}
  const r=readings(b)
  if (r.pfd!=='on' || r.mfd!=='on') return reset
  if (card.kind==='xpdr') {
    if (registeredCode(a.xpdr,b.xpdr,input)) return {...reset,programmed:at}
    if (a.xpdr.mode!==b.xpdr.mode || a.xpdr.page!=='code' && b.xpdr.page==='code')
      return {...reset,programmed:round.programmed}
    return round
  }
  const n=card.radio, first=n===1
  if (card.kind==='nav') {
    if (a.nav===b.nav && a.controls===b.controls) return round
    if (navPair(a,n)[0]!==navPair(b,n)[0]) return input?.type==='NAV' && input.action==='swap'?{...reset,swapped:at}:reset
    if (a.controls.NavListen1!==b.controls.NavListen1 && first || a.controls.NavListen2!==b.controls.NavListen2 && !first ||
        (first?a.nav.id1!==b.nav.id1:a.nav.id2!==b.nav.id2) || (navVolume(a,n)===0)!==(navVolume(b,n)===0) || r.audio.tx)
      return {...reset,swapped:round.swapped}
    return round
  }
  const active=comPair(b,n)[0]
  if (active===comPair(b,n)[1]) return reset
  if (active!==comPair(a,n)[0]) return input?.type==='COM' && input.action==='swap'?{...reset,swapped:at}:reset
  const old=readings(a).audio
  const micChanged=comPair(a,card.mic)[0]!==comPair(b,card.mic)[0] || old.mic!==r.audio.mic
  if (micChanged || a.controls.Listen1!==b.controls.Listen1 || a.controls.Listen2!==b.controls.Listen2 ||
      (comVolume(a,n)===0)!==(comVolume(b,n)===0)) return {...reset,swapped:round.swapped}
  if (!old.tx && r.audio.tx) return {...round,tx:{radio:r.audio.tx,at},stale:undefined}
  if (old.tx && !r.audio.tx && round.tx) {
    if (input?.type!=='SET' || input.id!=='PttL' && input.id!=='PttR') return {...reset,swapped:round.swapped}
    return {...round,tx:{...round.tx,released:at}}
  }
  return round
}

export function readRadio(round:RadioRound,p:Panel,screen:Screen,row:number,at:number):RadioRound {
  const card=cards[round.paper]
  if (round.result || card.kind==='com') return round
  const r=readings(p)
  let label='所选位置',value='未选择可用读数'
  if (r.pfd==='on' && r.mfd==='on' && row===11 && screen==='display' && p.xpdr.page!=='code') {
    label='XPDR'
    value=p.xpdr.code+' '+p.xpdr.mode
  } else if (r.pfd==='on' && r.mfd==='on' && !r.audio.tx && (row===6 || row===9)) {
    const n=row===6?1:2
    label='NAV'+n+' 现用'
    value=navMHz(navPair(p,n)[0])
  } else row=0
  return {...round,pick:{screen,row,at,label,value},choice:undefined,stale:undefined}
}

export function assessRadio(round:RadioRound,p:Panel,duration:number) {
  const {paper,pick,choice,tx,swapped,stale,drill}=round
  const card=cards[paper],r=readings(p)
  const issues:Finding[]=[]
  function fail(target:Target,detail:string,at=duration) {
    issues.push({target,detail,at})
  }
  if (r.pfd!=='on' || r.mfd!=='on') fail(drill ?? (card.kind==='com'?'com':card.kind==='nav'?'nav':'code'),'双屏未就绪。恢复 BAT、BUS 2，等自检结束后重新操作。',stale)
  else if (card.kind==='com') {
    const n=card.radio, active=comPair(p,n)[0], original=comPair(radioPanel(paper),card.mic)[0]
    const current=comPair(p,card.mic)[0]
    if (drill==='ptt' && (active!==120825 || current!==original)) fail('ptt','预设频率已改变，请重置本题。')
    if (active!==120825 || swapped===undefined || current!==original)
      fail('com','COM'+n+' 现用 '+mhz(active)+'，需实际换入 120.825。COM'+card.mic+' 应保留 '+mhz(original)+'，现在是 '+mhz(current)+'。',swapped)
    if (!p.controls.Listen1 || !p.controls.Listen2 || !comVolume(p,n))
      fail('ptt','未同时接收两台或天气台音量为零。核对右列两灯及 COM'+n+' 音量。')
    else if (r.audio.mic!==card.mic || tx && tx.radio!==card.mic)
      fail('ptt','指定 COM'+card.mic+' 发话，当前 MIC '+r.audio.mic+'。调谐青框不决定发话台。',tx?.at)
    else if (tx?.released===undefined || r.audio.tx)
      fail('ptt',r.audio.tx?'PTT 尚未松开。':'当前设置下未记录完整发话。双台接收后，在指定台按住 PTT 再松开。',stale)
  } else if (card.kind==='nav') {
    const n=card.radio, first=n===1, active=navPair(p,n)[0]
    const station=(first?r.nav1:r.nav2).station || '无台标'
    if (drill==='station' && active!==card.freq) fail('station','预设频率已改变，请重置本题。')
    if (active!==card.freq || swapped===undefined)
      fail('nav','NAV'+n+' 现用 '+navMHz(active)+'，需要实际换入 '+navMHz(card.freq)+'。',swapped)
    if (!(first?p.controls.NavListen1:p.controls.NavListen2) || !(first?p.nav.id1:p.nav.id2) || !navVolume(p,n) || r.audio.tx)
      fail('station','核对 NAV '+n+' 监听灯、白色 ID 和音量，松开 PTT 后再判读。')
    else if (pick?.row!==(first?6:9) || pick.value!==navMHz(active))
      fail('station','需在当前设置下点选 NAV'+n+' 右侧现用频率。',pick?.at ?? stale)
    else if (choice!==station)
      fail('station','你选了「'+(choice ?? '未作答')+'」。'+navMHz(active)+' 的课堂结果为「'+station+'」。ID 仅表示识别音已选。',pick.at)
  } else {
    const {mode,code,page}=p.xpdr
    if (drill==='read' && (code!==card.code || mode!==card.mode || page==='code'))
      fail('read','预设代码或模式已改变，请重置本题。')
    if (code!==card.code || page==='code' || round.programmed===undefined) fail('code','有效码 '+code+'，目标 '+card.code+'。'+(page==='code'?'核对四位草稿，等它登记为有效码。':'请重新输入四位。'))
    if (mode!==card.mode) fail('mode','当前是 '+mode+'，需选择 '+card.mode+'。')
    if (pick?.row!==11 || pick.screen!=='display' || pick.value!==code+' '+mode)
      fail('read','还没有当前代码和模式的主屏读数。点左屏右下角 XPDR 一栏。',pick?.at ?? stale)
  }
  return {duration,issues:issues.sort((a,b)=>a.at-b.at)}
}
