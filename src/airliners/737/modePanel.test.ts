import { expect, test } from 'vitest'
import { modeView, modeLocation, modeAction, modeLamps, modeMotion, modeWindows } from './modePanel'
import { initialModes, modeNodes, operateModes } from './modes'
import { pickPart } from './cockpit'
import { findControls } from './index'

test('所有参与命中的 MCP 控件和断开钮各自独立，固定铭牌、坡度角外圈与观察窗不能转动内钮',()=>{
  for(const id of modeNodes) {
    expect(modeAction(id),id).toBe(id)
    expect(pickPart(id).item,id).toBeTruthy()
  }
  for(const [name,id] of [
    ['headingLine','heading'],['right-courseLine','right-course'],['cmd-aAnnunciator','cmd-a'],
    ['lnavLegend0','lnav'],['vsGrip-5','vs'],['at-armCap','at-arm'],['right-reset-1Text','right-reset-1']
  ]) expect(modeAction(name)).toBe(id)
  for(const name of ['headingWindow','speedLabel','bank','cws-a','loc','cmdLabel','rtp-1','ndLabel','reset-2','pause','advance'])
    expect(modeAction(name)).toBeUndefined()
})

test('HDG SEL 生效时 LNAV 灯可同时亮，截获后航向灯熄灭；A/P 断开两侧灯同时亮',()=>{
  let s=operateModes(initialModes('nav'),'lnav')
  expect(modeLamps(s)).toMatchObject({'hdg-selAnnunciator':true,lnavAnnunciator:true,'cmd-aAnnunciator':true,
    'speed-modeAnnunciator':true,'alt-hldAnnunciator':false,'at-armLamp':true})
  for(const id of ['heading','heading','advance','ap-disc'] as const) s=operateModes(s,id)
  expect(modeLamps(s)).toMatchObject({'hdg-selAnnunciator':false,lnavAnnunciator:true,'cmd-aAnnunciator':false,
    'reset-0':true,'right-reset-0':true,'reset-1':false})
  expect(modeLamps(operateModes(s,'reset-0'))['right-reset-0']).toBe(false)
  expect(Object.values(modeLamps({...s,systems:{...s.systems,selfTest:true}})).some(Boolean)).toBe(false)
})

test('机械转轴、目标窗、保持与垂直速度灯共用同一动作，不复用地面演示的固定数值',()=>{
  const start=initialModes('vertical')
  const selected=operateModes(operateModes(start,'altitude'),'altitude')
  expect(modeLamps(selected)['alt-hldAnnunciator']).toBe(true)
  const up=operateModes(selected,'vs')
  expect(modeLamps(up)).toMatchObject({'alt-hldAnnunciator':false,'vs-modeAnnunciator':true})
  expect(modeWindows(up,false)).toEqual({
    altitudeWindow:'10200',speedWindow:'240',headingWindow:'088',vsWindow:'+50',courseWindow:'090'
  })
  const right=operateModes(up,'right-course','back')
  expect(modeWindows(right,true).courseWindow).toBe('089')
  expect(modeWindows(right,false).courseWindow).toBe('090')
  expect(modeMotion(right)).toMatchObject({'right-course':-1,course:0,altitude:2,vs:1,fd:1,'at-arm':1})
  expect(modeMotion(operateModes(right,'disengage')).disengage).toBe(1)
  expect(Object.values(modeWindows({...right,systems:{...right.systems,selfTest:true}},false)).every(v=>!v)).toBe(true)
})

test('A/T 绿灯与方向文字是固定实体，不应触发下方开关和滚轮',()=>{
  for(const id of ['at-armLamp','vs-dnLabel','vs-upLabel']) expect(modeAction(id)).toBeUndefined()
})

test('按英文、中文和局部铭牌查到同源操作、读回和游戏边界',()=>{
  for(const [term,id] of [
    ['m c p','mcp'],['横向模式','lnav'],['aLt AcQ','fma'],['AFDS','fma'],['MCP SPD','speed'],
    ['A/T 断开','at-disc'],['a p d i s c','ap-disc'],['自动驾驶断开杆','disengage'],['确认告警','disconnect-lights'],
    ['v s','vs'],['HDG SEL','hdg-sel'],['预选高度','altitude'],['C M D B','cmd']
  ]) {
    const card=findControls(term).find(c=>c.id===id)
    expect.soft(card?.modes,term).toBeTruthy()
    expect.soft(card?.sources.length,term).toBeGreaterThan(0)
  }
  for(const node of modeNodes) expect.soft(pickPart(node).item?.modes,node).toBeTruthy()
  for(const [term,id,node] of [['CMDB','cmd','cmd-b'],['SPEED','speed','speed-mode'],['CO','speed','co'],['VS','vs','vs-mode'],['AT灯','disconnect-lights','reset-1']])
    expect(modeLocation(id,term)).toEqual(modeView(node))
})
