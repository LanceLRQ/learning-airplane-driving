import { expect, test } from 'vitest'
import { reviewPlan } from './reviewPlan'
import type { AbilityCheck } from './abilityMap'
import type { Mistake } from './mistakeBook'

const check:AbilityCheck={id:'plan',label:'核对航线',state:'passed',source:'航电修改 B',date:1000,
  practiceHref:'#/cockpit/737/learn/avionics/B',examHref:'#/cockpit/737/exam/avionics-A'}
const mistake={paper:'modes-A',paperTitle:'模式 A',category:'误读',date:1500,title:'漏读模式',resolved:false,
  retryHref:'#/cockpit/737/exam/modes-A',practiceHref:'#/cockpit/737/learn/modes/nav'} as Mistake

test('未结错项推荐精准补练与原题，已结清后换已有的固定起点',()=>{
  const pass={paper:'avionics-B',paperTitle:'航电修改 B',date:1000}
  const plan=reviewPlan('737',[check],[mistake],pass,undefined,2000)
  expect(plan.short.href).toBe(mistake.practiceHref)
  expect(plan.medium.href).toBe(mistake.retryHref)
  const next=reviewPlan('737',[check],[{...mistake,resolved:true}],pass,undefined,2000)
  expect(next.medium.href).toBe('#/cockpit/737/exam/avionics-A')
  expect(next.medium.reason).toContain('航电修改 B')
})

test('间隔达到一周时从真实独立证据推荐延迟复习，新档保留既有建议',()=>{
  const plan=reviewPlan('737',[check],[],undefined,undefined,8*86400000)
  expect(plan.short.href).toBe(check.practiceHref)
  expect(plan.short.reason).toContain('7 天')
  const fallback={href:'/#/courses/4',label:'回看第四课',reason:'上次伴学标记了供油疑问'}
  expect(reviewPlan('c172',[],[],undefined,fallback).short).toEqual(fallback)
})

test('没有 A/B 变体的地面卷独立通过后换一个真实起点',()=>{
  for(const paper of ['dual','reserve','stop','charge']) {
    const plan=reviewPlan('c172',[],[],{paper,paperTitle:'地面考核',date:1000})
    expect(plan.medium.href).toBe('#/cockpit/turnaround')
  }
})
