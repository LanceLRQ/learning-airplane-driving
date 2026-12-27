import { assign, setup } from 'xstate'

export type PowerStart='available'|'absent'|'apu'
export type PowerState={
  guardOpen:boolean
  battery:boolean
  externalAvailable:boolean
  externalInUse:boolean
  apuRunning:boolean
  apuSelected:boolean
  gen1?:boolean
  gen2?:boolean
}
export type PowerAction='grd-pwr'|'grd-off'|'bat'|'bat-guard'|'gpu'

export function initialPower(start:PowerStart):PowerState {
  const apu=start==='apu'
  return {guardOpen:!apu,battery:apu,externalAvailable:start!=='absent',externalInUse:false,
    apuRunning:apu,apuSelected:apu}
}

export function operatePower(s:PowerState,id:PowerAction):PowerState {
  switch(id) {
    case 'bat-guard':return {...s,guardOpen:!s.guardOpen,battery:s.guardOpen || s.battery}
    case 'bat':return s.guardOpen?{...s,battery:!s.battery}:s
    case 'gpu':return {...s,externalAvailable:!s.externalAvailable,externalInUse:false}
    // 两个方向均为瞬时请求。无可用外电时不影响既有交流供给。
    case 'grd-pwr':return s.externalAvailable?{...s,externalInUse:true,apuSelected:false}:s
    case 'grd-off':return {...s,externalInUse:false}
  }
}

export function powerIndications(s:PowerState) {
  const generators=[s.gen1&&'GEN 1',s.apuSelected&&'APU GEN',s.gen2&&'GEN 2']
  const source=s.externalInUse?'GRD PWR':generators.filter(Boolean).join(' + ')||null
  const standby=s.battery || !!source
  // 固定读数样本。此题的 AC 表量外电插口，DC 表量 BAT。两路转换汇流条共同受电。
  return {
    source,available:s.externalAvailable,transferOff:standby && !source,standby,
    apuOffBus:s.apuRunning && !s.apuSelected,pfd:!!source,
    dc:standby?(source?'28':'24'):null,
    ac:standby && s.externalAvailable?'115':null
  } as const
}

export type Touch=PowerAction|'ground-available'|'transfer-1'|'transfer-2'|'source-1'|'source-2'|'pfd'|'apu-off-bus'|'meters'
export const answers=['APU GEN','GRD PWR','两路均未受电'] as const
type Answer=typeof answers[number]
type Event={type:'touch';id:Touch}|{type:'answer';choice:Answer}|{type:'reset';start:PowerStart}
type Round={
  start:PowerStart
  state:PowerState
  history:{action:Touch|Answer;state:PowerState}[]
  available:boolean
  left:boolean
  right:boolean
  apu:boolean
  pfd:boolean
  answer?:Answer
}

function round(start:PowerStart):Round {
  return {start,state:initialPower(start),history:[],available:false,left:false,right:false,
    apu:false,pfd:false,answer:undefined}
}

export const powerLesson=setup({
  types:{input:{} as PowerStart,context:{} as Round,events:{} as Event}
}).createMachine({
  context:({input})=>round(input),
  on:{
    reset:{actions:assign(({event})=>round(event.start))},
    touch:{actions:assign(({context:r,event:{id}})=>{
      const state=id==='bat'||id==='bat-guard'||id==='grd-pwr'||id==='grd-off'||id==='gpu'
        ?operatePower(r.state,id):r.state
      const now=powerIndications(state),before=powerIndications(r.state)
      const same=now.source===before.source && now.standby===before.standby
      return {
        state,answer:undefined,history:[...r.history,{action:id,state}],
        available:now.available && (id==='ground-available' || r.available),
        left:id==='transfer-1' || same && r.left,
        right:id==='transfer-2' || same && r.right,
        apu:id==='apu-off-bus' || same && r.apu,
        pfd:now.pfd && (id==='pfd' || same && r.pfd)
      }
    })},
    answer:{actions:assign(({context,event:{choice}})=>({
      answer:choice,history:[...context.history,{action:choice,state:context.state}]
    }))}
  }
})

export function powerComplete(r:Round) {
  return r.state.battery && !r.state.guardOpen && r.state.externalInUse &&
    r.available && r.left && r.right && r.pfd && (r.start!=='apu'||r.apu) &&
    r.answer===powerIndications(r.state).source
}
