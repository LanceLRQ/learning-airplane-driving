import { expect, test } from 'vitest'
import { createActor } from 'xstate'
import { dragSwitch, groundHold, headingDial } from './direct'
import { powerLesson, type Touch } from './power'
import { operateEngines, initialEngines } from './engines'
import { modeDisplay, initialModes, operateModes } from './modes'
import { move, type Motion, type Pulse } from './motion'

test('拖盖联动只写一笔，合盖后拨杆不可用，主动拨回已到档位不反转',()=>{
  const actor=createActor(powerLesson,{input:'available'}).start()
  const round=()=>actor.getSnapshot().context
  const drag=(name:string)=>dragSwitch(name,round().state,(id:Touch)=>actor.send({type:'touch',id}))
  drag('bat-guard')!(-1)
  expect(round().state).toMatchObject({battery:true,guardOpen:false})
  expect(drag('batCap')).toBeUndefined()
  drag('bat-guard')!(-1)
  expect(round().history.map(h=>h.action)).toEqual(['bat-guard'])
  drag('bat-guard')!(1)
  drag('batCap')!(1)
  drag('bat')!(1)
  expect(round().history.map(h=>h.action)).toEqual(['bat-guard','bat-guard','bat'])
  expect(round().state).toMatchObject({battery:false,guardOpen:true})
  for(const name of ['batLabel','grd-on','eng-start-1','start-2']) expect(drag(name)).toBeUndefined()
})

test('GRD PWR 方向区优先，白帽沿用方向选择，取消后仅回中',()=>{
  const requests:string[]=[]
  let pulse:Pulse|undefined
  const hold=(name:string)=>groundHold(name,p=>{pulse=p},id=>requests.push(id),'back')
  for(const name of ['ground-available','ground-availableText','grd-pwrLabel','batCap']) expect(hold(name)).toBeUndefined()
  const on=hold('grd-on')!
  expect(pulse).toEqual({node:'grd-pwr',sign:1,held:true})
  expect(requests).toHaveLength(0)
  on(true)
  const off=hold('grd-off')!
  expect(pulse).toEqual({node:'grd-pwr',sign:-1,held:true})
  off(true)
  const cancel=hold('grd-pwrCap')!
  expect(pulse?.sign).toBe(-1)
  cancel(false)
  expect(pulse).toBeUndefined()
  expect(requests).toEqual(['grd-on','grd-off'])
})

test('只允许 HEADING 内钮调值，HDG SEL、预选窗和 BANK 均不接收转动',()=>{
  let state=initialModes('manual')
  const dial=(name:string)=>headingDial(name,(id,step)=>{state=operateModes(state,id,step)})
  for(const name of ['hdg-sel','hdg-selLegend0','headingWindow','headingLabel','bank']) expect(dial(name)).toBeUndefined()
  dial('headingLine')!.turn(1)
  expect(modeDisplay(state)).toMatchObject({heading:'089',hdg:'088',roll:''})
  dial('heading')!.turn(-1)
  expect(modeDisplay(state).heading).toBe('088')
})

test('两台选择器和手柄按实体定侧，中央台邻杆及档位字不接收拖动',()=>{
  let s=initialEngines('ready')
  const drag=(name:string)=>dragSwitch(name,s,()=>{},(id,step)=>{s=operateEngines(s,id,step)})
  for(const name of ['eng-start-2-grdLabel','idleLabel','start-2Label','thrust-1','parking-brake','at-disc-2']) expect(drag(name)).toBeUndefined()
  drag('eng-start-2Line')!(-1)
  expect(s.right).toMatchObject({grd:true,idle:false,phase:'motoring'})
  s=operateEngines(s,'advance')
  drag('start-2Cap')!(1)
  expect(s.right).toMatchObject({grd:true,idle:true,phase:'igniting'})
  expect(s.left).toMatchObject({grd:false,idle:false,phase:'stopped'})
})

test('双发已到目标档不发动作，缺少前置条件的真实尝试仍由机型处理',()=>{
  const s=initialEngines('ready')
  const sent:string[]=[]
  const drag=(name:string)=>dragSwitch(name,s,()=>{},id=>sent.push(id))!
  drag('eng-start-1Line')(1)
  drag('start-2Cap')(-1)
  s.left.grd=true
  s.right.idle=true
  drag('eng-start-1')(-1)
  drag('start-2')(1)
  expect(sent).toEqual([])
  drag('start-1')(1)
  drag('eng-start-2')(-1)
  expect(sent).toEqual(['start-1','eng-start-2'])
})

test('认识座舱保留四档选择器的逐格行程',()=>{
  let motion:Motion={}
  const drag=dragSwitch('eng-start-2',{guardOpen:false,battery:true},()=>{},(id,step)=>{
    motion=move(motion,id,step).state
  })!
  for(const [direction,position] of [[-1,-1],[1,0],[1,1],[1,2]] as const) {
    drag(direction)
    expect(motion['eng-start-2']).toBe(position)
  }
})
