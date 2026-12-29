import { advance, initialPanel, readings, setControl, type Panel } from './panelState'
import type { Device } from './guide'
import type { LocateAction, LocateHit } from './locateInputs'

export function c172Sample(target:string) {
  switch(target) {
    case 'bat':case 'standby':case 'selector':case 'shutoff':case 'mixture':case 'throttle': return initialPanel('cold')
    case 'key':return initialPanel('dry-start')
    case 'oil':return initialPanel('magnetos')
    case 'bus-2':return initialPanel('mfd-off')
    default:return initialPanel('powered')
  }
}

function part(device?:Device) {
  return device?.controls?.length===1?device.controls[0]:undefined
}

export function beginHold(id:string,p:Panel,device:Device|undefined,action:LocateAction) {
  if(action!=='press') return
  if(id==='standby' && part(device)==='Standby') return setControl(p,{type:'SET',id:'Standby',value:-1})
  if(id==='key' && part(device)==='Key' && p.controls.Key===3)
    return advance(setControl(p,{type:'SET',id:'Key',value:4}),12)
}

type Result=LocateHit & {state:Panel}
export function finishHold(id:string,p:Panel):Result {
  if(id==='standby' && readings(p).testLamp)
    return {id,state:setControl(p,{type:'SET',id:'Standby',value:0}),success:true,feedback:'TEST 绿灯点亮后已释放，不能据此判断剩余容量'}
  if(id==='key' && p.controls.Key===4 && p.engine==='cranking')
    return {id,state:advance(setControl(p,{type:'SET',id:'Key',value:3}),5),success:true,feedback:'START 带转后已回 BOTH，转速回落，未自持'}
  return {state:p,success:false,feedback:'尚未按住'}
}

export function c172ExtraHit(id:string,state:Panel,device:Device|undefined,action:LocateAction):Result {
  const control=part(device)
  if(action==='press') {
    if(id==='shutoff' && control==='FuelShutoff')
      return {id,state,success:true,feedback:'地板切断阀，保持油路打开'}
    if(device?.view==='mfd' && readings(state).eis.mfd && state.eis.mfd==='home') {
      const {oil,amps}=readings(state)
      if(id==='oil' && device.readout===366 && oil!==null)
        return {id,state,success:true,feedback:'OIL PRES · '+oil+' PSI'}
      if(id==='amps' && device.readout===680 && amps!==null)
        return {id,state,success:true,feedback:'左列主电池 '+amps+' A，'+(amps<0?'放电':amps>0?'充电':'无净电流')}
    }
  }
  const commands={
    bat:['Bat','press',1,'只接通了主电池'],alt:['Alt','press',1,'ALT 已接通，发动机停转时仍由电池供电'],
    'bus-2':['Bus2','press',1,'BUS 2 接通，副屏开始自检'],pump:['FuelPump','press',1,'辅助泵接通，发动机仍停转'],
    selector:['FuelSelector','right',1,'已选 RIGHT'],mixture:['Mixture','right',1,'混合比已推到全富端'],
    throttle:['Throttle','right',.1,'油门已推入一小段']
  } as const
  const command=commands[id as keyof typeof commands]
  if(command && command[0]===control && command[1]===action) {
    const [key,,value,feedback]=command
    const next=setControl(state,{type:'SET',id:key,value})
    if(next.controls[key]===value && state.controls[key]!==value)
      return {id,state:next,success:true,feedback}
  }
  return {state,success:false,feedback:device?.mark??'未选中可辨认的实物'}
}
