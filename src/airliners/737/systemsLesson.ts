import { assign, setup } from 'xstate'
import { initialSystems, mainPumps, operateSystems, systemIndications, systemLabels, type Step, type SystemAction, type Systems, type SystemStart } from './systems'

export const systemCases={
  cold:{
    title:'A　冷舱交接',tablet:'apu-gen',
    task:'本题起点地勤已接好 GPU，点读外电可用灯。接通 BAT 并合盖，用外电点亮并读机长 PFD。交给 APU 两侧选用，保留 GPU。再读两侧 SOURCE OFF、TRANSFER BUS OFF、APU GEN OFF BUS 和 PFD。',
    principle:'机外有电、已选用电源、汇流条受电要分别核对。交接时用电设备可能一直亮着。',
    question:'交接后 · 两路供电来源与外电可用灯',
    choices:['GRD PWR · 蓝灯亮','APU GEN · 蓝灯亮','APU GEN · 灯灭','仅 BAT · 灯灭'],correct:1
  },
  battery:{
    title:'B　无地勤电源',tablet:'source-off',
    task:'本题无地勤电源。接通 BAT 并合盖，用机载辅助动力供电，只选左侧发电接入，保持引气关闭。点读右侧 SOURCE OFF、TRANSFER BUS OFF、APU GEN OFF BUS 和机长 PFD。',
    principle:'本题 BUS TRANSFER 在 AUTO。看来源选择、实际受电和设备三处，比较右侧两盏琥珀灯。',
    question:'右侧 · SOURCE OFF / TRANSFER BUS OFF · 主屏',
    choices:['亮 / 灭 · 有显示','亮 / 亮 · 无显示','灭 / 灭 · 有显示','灭 / 亮 · 无显示'],correct:0
  },
  generator:{
    title:'C　气电交接',tablet:'apu-off-bus',
    task:'APU 已运行，保持双侧管压，把两路电源改为机上辅助供电，两侧均选用。点读 APU GEN OFF BUS、左右 SOURCE OFF、DUCT PRESS 和机长 PFD。',
    principle:'供气和供电是两条路径。先看蓝色离线灯，再核对两路来源和管道压力。',
    question:'起初供电来源 · 交接后 APU GEN OFF BUS · 右管',
    choices:['APU GEN · 灭 · 有压','GRD PWR · 亮 · 有压','GRD PWR · 灭 · 有压','GRD PWR · 灭 · 无压'],correct:2
  },
  bleed:{
    title:'D　管压排查',tablet:'apu-bleed',
    task:'APU 已向两路供电，隔离阀开，无其他气源。恢复左右管压并保持原供电。点读两侧 SOURCE OFF、APU GEN OFF BUS 和 DUCT PRESS。',
    principle:'供电不能证明管道里有气。由气源沿顶板线条追到左右两针。',
    question:'原先缺项 · 修正后右针与 APU GEN OFF BUS',
    choices:['发电接入 · 有压 / 灭','APU 引气 · 有压 / 灭','APU 引气 · 零压 / 亮','外电 · 有压 / 亮'],correct:1
  },
  packs:{
    title:'E　右侧空调',tablet:'isolation',
    task:'仅 APU 供气，外电供电，发动机引气开关均在 ON。让两侧空调组件以 AUTO 得气，保留两只引气开关。点读 DUCT PRESS 和右组件的 AIR TEMP。',
    principle:'先区分两种 AUTO。跟随气路读右管压力，再确认温度表取样位置。',
    question:'起初右管 · 修正后取样点和温度',
    choices:['有压 · R PACK 14°C','无压 · L PACK 14°C','无压 · R PACK 28°C','无压 · R PACK 14°C'],correct:3
  },
  pumps:{
    title:'F　油量与泵压',tablet:'hyd',
    task:'保持外电，补齐两翼四泵，空中央箱不选泵。仅给液压 A 建压，保留发动机泵在 ON。点读 2 FWD、A 两盏低压灯、机长内屏油量及副驾驶内屏 SYS。',
    principle:'按系统框线辨别电泵归属。油量与供油压力分开读，系统有压也不代表每一台泵都有输出。',
    question:'原先漏选 · 中央油量 · 建压的电泵',
    choices:['1 AFT · 0 KG · ELEC 2','2 FWD · 3400 KG · ELEC 1','2 FWD · 0 KG · ELEC 2','2 FWD · 0 KG · ELEC 1'],correct:2
  }
}

type Event={type:'touch';id:SystemAction;step?:Step}|{type:'answer';choice:number}|{type:'reset';start:SystemStart}
export type SystemRound={
  start:SystemStart
  state:Systems
  history:{state:Systems;id?:SystemAction;step?:Step;choice?:number}[]
  seen:Partial<Record<SystemAction,true>>
  usedExternal:boolean
  answer?:number
}

function initialRound(start:SystemStart):SystemRound {
  return {start,state:initialSystems(start),history:[],seen:{},usedExternal:false,answer:undefined}
}

// 只返回该处在机上实际能读到的内容。掉电、错页和自检画面没有对应读数。
export function systemReading(s:Systems,id:SystemAction,i=systemIndications(s)):string|undefined {
  if(id in i.lamps) {
    if(i.standby||id==='ground-available'&&i.available) return i.lamps[id]?'亮':'灭'
    return
  }
  switch(id) {
    case 'pfd':return i.readable?'姿态与高度带可见':undefined
    case 'nd':return i.fuel?'FUEL QTY  '+i.fuel.join(' / ')+' KG':undefined
    case 'right-nd':return i.hyd?'SYS  HYD PRESS  A '+i.hyd[0]+' / B '+i.hyd[1]+' PSI':undefined
    case 'air-temp':return i.temperature===null?undefined:(s.air['temp-source']?'R':'L')+' PACK  '+i.temperature+'°C'
    case 'duct-press':return i.duct?'L '+i.duct[0]+' / R '+i.duct[1]+' PSI':undefined
    case 'meters':return i.dc?'BAT '+i.dc+' V · GRD PWR '+(i.ac?'115 V / 400 Hz':'无读数'):undefined
  }
}

function observe(r:SystemRound,id:SystemAction,step?:Step) {
  const prev=r.state
  const state=id==='gpu'&&r.start==='battery'?prev:operateSystems(prev,id,step)
  const now=systemIndications(state)
  const seen={...r.seen}
  if(prev!==state) {
    const was=systemIndications(prev)
    for(const key of Object.keys(seen) as SystemAction[]) {
      if(systemReading(prev,key,was)!==systemReading(state,key,now) ||
        was.source!==now.source && /^(pfd|source-|transfer-|apu-off-bus)/.test(key)) delete seen[key]
    }
  }
  if(systemReading(state,id,now)!==undefined) seen[id]=true
  return {state,seen,answer:undefined,usedExternal:r.usedExternal||!!seen.pfd&&state.externalInUse,
    history:[...r.history,{state,id,step}]}
}

export const systemLesson=setup({
  types:{input:{} as SystemStart,context:{} as SystemRound,events:{} as Event}
}).createMachine({
  context:({input})=>initialRound(input),
  on:{
    reset:{actions:assign(({event})=>initialRound(event.start))},
    touch:{actions:assign(({context,event})=>observe(context,event.id,event.step))},
    answer:{actions:assign(({context,event:{choice}})=>({
      answer:choice,history:[...context.history,{state:context.state,choice}]
    }))}
  }
})

type Need={target:SystemAction;region:string;hint:string;met:(r:SystemRound)=>boolean}
export function nextSystemCheck({state:s,start,seen,usedExternal}:SystemRound):Need|undefined {
  const i=systemIndications(s)
  const cold=start==='cold',single=start==='battery',packs=start==='packs',pumps=start==='pumps'
  const ext=packs||pumps||cold&&!usedExternal
  const need=(target:SystemAction,region:string,hint:string,met:Need['met']=r=>
    !!r.seen[target]&&systemReading(r.state,target)===systemReading(s,target,i))=>({target,region,hint,met})
  const power='顶板 · 配电区',air='顶板右侧 · 气源区'
  if(!s.battery||s.guardOpen) return need('bat-guard','顶板 · 电表下方','合上 BAT 护盖，将电瓶置于 ON。',r=>r.state.battery&&!r.state.guardOpen)
  if((ext||cold)&&!s.externalAvailable) return need('gpu','机外条件','请求地勤接入 GPU。',r=>r.state.externalAvailable)
  if(cold&&!seen['ground-available']) return need('ground-available',power,'点读 GRD PWR 上方的可用灯。')
  if(ext&&!s.externalInUse) return need('grd-pwr',power,'向 ON 拨动 GRD PWR，松手回中后看受电结果。',r=>r.state.externalInUse)
  if(s.selfTest||s.apu==='starting'||s.apu==='cooling') return need('advance','固定情景','推进模拟，观察启动、停机或显示自检后的画面。',r=>!r.state.selfTest&&r.state.apu!=='starting'&&r.state.apu!=='cooling')
  if(cold&&!usedExternal) return need('pfd','机长外屏','先点读由外电供电的机长 PFD。',r=>r.usedExternal)
  if(!pumps) {
    if(!i.apuOnline) return need('apu','顶板前缘 · 左启动选择器旁','向 START 拨 APU，释放后回到 ON。留意 LOW OIL PRESSURE 和发电机离线灯。',r=>r.state.apu==='running')
    if(!packs) {
      if(!s.apuGen[0]) return need('apu-gen-1',power,'向 ON 瞬拨左侧内杆 APU GEN。',r=>r.state.apuGen[0])
      if(s.apuGen[1]===single) return need('apu-gen-2',power,'向 '+(single?'OFF':'ON')+' 瞬拨右侧内杆 APU GEN。',r=>r.state.apuGen[1]!==single)
    }
    if(single&&s.switches['apu-bleed']) return need('apu-bleed',air,'将中间 APU BLEED 置于 OFF。',r=>!r.state.switches['apu-bleed'])
    if(start==='bleed'||start==='generator'||packs) {
      if(!i.air) return need('apu-bleed',air,'向 ON 拨动两只发动机 BLEED 之间的 APU BLEED。',r=>systemIndications(r.state).air)
      if(packs) {
        for(const id of ['bleed-1','bleed-2'] as const) if(!s.switches[id]) return need(id,air,'恢复 '+systemLabels[id]+' 至 ON。',r=>r.state.switches[id])
        for(const id of ['pack-1','pack-2'] as const) if(s.air[id]!==1) return need(id,air,'将 '+systemLabels[id]+' 拨至中位 AUTO。',r=>r.state.air[id]===1)
      }
      if(i.isolated) return need('isolation',air,'向 OPEN 拨 ISOLATION VALVE，让气源到达右侧。',r=>!systemIndications(r.state).isolated)
      if(!seen['duct-press']) return need('duct-press',air,'点读 DUCT PRESS 表面，分清 L 和 R 两针。')
      if(packs) {
        if(!s.air['temp-source']) return need('temp-source','顶板右上 · AIR TEMP','选择右侧 R PACK 温度取样。',r=>!!r.state.air['temp-source'])
        if(!seen['air-temp']) return need('air-temp','顶板右上 · AIR TEMP','点读温度表，确认当前采样来自右组件。')
        return
      }
    }
    const lamps:SystemAction[]=single?['source-2','transfer-2']:['source-1','source-2']
    if(cold) lamps.push('transfer-1','transfer-2')
    lamps.push('apu-off-bus')
    const lamp=lamps.find(id=>!seen[id])
    if(lamp) return need(lamp,power,'点读 '+systemLabels[lamp]+' 灯窗，已受电的暗窗也要核对。',r=>!!r.seen[lamp]&&systemIndications(r.state).source===i.source)
    if(start!=='bleed'&&!seen.pfd) return need('pfd','机长外屏','点读机长 PFD 的姿态与高度带。',r=>!!r.seen.pfd&&systemIndications(r.state).source===i.source)
    return
  }
  const fuel='顶板左侧 · FUEL PUMPS',hyd='顶板右侧 · HYD PUMPS'
  for(const id of ['fuel-ctr-1','fuel-ctr-2'] as const) if(s.switches[id]) return need(id,fuel,'中央箱空，关闭 '+systemLabels[id]+'。',r=>!r.state.switches[id])
  for(const id of mainPumps) if(!s.switches[id]) return need(id,fuel,'打开 '+systemLabels[id]+'，核对该泵 LOW PRESSURE。',r=>r.state.switches[id])
  if(!seen['fuel-fwd-2Low']) return need('fuel-fwd-2Low',fuel,'点读 2 号主油箱 FWD 低压灯。')
  if(!seen.nd) return need('nd','机长内屏','点读发动机指示下方 FUEL QTY，中央箱居中。')
  for(const id of ['hyd-0','hyd-3','hyd-1','hyd-2'] as const) {
    if(s.switches[id]===(id==='hyd-2')) return need(id,hyd,'将 '+systemLabels[id]+' 拨至 '+(id==='hyd-2'?'OFF':'ON')+'。',r=>r.state.switches[id]!==(id==='hyd-2'))
  }
  for(const id of ['hyd-low-0','hyd-low-1'] as const) if(!seen[id]) return need(id,hyd,'点读 '+systemLabels[id]+' 灯窗。')
  if(!s.sys) return need('mfd-sys','中央台 · 两台 CDU 之间','按 MFD 面板的 SYS，呼出系统页。',r=>r.state.sys)
  if(!seen['right-nd']) return need('right-nd','副驾驶内屏','点读 SYS 的 HYD PRESS，对比 A / B，别把 QTY 当压力。')
}

export function systemComplete(r:SystemRound) {
  return r.answer===systemCases[r.start].correct&&!nextSystemCheck(r)
}
