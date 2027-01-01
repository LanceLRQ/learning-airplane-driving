import { expect, test } from 'vitest'
import { initialAvionics } from './airliners/737/avionics'
import { avionicsCases, radioChannel } from './airliners/737/avionicsLesson'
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
