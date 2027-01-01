import { expect, test } from 'vitest'
import { initialAvionics } from './airliners/737/avionics'
import { avionicsCases, radioChannel } from './airliners/737/avionicsLesson'
import { contrastPanel } from './c172Contrast'
import { contrastRoute } from './courseRoutes'
import { readings } from './panel'
import { practiceStarts } from './practiceStarts'
import { returnPractice } from './returnPractice'

const radio={chapter:'radio',issue:'state'} as const

test('737 调台原入口按步只到 C 和 D，整段查 RTP',()=>{
  for(const [step,path] of [[undefined,'lookup/rtp'],[1,'learn/avionics/radio-A'],[2,'learn/avionics/radio-B']] as const) {
    const item={...radio,step}
    expect(returnPractice('737',item).href).toBe('#/cockpit/737/'+path)
  }
})

test('737 调台整段与第 1、2 步的状态疑问都可另选 E',()=>{
  for(const step of [undefined,1,2])
    expect(practiceStarts('737',{...radio,step})?.choices[2].href).toBe('#/cockpit/737/learn/avionics/radio-C')
})

test('其他机型、章节、越界步号与非状态疑问保留原入口',()=>{
  for(const aircraft of ['c172','a320'] as const) expect(practiceStarts(aircraft,radio)).toBeUndefined()
  expect(practiceStarts('737',{...radio,chapter:'code'})).toBeUndefined()
  expect(practiceStarts('737',{...radio,step:3})).toBeUndefined()
  for(const issue of [undefined,'find','read','miss','order','confirm','check'] as const)
    expect(practiceStarts('737',{...radio,step:1,issue})).toBeUndefined()
})

test('三组现象的目标、现用与待用对应网页带练，没看清不推荐带练',()=>{
  const {choices,setup}=practiceStarts('737',{...radio,step:1})!
  expect(choices.map(c=>c.label)).toEqual([
    '目标仅在 STANDBY，接收未开','目标已在 ACTIVE，接收未开','两窗都不是目标，接收已开','都不符合／没看清'
  ])
  expect(choices[3].href).toBeUndefined()
  for(const [i,start] of (['radio-A','radio-B','radio-C'] as const).entries()) {
    const {vhf,radios,monitor}=initialAvionics(start)
    const [first,second]=radios
    const windows=(r:typeof first)=>(r.active/1000).toFixed(3)+' / '+(r.standby/1000).toFixed(3)
    expect(vhf).toBe(0)
    expect(setup).toContain(windows(first))
    expect(choices[i].group).toBe(avionicsCases[start].title[0])
    expect(choices[i].href).toBe('#/cockpit/737/learn/avionics/'+start)
    expect(choices[i].label).toContain(monitor?'接收已开':'接收未开')
    expect(choices[i].title).toContain('目标 '+(radioChannel(start)/1000).toFixed(3))
    expect(choices[i].title).toContain(windows(second))
  }
})

const power={chapter:'5',issue:'state'} as const

test('C172 供电只在整段和接通航电、确认启动页时提供右屏对照',()=>{
  expect(practiceStarts('c172',power)?.button).toBe('对照起点 · 右屏')
  for(const step of [undefined,5,6]) {
    const item={...power,step}
    expect(returnPractice('c172',item).href).toBe('#/cockpit/drill/cold/5')
    expect(practiceStarts('c172',item)?.prompt).toMatch(/发动机.*运转.*停机/)
  }
  for(const step of [1,2,3,4,7,8]) expect(practiceStarts('c172',{...power,step})).toBeUndefined()
  expect(returnPractice('c172',{...power,step:7}).href).toBe('#/cockpit/drill/cold/5')
  expect(returnPractice('c172',{...power,step:7,issue:'read'}).label).toContain('RPM')
  expect(practiceStarts('c172',{...power,chapter:'4',step:2})).toBeUndefined()
  for(const issue of [undefined,'find','read','miss','order','confirm','check'] as const)
    expect(practiceStarts('c172',{...power,step:6,issue})).toBeUndefined()
})

test('C172 右屏只给已核对条件的纯黑和自检提供停机样本，确认提示、地图或没看清不推荐',()=>{
  const {choices,bookmark}=practiceStarts('c172',{...power,step:6})!
  expect(bookmark).toBeUndefined()
  expect(choices.map(c=>c.label)).toEqual([
    expect.stringMatching(/左屏亮.*右屏纯黑.*BAT.*BUS 1 开.*BUS 2 关/),
    expect.stringMatching(/SYSTEM SELF TEST.*BUS 2 开/),
    expect.stringMatching(/确认提示.*地图/),expect.stringMatching(/双屏都黑.*两路已开仍黑.*亮度不明.*没看清/)
  ])
  expect(choices.map(c=>c.href)).toEqual(['#/cockpit/contrast/mfd/a','#/cockpit/contrast/mfd/b',undefined,undefined])
  for(const [i,choice] of choices.slice(0,2).entries()) {
    const {state}=contrastPanel(contrastRoute(choice.href!)!)
    expect(state.engine).toBe('stopped')
    expect(state.controls).toMatchObject({Bat:1,Bus1:1,Bus2:i})
    expect(readings(state)).toMatchObject({pfd:'on',mfd:i?'boot':'off'})
    expect(choice.detail).toContain('VOLTS')
  }
})

test('两组右屏专项整段和各步均保留原题，另练时用原组识别是否换组',()=>{
  for(const side of ['a','b']) {
    const chapter='workshop/mfd-'+side
    for(const step of [undefined,1,2,3]) {
      const item={...power,chapter,step}
      expect(returnPractice('c172',item).href).toBe('#/cockpit/diagnostics/mfd-'+side+'/practice')
      expect(practiceStarts('c172',item)?.originalGroup).toBe(side.toUpperCase())
    }
    expect(practiceStarts('c172',{chapter,issue:'read',step:2})).toBeUndefined()
  }
})
