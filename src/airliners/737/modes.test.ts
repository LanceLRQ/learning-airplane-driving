import { createActor } from 'xstate'
import { modeLesson, modesComplete, nextModeCheck } from './modeLesson'
import { expect, test } from 'vitest'
import { initialModes, modeDisplay, modeReading, operateModes, type ModeStart, type Modes, type ModeAction, type ModeStep } from './modes'
import { initialEngines } from './engines'

type Input=ModeAction|[ModeAction,ModeStep]
const move=(s:Modes,...actions:Input[])=>actions.reduce<Modes>((prev,a)=>Array.isArray(a)?operateModes(prev,...a):operateModes(prev,a),s)

test('双发供电的手飞样本，选航向与航道只改各自目标。飞行指引不等于接通自动驾驶',()=>{
  const start=initialModes('manual')
  expect(start.autopilot).toBe(false)
  expect(start.systems).toEqual(initialEngines('turn'))
  const targets=move(start,'heading','heading',['course','back'],'right-course','hdg-sel','lnav','advance')
  expect(modeDisplay(targets)).toMatchObject({heading:'090',course:'089','right-course':'091',roll:'',afds:'',hdg:'088'})
  const guidance=move(targets,'fd','hdg-sel','alt-hld','advance')
  expect(modeDisplay(guidance)).toMatchObject({roll:'HDG SEL',pitch:'ALT HOLD',afds:'FD',bars:true,hdg:'088'})
  expect(modeDisplay(guidance,true).bars).toBe(false)
  const engaged=move(guidance,'cmd-a','right-fd','cmd-b','advance','fd')
  expect(modeDisplay(engaged)).toMatchObject({afds:'CMD',hdg:'090',bars:false})
  expect(modeDisplay(engaged,true).bars).toBe(true)
  expect(engaged.channel).toBe('B')
  expect(move(engaged,'right-fd','ap-disc')).toMatchObject({autopilot:false,roll:'',pitch:''})
  expect(modeReading(guidance,'pfd')).toContain('HDG SEL')
})

test('同一 LNAV 按键在无有效航段、待截获、已切入时不同，预位不可替代横向模式',()=>{
  const noLeg=move(initialModes('manual'),'fd','hdg-sel','lnav','advance')
  expect(modeDisplay(noLeg)).toMatchObject({roll:'HDG SEL',armedRoll:''})
  expect(modeReading(noLeg,'nd')).toBe('NO ACTIVE LEG')
  const wait=move(initialModes('nav'),'lnav','advance')
  expect(modeDisplay(wait)).toMatchObject({roll:'HDG SEL',armedRoll:'LNAV'})
  expect(modeReading(wait,'nd')).toContain('LUMAB')
  expect(modeDisplay(move(wait,'hdg-sel','heading','heading','advance')).armedRoll).toBe('')
  const align=move(wait,'heading','heading')
  expect(modeDisplay(align).roll).toBe('HDG SEL')
  expect(modeDisplay(move(align,'pause','advance','heading','pfd'))).toEqual(modeDisplay(align))
  const captured=move(align,'pause','pause','advance')
  expect(modeDisplay(captured)).toMatchObject({roll:'LNAV',armedRoll:'',pitch:'ALT HOLD'})
  expect(modeDisplay(move(captured,'heading','advance')).hdg).toBe('090')
  expect(modeDisplay(move(captured,'hdg-sel','lnav')).roll).toBe('LNAV')
})

test('高度窗与保持分开，V/S 方向相反不能截获，纠正后依次读 ALT ACQ 与 ALT HOLD',()=>{
  const hold=initialModes('vertical')
  expect(modeDisplay(move(hold,'vs-mode','vs','advance'))).toMatchObject({pitch:'ALT HOLD',vs:''})
  const target=move(hold,'altitude','altitude','altitude','advance')
  expect(modeDisplay(target)).toMatchObject({altitude:'10300',alt:'10000',pitch:'ALT HOLD',vs:''})
  const wrong=move(target,'vs-mode',['vs','back'],'advance')
  expect(modeDisplay(wrong)).toMatchObject({pitch:'V/S',vs:'-50'})
  expect(wrong.actualAltitude).toBeLessThan(10000)
  const correct=move(wrong,'vs','vs','vs','vs','vs')
  expect(modeDisplay(correct)).toMatchObject({pitch:'V/S',vs:'+200'})
  const acq=move(correct,'advance')
  expect(modeDisplay(acq)).toMatchObject({pitch:'ALT ACQ',vs:''})
  expect(modeDisplay(move(acq,'advance'))).toMatchObject({alt:'10300',pitch:'ALT HOLD',vs:''})
  expect(modeDisplay(move(acq,'alt-hld','advance'))).toMatchObject({alt:'10150',pitch:'ALT HOLD'})
  expect(modeDisplay(move(acq,'altitude','altitude','advance')).alt).not.toBe('10300')
  const down=move(hold,['altitude','back'],['altitude','back'],['vs','back'],['vs','back'],'advance','advance')
  expect(modeDisplay(down)).toMatchObject({alt:'9800',pitch:'ALT HOLD'})
})

test('速度选择与单位切换分开，预位时不调速，SPEED 独立退出到 ARM',()=>{
  const selected=move(initialModes('speed'),'speed','speed','speed-mode','advance')
  expect(modeDisplay(selected)).toMatchObject({speed:'242',ias:'240',thrust:''})
  const mach=move(selected,'co')
  expect(modeDisplay(mach).speed).toMatch(/^\.\d\d$/)
  expect(modeDisplay(move(mach,'co')).speed).toBe('242')
  expect(modeDisplay(move(mach,'speed','co')).speed).not.toBe('242')
  const armed=move(selected,'at-arm','advance')
  expect(modeDisplay(armed)).toMatchObject({thrust:'ARM',ias:'240'})
  const active=move(armed,'speed-mode','advance')
  expect(modeDisplay(active)).toMatchObject({thrust:'MCP SPD',ias:'242',pitch:'ALT HOLD'})
  expect(modeDisplay(move(active,'speed-mode'))).toMatchObject({thrust:'ARM',afds:'CMD'})
})

test('驾驶盘或横杆只退出 A/P，确认与接通分开，放下的横杆禁止接通。推力手柄仅退出 A/T',()=>{
  const both=initialModes('ap')
  expect(move(both,'reset-0','reset-1')).toEqual(both)
  for(const id of ['ap-disc','right-ap-disc','disengage'] as const) {
    const off=move(both,id)
    expect(modeDisplay(off)).toMatchObject({afds:'FD',bars:true,thrust:'MCP SPD'})
    expect(off).toMatchObject({apAlert:true,atAlert:false})
    const ack=move(off,'reset-0')
    expect(ack).toMatchObject({apAlert:false,autopilot:false})
    expect(move(off,id==='disengage'?'ap-disc':id).apAlert).toBe(false)
    expect(move(ack,'cmd-a').autopilot).toBe(id!=='disengage')
    if(id==='disengage') expect(move(ack,'disengage','cmd-a').autopilot).toBe(true)
  }
  for(const id of ['at-disc-1','at-disc-2','at-arm'] as const) {
    const off=move(both,id)
    expect(modeDisplay(off)).toMatchObject({afds:'CMD',bars:true,thrust:''})
    expect(off).toMatchObject({apAlert:false,atAlert:true})
    expect(move(off,'reset-1')).toMatchObject({atAlert:false,thrust:''})
    expect(move(off,'at-disc-1')).toMatchObject({atAlert:false,thrust:''})
  }
})

test('失电、自检不能取得读数或接通模式。点读只观察当前屏幕',()=>{
  const active=initialModes('at')
  expect(move(active,['at-disc-1','read'],['reset-1','read'],'nd','pfd')).toBe(active)
  for(const systems of [initialEngines('cold'),{...active.systems,selfTest:true}]) {
    const off={...active,systems}
    for(const id of ['nd','pfd','speed','altitude','reset-0'] as const) expect(modeReading(off,id)).toBeUndefined()
    expect(move(off,'heading','lnav','cmd-b','advance')).toBe(off)
  }
})

function lesson(input:ModeStart) {
  const actor=createActor(modeLesson,{input}).start()
  const context=()=>actor.getSnapshot().context
  return {
    context,
    tap(...steps:Input[]) {
      for(const step of steps) {
        const [id,dir]=Array.isArray(step)?step:[step]
        actor.send({type:'touch',id,step:dir})
      }
    },
    answer(choice:number) {actor.send({type:'answer',choice})},
    reset() {actor.send({type:'reset',start:input})},
    passed:()=>modesComplete(context())
  }
}

const drills:[ModeStart,Input[],number][]=[
  ['manual',['heading','heading','fd','hdg-sel','alt-hld','pfd','cmd-a','advance','pfd'],1],
  ['nav',['nd','lnav','pfd','heading','heading','advance','pfd'],0],
  ['vertical',['altitude','altitude','altitude','pfd','vs-mode','vs','vs','vs','vs','pfd','advance','pfd','advance','pfd'],2],
  ['speed',['speed','speed','at-arm','pfd','speed-mode','advance','pfd'],1],
  ['ap',['pfd','ap-disc',['reset-0','read'],'pfd','ap-disc','pfd'],0],
  ['at',['pfd','at-disc-2',['reset-1','read'],'pfd','reset-1','pfd'],2],
  ['bar',['cmd-b',['reset-0','read'],'pfd','reset-0','disengage','cmd-b','pfd'],1]
]
for(const [start,inputs,answer] of drills) {
  test(start+' · 目标数字、提示、提前猜答不能代替机上读回，逐步回放可复现，复位清空本轮',()=>{
    const r=lesson(start)
    r.answer(answer)
    expect(r.passed()).toBe(false)
    const original=initialModes(start)
    expect(nextModeCheck(r.context())).toBeTruthy()
    expect(r.context().state).toEqual(original)
    r.tap(...inputs.slice(0,-1))
    r.answer(answer)
    expect(r.passed()).toBe(false)
    r.tap('pfd')
    r.answer((answer+1)%3)
    expect(r.passed()).toBe(false)
    r.answer(answer)
    expect(nextModeCheck(r.context())).toBeUndefined()
    expect(r.passed()).toBe(true)
    let state=initialModes(start)
    for(const frame of r.context().history) {
      if(frame.id) state=operateModes(state,frame.id,frame.step)
      expect(frame.state).toEqual(state)
    }
    r.tap('fd')
    r.answer(answer)
    expect(r.passed()).toBe(false)
    r.reset()
    expect(r.context()).toMatchObject({history:[],state:original,seen:{}})
  })
}

test('错过预位读回不能用截获画面补签，切出重新截获可修复',()=>{
  const r=lesson('nav')
  r.tap('nd','lnav','heading','heading','advance','pfd')
  r.answer(0)
  expect(r.passed()).toBe(false)
  r.tap('hdg-sel',['heading','back'],'advance','lnav','pfd','heading','advance','pfd')
  r.answer(0)
  expect(r.passed()).toBe(true)
})

test('静音或直接确认不算看见告警，重接后可在机上补练，另一通道不能替代',()=>{
  const r=lesson('ap')
  r.tap('pfd','at-disc-1',['reset-1','read'],'pfd','reset-1','pfd','at-arm','speed-mode','ap-disc','reset-0','pfd')
  r.answer(0)
  expect(r.passed()).toBe(false)
  r.tap('cmd-b','pfd','right-ap-disc',['right-reset-0','read'],'pfd','right-reset-0','pfd')
  r.answer(0)
  expect(r.passed()).toBe(true)
})

test('暂停保留已录入内容，不能继续操作或提前作答，读回后变更目标需重新核对',()=>{
  const r=lesson('speed')
  r.tap('speed','pause')
  const frozen=r.context()
  r.tap('speed','at-arm','advance')
  r.answer(1)
  expect(r.context()).toEqual(frozen)
  r.tap('pause','speed','at-arm','pfd','speed-mode','advance','pfd','speed',['speed','back'])
  r.answer(1)
  expect(r.passed()).toBe(false)
  r.tap('pfd')
  r.answer(1)
  expect(r.passed()).toBe(true)
})

test('错误断开顺序不能补填前一次读回，恢复已有两项再练，漏读一项会清除过期告警证据',()=>{
  const r=lesson('at')
  r.tap('pfd','at-arm',['reset-1','read'],'pfd','reset-1','pfd')
  r.answer(2)
  expect(r.passed()).toBe(false)
  r.tap('at-arm','speed-mode','pfd','at-disc-2',['reset-1','read'],'pfd','at-disc-2','at-arm','speed-mode','at-disc-2','reset-1','pfd')
  r.answer(2)
  expect(r.passed()).toBe(false)
  r.tap('at-arm','speed-mode','pfd','at-disc-1',['reset-1','read'],'pfd','reset-1','pfd')
  r.answer(2)
  expect(r.passed()).toBe(true)
  r.tap('at-arm','speed-mode','at-disc-1',['reset-1','read'],'pfd','reset-1','pfd')
  r.answer(2)
  expect(r.passed()).toBe(false)
})

test('先断错 A/P 再断 A/T，提示必须引导纠正保留项，不能困在点读告警',()=>{
  const r=lesson('at')
  r.tap('pfd','ap-disc','at-disc-1',['reset-1','read'],'pfd')
  expect(nextModeCheck(r.context())?.target).not.toBe('reset-1')
  r.tap('reset-0','reset-1','cmd-a','at-arm','speed-mode','pfd','at-disc-2',['reset-1','read'],'pfd','reset-1','pfd')
  r.answer(2)
  expect(r.passed()).toBe(true)
})

test('A/P 控制状态须在断开时实际保留，临时恢复不能替代断开瞬间的独立性',()=>{
  const r=lesson('at')
  r.tap('pfd','ap-disc','reset-0','at-disc-1','cmd-a',['reset-1','read'],'pfd','reset-1','pfd')
  r.answer(2)
  expect(r.passed()).toBe(false)
})

test('机长指引样例不接受副驾驶指引代替或多开，航向绕过零点后仍按三位窗读值',()=>{
  const r=lesson('manual')
  r.tap('right-fd','fd','hdg-sel','alt-hld')
  for(let i=0;i<358;i++) r.tap(['heading','back'])
  r.tap('pfd','cmd-a','advance','pfd')
  expect(modeReading(r.context().state,'heading')).toBe('090°')
  r.answer(1)
  expect(r.passed()).toBe(false)
  r.tap('right-fd','ap-disc','reset-0','pfd','cmd-a','advance','pfd')
  r.answer(1)
  expect(r.passed()).toBe(true)
})

test('V/S 的预选正负与 PFD 实际升降率分开，改平后归零，手飞指引不能代替实际升降',()=>{
  const selected=move(initialModes('vertical'),'altitude','altitude','altitude','vs-mode','vs','vs')
  expect(modeDisplay(selected)).toMatchObject({vs:'+100',vsi:'0'})
  const climb=move(selected,'advance')
  expect(modeReading(climb,'pfd')).toContain('+100 FT/MIN')
  const hold=move(climb,'alt-hld')
  expect(modeDisplay(hold)).toMatchObject({vs:'',vsi:'0',alt:'10100'})
  expect(modeDisplay(move(selected,'ap-disc','advance'))).toMatchObject({vsi:'0',alt:'10000'})
  const down=move(initialModes('vertical'),['altitude','back'],['altitude','back'],['vs','back'],'advance')
  expect(modeDisplay(down)).toMatchObject({vsi:'-50',alt:'9950'})
})

test('中途只读了其它高度的目标，或错过 ALT ACQ，改平后不能替代漏掉的读回',()=>{
  const r=lesson('vertical')
  r.tap('altitude','altitude','pfd','altitude','vs','vs','vs','vs','pfd','advance','advance','pfd')
  r.answer(2)
  expect(r.passed()).toBe(false)
  r.tap(['altitude','back'],['altitude','back'],['altitude','back'],['vs','back'],['vs','back'],['vs','back'],['vs','back'],'advance','advance')
  r.tap('altitude','altitude','altitude','pfd','vs','vs','vs','vs','pfd','advance','advance','pfd')
  r.answer(2)
  expect(r.passed()).toBe(false)
})

test('拨动正断开的自动油门不能保留已过期的自动调速证据',()=>{
  const r=lesson('ap')
  r.tap('pfd','ap-disc',['reset-0','read'],'pfd','reset-0','at-arm','reset-1','at-arm','speed-mode','pfd')
  r.answer(0)
  expect(r.passed()).toBe(false)
})

test('垂直滚轮跨过 1000 ft/min 的变步与变向都可恢复，不因滚轮转多圈丢失单位',()=>{
  let s=move(initialModes('vertical'),'altitude','altitude','vs-mode')
  for(let i=0;i<20;i++) s=operateModes(s,'vs')
  expect(modeReading(s,'vs')).toBe('+1000 FT/MIN')
  expect(modeReading(move(s,'vs'),'vs')).toBe('+1100 FT/MIN')
  expect(modeReading(move(s,['vs','back']),'vs')).toBe('+950 FT/MIN')
  for(let i=0;i<40;i++) s=operateModes(s,'vs','back')
  expect(modeReading(s,'vs')).toBe('-1000 FT/MIN')
  expect(modeReading(move(s,'vs'),'vs')).toBe('-950 FT/MIN')
  expect(modeReading(move(s,['vs','back']),'vs')).toBe('-1100 FT/MIN')
})

test('空中样本指引未建立时接通失败，清除提醒后可从原位恢复',()=>{
  const failed=move(initialModes('manual'),'fd','cmd-b')
  expect(failed).toMatchObject({autopilot:false,apAlert:true})
  const active=move(failed,'ap-disc','hdg-sel','alt-hld','cmd-b')
  expect(active).toMatchObject({autopilot:true,apAlert:false,channel:'B'})
})

test('断开杆放下时既有告警不得冒充 B 通道失败，漏掉失败读回要重做尝试',()=>{
  const r=lesson('bar')
  r.tap('cmd-a',['reset-0','read'],'pfd','reset-0','disengage','cmd-b','pfd')
  r.answer(1)
  expect(r.passed()).toBe(false)
  r.tap('disengage','reset-0','cmd-b',['reset-0','read'],'pfd','reset-0','disengage','cmd-b','pfd')
  r.answer(1)
  expect(r.passed()).toBe(true)
})

test('错误前提下反复尝试接通不能代替告警读回，提示允许先恢复已误断的自动油门',()=>{
  const r=lesson('bar')
  r.tap('at-disc-1','cmd-b',['reset-0','read'],'pfd')
  expect(nextModeCheck(r.context())?.hint).not.toContain('点读')
  r.tap('reset-0','reset-1','at-arm','speed-mode','cmd-b',['reset-0','read'],'pfd','reset-0','disengage','cmd-b','pfd')
  r.answer(1)
  expect(r.passed()).toBe(true)
})

test('G 漏读被阻止的接通，不能借用正常断开后的告警，原位重新建立故障后可通过',()=>{
  const r=lesson('bar')
  r.tap('cmd-b','reset-0','disengage','cmd-b','ap-disc',['reset-0','read'],'pfd','reset-0','cmd-b','pfd')
  r.answer(1)
  expect(r.passed()).toBe(false)
  expect(nextModeCheck(r.context())?.target).toBe('disengage')
  r.tap('disengage','reset-0','cmd-b',['reset-0','read'],'pfd','reset-0','disengage','cmd-b','pfd')
  r.answer(1)
  expect(r.passed()).toBe(true)
})

test('E 漏读正常断开，不能借用横杆阻止接通的告警，重接后重新断开可通过',()=>{
  const r=lesson('ap')
  r.tap('pfd','ap-disc','reset-0','disengage','cmd-b',['reset-0','read'],'pfd','reset-0','disengage','pfd')
  r.answer(0)
  expect(r.passed()).toBe(false)
  expect(nextModeCheck(r.context())?.target).toBe('cmd-a')
  r.tap('cmd-a','pfd','ap-disc',['reset-0','read'],'pfd','reset-0','pfd')
  r.answer(0)
  expect(r.passed()).toBe(true)
})

test('G 读回未完成时抬杆、重接或重复触发告警，都不能在原告警上补签',()=>{
  const attempts:Input[][]=[
    ['cmd-b',['reset-0','read'],'disengage','pfd','reset-0','cmd-b','pfd'],
    ['cmd-b','pfd','disengage','cmd-b','ap-disc',['reset-0','read'],'reset-0','cmd-b','pfd'],
    ['cmd-a','cmd-b',['reset-0','read'],'pfd','reset-0','disengage','cmd-b','pfd']
  ]
  for(const steps of attempts) {
    const r=lesson('bar')
    r.tap(...steps)
    r.answer(1)
    expect(r.passed()).toBe(false)
  }
})

test('E 断开时只读了灯，不能用未确认前又一次接通受阻的主屏补齐读回',()=>{
  const r=lesson('ap')
  r.tap('pfd','ap-disc',['reset-0','read'],'disengage','cmd-b','pfd','reset-0','disengage','pfd')
  r.answer(0)
  expect(r.passed()).toBe(false)
})

test('横杆主动断开时先确认告警再抬杆，提前抬杆不能补读',()=>{
  const r=lesson('ap')
  r.tap('pfd','disengage')
  expect(nextModeCheck(r.context())?.target).toBe('reset-0')
  r.tap(['reset-0','read'],'disengage','pfd','reset-0','pfd')
  r.answer(0)
  expect(r.passed()).toBe(false)
  r.tap('cmd-a','pfd','disengage',['reset-0','read'],'pfd','reset-0','disengage','pfd')
  r.answer(0)
  expect(r.passed()).toBe(true)
})
