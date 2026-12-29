import { assign, setup } from 'xstate'
import { fob, initialSystems, operateSystems, systemIndications, wingPumps, type SystemAction, type SystemPage, type Systems, type SystemStart } from './systems'

export const systemCases={
  cold:{
    title:'A　冷舱交接',tablet:'apu-gen',
    task:'两只电瓶自动。先用外电，再交给 APU，保留地勤连接。交接前后点读 ELEC。已有外电时可切 APU 页看启动中的 N、EGT，交接后再读稳定值。',
    principle:'机外有电、选用外电和母线由谁供电，要分别看。电源变化后再取读数。',
    question:'交流来源变化 · 最终外电灯态',
    choices:['EXT PWR → APU GEN · ON','EXT PWR → APU GEN · AVAIL','APU GEN → EXT PWR · ON','EXT PWR → BAT 1 + 2 · AVAIL'],correct:1
  },
  battery:{
    title:'B　无外电启动',tablet:'apu-start',
    task:'地勤不可用。双电瓶启动时先看顶板 START 的 ON 与 AVAIL，交流供电建立且自检结束后再读 APU 和 ELEC 页，保持引气关闭。',
    principle:'电瓶能为启动提供条件，不能凭电压断定交流母线已经受电。留意 START 下半窗与上半窗。',
    question:'交流来源 · 启动键 · 气源',
    choices:['APU GEN · AVAIL · 无引气','BAT 1 + 2 · ON · 无引气','APU GEN · AVAIL · 已供气','APU GEN · ON · 无引气'],correct:0
  },
  bleed:{
    title:'C　动力排查',tablet:'apu-bleed',
    task:'保留原来的机上供电，找出起始画面缺的条件，恢复辅助供气。点读 BLEED 页和上屏备忘。',
    principle:'辅助动力能带发电机，也能输出压缩空气。分别核对两条路径。',
    question:'起始缺项 · 修正后上屏备忘',
    choices:['缺发电 · APU AVAIL','缺外电 · APU BLEED','缺引气 · APU BLEED','缺引气 · APU AVAIL'],correct:2
  },
  pumps:{
    title:'D　油泵与液压',tablet:'fuel-pumps',
    task:'双发停机，外电供电。补齐两对翼泵，单独给黄系统建压。点读 FUEL、HYD 和上屏油量。',
    principle:'先辨认泵的系统和侧别。油量不能说明泵的状态，发动机泵的位置也不能证明已建压。',
    question:'原来漏选的翼泵 · 建压系统 · FOB',
    choices:['L 2 · YELLOW · '+fob+' KG','R 2 · YELLOW · '+fob+' KG','R 2 · GREEN · '+fob+' KG','R 2 · YELLOW · 3100 KG'],correct:1
  },
  lights:{
    title:'E　灯光与标志',tablet:'int-lt',
    task:'保留外电。打开防撞灯、航行灯、顶灯和安全带标志，点读上屏下半部。',
    principle:'外灯靠拨杆位置和灯效核对，旅客标志另看备忘。日夜按钮只改变外界光线。',
    question:'上屏旅客标志 · 驻车备忘',
    choices:['SEAT BELTS · APU BLEED','BEACON · PARK BRK','SEAT BELTS · PARK BRK','DOME · PARK BRK'],correct:2
  }
}

type Event={type:'touch';id:SystemAction}|{type:'answer';choice:string}|{type:'reset';start:SystemStart}
type Reading=SystemPage|'ewd'
export type SystemRound={
  start:SystemStart
  state:Systems
  history:{state:Systems;id?:SystemAction;answer?:string}[]
  seen:Partial<Record<Reading,true>>
  usedExternal:boolean
  answer?:string
}

function initialRound(start:SystemStart):SystemRound {
  return {start,state:initialSystems(start),seen:{},usedExternal:false,history:[],answer:undefined}
}

// 只对变过的读数重新取证。切页、查看和另一套独立系统的操作都不清除已核实的读数。
function observe(r:SystemRound,id:SystemAction) {
  const prev=r.state
  const state=operateSystems(prev,id)
  const now=systemIndications(state)
  const seen=now.readable?{...r.seen}:{}
  if(now.readable) {
    const was=systemIndications(prev)
    if(was.source!==now.source || prev.bat1!==state.bat1 || prev.bat2!==state.bat2) delete seen.ELEC
    if(was.source!==now.source || prev.generator!==state.generator || was.start!==now.start ||
      prev.master!==state.master || was.air!==now.air) delete seen.APU
    if(was.air!==now.air || state.bleed!==prev.bleed || state.apuOnline!==prev.apuOnline) delete seen.BLEED
    if(prev.pumps!==state.pumps) delete seen.FUEL
    if(was.yellow!==now.yellow) delete seen.HYD
    if(prev.belts!==state.belts || was.air!==now.air || state.apuOnline!==prev.apuOnline) delete seen.ewd
    if(id==='sd') seen[state.page]=true
    if(id==='ewd') seen.ewd=true
  }
  return {
    state,seen,usedExternal:r.usedExternal || !!seen.ELEC && state.externalInUse,
    history:[...r.history,{state,id}],answer:undefined
  }
}

export const systemLesson=setup({
  types:{input:{} as SystemStart,context:{} as SystemRound,events:{} as Event}
}).createMachine({
  context:({input})=>initialRound(input),
  on:{
    reset:{actions:assign(({event})=>initialRound(event.start))},
    touch:{actions:assign(({context,event})=>observe(context,event.id))},
    answer:{actions:assign(({context,event:{choice}})=>({
      answer:choice,history:[...context.history,{state:context.state,answer:choice}]
    }))}
  }
})

type Need={target:SystemAction;region:string;hint:string}
export function nextSystemCheck({state:s,start,seen,usedExternal}:SystemRound):Need|undefined {
  const i=systemIndications(s)
  const batteries=start==='battery'||start==='cold'||(start==='bleed' && !s.master && !i.dc)
  const needsExt=start==='pumps'||start==='lights'||start==='cold' && !usedExternal
  const page=(p:SystemPage):Need|undefined=>{
    if(seen[p]) return
    if(s.page!==p) return {target:('ecam-'+p.toLowerCase()) as SystemAction,region:'中央台 · ECAM',hint:'按 '+p+' 页键，只切换下屏内容。'}
    return {target:'sd',region:'中央仪表 · 下屏',hint:'核对页名，点读 SD 的 '+p+' 画面。'}
  }
  if(batteries && (!s.bat1 || !s.bat2)) return {target:s.bat1?'bat-2':'bat-1',region:'顶板 · ELEC',hint:'将还亮着白色 OFF 的电瓶选到 AUTO。'}
  if((needsExt || start==='cold') && !s.externalAvailable) return {target:'gpu',region:'机外条件',hint:'请求 GPU，恢复机外连接。'}
  if(needsExt && !s.externalInUse) return {target:'ext-pwr',region:'顶板 · ELEC',hint:'绿色 AVAIL 仅表示可用，按 EXT PWR 后看 ON。'}
  if(s.starting && s.selfTest) return {target:'advance',region:'固定情景',hint:'下屏显示 SELF TEST，顶板 START 显示 ON。推进一幅后核对 AVAIL 和已亮的 ELEC 页。'}
  if(s.starting) return {target:'advance',region:'固定情景',hint:i.readable?
    '外电供电时可切 APU 页点读启动中的 N 和 EGT。推进后看 START 的 AVAIL。':
    '下屏尚无可读参数。先看顶板 START 的 ON，推进后核对 AVAIL，再等显示自检。'}
  if(s.selfTest) return {target:'advance',region:'固定情景',hint:'点「推进模拟」结束显示自检，再取下屏读数。'}
  if(start==='cold' && !usedExternal) return page('ELEC')
  if(batteries || start==='bleed') {
    if(!s.master) return {target:'apu-master',region:'顶板下缘 · APU',hint:'选 MASTER SW，核对蓝色 ON。'}
    if(!s.apuOnline) return {target:'apu-start',region:'顶板下缘 · APU',hint:'按下 START 请求启动。蓝色 ON 之后再核对绿色 AVAIL。'}
    if(!s.generator) return {target:'apu-gen',region:'顶板 · ELEC',hint:'恢复 APU GEN，确认白色 OFF 已灭。'}
    if(s.externalInUse) return {target:'ext-pwr',region:'顶板 · ELEC',hint:'解除 EXT PWR 选用，再看母线来源。'}
    if(start==='bleed') {
      if(!i.air) return {target:'apu-bleed',region:'顶板 · AIR COND',hint:'选 APU BLEED。检查蓝色 ON 和下屏气源。'}
      const pending=page('BLEED')
      if(pending) return pending
    } else {
      if(start==='battery' && s.bleed) return {target:'apu-bleed',region:'顶板 · AIR COND',hint:'本题保留供电，关闭 APU BLEED。'}
      return page('APU') ?? page('ELEC')
    }
  }
  if(start==='pumps') {
    const pump=wingPumps.find(key=>!s.pumps[key])
    if(pump) return {target:pump,region:'顶板 · FUEL',hint:'只看左右两对翼泵，补选亮着 OFF 的泵。'}
    if(!i.yellow) return {target:'elec-pump-yellow',region:'顶板 · HYD',hint:'按 YELLOW 一侧的 ELEC PUMP，再读黄系统压力。'}
    const pending=page('FUEL') ?? page('HYD')
    if(pending) return pending
  }
  if(start==='lights') {
    if(!i.beacon) return {target:'beacon',region:'顶板 · EXT LT',hint:'STROBE 右侧的 BEACON 拨到 ON。'}
    if(!i.nav) return {target:'nav-logo',region:'顶板 · EXT LT',hint:'拨动 NAV & LOGO，观察灯位。'}
    if(!i.dome) return {target:'dome',region:'顶板 · INT LT',hint:'DOME 选亮，观察驾驶舱照明。'}
    if(!s.belts) return {target:'seat-belts',region:'顶板 · SIGNS',hint:'拨动 SEAT BELTS，再读上屏。'}
  }
  if(!seen.ewd) return {target:'ewd',region:'中央仪表 · 上屏',hint:'看 E/WD 分割线附近的油量和备忘，点屏记录。'}
}

export function systemComplete(r:SystemRound) {
  const item=systemCases[r.start]
  return r.answer===item.choices[item.correct] && !nextSystemCheck(r)
}
