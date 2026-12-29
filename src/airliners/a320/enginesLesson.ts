import { assign, setup } from 'xstate'
import { canAdvance, engineLabels, inertial, initialEngines, operateEngines, type EngineAction, type Engines, type EngineStart } from './engines'
import { ecamKeys, enginePages, systemIndications, wingPumps, type SystemPage } from './systems'

export const engineTasks={
  prep:{
    title:'冷舱准备',tablet:'apu-bleed',
    task:'停稳、门关、双杆慢车。保留驻车制动，撤走 GPU，用 APU 供电供气。两电瓶自动、三只 IR 选 NAV，开翼泵、防撞灯、航行灯和安全带标志。点读双杆、EFB 及 ELEC、BLEED、FUEL、DOOR。',
    principle:'交流电、压缩空气和燃油分别核实。门位可在机上平板和下屏交叉检查。',
    question:'电源 · 引气压力 · FOB',choices:['EXT PWR · 35 PSI · 6200 KG','APU GEN · 35 PSI · 6200 KG','APU GEN · 0 PSI · 3100 KG'],correct:1
  },
  fault:{
    title:'未能启动',tablet:'eng-2',
    task:'保持起始开关位置。点读 E/WD 和 BLEED 页，判读未成的启动请求，再原地纠正。',
    principle:'主开关只表示请求。对照 APU 备忘、气路和发动机转速，区分就绪和供气。',
    question:'上屏备忘 · 右发状态',choices:['APU BLEED · 右发稳定','APU AVAIL · 右发稳定','APU AVAIL · 右发未带转'],correct:2
  },
  single:{
    title:'辨认运行侧',tablet:'ewd',
    task:'点读上屏与下屏 ENG 页。分辨当前哪一侧已稳定，再启动另一侧。',
    principle:'面向机头，左列为 1，右列为 2。比较两侧 N2 和 FF，再看对应的滑油压力。',
    question:'当前状态',choices:['仅左发稳定 · 右侧 FF 0','双发稳定','仅右发稳定 · 左侧 FF 0'],correct:0
  },
  dual:{
    title:'双发启动',tablet:'eng-mode',
    task:'用 APU 供气，建议逐台观察带转、升温和 AVAIL 消退。启动顺序不评分。双发稳定后点读 E/WD 与 ENG 页。',
    principle:'手册示例先右后左。用「推进模拟」逐幅检查同侧 N2、EGT 和 FF。没带转先核对模式与气源。',
    question:'稳定后的两列 FF',choices:['左 320 · 右 310 KG/H','左 0 · 右 320 KG/H','左 310 · 右 320 KG/H'],correct:2
  },
  after:{
    title:'启动后检查',tablet:'speed-brake',
    task:'双发供电、供气，模式回正常，退出辅助动力与黄电泵。预位地面扰流板，襟翼 1、俯仰 UP 1，方向舵回零并读窗。点读 ELEC、BLEED、HYD、STS 和上屏。',
    principle:'选择与结果分开看。对照两侧发电机和引气、三路液压及上屏构型。俯仰轮和方向舵窗分开核对。',
    question:'交流来源 · 状态 · 襟翼',choices:['GEN 1 + GEN 2 · NORMAL · 1+F','APU GEN · NORMAL · 1+F','GEN 1 + GEN 2 · NORMAL · 0'],correct:0
  },
  parking:{
    title:'转入短停',tablet:'park-brk',
    task:'固定停机位。收襟翼、解除预位，保持驻车制动、航行灯、IR 和电瓶。APU 接手供电和供气。关双发，看回落，再收翼泵、黄电泵、防撞灯和安全带标志。点读 ELEC、BLEED、E/WD。',
    principle:'先建立后备电源，才有持续可读的仪表。FF 先归零时，转子还可能在转。',
    question:'短停电源 · 流量 · 驻车备忘',choices:['无电 · 黑屏 · PARK BRK','APU GEN · 双侧 FF 0 · PARK BRK','GEN 1 · 仅右侧 FF 0 · PARK BRK'],correct:1
  },
  secure:{
    title:'离机断电',tablet:'adirs',
    task:'从已核对的短停继续。断电前点读 ELEC 和 E/WD。保持驻车制动，退出三只 IR、灯和标志、辅助引气和动力，断开两电瓶，机外无供电。',
    principle:'黑屏只说明显示失电。先确认两侧读数和电源交接，最后核对顶板白色 OFF 窗与三个旋钮位置。',
    question:'断电后顶板位置',choices:['BAT 1 + 2 AUTO · IR 全部 OFF','BAT 1 + 2 OFF · IR 全部 NAV','BAT 1 + 2 OFF · IR 全部 OFF'],correct:2
  }
}
type Stage=keyof typeof engineTasks
export const engineCases={
  cold:{title:'A　冷舱至离机',route:['prep','dual','after','parking','secure']},
  air:{title:'B　启动排查',route:['fault','dual']},
  one:{title:'C　单发交接',route:['single','dual']},
  after:{title:'D　启动后',route:['after']},
  parking:{title:'E　短停',route:['parking']},
  secure:{title:'F　离机',route:['secure']}
} satisfies Record<EngineStart,{title:string;route:Stage[]}>
type Read=SystemPage|'ewd'|'efb'|'rud-trim-read'|'thrust-1'|'thrust-2'
type Event={type:'touch';id:EngineAction}|{type:'answer';choice:string}|{type:'reset';start:EngineStart}
export type EngineRound={
  start:EngineStart
  state:Engines
  stage:Stage
  seen:Partial<Record<Read,true>>
  shortStop:boolean
  history:{state:Engines;id?:EngineAction;answer?:string;accepted?:boolean}[]
  complete:boolean
  answer?:string
}
export function initialEngineRound(start:EngineStart):EngineRound {
  return {start,state:initialEngines(start),stage:engineCases[start].route[0],seen:{},shortStop:false,history:[],complete:false,answer:undefined}
}

const pages={...ecamKeys,...enginePages}
type Need={target:EngineAction;region:string;hint:string;met:(round:EngineRound)=>boolean}
export function nextEngineCheck({stage,state:s,seen,shortStop}:EngineRound):Need|undefined {
  const i=systemIndications(s)
  function need(target:EngineAction,hint:string,met:Need['met']):Need {
    const region=target==='gpu'||target==='advance'?'固定情景':target==='efb'?'侧窗 · 机上平板':
      target==='sd'||target==='ewd'?'中央仪表':target.startsWith('ecam-')?'中央台 · ECAM':
      /^(eng-|trim-|rud-|flaps|thrust-|speed-brake|park-brk)/.test(target)?'中央台 · 推力杆及后方':'顶板'
    return {target,region,hint:engineLabels[target]+' · '+hint,met}
  }
  function read(...list:Read[]) {
    for(const k of list) if(!seen[k]) {
      if(k==='ewd'||k==='efb'||k==='rud-trim-read'||k==='thrust-1'||k==='thrust-2') return need(k,'在实物上点读并核对。',r=>!!r.seen[k])
      if(k===s.page) return need('sd','点读下屏的 '+k+' 页。',r=>!!r.seen[k])
      return need((Object.keys(pages) as (keyof typeof pages)[]).find(id=>pages[id]===k)!,'按页键，再看下屏。',r=>r.state.page===k)
    }
  }
  const leaving=stage==='secure' && shortStop
  const park=stage==='parking'||stage==='secure'
  if(!s.brake) return need('park-brk','本机位保持 ON，核对上屏 PARK BRK。',r=>r.state.brake)
  if(!leaving && (!s.bat1 || !s.bat2)) return need(!s.bat1?'bat-1':'bat-2','选择 AUTO。',r=>!s.bat1?r.state.bat1:r.state.bat2)
  if(canAdvance(s)) {
    const changing=(['left','right'] as const).filter(k=>!['off','blocked','idle'].includes(s[k].phase))
    return need('advance','查看下一幅固定画面，再核对仪表。',r=>
      (!s.selfTest || systemIndications(r.state).readable) && (!s.starting || r.state.apuOnline) &&
      changing.every(k=>r.state[k].phase===(s[k].master?'idle':'off')))
  }
  const off=s.left.phase==='off' && s.right.phase==='off'
  const dual=s.left.phase==='idle' && s.right.phase==='idle'
  const apuOff=leaving || (stage==='after' && dual)
  const needApu=!apuOff && !(stage==='dual' && dual)
  if(needApu) {
    if(!s.master) return need('apu-master','先选择辅助动力主控。',r=>r.state.master)
    if(!s.apuOnline) return need('apu-start','请求启动，留意上半窗 AVAIL。',r=>r.state.starting)
    if(!s.generator) return need('apu-gen','恢复发电机选择。',r=>r.state.generator)
  }
  if(s.externalInUse) return need('ext-pwr','退出外接供电。',r=>!r.state.externalInUse)
  if(s.externalAvailable) return need('gpu','撤去机外连接。',r=>!r.state.externalAvailable)
  if(stage==='fault') {
    if(s.bleed) return need('apu-bleed','先恢复起始缺气画面。',r=>!r.state.bleed)
    if(!s.ignition) return need('eng-mode','选 IGN/START 复核起始状态。',r=>r.state.ignition)
    if(s.left.master) return need('eng-1','本题从左发关闭开始。',r=>!r.state.left.master)
    if(s.right.phase!=='blocked') return need('eng-2',s.right.master?'先关回，再还原未成请求。':'还原未成请求。',r=>r.state.right.phase==='blocked')
    return read('ewd','BLEED')
  }
  if(needApu && !s.bleed) return need('apu-bleed','选择引气，确认气路有压力。',r=>r.state.bleed)
  if(apuOff && s.bleed) return need('apu-bleed','退出辅助引气。',r=>!r.state.bleed)
  if(apuOff && s.master) return need('apu-master','关闭辅助动力。',r=>!r.state.master)
  const selector=inertial.find(k=>s.ir[k]===leaving)
  if(selector) return need(selector,leaving?'旋回 OFF。':'选择 NAV。',r=>r.state.ir[selector]!==leaving)
  if(s.nav===leaving) return need('nav-logo',leaving?'关闭航行灯。':'保留航行灯。',r=>r.state.nav!==leaving)
  if(stage==='prep'||park) {
    if(s.ignition) return need('eng-mode','回到 NORM。',r=>!r.state.ignition)
    if(s.flap1) return need('flaps','收回至 0。',r=>!r.state.flap1)
    if(s.armed) return need('speed-brake','压回手柄，解除预位。',r=>!r.state.armed)
    if(!off) return need(s.left.master?'eng-1':'eng-2','关回主开关，再看参数回落。',r=>!r.state[s.left.master?'left':'right'].master)
  }
  if(s.beacon===park) return need('beacon',park?'双发已停，关闭防撞灯。':'打开防撞灯。',r=>r.state.beacon!==park)
  if(s.belts===park) return need('seat-belts',park?'解除安全带标志。':'打开安全带标志。',r=>r.state.belts!==park)
  const pump=wingPumps.find(k=>s.pumps[k]===park)
  if(pump) return need(pump,park?'关闭该翼泵。':'选择该翼泵。',r=>r.state.pumps[pump]!==park)
  if(s.yellowPump) return need('elec-pump-yellow','退出黄电泵。',r=>!r.state.yellowPump)
  if(stage==='prep') return read('thrust-1','thrust-2','efb','DOOR/OXY','ELEC','BLEED','FUEL')
  if(stage==='secure') {
    if(!shortStop) return read('ELEC','ewd')
    if(s.dome) return need('dome','关闭顶灯。',r=>!r.state.dome)
    if(s.bat1 || s.bat2) return need(s.bat1?'bat-1':'bat-2','核对 OFF 窗。',r=>s.bat1?!r.state.bat1:!r.state.bat2)
    return
  }
  if(stage==='parking') return read('ELEC','BLEED','ewd')
  if(stage==='single') {
    if(s.right.master) return need('eng-2','还原右发关闭。',r=>!r.state.right.master)
    if(s.left.phase==='idle') return read('ewd','ENG')
  }
  if(!dual) {
    if(!s.ignition) return need('eng-mode','旋到 IGN/START。',r=>r.state.ignition)
    const id=s.right.running || stage==='single'?'eng-1':'eng-2'
    const side=id==='eng-1'?s.left:s.right
    return need(id,side.master?'未带转，关回后重新请求。':'将这一侧选到 ON，核对上屏对应列。',r=>r.state[id==='eng-1'?'left':'right'].phase==='motoring')
  }
  if(stage==='dual') return read('ewd','ENG')
  if(s.ignition) return need('eng-mode','旋回 NORM。',r=>!r.state.ignition)
  if(!s.armed) return need('speed-brake','提起预位，核对上屏。',r=>r.state.armed)
  if(!s.flap1) return need('flaps','选 1，核对上屏。',r=>r.state.flap1)
  if(!s.trimUp) return need('trim-l','转至 UP 1，核对轮旁指针。',r=>r.state.trimUp)
  if(s.rudder) return need('rud-trim-reset','按 RESET，再核对方向舵数字窗。',r=>!r.state.rudder)
  return read('rud-trim-read','ELEC','BLEED','HYD','STATUS','ewd')
}

export function observeEngine(r:EngineRound,id:EngineAction) {
  const previous=r.state,state=operateEngines(previous,id)
  const was=systemIndications(previous),now=systemIndications(state)
  const seen:EngineRound['seen']=now.readable?{...r.seen}:{}
  if(!now.readable) {
    for(const key of ['thrust-1','thrust-2'] as const) if(r.seen[key]) seen[key]=true
  }
  if(now.readable) {
    if(previous.left!==state.left || previous.right!==state.right) {
      delete seen.ENG
      delete seen.ewd
      delete seen.HYD
      delete seen.BLEED
    }
    if(was.source!==now.source || previous.bat1!==state.bat1 || previous.bat2!==state.bat2) delete seen.ELEC
    if(previous.pumps!==state.pumps) delete seen.FUEL
    if(previous.yellowPump!==state.yellowPump) delete seen.HYD
    if(previous.rudder!==state.rudder) delete seen['rud-trim-read']
    if(previous.externalAvailable!==state.externalAvailable || previous.brake!==state.brake) delete seen.efb
    if(was.air!==now.air || previous.apuOnline!==state.apuOnline) {
      delete seen.BLEED
      delete seen.ewd
    }
    if(previous.ignition!==state.ignition || previous.brake!==state.brake || previous.belts!==state.belts || previous.flap1!==state.flap1 || previous.armed!==state.armed) delete seen.ewd
    if(id==='sd') seen[state.page]=true
    if(id==='ewd'||id==='efb'||id==='rud-trim-read') seen[id]=true
  }
  if(id==='thrust-1'||id==='thrust-2') seen[id]=true
  const shortStop=r.stage==='secure' && state.left.phase==='off' && state.right.phase==='off' &&
    (r.shortStop || !!seen.ELEC && !!seen.ewd && now.source==='APU GEN' && now.air)
  return {state,seen,shortStop,answer:undefined,complete:false,history:[...r.history,{state,id}]}
}

export function resumeEngineRound(start:EngineStart,stage?:string):EngineRound {
  const base=initialEngineRound(start)
  const next=engineCases[start].route.find(item=>item===stage)
  if(!next||next===base.stage) return base
  if(next==='dual') {
    if(start==='cold') {
      const state=initialEngines('one')
      state.left={...state.right}
      state.ignition=false
      return {...base,stage:next,state}
    }
    return {...base,stage:next}
  }
  return {...base,stage:next,state:initialEngines(next as 'after'|'parking'|'secure'),shortStop:next==='secure'}
}

export const engineLesson=setup({
  types:{input:{} as EngineStart|{start:EngineStart;stage?:string},context:{} as EngineRound,events:{} as Event}
}).createMachine({
  context:({input})=>typeof input==='string'?initialEngineRound(input):resumeEngineRound(input.start,input.stage),
  on:{
    reset:{actions:assign(({event})=>initialEngineRound(event.start))},
    touch:{actions:assign(({context,event})=>observeEngine(context,event.id))},
    answer:{actions:assign(({context:r,event:{choice}})=>{
      const item=engineTasks[r.stage]
      const accepted=choice===item.choices[item.correct] && !nextEngineCheck(r)
      const route:Stage[]=engineCases[r.start].route
      const stage=accepted?route[route.indexOf(r.stage)+1]:undefined
      const history=[...r.history,{state:r.state,answer:choice,accepted}]
      return stage?{history,stage,seen:{},shortStop:stage==='secure',answer:undefined,complete:false}:
        {history,answer:choice,complete:accepted}
    })}
  }
})
