import { assign, setup } from 'xstate'

// 固定机位的教学分支，不模拟接触器、完整配电优先级和自检时长。
export type PowerStart='available'|'absent'|'apu'
export type PowerAction='bat-1'|'bat-2'|'ext-pwr'|'gpu'
export type PowerState={
  bat1:boolean
  bat2:boolean
  externalAvailable:boolean
  externalInUse:boolean
  apu:boolean
  gen1?:boolean
  gen2?:boolean
}

export function initialPower(start:PowerStart):PowerState {
  return {bat1:start==='apu',bat2:start==='apu',externalAvailable:start!=='absent',
    externalInUse:false,apu:start==='apu'}
}

export function operatePower(state:PowerState,action:PowerAction):PowerState {
  switch(action) {
    case 'bat-1':return {...state,bat1:!state.bat1}
    case 'bat-2':return {...state,bat2:!state.bat2}
    case 'gpu':return {...state,externalAvailable:!state.externalAvailable,externalInUse:false}
    case 'ext-pwr':return state.externalAvailable ? {...state,externalInUse:!state.externalInUse} : state
  }
}

export function powerBuses(state:PowerState) {
  const backup=state.externalInUse?'EXT PWR':state.apu?'APU GEN':null
  const bus1=state.gen1?'GEN 1':backup??(state.gen2?'GEN 2':null)
  const bus2=state.gen2?'GEN 2':backup??(state.gen1?'GEN 1':null)
  return {bus1,bus2}
}

export function powerIndications(state:PowerState) {
  const {bus1,bus2}=powerBuses(state)
  const source=bus1===bus2?bus1:bus1+' + '+bus2
  return {
    external:state.externalInUse ? 'ON' : state.externalAvailable ? 'AVAIL' : null,
    source,
    // 两块独立显示冻结在可读的课堂示例，亮度预设正常。
    pfd:source ? 'SELF TEST' : null,
    sd:source ? 'ELEC' : null
  } as const
}

export type Touch=PowerAction|'voltage-1'|'voltage-2'|'external-read'|'pfd'|'sd'
export const answers=['AVAIL · EXT PWR','ON · EXT PWR','AVAIL · APU GEN'] as const
type Answer=typeof answers[number]
type Event={type:'touch';id:Touch}|{type:'answer';choice:Answer}|{type:'reset';start:PowerStart}
type Round={
  start:PowerStart
  state:PowerState
  history:{action:Touch|Answer;state:PowerState}[]
  voltage1:boolean
  voltage2:boolean
  externalRead:boolean
  pfd:boolean
  sd:boolean
  answer?:Answer
}

function round(start:PowerStart):Round {
  return {start,state:initialPower(start),history:[],voltage1:false,voltage2:false,externalRead:false,pfd:false,sd:false,answer:undefined}
}

export const powerLesson=setup({
  types:{input:{} as PowerStart,context:{} as Round,events:{} as Event}
}).createMachine({
  context:({input})=>round(input),
  on:{
    reset:{actions:assign(({event})=>round(event.start))},
    touch:{actions:assign(({context,event:{id}})=>{
      const read=id==='voltage-1'||id==='voltage-2'||id==='external-read'||id==='pfd'||id==='sd'
      const state=read?context.state:operatePower(context.state,id)
      const indications=powerIndications(state)
      const sameSource=powerIndications(context.state).source===indications.source
      return {
        state,history:[...context.history,{action:id,state}],answer:undefined,
        voltage1:context.voltage1 || id==='voltage-1',
        voltage2:context.voltage2 || id==='voltage-2',
        externalRead:id==='external-read'||indications.external===powerIndications(context.state).external && context.externalRead,
        pfd:!!indications.pfd && (id==='pfd'||sameSource && context.pfd),
        sd:!!indications.sd && (id==='sd'||state===context.state && context.sd)
      }
    })},
    answer:{actions:assign(({context,event})=>({
      answer:event.choice,history:[...context.history,{action:event.choice,state:context.state}]
    }))}
  }
})

export function powerComplete(r:Round) {
  const {external,source}=powerIndications(r.state)
  return r.state.bat1 && r.state.bat2 && r.voltage1 && r.voltage2 && r.externalRead && r.pfd && r.sd &&
    source===(r.start==='apu'?'APU GEN':'EXT PWR') && r.answer===external+' · '+source
}
