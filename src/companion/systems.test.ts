import { expect, test } from 'vitest'
import { fuelPath } from '../fuelPath'
import { readings } from '../panelState'
import { experiments, prediction } from './systems'

test('双屏分别看必要母线和航电 BUS 2，刚有电先自检',()=>{
  const [bus,main,backup]=experiments.power
  expect(readings(bus.before)).toMatchObject({pfd:'on',mfd:'off'})
  expect(readings(bus.after)).toMatchObject({pfd:'on',mfd:'boot'})
  expect(readings(main.before)).toMatchObject({pfd:'on',mfd:'on'})
  expect(readings(main.after)).toMatchObject({pfd:'on',mfd:'off',mainVolts:null})
  expect(readings(backup.before)).toMatchObject({pfd:'off',mfd:'off',rpm:null})
  expect(readings(backup.after)).toMatchObject({pfd:'boot',mfd:'off',rpm:null})
  expect(experiments.power.map(prediction)).toEqual(['副屏开始自检','只剩主屏亮','只有主屏开始自检'])
})

test('带转、短暂点火、持续运转留下不同的转速和供油证据',()=>{
  const [release,mixture,starter]=experiments.engine
  expect(release.before.engine).toBe('firing')
  expect(release.before.rpm).toBeGreaterThan(0)
  expect(fuelPath(release.before).flow).toBe(0)
  expect(readings(release.after)).toMatchObject({steady:false,rpm:0,flow:0})
  expect(mixture.before.engine).toBe('firing')
  expect(fuelPath(mixture.before).feed).toBe(false)
  expect(readings(mixture.after).steady).toBe(true)
  expect(fuelPath(mixture.after).flow).toBeGreaterThan(0)
  expect(starter.after.engine).toBe('cranking')
  expect(starter.after.rpm).toBeGreaterThan(0)
  expect(experiments.engine.map(prediction)).toEqual(['转速回落到零','转速保持稳定','只有起动机带转'])
})

test('供油实验各截面的仪表都已完成自检，复看可以比较有效数值',()=>{
  for (const {before,after} of experiments.engine) {
    for (const panel of [before,after]) {
      expect(readings(panel)).toMatchObject({pfd:'on',rpm:expect.any(Number),flow:expect.any(Number)})
    }
  }
})

test('每次只改变一项，预测、解释和查证均有唯一匹配项',()=>{
  for (const trial of [...experiments.power,...experiments.engine]) {
    const {before,after,options,reason,evidence}=trial
    const controls=Object.keys(before.controls) as (keyof typeof before.controls)[]
    expect(controls.filter(id=>before.controls[id]!==after.controls[id])).toHaveLength(1)
    expect(options.filter(option=>option===prediction(trial))).toHaveLength(1)
    for (const step of [reason,evidence]) {
      expect(step.answer).not.toBe(step.other)
      expect(step.feedback.length).toBeGreaterThan(0)
    }
  }
})
